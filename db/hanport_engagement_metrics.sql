-- Anonymous, opt-in device engagement and manually verified outreach records.
-- Append-only schema change; existing authentication/partner/customer flows unchanged.
begin;
create table kokoway_private.hp_engagement_days(
 device_hash bytea not null, day date not null, route text not null, lang text not null,
 views integer not null default 0 check(views between 0 and 200),
 seconds integer not null default 0 check(seconds between 0 and 86400),
 quest_started boolean not null default false, quest_done boolean not null default false,
 primary key(device_hash,day,route,lang)
);
create index hp_engagement_day_lookup on kokoway_private.hp_engagement_days(day);
create table kokoway_private.hp_engagement_revoked(device_hash bytea primary key, day date not null);
create index hp_engagement_revoked_day on kokoway_private.hp_engagement_revoked(day);
create table kokoway_private.hp_outreach_partners(
 id uuid primary key default gen_random_uuid(), label text not null check(char_length(label) between 1 and 80),
 lang text not null, status text not null check(status in ('planned','verified','paused')),
 verified_on date, last_activity date, revision integer not null default 1, updated_at timestamptz not null default now(),
 check(status <> 'verified' or verified_on is not null)
);
create unique index hp_outreach_partner_label on kokoway_private.hp_outreach_partners(lower(label));
create table kokoway_private.hp_outreach_channels(
 id uuid primary key default gen_random_uuid(), label text not null check(char_length(label) between 1 and 100),
 platform text not null check(platform in ('social','messaging','community','offline','other')),
 lang text not null, status text not null check(status in ('planned','verified','paused')), verified_on date,
 partner_id uuid references kokoway_private.hp_outreach_partners(id), campaign_id uuid unique references kokoway_private.campaigns(id) on delete set null,
 revision integer not null default 1, updated_at timestamptz not null default now(),
 check(status <> 'verified' or verified_on is not null)
);
create unique index hp_outreach_channel_label on kokoway_private.hp_outreach_channels(lower(label),platform);
create index hp_outreach_channel_partner on kokoway_private.hp_outreach_channels(partner_id);
alter table kokoway_private.hp_engagement_days enable row level security;
alter table kokoway_private.hp_engagement_revoked enable row level security;
alter table kokoway_private.hp_outreach_partners enable row level security;
alter table kokoway_private.hp_outreach_channels enable row level security;
revoke all on kokoway_private.hp_engagement_days,kokoway_private.hp_engagement_revoked,kokoway_private.hp_outreach_partners,kokoway_private.hp_outreach_channels from public,anon,authenticated;

