-- Daily life: moderated neighbourhood discussion, verified inventory discovery and
-- explicitly opt-in, revocable device-level retention counts. No login changes.
begin;
create table if not exists kokoway_private.daily_posts(
 id uuid primary key default gen_random_uuid(), owner_hash bytea not null unique,
 parent_id uuid references kokoway_private.daily_posts(id) on delete cascade,
 topic text not null check(topic in ('question','used','food','events','language','jobs','tips')),
 region text not null check(region in ('all','seoul','metro','other')),
 lang text not null check(lang in ('ko','en','vi','zh-CN','zh-TW','th','id','other')),
 title text not null check(length(title) between 2 and 100), body text not null check(length(body) between 3 and 800),
 state text not null default 'pending' check(state in ('pending','approved','rejected','held')),
 revision integer not null default 1 check(revision>0),
 created_at timestamptz not null default now(), reviewed_at timestamptz,
 expires_at timestamptz not null default now()+interval '60 days'
);
create index if not exists daily_posts_public on kokoway_private.daily_posts(state,region,created_at desc);
create index if not exists daily_posts_parent on kokoway_private.daily_posts(parent_id);
create table if not exists kokoway_private.daily_reports(
 post_id uuid not null references kokoway_private.daily_posts(id) on delete cascade,
 reporter_hash bytea not null, reason text not null check(reason in ('spam','danger','privacy','abuse','other')),
 created_at timestamptz not null default now(), primary key(post_id,reporter_hash)
);
create table if not exists kokoway_private.daily_devices(
 device_hash bytea primary key, first_day date not null, last_day date not null
);
create table if not exists kokoway_private.daily_device_days(
 device_hash bytea not null references kokoway_private.daily_devices(device_hash) on delete cascade,
 day date not null, primary key(device_hash,day)
);
create table if not exists kokoway_private.daily_health(
 id boolean primary key default true check(id), last_run_at timestamptz not null,
 metrics jsonb not null default '{}'
);
alter table kokoway_private.daily_posts enable row level security;
alter table kokoway_private.daily_reports enable row level security;
alter table kokoway_private.daily_devices enable row level security;
alter table kokoway_private.daily_device_days enable row level security;
alter table kokoway_private.daily_health enable row level security;
revoke all on kokoway_private.daily_posts,kokoway_private.daily_reports,kokoway_private.daily_devices,kokoway_private.daily_device_days,kokoway_private.daily_health from public,anon,authenticated;

create or replace function kokoway_private.daily_copy(v text, n int) returns text language plpgsql immutable security invoker set search_path='' as $$
declare s text;
begin
 s:=kokoway_private.clean(v,n);
 -- Automated screening only; all public submissions still need a human reviewer.
 if s ~* '(https?://|www[.]|[[:alnum:]][.](com|net|org|kr|io|me)\M|kakaotalk|telegram|whatsapp|카톡|오픈채팅|계좌번호|송금주소|[0-9]{8,}|[0-9]{3}[- ][0-9]{3,4}[- ][0-9]{3,4})' then
  raise exception 'personal_data' using errcode='22023';
 end if;
 return s;
end $$;
revoke all on function kokoway_private.daily_copy(text,int) from public,anon,authenticated;

create or replace function kokoway_private.daily_metrics() returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
 'pending',(select count(*) from kokoway_private.daily_posts p where p.state='pending' and p.expires_at>now()),
 'held',(select count(*) from kokoway_private.daily_posts p where p.state='held' and p.expires_at>now()),
 'public',(select count(*) from kokoway_private.daily_posts p where p.state='approved' and p.expires_at>now() and (p.parent_id is null or exists(select 1 from kokoway_private.daily_posts parent where parent.id=p.parent_id and parent.state='approved' and parent.expires_at>now()))),
 'reports',(select count(distinct r.post_id) from kokoway_private.daily_reports r join kokoway_private.daily_posts p on p.id=r.post_id where p.state in ('approved','held') and p.expires_at>now()),
 'devices7',(select count(distinct device_hash) from kokoway_private.daily_device_days where day>=(now() at time zone 'Asia/Seoul')::date-6),
 'devices30',(select count(distinct device_hash) from kokoway_private.daily_device_days where day>=(now() at time zone 'Asia/Seoul')::date-29),
 'repeat7',(select count(*) from (select device_hash from kokoway_private.daily_device_days where day>=(now() at time zone 'Asia/Seoul')::date-6 group by device_hash having count(*)>=2) d),
 'repeat30',(select count(*) from (select device_hash from kokoway_private.daily_device_days where day>=(now() at time zone 'Asia/Seoul')::date-29 group by device_hash having count(*)>=2) d)
 )
