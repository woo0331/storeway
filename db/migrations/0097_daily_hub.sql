begin;
set local lock_timeout = '3s';

-- All account backup access is server-side. Session identity is verified by the
-- API; no browser receives service credentials or a general-purpose read path.
create table if not exists public.daily_hub_backup (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 160000),
  version uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);
alter table public.daily_hub_backup enable row level security;
revoke all on public.daily_hub_backup from public, anon, authenticated;
grant select, insert, update, delete on public.daily_hub_backup to service_role;
create policy daily_backup_service on public.daily_hub_backup for all to service_role using (true) with check (true);

create or replace function public.store_daily_backup(
  p_who uuid, p_action text, p_state jsonb, p_expected uuid
) returns jsonb language plpgsql set search_path = '' as $$
declare
  v public.daily_hub_backup%rowtype;
begin
  if p_who is null then raise exception 'identity required'; end if;
  if p_action = 'get' then
    select * into v from public.daily_hub_backup where user_id = p_who;
    return jsonb_build_object('state',v.state,'version',v.version,'updatedAt',v.updated_at);
  elsif p_action = 'save' then
    if p_state is null or jsonb_typeof(p_state) <> 'object' or octet_length(p_state::text)>160000 then
      raise exception 'invalid backup';
    end if;
    if p_expected is null then
      insert into public.daily_hub_backup(user_id,state) values(p_who,p_state)
      on conflict (user_id) do nothing returning * into v;
    else
      update public.daily_hub_backup set state=p_state, version=gen_random_uuid(),updated_at=now()
        where user_id=p_who and version=p_expected returning * into v;
    end if;
    if not found then return jsonb_build_object('conflict',true); end if;
    return jsonb_build_object('version',v.version,'updatedAt',v.updated_at);
  elsif p_action = 'delete' then
    delete from public.daily_hub_backup where user_id=p_who and version=p_expected returning * into v;
    if not found then return jsonb_build_object('conflict',true); end if;
    return jsonb_build_object('deleted',true);
  end if;
  raise exception 'invalid action';
end $$;
revoke all on function public.store_daily_backup(uuid,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.store_daily_backup(uuid,text,jsonb,uuid) to service_role;

-- Separate official KAMIS snapshot with the source survey date per item.
create table if not exists public.kamis_feed (
  id integer primary key check (id=1),
  items jsonb not null check (jsonb_typeof(items)='array' and octet_length(items::text)<=300000),
  refreshed_at timestamptz not null
);
alter table public.kamis_feed enable row level security;
revoke all on public.kamis_feed from public,anon,authenticated;
grant select,insert,update on public.kamis_feed to service_role;
create policy kamis_feed_service on public.kamis_feed for all to service_role using (true) with check (true);
create or replace function public.store_kamis_feed(p_items jsonb,p_refreshed_at timestamptz)
returns void language sql set search_path = '' as $$
  insert into public.kamis_feed(id,items,refreshed_at) values(1,p_items,p_refreshed_at)
  on conflict(id) do update set items=excluded.items,refreshed_at=excluded.refreshed_at
  where kamis_feed.refreshed_at<excluded.refreshed_at;
$$;
revoke all on function public.store_kamis_feed(jsonb,timestamptz) from public,anon,authenticated;
grant execute on function public.store_kamis_feed(jsonb,timestamptz) to service_role;

-- Preserve shared-login account leave behavior: remove Storeway private backup
-- even when a Golf All-in-One footprint means auth.users must remain.
create or replace function public.leave_storeway_own() returns text[]
  language sql immutable set search_path = '' as $$
  select array['account','user_state','square_post','square_comment','square_vote','square_report','request','daily_hub_backup']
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


-- Blog-like owner diary keeps anonymous author identity and existing moderation.
alter table public.square_post drop constraint square_post_category_check,
  add constraint square_post_category_check check (category in
  ('today','question','review','diary','startup','operation','support','transfer','closure'));

-- Search is server-side and returns only the existing public projection;
-- hidden, deleted and future-dated polls are never returned.
create or replace function public.owner_square_search(payload jsonb default '{}')
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  staff boolean := coalesce(public.my_role()::text in ('staff','admin'),false);
  term text := nullif(btrim(payload->>'q'),'');
  area text := nullif(payload->>'region','');
  industry_arg text := nullif(payload->>'industry','');
  category_arg text := nullif(payload->>'category','');
  off integer := least(100000,greatest(0,coalesce((payload->>'offset')::integer,0)));
  today date := (now() at time zone 'Asia/Seoul')::date;
begin
  if (term is not null and char_length(term) not between 2 and 80)
      or coalesce(char_length(area),0)>30 or coalesce(char_length(industry_arg),0)>30
      or coalesce(char_length(category_arg),0)>30 then raise exception 'invalid search'; end if;
  return jsonb_build_object('admin',staff,'poll',null,'posts',coalesce((
    select jsonb_agg(public.square_public_post(p,viewer) order by p.created_at desc,p.id desc)
      from (select * from public.square_post s
      where not s.hidden and not s.deleted and (s.poll_date is null or s.poll_date<=today)
        and (category_arg is null or s.category=category_arg)
        and (area is null or s.region=area or s.region='전국')
        and (industry_arg is null or s.industry=industry_arg)
        and (term is null or strpos(lower(s.title || ' ' || s.body),lower(term))>0)
      order by s.created_at desc,s.id desc offset off limit 21) p
  ),'[]'::jsonb));
end $$;
revoke all on function public.owner_square_search(jsonb) from public;
grant execute on function public.owner_square_search(jsonb) to anon,authenticated;

notify pgrst, 'reload schema';
insert into schema_version (n, name) values (97, '0097_daily_hub');
commit;
