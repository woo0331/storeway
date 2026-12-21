-- Private acquisition desk; no outbound messages, partner approval, or billing side effects.
begin;
create table if not exists kokoway_private.lead_research(
 prospect_id text primary key references kokoway_private.prospects(id) on delete cascade,
 source_category text not null check(source_category in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','travel','daily','finance')),
 priority smallint not null check(priority between 1 and 3),
 researched_on date not null,
 source_url text not null check(source_url ~ '^https://[a-zA-Z0-9.-]+(/[^[:space:]]*)?$' and length(source_url)<=400),
 additional_url text check(additional_url ~ '^https://[a-zA-Z0-9.-]+(/[^[:space:]]*)?$' and length(additional_url)<=400),
 phone text check(phone ~ '^(1[568][0-9]{2}|02|0[3-6][1-5])-[0-9]{3,4}(-[0-9]{4})?$' and length(phone)<=20),
 channel text not null check(length(channel)<=100),
 service text not null check(length(service)<=180),
 area text not null check(length(area)<=100)
);
create table if not exists kokoway_private.lead_reviews(
 prospect_id text primary key references kokoway_private.prospects(id) on delete cascade,
 checks text[] not null default '{}' check(checks <@ array['business','scope','language','fees','cancellation','privacy','qualification']::text[]),
 owner text not null default 'sales' check(owner in ('sales','ops')),
 fee_type text not null default 'none' check(fee_type in ('none','fixed','rate')),
 fee_value integer check(fee_value between 0 and 1000000000),
 settlement_days integer check(settlement_days between 1 and 180),
 check((fee_type='none' and fee_value is null) or (fee_type='fixed' and fee_value is not null) or (fee_type='rate' and fee_value between 0 and 10000))
);
create table if not exists kokoway_private.lead_application_links(
 prospect_id text primary key references kokoway_private.prospects(id) on delete cascade,
 case_id uuid not null unique references kokoway_private.cases(id) on delete cascade,
 confirmed_at timestamptz not null default now()
);
alter table kokoway_private.lead_research enable row level security;
alter table kokoway_private.lead_reviews enable row level security;
alter table kokoway_private.lead_application_links enable row level security;
revoke all on kokoway_private.lead_research,kokoway_private.lead_reviews,kokoway_private.lead_application_links from public,anon,authenticated;

create or replace function kokoway_private.sales_desk(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 today date:=(now() at time zone 'Asia/Seoul')::date;
 lead kokoway_private.prospects%rowtype;
 ck text[]; owner_v text; fee_t text; fee_v int; days_v int; stage_v text; due_v date; case_v uuid; linked uuid; app jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if not exists(select 1 from kokoway_private.admin_allowlist ka join public.account u on u.id=ka.user_id join auth.users au on au.id=u.id join auth.sessions se on se.user_id=au.id where u.id=auth.uid() and u.role::text='admin' and au.email_confirmed_at is not null and se.id::text=auth.jwt()->>'session_id') then raise exception 'forbidden' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>3000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('sales-desk:'||p_ip,60,60);
 if p_op='admin_lead_desk' then
  return jsonb_build_object('today',today,'rows',coalesce((select jsonb_agg(to_jsonb(z)) from (
   select p.id,p.name,p.status,p.updated_at,p.category,coalesce(r.source_category,p.category) source_category,coalesce(r.priority,3) priority,r.researched_on,coalesce(r.source_url,p.url) source_url,r.additional_url,r.phone,r.channel,r.service,r.area,f.next_date,coalesce(v.checks,'{}') checks,coalesce(v.owner,'sales') owner,coalesce(v.fee_type,'none') fee_type,v.fee_value,v.settlement_days,
   case when c.id is not null then jsonb_build_object('id',c.id,'company',c.company,'status',c.status,'category',c.category) else null end application
   from kokoway_private.prospects p left join kokoway_private.lead_research r on r.prospect_id=p.id left join kokoway_private.prospect_followups f on f.prospect_id=p.id left join kokoway_private.lead_reviews v on v.prospect_id=p.id left join kokoway_private.lead_application_links l on l.prospect_id=p.id left join kokoway_private.cases c on c.id=l.case_id and c.kind='partner' and c.expires_at>now() and c.status not in ('cancelled','deleted','rejected') order by r.priority nulls last,p.name limit 300
  ) z),'[]'::jsonb));
 end if;
 select * into lead from kokoway_private.prospects where id=p_data->>'id' for update;
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='admin_lead_application_find' then
  if coalesce(p_data->>'case_id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  case_v:=(p_data->>'case_id')::uuid;
  select jsonb_build_object('id',c.id,'company',c.company,'status',c.status,'category',c.category,'created_at',c.created_at) into app from kokoway_private.cases c where c.id=case_v and c.kind='partner' and c.expires_at>now() and c.status not in ('cancelled','deleted','rejected') and c.category in (lead.category,'general') and not exists(select 1 from kokoway_private.lead_application_links l where l.case_id=c.id and l.prospect_id<>lead.id);
  if app is null then raise exception 'not_found' using errcode='P0002'; end if;
  return app;
 end if;
 if p_op<>'admin_lead_save' then raise exception 'invalid_input' using errcode='22023'; end if;
 if coalesce(p_data->>'expected_updated_at','')='' or (p_data->>'expected_updated_at')::timestamptz is distinct from lead.updated_at then raise exception 'conflict' using errcode='40001'; end if;
 stage_v:=p_data->>'stage'; owner_v:=p_data->>'owner'; fee_t:=p_data->>'fee_type';
 if stage_v is null or stage_v not in ('research','contacted','discussion','agreement','rejected') or owner_v is null or owner_v not in ('sales','ops') or fee_t is null or fee_t not in ('none','fixed','rate') or jsonb_typeof(p_data->'checks') is distinct from 'array' or jsonb_array_length(p_data->'checks')>7 then raise exception 'invalid_input' using errcode='22023'; end if;
 select coalesce(array_agg(distinct value order by value),'{}') into ck from jsonb_array_elements_text(p_data->'checks');
 if not (ck <@ array['business','scope','language','fees','cancellation','privacy','qualification']::text[]) or array_position(ck,null) is not null then raise exception 'invalid_input' using errcode='22023'; end if;
 if coalesce(p_data->>'next_date','')<>'' then
  if p_data->>'next_date' !~ '^20[2-9][0-9]-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  due_v:=(p_data->>'next_date')::date;
 end if;
 if fee_t<>'none' then
  if coalesce(p_data->>'fee_value','') !~ '^[0-9]{1,10}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  if (p_data->>'fee_value')::bigint>1000000000 then raise exception 'invalid_input' using errcode='22023'; end if;
  fee_v:=(p_data->>'fee_value')::int;
  if fee_t='rate' and fee_v>10000 then raise exception 'invalid_input' using errcode='22023'; end if;
 elsif p_data->>'fee_value' is not null then raise exception 'invalid_input' using errcode='22023';
 end if;
 if p_data->>'settlement_days' is not null then
  if p_data->>'settlement_days' !~ '^[0-9]{1,3}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  days_v:=(p_data->>'settlement_days')::int;
  if days_v not between 1 and 180 then raise exception 'invalid_input' using errcode='22023'; end if;
 end if;
 if stage_v='agreement' and lead.status<>'agreement' and (cardinality(ck)<>7 or p_data->>'agreement_confirmed' is distinct from 'true' or fee_t='none' or days_v is null) then raise exception 'invalid_input' using errcode='22023'; end if;
 select case_id into linked from kokoway_private.lead_application_links where prospect_id=lead.id;
 if p_data->>'link_action'='link' then
  if p_data->>'link_confirmed' is distinct from 'true' or coalesce(p_data->>'case_id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  case_v:=(p_data->>'case_id')::uuid;
  if not exists(select 1 from kokoway_private.cases c where c.id=case_v and c.kind='partner' and c.expires_at>now() and c.status not in ('cancelled','deleted','rejected') and c.category in (lead.category,'general')) or exists(select 1 from kokoway_private.lead_application_links l where l.case_id=case_v and l.prospect_id<>lead.id) then raise exception 'not_found' using errcode='P0002'; end if;
  insert into kokoway_private.lead_application_links(prospect_id,case_id) values(lead.id,case_v) on conflict(prospect_id) do update set case_id=excluded.case_id,confirmed_at=now();
 elsif p_data->>'link_action'='unlink' then
  if p_data->>'link_confirmed' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
  delete from kokoway_private.lead_application_links where prospect_id=lead.id;
 elsif coalesce(p_data->>'link_action','keep')<>'keep' then raise exception 'invalid_input' using errcode='22023';
 end if;
 update kokoway_private.prospects set status=stage_v,updated_at=clock_timestamp() where id=lead.id;
 insert into kokoway_private.prospect_followups(prospect_id,next_date) values(lead.id,due_v) on conflict(prospect_id) do update set next_date=excluded.next_date,updated_at=now();
 insert into kokoway_private.lead_reviews(prospect_id,checks,owner,fee_type,fee_value,settlement_days) values(lead.id,ck,owner_v,fee_t,fee_v,days_v) on conflict(prospect_id) do update set checks=excluded.checks,owner=excluded.owner,fee_type=excluded.fee_type,fee_value=excluded.fee_value,settlement_days=excluded.settlement_days;
 insert into kokoway_private.audit(actor,action,case_id) values(auth.uid(),p_op,case_v);
 return '{"ok":true}'::jsonb;
end $$;
revoke all on function kokoway_private.sales_desk(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.sales_desk(text,text,jsonb,text) to authenticated;
create or replace function public.kokoway_sales_desk(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.sales_desk(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_sales_desk(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_sales_desk(text,text,jsonb,text) to authenticated;
notify pgrst,'reload schema';
commit;
