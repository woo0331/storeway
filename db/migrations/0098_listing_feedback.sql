-- Storeway only. Owner corrections are reviewed; public listing content never
-- changes from customer input without the existing staff publishing workflow.
begin;
set local lock_timeout='3s';
-- Public listing data is served only by the redacted API projection. Existing
-- staff RLS remains; normal users must not read raw request/publisher identifiers.
drop policy if exists listing_live on public.storeway_listing;

create table public.storeway_listing_feedback (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.storeway_listing(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check(kind in ('report','edit')),
  reason text not null check (
    (kind='report' and reason in ('outdated','false','spam','other'))
    or (kind='edit' and reason in ('modify','withdraw'))
  ),
  note text not null default '' check(length(note)<=500),
  state text not null default 'open' check(state in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create unique index storeway_listing_feedback_open
  on public.storeway_listing_feedback(listing_id,user_id,kind) where state='open';
create index storeway_listing_feedback_queue
  on public.storeway_listing_feedback(state,created_at);
create index storeway_listing_feedback_user
  on public.storeway_listing_feedback(user_id,created_at);
alter table public.storeway_listing_feedback enable row level security;
revoke all on public.storeway_listing_feedback from public,anon,authenticated;
-- No unrestricted table grants. Only a verified authenticated actor can call the RPC.
create or replace function public.owner_listing_feedback(action text,payload jsonb default '{}')
 returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid();
 st boolean:=coalesce(public.my_role()::text in ('staff','admin'),false);
 v public.storeway_listing%rowtype;
 k text; why text; memo text; fid uuid; result jsonb;
begin
 if u is null then raise exception 'listing feedback: login required' using errcode='42501'; end if;
 if payload is null or jsonb_typeof(payload)<>'object' or octet_length(payload::text)>3500
 then raise exception 'listing feedback: invalid input' using errcode='22023'; end if;
 if action='mine' then
   select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc),'[]'::jsonb) into result
     from (select f.id,l.slug,l.title,f.kind,f.reason,f.state,f.created_at
       from public.storeway_listing_feedback f join public.storeway_listing l on l.id=f.listing_id
       where f.user_id=u order by f.created_at desc limit 50) x;
   return jsonb_build_object('items',result,'owned',
     (select coalesce(jsonb_agg(to_jsonb(y) order by y.updated_at desc),'[]'::jsonb)
      from (select l.slug,l.title,l.state,l.updated_at from public.storeway_listing l
        join public.request r on r.id=l.request_id where r.user_id=u and r.form='sell'
        order by l.updated_at desc limit 50) y));
 elsif action='queue' then
   if not st then raise exception 'listing feedback: forbidden' using errcode='42501'; end if;
   select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at),'[]'::jsonb) into result
     from (select f.id,l.slug,l.title,l.state as listing_state,r.no as request_no,f.kind,f.reason,f.note,f.created_at
      from public.storeway_listing_feedback f join public.storeway_listing l on l.id=f.listing_id
      left join public.request r on r.id=l.request_id
      where f.state='open' order by f.created_at limit 100) x;
   return jsonb_build_object('items',result);
 elsif action='resolve' then
   if not st then raise exception 'listing feedback: forbidden' using errcode='42501'; end if;
   if coalesce(payload->>'id','') !~ '^[0-9a-fA-F-]{36}$' or coalesce(payload->>'state','') not in ('reviewed','dismissed')
     then raise exception 'listing feedback: invalid resolution' using errcode='22023'; end if;
   update public.storeway_listing_feedback set state=payload->>'state',resolved_at=now()
    where id=(payload->>'id')::uuid and state='open' returning id into fid;
   return jsonb_build_object('ok',fid is not null);
 elsif action='submit' then
   k:=payload->>'kind';why:=payload->>'reason';memo:=btrim(coalesce(payload->>'note',''));
   if coalesce(k,'') not in ('report','edit')
      or (k='report' and coalesce(why,'') not in ('outdated','false','spam','other'))
      or (k='edit' and coalesce(why,'') not in ('modify','withdraw'))
      or length(memo)>500 or (why in ('other','modify') and length(memo)<2)
      or memo ~ '[0-9][0-9 .-]{7,}[0-9]'
      or memo ~* '[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}'
      or coalesce(payload->>'slug','') !~ '^L[0-9a-f]{12}$'
    then raise exception 'listing feedback: invalid input' using errcode='22023'; end if;
   select * into v from public.storeway_listing where slug=payload->>'slug';
   if not found or (k='report' and v.state<>'live') then
     raise exception 'listing feedback: unavailable' using errcode='22023';
   end if;
   if k='edit' and not exists(select 1 from public.request r where r.id=v.request_id and r.user_id=u and r.form='sell')
     then raise exception 'listing feedback: forbidden' using errcode='42501'; end if;
   perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,981));
   if (select count(*) from public.storeway_listing_feedback where user_id=u and created_at>now()-interval '24 hours')>=10
     then raise exception 'listing feedback: rate limit' using errcode='22023'; end if;
   insert into public.storeway_listing_feedback(listing_id,user_id,kind,reason,note)
       values(v.id,u,k,why,memo) on conflict (listing_id,user_id,kind) where state='open' do nothing returning id into fid;
   return jsonb_build_object('ok',true,'duplicate',fid is null);
 end if;
 raise exception 'listing feedback: unknown action' using errcode='22023';