create or replace function kokoway_private.hp_engagement(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date := (now() at time zone 'Asia/Seoul')::date;
 m date := date_trunc('month',d::timestamp)::date;
 langs text[] := array['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
 h bytea; route_name text; l text; ev text; sec integer; ident uuid; rev integer; label_name text; s text; verified date; activity date; platform_name text; partner uuid; campaign uuid; changed integer;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_op='engagement_maintenance' then
  if p_data<>'{}'::jsonb then raise exception 'invalid_input' using errcode='22023'; end if;
  delete from kokoway_private.hp_engagement_days where day<d-89;
  delete from kokoway_private.hp_engagement_revoked where day<d-89;
  return jsonb_build_object('ok',true);
 elsif p_op in ('engagement_record','engagement_revoke') then
  perform kokoway_private.hit('engagement:'||p_ip,60,180);
  if coalesce(p_data->>'device','') !~ '^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  h:=sha256(convert_to(p_key||':hp-engagement:'||(p_data->>'device'),'UTF8'));
  perform pg_advisory_xact_lock(hashtextextended(encode(h,'hex'),0));
  if p_op='engagement_revoke' then
   if (select count(*) from jsonb_object_keys(p_data))<>1 then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.hp_engagement_revoked(device_hash,day) values(h,d) on conflict(device_hash) do update set day=excluded.day;
   delete from kokoway_private.hp_engagement_days where device_hash=h;
   return jsonb_build_object('ok',true);
  end if;
  if (select count(*) from jsonb_object_keys(p_data))<>6 or not(p_data ?& array['device','route','lang','event','seconds','consent']) or p_data->'consent' is distinct from 'true'::jsonb
    or not(coalesce(p_data->>'route','')=any(array['home','internet','mobile','rental','moving','housing','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel','daily','today','quest','club','compare','global','life-plan','business','catalog','advisor']))
    or not(coalesce(p_data->>'lang','')=any(langs))
    or coalesce(p_data->>'event','') not in ('view','active','quest_start','quest_done')
    or jsonb_typeof(p_data->'seconds') is distinct from 'number' or coalesce(p_data->>'seconds','') !~ '^(0|[1-9]|[12][0-9]|30)$'
  then raise exception 'invalid_input' using errcode='22023'; end if;
  route_name:=p_data->>'route'; l:=p_data->>'lang';ev:=p_data->>'event';sec:=(p_data->>'seconds')::integer;
  if (ev='active' and sec=0) or (ev<>'active' and sec<>0) or (ev in ('quest_start','quest_done') and route_name<>'quest') then raise exception 'invalid_input' using errcode='22023'; end if;
  if exists(select 1 from kokoway_private.hp_engagement_revoked where device_hash=h) then return jsonb_build_object('ok',true,'revoked',true); end if;
  insert into kokoway_private.hp_engagement_days as a(device_hash,day,route,lang,views,seconds,quest_started,quest_done)
    values(h,d,route_name,l,(ev='view')::integer,sec,ev in ('quest_start','quest_done'),ev='quest_done')
    on conflict(device_hash,day,route,lang) do update set views=least(200,a.views+excluded.views),seconds=least(86400,a.seconds+excluded.seconds),quest_started=a.quest_started or excluded.quest_started,quest_done=a.quest_done or excluded.quest_done;
  return jsonb_build_object('ok',true);
 end if;
 -- Existing administrator gate checks the actual JWT and administrator allowlist.
 perform kokoway_private.dispatch(p_key,'admin_me','{}'::jsonb,p_ip);
 if p_op='admin_engagement_summary' and p_data='{}'::jsonb then
  return (
   with recent as(select * from kokoway_private.hp_engagement_days where day between d-29 and d),
   device_days as(select device_hash,day,least(sum(seconds),86400) seconds,sum(views) views,bool_or(quest_started) started,bool_or(quest_done) completed from recent group by device_hash,day),
   devices as(select device_hash,count(*) days30,count(*) filter(where day>=d-6) days7,count(*) filter(where day=d) days1,sum(seconds) seconds,sum(views) views from device_days group by device_hash)
   select jsonb_build_object(
    'as_of',d,'device1',(select count(*) from devices where days1>0),'device7',(select count(*) from devices where days7>0),
    'device30',(select count(*) from devices),'repeat7',(select count(*) from devices where days7>=2),
    'repeat30',(select count(*) from devices where days30>=2),'views30',(select coalesce(sum(views),0) from devices),
    'seconds_per_device30',(select round(avg(seconds)) from devices),'quest_started30',(select count(*) from device_days where started),
    'quest_done30',(select count(*) from device_days where completed),
    'routes',(select coalesce(jsonb_agg(to_jsonb(z) order by z.devices desc,z.route),'[]'::jsonb) from (select route,count(distinct device_hash) devices,sum(views) views from recent group by route) z),
    'languages',(select coalesce(jsonb_agg(to_jsonb(z) order by z.devices desc,z.lang),'[]'::jsonb) from (select lang,count(distinct device_hash) devices,sum(views) views from recent group by lang) z)
   ));
 elsif p_op in ('admin_outreach_summary','admin_outreach_list') and p_data='{}'::jsonb then
  return jsonb_build_object('channels',(select count(*) from kokoway_private.hp_outreach_channels where status='verified'),
   'promoters',(select count(*) from kokoway_private.hp_outreach_partners where status='verified' and last_activity between d-29 and d))
   ||case when p_op='admin_outreach_list' then jsonb_build_object(
     'partners',(select coalesce(jsonb_agg(to_jsonb(z) order by z.label),'[]'::jsonb) from kokoway_private.hp_outreach_partners z),
     'channel_rows',(select coalesce(jsonb_agg(to_jsonb(z) order by z.label),'[]'::jsonb) from (
        select c.*, (select count(*) from kokoway_private.campaign_cases cc join kokoway_private.cases k on k.id=cc.case_id where cc.campaign_id=c.campaign_id and k.kind='customer' and k.created_at>=(m::timestamp at time zone 'Asia/Seoul') and k.created_at<((m+interval '1 month') at time zone 'Asia/Seoul') and k.expires_at>now()) as consultations,
        (select count(*) from kokoway_private.campaign_cases cc join kokoway_private.cases k on k.id=cc.case_id where cc.campaign_id=c.campaign_id and k.kind='customer' and k.created_at>=(m::timestamp at time zone 'Asia/Seoul') and k.created_at<((m+interval '1 month') at time zone 'Asia/Seoul') and k.expires_at>now() and exists(select 1 from kokoway_private.assignments a where a.case_id=k.id and a.status in ('accepted','reported','confirmed','verified','settled'))) as valid
        from kokoway_private.hp_outreach_channels c) z),
     'campaigns',(select coalesce(jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'active',c.active,'region',c.region,'lang',c.lang,'category',c.category) order by c.name),'[]'::jsonb) from kokoway_private.campaigns c)
    ) else '{}'::jsonb end;
 elsif p_op in ('admin_outreach_save_partner','admin_outreach_save_channel') then
  if not(p_data ?& array['id','revision','label','lang','status','verified_on']) or (select count(*) from jsonb_object_keys(p_data))<>(case when p_op='admin_outreach_save_partner' then 7 else 9 end)
   or jsonb_typeof(p_data->'revision') is distinct from 'number' or coalesce(p_data->>'revision','') !~ '^(0|[1-9][0-9]{0,8})$'
   or coalesce(p_data->>'status','') not in ('planned','verified','paused') or not(coalesce(p_data->>'lang','')=any(langs))
   or jsonb_typeof(p_data->'label') is distinct from 'string' or char_length(trim(p_data->>'label')) not between 1 and 80 or p_data->>'label' ~ '[[:cntrl:]]'
   or (p_data->>'id' is not null and p_data->>'id' !~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$')
   or (p_data->>'verified_on' is not null and p_data->>'verified_on' !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$')
  then raise exception 'invalid_input' using errcode='22023';end if;
  ident:=(p_data->>'id')::uuid;rev:=(p_data->>'revision')::integer;label_name:=trim(p_data->>'label');s:=p_data->>'status';l:=p_data->>'lang';verified:=(p_data->>'verified_on')::date;
  if (ident is null and rev<>0) or (ident is not null and rev=0) or verified>d or (s='verified' and verified is null) then raise exception 'invalid_input' using errcode='22023'; end if;
  if p_op='admin_outreach_save_partner' then
   if not(p_data?'last_activity') or (p_data->>'last_activity' is not null and p_data->>'last_activity' !~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$') then raise exception 'invalid_input' using errcode='22023';end if;
   activity:=(p_data->>'last_activity')::date;
   if activity>d or (activity is not null and verified is null) or activity<verified then raise exception 'invalid_input' using errcode='22023';end if;
   if ident is null then
    insert into kokoway_private.hp_outreach_partners(label,lang,status,verified_on,last_activity) values(label_name,l,s,verified,activity) returning id,revision into ident,changed;
   else update kokoway_private.hp_outreach_partners set label=label_name,lang=l,status=s,verified_on=verified,last_activity=activity,revision=revision+1,updated_at=now() where id=ident and revision=rev returning revision into changed;end if;
  else
   if not(p_data ?& array['platform','partner_id','campaign_id']) or coalesce(p_data->>'platform','') not in ('social','messaging','community','offline','other') then raise exception 'invalid_input' using errcode='22023'; end if;
   platform_name:=p_data->>'platform';partner:=(p_data->>'partner_id')::uuid;campaign:=(p_data->>'campaign_id')::uuid;
   if ident is null then insert into kokoway_private.hp_outreach_channels(label,platform,lang,status,verified_on,partner_id,campaign_id) values(label_name,platform_name,l,s,verified,partner,campaign) returning id,revision into ident,changed;
   else update kokoway_private.hp_outreach_channels set label=label_name,platform=platform_name,lang=l,status=s,verified_on=verified,partner_id=partner,campaign_id=campaign,revision=revision+1,updated_at=now() where id=ident and revision=rev returning revision into changed;end if;
  end if;
  if changed is null then raise exception 'conflict' using errcode='40001';end if;
  return jsonb_build_object('id',ident,'revision',changed);
 end if;
 raise exception 'invalid_input' using errcode='22023';
end;
$$;
revoke all on function kokoway_private.hp_engagement(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_engagement(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_engagement(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language sql security invoker set search_path='' as $$
 select kokoway_private.hp_engagement(p_key,p_op,p_data,p_ip)
$$;
revoke all on function public.hanport_engagement(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_engagement(text,text,jsonb,text) to anon,authenticated;
commit;
