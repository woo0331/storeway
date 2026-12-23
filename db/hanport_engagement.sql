begin;
-- Engagement points are non-monetary participation records; no redemption or cash value.
create table if not exists kokoway_private.hp_pass_checkins(
 member_id uuid not null references kokoway_private.hp_members(id) on delete cascade,
 day date not null,
 created_at timestamptz not null default now(),
 primary key(member_id,day)
);
alter table kokoway_private.hp_pass_checkins enable row level security;
revoke all on kokoway_private.hp_pass_checkins from public,anon,authenticated;
create index if not exists hp_pass_checkins_day on kokoway_private.hp_pass_checkins(day);
create table if not exists kokoway_private.hp_talk_reads(
 member_id uuid not null references kokoway_private.hp_members(id) on delete cascade,
 post_id uuid not null, participant uuid not null, last_read_at timestamptz not null,
 primary key(member_id,post_id,participant),
 foreign key(post_id,participant) references kokoway_private.hp_actions(post_id,member_id) on delete cascade
);
alter table kokoway_private.hp_talk_reads enable row level security;
revoke all on kokoway_private.hp_talk_reads from public,anon,authenticated;
create index if not exists hp_talk_messages_thread_time on kokoway_private.hp_messages(post_id,participant,created_at desc);
create or replace function kokoway_private.hp_pass(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare member jsonb; mid uuid; today date:=(now() at time zone 'Asia/Seoul')::date; inserted int:=0; total bigint; streak int:=0; last_day date; logged date; own_day date; oid uuid; participant_id uuid; mark_time timestamptz;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>1000 then raise exception 'invalid_input' using errcode='22023';end if;
 if p_op='admin_pass' then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  return jsonb_build_object('today',today,'members',(select count(distinct member_id) from kokoway_private.hp_pass_checkins),'today_count',(select count(*) from kokoway_private.hp_pass_checkins where day=today),'week_count',(select count(distinct member_id) from kokoway_private.hp_pass_checkins where day>=today-6),'total_checkins',(select count(*) from kokoway_private.hp_pass_checkins),'redemption_enabled',false,'daily_points',10);
 end if;
 if p_op not in ('pass_get','pass_checkin','talk_inbox','talk_read') then raise exception 'invalid_input' using errcode='22023';end if;
 member:=kokoway_private.hp_life(p_key,'me',jsonb_build_object('session',p_data->>'session'),p_ip);
 mid:=(member->>'id')::uuid;
 if mid is null then raise exception 'unauthorized' using errcode='42501';end if;
 if p_op='talk_inbox' or p_op='talk_read' then
  if coalesce((member->>'restricted')::boolean,true) then raise exception 'forbidden' using errcode='42501';end if;
  if p_op='talk_inbox' then
   return jsonb_build_object('actions',coalesce((select jsonb_agg(to_jsonb(z)) from (
    select x.id post_id,a.member_id,a.status,x.title,x.kind,x.state,x.owner=mid host,
     coalesce((select max(mm.created_at) from kokoway_private.hp_messages mm where mm.post_id=x.id and mm.participant=a.member_id),a.created_at) last_at,
     (select count(*) from kokoway_private.hp_messages mm where mm.post_id=x.id and mm.participant=a.member_id and mm.sender<>mid and mm.created_at>coalesce(r.last_read_at,'-infinity'::timestamptz)) unread
    from kokoway_private.hp_actions a join kokoway_private.hp_posts x on x.id=a.post_id
    join kokoway_private.hp_members host on host.id=x.owner join kokoway_private.hp_members guest on guest.id=a.member_id
    left join kokoway_private.hp_talk_reads r on r.member_id=mid and r.post_id=x.id and r.participant=a.member_id
    where (a.member_id=mid or x.owner=mid) and a.status in ('approved','buyer_confirmed','completed') and x.state in ('approved','completed','closed')
     and not host.restricted and not guest.restricted
     and not exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=x.owner and b.blocked=a.member_id) or (b.member_id=a.member_id and b.blocked=x.owner))
    order by last_at desc,x.id,a.member_id limit 150
   ) z),'[]'::jsonb));
  end if;
  oid:=(p_data->>'id')::uuid;participant_id:=(p_data->>'participant')::uuid;
  select mm.created_at into mark_time from kokoway_private.hp_messages mm
   join kokoway_private.hp_actions a on a.post_id=mm.post_id and a.member_id=mm.participant
   join kokoway_private.hp_posts x on x.id=a.post_id
   join kokoway_private.hp_members host on host.id=x.owner join kokoway_private.hp_members guest on guest.id=a.member_id
   where mm.id=(p_data->>'message_id')::uuid and mm.post_id=oid and mm.participant=participant_id
    and (x.owner=mid or a.member_id=mid) and a.status in ('approved','buyer_confirmed','completed') and x.state in ('approved','completed','closed')
    and not host.restricted and not guest.restricted
    and not exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=x.owner and b.blocked=a.member_id) or (b.member_id=a.member_id and b.blocked=x.owner));
  if mark_time is null then raise exception 'not_found' using errcode='P0002';end if;
  insert into kokoway_private.hp_talk_reads(member_id,post_id,participant,last_read_at) values(mid,oid,participant_id,mark_time)
   on conflict(member_id,post_id,participant) do update set last_read_at=greatest(hp_talk_reads.last_read_at,excluded.last_read_at);
  return '{"ok":true}'::jsonb;
 end if;
 if p_op='pass_checkin' then
  if coalesce((member->>'restricted')::boolean,true) then raise exception 'forbidden' using errcode='42501';end if;
  insert into kokoway_private.hp_pass_checkins(member_id,day) values(mid,today) on conflict do nothing;
  get diagnostics inserted=row_count;
 end if;
 select count(*),max(day) into total,last_day from kokoway_private.hp_pass_checkins where member_id=mid;
 -- Consecutive days ending today or yesterday; bounded by existing unique dates.
 if last_day is not null and last_day>=today-1 then
  own_day:=last_day;
  for logged in select day from kokoway_private.hp_pass_checkins where member_id=mid order by day desc loop
   exit when logged<>own_day;streak:=streak+1;own_day:=own_day-1;
  end loop;
 end if;
 return jsonb_build_object('today',today,'points',total*10,'count',total,'streak',streak,'checked',last_day=today and last_day is not null,'awarded',inserted=1,
  'history',coalesce((select jsonb_agg(day order by day desc) from (select day from kokoway_private.hp_pass_checkins where member_id=mid order by day desc limit 30) h),'[]'::jsonb),
  'redemption_enabled',false,'restricted',coalesce((member->>'restricted')::boolean,true));
end$$;
revoke all on function kokoway_private.hp_pass(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_pass(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_pass(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.hp_pass(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.hanport_pass(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_pass(text,text,jsonb,text) to anon,authenticated;
commit;