end $$;
revoke all on function public.owner_listing_feedback(text,jsonb) from public,anon,service_role;
grant execute on function public.owner_listing_feedback(text,jsonb) to authenticated;

-- Preserve shared-auth deletion semantics: Storeway-only rows must not count as
-- another product footprint, and are removed on Storeway account withdrawal.
create or replace function public.leave_storeway_own() returns text[]
 language sql immutable set search_path='' as $$
 select array['account','user_state','square_post','square_comment','square_vote','square_report','request','daily_hub_backup','storeway_listing_feedback']
$$;

create or replace function public.leave_storeway(p_reason text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_c jsonb; v_role public.app_role; v_other boolean;
begin
  if v_uid is null then raise exception 'leave: 로그인이 필요합니다'; end if;
  if p_reason is null or p_reason not in ('done','closed','other_site','privacy','hard','etc') then
    raise exception 'leave: 탈퇴 이유를 골라 주세요';
  end if;
  v_c := public.leave_check();
  v_role := (v_c->>'role')::public.app_role;
  if v_role in ('staff','admin') then
    raise exception 'leave: 직원 · 관리자 계정은 여기서 탈퇴할 수 없습니다. 역할을 넘긴 뒤 운영자에게 요청해 주세요';
  end if;
  if (v_c->>'open_assignments')::int > 0 then
    raise exception 'leave: 진행 중인 배정 건이 있어 지금은 탈퇴할 수 없습니다. 운영자에게 정리를 요청해 주세요';
  end if;

  update public.request        set user_id = null   where user_id = v_uid;
  delete from public.user_state where account_id = v_uid;
  delete from public.daily_hub_backup where user_id = v_uid;
  delete from public.storeway_listing_feedback where user_id = v_uid;
  update public.square_post    set author_id = null where author_id = v_uid;
  update public.square_comment set author_id = null where author_id = v_uid;
  delete from public.square_vote   where voter_id = v_uid;
  delete from public.square_report where reporter_id = v_uid;
  update public.account set name = null where id = v_uid;
  -- nick 은 운영 DB 에만 있습니다 (골프 판에서 생긴 칸) — 있을 때만 비웁니다
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'account' and column_name = 'nick') then
    execute 'update public.account set nick = null where id = $1' using v_uid;
  end if;

  v_other := public.leave_other_footprint(v_uid);
  insert into public.account_leave (role, reason, login_kept) values (v_role, p_reason, v_other);
  return jsonb_build_object('ok', true, 'other', v_other);
end $$;
insert into schema_version(n,name) values(98,'0098_listing_feedback');
commit;
