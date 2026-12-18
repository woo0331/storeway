-- Additive KokoWay acquisition operations; no contact data, messages or payments.
begin;
create table if not exists kokoway_private.prospect_followups(
 prospect_id text primary key references kokoway_private.prospects(id) on delete cascade,
 next_date date, updated_at timestamptz not null default now()
);
create table if not exists kokoway_private.business_followups(
 case_id uuid primary key references kokoway_private.cases(id) on delete cascade,
 stage text not null check(stage in ('new','discussion','proposal','agreement','closed')),
 next_date date, updated_at timestamptz not null default now()
);
create table if not exists kokoway_private.campaigns(
 id uuid primary key default gen_random_uuid(),
 name text not null check(length(name) between 1 and 80),
 channel text not null check(channel in ('organic','community','partner','social','offline','other')),
 region text not null check(region in ('seoul','metro','other','unknown')),
 lang text not null check(lang in ('en','ko','vi')),
 category text not null check(category in ('internet','mobile','rental','moving','home','jobs','visa','community','used','general')),
 active boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists kokoway_private.campaign_cases(
 case_id uuid primary key references kokoway_private.cases(id) on delete cascade,
 campaign_id uuid not null references kokoway_private.campaigns(id) on delete restrict,
 created_at timestamptz not null default now()
);
create index if not exists kw_campaign_cases_id on kokoway_private.campaign_cases(campaign_id);
alter table kokoway_private.prospect_followups enable row level security;
alter table kokoway_private.business_followups enable row level security;
alter table kokoway_private.campaigns enable row level security;
alter table kokoway_private.campaign_cases enable row level security;
revoke all on kokoway_private.prospect_followups,kokoway_private.business_followups,kokoway_private.campaigns,kokoway_private.campaign_cases from public,anon,authenticated;

create or replace function kokoway_private.sales(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare prop_id text; case_id_v uuid; camp_id uuid; stage_v text; name_v text; url_v text; cat_v text; date_v date; n int; receipt jsonb; item jsonb; tracked int:=0; current_day date:=(now() at time zone 'Asia/Seoul')::date;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>10000 then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_op='campaign_bundle' then
  -- Treat unavailable or disabled campaigns like a normal package, never block consultation.
  if p_data->>'campaign_consent'='true' and coalesce(p_data->>'campaign','') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
   select id into camp_id from kokoway_private.campaigns where id=(p_data->>'campaign')::uuid and active;
  end if;
  receipt:=kokoway_private.growth(p_key,'bundle',p_data-'campaign'-'campaign_consent',p_ip);
  if camp_id is not null then
   for item in select value from jsonb_array_elements(receipt->'cases') loop
    insert into kokoway_private.campaign_cases(case_id,campaign_id)
    select c.id,camp_id from kokoway_private.cases c where c.id=(item->>'id')::uuid and c.kind='customer' and c.created_at>=transaction_timestamp()
    on conflict(case_id) do nothing;
    get diagnostics n=row_count;tracked:=tracked+n;
   end loop;
  end if;
  return receipt||jsonb_build_object('campaign_recorded',tracked);
 end if;
 if not exists(select 1 from kokoway_private.admin_allowlist ka join public.account u on u.id=ka.user_id join auth.users au on au.id=u.id join auth.sessions se on se.user_id=au.id where u.id=auth.uid() and u.role::text='admin' and au.email_confirmed_at is not null and se.id::text=auth.jwt()->>'session_id') then raise exception 'forbidden' using errcode='42501'; end if;
 perform kokoway_private.hit('sales:'||p_ip,60,60);
 if p_op='admin_sales_dashboard' then
  return jsonb_build_object(
   'today',current_day,
   'prospects',coalesce((select jsonb_agg(to_jsonb(z)) from (select p.id,p.name,p.category,p.url,p.status,p.updated_at,f.next_date from kokoway_private.prospects p left join kokoway_private.prospect_followups f on f.prospect_id=p.id order by (f.next_date<=current_day and p.status not in ('agreement','rejected')) desc nulls last,f.next_date asc nulls last,p.name limit 300) z),'[]'),
   'business',coalesce((select jsonb_agg(to_jsonb(z)) from (select c.id,c.company,c.region,c.subject,c.created_at,coalesce(f.stage,'new') stage,f.next_date from kokoway_private.cases c left join kokoway_private.business_followups f on f.case_id=c.id where c.kind='partner' and c.category='general' and c.subject like 'KokoWay Business:%' and c.expires_at>now() and c.status not in ('cancelled','deleted') order by f.next_date asc nulls last,c.created_at desc limit 200) z),'[]'),
   'campaigns',coalesce((select jsonb_agg(to_jsonb(z)) from (select p.id,p.name,p.channel,p.region,p.lang,p.category,p.active,p.created_at,
     (select count(*) from kokoway_private.campaign_cases cc join kokoway_private.cases c on c.id=cc.case_id where cc.campaign_id=p.id and c.expires_at>now()) retained_cases,
     (select count(distinct cc.case_id) from kokoway_private.campaign_cases cc join kokoway_private.cases c on c.id=cc.case_id join kokoway_private.assignments a on a.case_id=c.id join kokoway_private.settlements s on s.assignment_id=a.id where cc.campaign_id=p.id and c.expires_at>now() and a.status='settled' and s.collected_at is not null) paid_cases,
     coalesce((select sum(s.commission) from kokoway_private.campaign_cases cc join kokoway_private.cases c on c.id=cc.case_id join kokoway_private.assignments a on a.case_id=c.id join kokoway_private.settlements s on s.assignment_id=a.id where cc.campaign_id=p.id and c.expires_at>now() and a.status='settled' and s.collected_at is not null),0) collected_krw
    from kokoway_private.campaigns p order by created_at desc limit 100) z),'[]'));
 end if;
 if p_data->>'next_date' is not null and p_data->>'next_date'<>'' then
  if p_data->>'next_date' !~ '^20[2-9][0-9]-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  date_v:=(p_data->>'next_date')::date;
 end if;
 if p_op='admin_sales_prospect_add' then
  name_v:=kokoway_private.clean(p_data->>'name',80); url_v:=p_data->>'url'; cat_v:=p_data->>'category';
  if p_data->>'verified' is distinct from 'true' or name_v is null or length(name_v)<2 or url_v is null or length(url_v)>400 or url_v !~ '^https://[a-zA-Z0-9.-]+(/[^[:space:]]*)?$' or cat_v is null or cat_v not in ('internet','mobile','rental','moving','home','jobs','community','used','general') then raise exception 'invalid_input' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('kokoway_prospect_add'));
  if exists(select 1 from kokoway_private.prospects where lower(name)=lower(name_v) and category=cat_v) then raise exception 'closed' using errcode='22023'; end if;
  if (select count(*) from kokoway_private.prospects)>=300 then raise exception 'invalid_input' using errcode='22023'; end if;
  prop_id:=gen_random_uuid()::text;
  insert into kokoway_private.prospects(id,name,category,url) values(prop_id,name_v,cat_v,url_v);
  if date_v is not null then insert into kokoway_private.prospect_followups(prospect_id,next_date) values(prop_id,date_v); end if;
 elsif p_op='admin_sales_prospect_update' then
  prop_id:=p_data->>'id';stage_v:=p_data->>'stage';
  if stage_v is null or stage_v not in ('research','contacted','discussion','agreement','rejected') or (stage_v='agreement' and p_data->>'verified' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023'; end if;
  update kokoway_private.prospects set status=stage_v,updated_at=now() where id=prop_id;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  insert into kokoway_private.prospect_followups(prospect_id,next_date) values(prop_id,date_v) on conflict(prospect_id) do update set next_date=excluded.next_date,updated_at=now();
 elsif p_op='admin_sales_business_update' then
  case_id_v:=(p_data->>'id')::uuid;stage_v:=p_data->>'stage';
  if stage_v is null or stage_v not in ('new','discussion','proposal','agreement','closed') or (stage_v='agreement' and p_data->>'verified' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023'; end if;
  if not exists(select 1 from kokoway_private.cases where id=case_id_v and kind='partner' and category='general' and subject like 'KokoWay Business:%' and expires_at>now() and status not in ('cancelled','deleted')) then raise exception 'not_found' using errcode='P0002'; end if;
  insert into kokoway_private.business_followups(case_id,stage,next_date) values(case_id_v,stage_v,date_v) on conflict(case_id) do update set stage=excluded.stage,next_date=excluded.next_date,updated_at=now();
 elsif p_op='admin_sales_campaign_create' then
  name_v:=kokoway_private.clean(p_data->>'name',80);
  if name_v is null or length(name_v)<2 or (select count(*) from kokoway_private.campaigns)>=100 then raise exception 'invalid_input' using errcode='22023'; end if;
  insert into kokoway_private.campaigns(name,channel,region,lang,category) values(name_v,p_data->>'channel',p_data->>'region',p_data->>'lang',p_data->>'category');
 elsif p_op='admin_sales_campaign_toggle' then
  if jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception 'invalid_input' using errcode='22023'; end if;
  update kokoway_private.campaigns set active=(p_data->>'active')::boolean where id=(p_data->>'id')::uuid;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
 else raise exception 'invalid_input' using errcode='22023'; end if;
 insert into kokoway_private.audit(actor,action) values(auth.uid(),p_op);
 return '{"ok":true}';
end $$;
revoke all on function kokoway_private.sales(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.sales(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_sales(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.sales(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_sales(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_sales(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
