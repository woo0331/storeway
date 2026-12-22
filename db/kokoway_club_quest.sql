begin;
create table if not exists kokoway_private.club_events(
 id uuid primary key default gen_random_uuid(), owner_hash bytea not null unique,
 title text not null check(length(title) between 3 and 100), description text not null check(length(description) between 3 and 600),
 category text not null check(category in ('language','sports','food','travel','study','family','culture')),
 region text not null check(region in ('seoul','metro','other')), lang text not null check(lang in ('ko','en','vi','zh-CN','zh-TW','th','id','other')),
 venue text not null check(length(venue) between 3 and 100), starts_at timestamptz not null, capacity int not null check(capacity between 2 and 30),
 state text not null default 'pending' check(state in ('pending','approved','held','rejected','cancelled','ended')),
 revision int not null default 1, created_at timestamptz not null default now()
);
create index if not exists club_events_public on kokoway_private.club_events(state,region,starts_at);
create table if not exists kokoway_private.club_members(
 event_id uuid not null references kokoway_private.club_events(id) on delete cascade, key_hash bytea not null,
 state text not null check(state in ('joined','waitlisted')), joined_at timestamptz not null default now(),
 primary key(event_id,key_hash)
);
create table if not exists kokoway_private.club_reports(
 event_id uuid not null references kokoway_private.club_events(id) on delete cascade, reporter_hash bytea not null,
 reason text not null check(reason in ('spam','danger','privacy','abuse','other')), created_at timestamptz not null default now(), primary key(event_id,reporter_hash)
);
create table if not exists kokoway_private.club_reward_drafts(
 id uuid primary key default gen_random_uuid(), title text not null, sponsor text not null, cost_points int not null check(cost_points between 1 and 100000), planned_stock int not null check(planned_stock between 0 and 100000),
 terms text not null, state text not null default 'draft' check(state in ('draft','archived')), created_at timestamptz not null default now()
);
create table if not exists kokoway_private.club_health(id boolean primary key default true check(id), last_run_at timestamptz not null, ended int not null, expired int not null);
alter table kokoway_private.club_events enable row level security;
alter table kokoway_private.club_members enable row level security;
alter table kokoway_private.club_reports enable row level security;
alter table kokoway_private.club_reward_drafts enable row level security;
alter table kokoway_private.club_health enable row level security;
revoke all on kokoway_private.club_events,kokoway_private.club_members,kokoway_private.club_reports,kokoway_private.club_reward_drafts,kokoway_private.club_health from public,anon,authenticated;