$$;
revoke all on function kokoway_private.daily_metrics() from public,anon,authenticated;
create or replace function kokoway_private.daily_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare p kokoway_private.daily_posts%rowtype; oid uuid; par uuid; r text; t text; l text; headline text; content text; k text; action text; h bytea; rev int; day_now date:=(now() at time zone 'Asia/Seoul')::date; result jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>10000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('daily:'||p_ip,60,60);
 if p_op='daily_maintenance' then
  delete from kokoway_private.daily_posts where expires_at<=now();
  delete from kokoway_private.daily_device_days where day<day_now-89;
  delete from kokoway_private.daily_devices where last_day<day_now-89;
  insert into kokoway_private.daily_health(id,last_run_at,metrics) values(true,now(),kokoway_private.daily_metrics()) on conflict(id) do update set last_run_at=excluded.last_run_at,metrics=excluded.metrics;
  return '{"ok":true}';
 end if;
 if p_op='daily_translation_source' then
  l:=p_data->>'source';t:=p_data->>'target';
  if l is null or t is null or l=t or l not in ('ko','en','vi','zh-CN','zh-TW','th','id') or t not in ('ko','en','vi','zh-CN','zh-TW','th','id') or p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  content:=kokoway_private.daily_copy(p_data->>'text',400);
  if length(content)<2 then raise exception 'invalid_input' using errcode='22023';end if;
  perform kokoway_private.hit('daily_translate:'||p_ip,86400,5);
  perform kokoway_private.hit('daily_translate:global',86400,100);
  perform kokoway_private.hit('daily_translate:monthly',2592000,2000);
  return jsonb_build_object('source',l,'target',t,'text',content);
 end if;
 if p_op='daily_receipt' then
  k:=p_data->>'token';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002';end if;
  select jsonb_build_object('status',c.status,'expires_at',c.expires_at,'updated_at',c.updated_at,'replies',(select count(*) from kokoway_private.messages m where m.case_id=c.id and m.author='admin')) into result
   from kokoway_private.cases c where c.token_hash=sha256(convert_to(k,'UTF8')) and c.kind='customer' and c.expires_at>now();
  if result is null then raise exception 'not_found' using errcode='P0002';end if;
  return result;
 end if;
 if p_op='daily_inventory' then
  r:=coalesce(p_data->>'region','all');
  if r not in ('all','seoul','metro','other') then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('items',coalesce((
    select jsonb_agg(z.item order by z.verified_at desc,z.id) from (
       select v.id,v.verified_at,kokoway_private.market_listing(v.id) item from (
        select o.id,o.verified_at,row_number() over(partition by o.category order by o.verified_at desc,o.id) rn
        from kokoway_private.offers o join kokoway_private.cases c on c.id=o.partner_case
        where o.published and o.verified_at>now()-interval '30 days' and c.kind='partner' and c.status='approved' and c.expires_at>now() and (r='all' or o.region=r)
       ) v where rn<=12 order by v.verified_at desc,v.id limit 228
    ) z where z.item is not null
  ),'[]'::jsonb),'checked_at',now());
 end if;
 if p_op='daily_threads' then
  r:=coalesce(p_data->>'region','all');t:=coalesce(p_data->>'topic','all');par:=nullif(p_data->>'parent','')::uuid;
  if r not in ('all','seoul','metro','other') or t not in ('all','question','used','food','events','language','jobs','tips') then raise exception 'invalid_input' using errcode='22023';end if;
  if par is not null and not exists(select 1 from kokoway_private.daily_posts where id=par and parent_id is null and state='approved' and expires_at>now()) then raise exception 'not_found' using errcode='P0002';end if;
  return jsonb_build_object('posts',coalesce((select jsonb_agg(to_jsonb(z)) from (
    select x.id,x.parent_id,x.title,x.body,x.topic,x.region,x.lang,x.created_at,
    (select count(*) from kokoway_private.daily_posts y where y.parent_id=x.id and y.state='approved' and y.expires_at>now()) replies
    from kokoway_private.daily_posts x where x.state='approved' and x.expires_at>now()
    and ((par is null and x.parent_id is null) or x.parent_id=par)
    and (r='all' or x.region in ('all',r)) and (t='all' or x.topic=t)
    order by x.created_at desc,x.id limit 50) z),'[]'::jsonb));
 end if;
 if p_op in ('daily_post','daily_my_post','daily_remove_post','daily_visit','daily_revoke') then
  k:=p_data->>'token';if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'invalid_input' using errcode='22023';end if;
  h:=sha256(convert_to(k,'UTF8'));
  if p_op='daily_revoke' then
   delete from kokoway_private.daily_devices where device_hash=h;return '{"ok":true}';
  elsif p_op='daily_visit' then
   if p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
   perform kokoway_private.hit('daily_visit:'||p_ip,86400,100);
   insert into kokoway_private.daily_devices(device_hash,first_day,last_day) values(h,day_now,day_now) on conflict(device_hash) do update set last_day=excluded.last_day;
   insert into kokoway_private.daily_device_days(device_hash,day) values(h,day_now) on conflict do nothing;
   return '{"ok":true}';
  end if;
  select * into p from kokoway_private.daily_posts where owner_hash=h and expires_at>now() for update;
  if p_op='daily_my_post' then
   if p.id is null then raise exception 'not_found' using errcode='P0002';end if;
   return jsonb_build_object('id',p.id,'title',p.title,'state',p.state,'revision',p.revision,'expires_at',p.expires_at);
  elsif p_op='daily_remove_post' then
   if p.id is not null then delete from kokoway_private.daily_posts where id=p.id;end if;return '{"ok":true}';
  end if;
  if p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  r:=p_data->>'region';t:=p_data->>'topic';l:=p_data->>'lang';par:=nullif(p_data->>'parent','')::uuid;
  headline:=kokoway_private.daily_copy(p_data->>'title',100);content:=kokoway_private.daily_copy(p_data->>'body',800);
  if r is null or r not in ('all','seoul','metro','other') or t is null or t not in ('question','used','food','events','language','jobs','tips') or l is null or l not in ('ko','en','vi','zh-CN','zh-TW','th','id','other') or length(headline)<2 or length(content)<3 then raise exception 'invalid_input' using errcode='22023';end if;
  if p.id is not null then
   if p.title<>headline or p.body<>content or p.parent_id is distinct from par or p.topic<>t or p.region<>r or p.lang<>l then raise exception 'conflict' using errcode='40001';end if;
   return jsonb_build_object('id',p.id,'state',p.state);
  end if;
  if par is not null and not exists(select 1 from kokoway_private.daily_posts x where x.id=par and x.parent_id is null and x.state='approved' and x.expires_at>now() and x.topic=t and x.region=r) then raise exception 'not_found' using errcode='P0002';end if;
  perform kokoway_private.hit('daily_post:'||p_ip,86400,5);
  perform kokoway_private.hit('daily_post:global',86400,150);
  insert into kokoway_private.daily_posts(owner_hash,parent_id,topic,region,lang,title,body) values(h,par,t,r,l,headline,content) returning id into oid;
  return jsonb_build_object('id',oid,'state','pending');
 end if;
 if p_op='daily_report' then
  oid:=(p_data->>'id')::uuid;t:=p_data->>'reason';
  if t is null or t not in ('spam','danger','privacy','abuse','other') then raise exception 'invalid_input' using errcode='22023';end if;
  select * into p from kokoway_private.daily_posts where id=oid and expires_at>now() and state in ('approved','held') for update;
  if p.id is null then raise exception 'not_found' using errcode='P0002';end if;
  perform kokoway_private.hit('daily_report:'||p_ip,86400,15);
  h:=sha256(convert_to('report:'||p_ip||':'||oid::text,'UTF8'));
  insert into kokoway_private.daily_reports(post_id,reporter_hash,reason) values(oid,h,t) on conflict do nothing;
  -- Three distinct network digests trigger temporary hold, not permanent deletion.
  if p.state='approved' and (select count(*) from kokoway_private.daily_reports where post_id=oid)>=3 then
   update kokoway_private.daily_posts set state='held',revision=revision+1 where id=oid;
  end if;
  return '{"ok":true}';
 end if;
 if p_op in ('admin_daily_dashboard','admin_daily_review') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_daily_review' then
   oid:=(p_data->>'id')::uuid;rev:=(p_data->>'revision')::int;action:=p_data->>'action';
   select * into p from kokoway_private.daily_posts where id=oid and expires_at>now() for update;
   if p.id is null then raise exception 'not_found' using errcode='P0002';end if;
   if p.revision is distinct from rev then raise exception 'conflict' using errcode='40001';end if;
   if action is null or action not in ('approve','reject','hold') or (action='approve' and p_data->>'verified' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023';end if;
   if action='approve' and p.parent_id is not null and not exists(select 1 from kokoway_private.daily_posts x where x.id=p.parent_id and x.state='approved' and x.expires_at>now()) then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.daily_posts set state=case action when 'approve' then 'approved' when 'reject' then 'rejected' else 'held' end,revision=revision+1,reviewed_at=now() where id=oid;
   if action='approve' then delete from kokoway_private.daily_reports where post_id=oid;end if;
   return '{"ok":true}';
  end if;
  return jsonb_build_object('checked_at',now(),'maintenance_at',(select last_run_at from kokoway_private.daily_health where id),
   'market_maintenance_at',(select last_run_at from kokoway_private.market_maintenance_state where id),
   'metrics',kokoway_private.daily_metrics(),
   'queue',coalesce((select jsonb_agg(to_jsonb(z)) from (
    select x.id,x.parent_id,x.title,x.body,x.region,x.topic,x.lang,x.state,x.revision,x.created_at,
    (select count(*) from kokoway_private.daily_reports a where a.post_id=x.id) reports
    from kokoway_private.daily_posts x where x.expires_at>now() and (x.state in ('pending','held') or (x.state='approved' and exists(select 1 from kokoway_private.daily_reports a where a.post_id=x.id)))
    order by case x.state when 'held' then 0 when 'approved' then 1 else 2 end,x.created_at limit 50) z),'[]'::jsonb));
 end if;
 raise exception 'invalid_input' using errcode='22023';
end $$;
revoke all on function kokoway_private.daily_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.daily_hub(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_daily_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.daily_hub(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_daily_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_daily_hub(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