create or replace function kokoway_private.club_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare e kokoway_private.club_events%rowtype; h bytea; k text; r text; c text; l text; t text; d text; v text; a text; oid uuid; st timestamptz; cap int; result jsonb; n int; m int;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>8000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('club:'||p_ip,60,60);
 if p_op='club_maintenance' then
  update kokoway_private.club_events set state='ended',revision=revision+1 where starts_at<=now() and state in ('approved','pending','held');get diagnostics n=row_count;
  delete from kokoway_private.club_events where starts_at<now()-interval '30 days';get diagnostics m=row_count;
  insert into kokoway_private.club_health(id,last_run_at,ended,expired) values(true,now(),n,m) on conflict(id) do update set last_run_at=excluded.last_run_at,ended=excluded.ended,expired=excluded.expired;
  return '{"ok":true}';
 end if;
 if p_op='club_list' then
  r:=coalesce(p_data->>'region','all');c:=coalesce(p_data->>'category','all');l:=coalesce(p_data->>'lang','all');
  if r not in ('all','seoul','metro','other') or c not in ('all','language','sports','food','travel','study','family','culture') or l not in ('all','ko','en','vi','zh-CN','zh-TW','th','id','other') then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('events',coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.title,x.description,x.category,x.region,x.lang,x.venue,x.starts_at,x.capacity,
    (select count(*) from kokoway_private.club_members b where b.event_id=x.id and b.state='joined') joined,
    (select count(*) from kokoway_private.club_members b where b.event_id=x.id and b.state='waitlisted') waiting
    from kokoway_private.club_events x where x.state='approved' and x.starts_at>now() and (r='all' or x.region=r) and (c='all' or x.category=c) and (l='all' or x.lang=l) order by x.starts_at,x.id limit 60) z),'[]'::jsonb));
 end if;
 if p_op in ('admin_club_dashboard','admin_club_review','admin_club_reward_save','admin_club_reward_archive') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_club_review' then
   oid:=(p_data->>'id')::uuid;a:=p_data->>'action';
   if a is null or a not in ('approve','reject','hold') or (a='approve' and p_data->>'verified' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023';end if;
   select * into e from kokoway_private.club_events where id=oid for update;
   if not found or e.starts_at<=now() or e.state in ('cancelled','ended') then raise exception 'not_found' using errcode='P0002';end if;
   if e.revision is distinct from (p_data->>'revision')::int then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.club_events set state=case a when 'approve' then 'approved' when 'reject' then 'rejected' else 'held' end,revision=revision+1 where id=oid;
   if a='approve' then delete from kokoway_private.club_reports where event_id=oid;end if;
   return '{"ok":true}';
  elsif p_op='admin_club_reward_save' then
   oid:=(p_data->>'id')::uuid;t:=kokoway_private.daily_copy(p_data->>'title',100);v:=kokoway_private.daily_copy(p_data->>'sponsor',100);d:=kokoway_private.daily_copy(p_data->>'terms',500);
   if oid is null or length(t)<3 or length(v)<2 or length(d)<3 or coalesce((p_data->>'points')::int,0) not between 1 and 100000 or coalesce((p_data->>'stock')::int,-1) not between 0 and 100000 then raise exception 'invalid_input' using errcode='22023';end if;
   insert into kokoway_private.club_reward_drafts(id,title,sponsor,cost_points,planned_stock,terms) values(oid,t,v,(p_data->>'points')::int,(p_data->>'stock')::int,d) on conflict(id) do nothing;return '{"ok":true,"state":"draft"}';
  elsif p_op='admin_club_reward_archive' then
   update kokoway_private.club_reward_drafts set state='archived' where id=(p_data->>'id')::uuid;return '{"ok":true}';
  end if;
  return jsonb_build_object('events',coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.title,x.description,x.category,x.region,x.lang,x.venue,x.starts_at,x.capacity,x.state,x.revision,(select count(*) from kokoway_private.club_reports b where b.event_id=x.id) reports,(select count(*) from kokoway_private.club_members b where b.event_id=x.id and b.state='joined') joined from kokoway_private.club_events x where x.starts_at>now() and x.state in ('pending','held','approved') order by case x.state when 'held' then 0 when 'pending' then 1 else 2 end,x.starts_at limit 80) z),'[]'::jsonb),
  'rewards',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from kokoway_private.club_reward_drafts where state='draft' order by created_at desc limit 80) z),'[]'::jsonb),
  'maintenance_at',(select last_run_at from kokoway_private.club_health where id),'reward_redemption_enabled',false);
 end if;
 if p_op='club_create' then
  k:=p_data->>'key';if k is null or k !~ '^[a-f0-9]{64}$' or p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  h:=sha256(convert_to(k,'UTF8'));t:=kokoway_private.daily_copy(p_data->>'title',100);d:=kokoway_private.daily_copy(p_data->>'description',600);v:=kokoway_private.daily_copy(p_data->>'venue',100);
  r:=p_data->>'region';c:=p_data->>'category';l:=p_data->>'lang';st:=(p_data->>'starts_at')::timestamptz;cap:=(p_data->>'capacity')::int;
  select * into e from kokoway_private.club_events where owner_hash=h;
  if found then
   if e.title is distinct from t or e.description is distinct from d or e.venue is distinct from v or e.starts_at is distinct from st or e.capacity is distinct from cap or e.region is distinct from r or e.category is distinct from c or e.lang is distinct from l then raise exception 'conflict' using errcode='40001';end if;
   return jsonb_build_object('id',e.id,'state',e.state);
  end if;
  if length(t)<3 or length(d)<3 or length(v)<3 or r is null or r not in ('seoul','metro','other') or c is null or c not in ('language','sports','food','travel','study','family','culture') or l is null or l not in ('ko','en','vi','zh-CN','zh-TW','th','id','other') or cap is null or cap not between 2 and 30 or st is null or st<now()+interval '2 hours' or st>now()+interval '60 days' then raise exception 'invalid_input' using errcode='22023';end if;
  perform kokoway_private.hit('club_create:'||p_ip,86400,3);
  insert into kokoway_private.club_events(owner_hash,title,description,category,region,lang,venue,starts_at,capacity) values(h,t,d,c,r,l,v,st,cap) on conflict(owner_hash) do nothing returning id into oid;
  if oid is null then raise exception 'conflict' using errcode='40001';end if;
  return jsonb_build_object('id',oid,'state','pending');
 end if;
 oid:=(p_data->>'id')::uuid;
 if oid is null then raise exception 'invalid_input' using errcode='22023';end if;
 select * into e from kokoway_private.club_events where id=oid for update;
 if not found then raise exception 'not_found' using errcode='P0002';end if;
 if p_op='club_report' then
  if e.state<>'approved' or e.starts_at<=now() or coalesce(p_data->>'reason','') not in ('spam','danger','privacy','abuse','other') then raise exception 'not_found' using errcode='P0002';end if;
  perform kokoway_private.hit('club_report:'||p_ip,86400,10);
  insert into kokoway_private.club_reports(event_id,reporter_hash,reason) values(oid,sha256(convert_to(p_ip,'UTF8')),p_data->>'reason') on conflict do nothing;
  if (select count(*) from kokoway_private.club_reports where event_id=oid)>=3 then update kokoway_private.club_events set state='held',revision=revision+1 where id=oid;end if;
  return '{"ok":true}';
 end if;
 k:=p_data->>'key';if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002';end if;h:=sha256(convert_to(k,'UTF8'));
 if p_op='club_repeat' then
  if e.owner_hash<>h or e.state not in ('approved','ended') then raise exception 'not_found' using errcode='P0002';end if;
  k:=p_data->>'new_key';if k is null or k !~ '^[a-f0-9]{64}$' or p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  h:=sha256(convert_to(k,'UTF8'));st:=e.starts_at+interval '7 days';select x.id into oid from kokoway_private.club_events x where x.owner_hash=h and x.title=e.title and x.starts_at=st;
  if found then return jsonb_build_object('id',oid,'title',e.title,'state','pending');end if;
  if st<now()+interval '2 hours' or st>now()+interval '60 days' then raise exception 'closed' using errcode='22023';end if;
  perform kokoway_private.hit('club_create:'||p_ip,86400,3);
  insert into kokoway_private.club_events(owner_hash,title,description,category,region,lang,venue,starts_at,capacity) values(h,e.title,e.description,e.category,e.region,e.lang,e.venue,st,e.capacity) returning id into oid;
  return jsonb_build_object('id',oid,'title',e.title,'state','pending');
 end if;
 if p_op='club_my' then
  if e.owner_hash=h then return jsonb_build_object('role','host','id',oid,'title',e.title,'state',case when e.starts_at<=now() then 'ended' else e.state end,'starts_at',e.starts_at,'joined',(select count(*) from kokoway_private.club_members where event_id=oid and state='joined'),'waiting',(select count(*) from kokoway_private.club_members where event_id=oid and state='waitlisted'));end if;
  select jsonb_build_object('role','member','id',oid,'title',e.title,'state',case when e.starts_at<=now() then 'ended' when e.state<>'approved' then e.state else b.state end,'starts_at',e.starts_at) into result from kokoway_private.club_members b where b.event_id=oid and b.key_hash=h;
  if result is null then raise exception 'not_found' using errcode='P0002';end if;return result;
 elsif p_op='club_cancel' then
  if e.owner_hash<>h then raise exception 'not_found' using errcode='P0002';end if;
  if e.starts_at>now() and e.state not in ('ended','cancelled') then update kokoway_private.club_events set state='cancelled',revision=revision+1 where id=oid;end if;return '{"ok":true}';
 elsif p_op='club_leave' then
  delete from kokoway_private.club_members where event_id=oid and key_hash=h and state='joined';
  get diagnostics n=row_count;
  delete from kokoway_private.club_members where event_id=oid and key_hash=h;
  if n=1 and e.state='approved' and e.starts_at>now() then update kokoway_private.club_members set state='joined' where event_id=oid and key_hash=(select b.key_hash from kokoway_private.club_members b where b.event_id=oid and b.state='waitlisted' order by b.joined_at,b.key_hash limit 1);end if;
  return '{"ok":true}';
 elsif p_op='club_join' then
  if e.state<>'approved' or e.starts_at<=now() or p_data->>'consent' is distinct from 'true' or e.owner_hash=h then raise exception 'closed' using errcode='22023';end if;
  select b.state into a from kokoway_private.club_members b where b.event_id=oid and b.key_hash=h;
  if found then return jsonb_build_object('state',a);end if;
  perform kokoway_private.hit('club_join:'||p_ip,86400,12);
  if (select count(*) from kokoway_private.club_members where event_id=oid)>=e.capacity+30 then raise exception 'closed' using errcode='22023';end if;
  a:=case when (select count(*) from kokoway_private.club_members where event_id=oid and state='joined')<e.capacity then 'joined' else 'waitlisted' end;
  insert into kokoway_private.club_members(event_id,key_hash,state) values(oid,h,a);return jsonb_build_object('state',a);
 end if;
 raise exception 'invalid_input' using errcode='22023';
end $$;
revoke all on function kokoway_private.club_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.club_hub(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_club_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.club_hub(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_club_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_club_hub(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
