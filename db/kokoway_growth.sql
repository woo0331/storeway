-- KokoWay growth: atomic settlement packages, verified terms, noncash referral credits.
-- Isolated to the existing KokoWay private namespace.
begin;
create table if not exists kokoway_private.offer_terms (
 offer_id uuid primary key references kokoway_private.offers(id) on delete cascade,
 monthly_krw bigint check(monthly_krw between 0 and 1000000000),
 setup_krw bigint check(setup_krw between 0 and 1000000000),
 contract_months int check(contract_months between 0 and 120),
 languages text[] not null check(cardinality(languages) between 1 and 3 and languages <@ array['en','ko','vi']),
 conditions text not null check(length(conditions) between 1 and 600),
 verified_at timestamptz not null default now()
);
create table if not exists kokoway_private.bundle_cases (
 case_id uuid primary key references kokoway_private.cases(id) on delete cascade,
 vault_id uuid not null references kokoway_private.vaults(id) on delete cascade
);
create index if not exists kw_bundle_vault on kokoway_private.bundle_cases(vault_id);
create table if not exists kokoway_private.invite_codes (
 vault_id uuid primary key references kokoway_private.vaults(id) on delete cascade,
 code text unique not null check(code ~ '^[a-f0-9]{32}$'),
 created_at timestamptz not null default now()
);
create table if not exists kokoway_private.referral_credits (
 id uuid primary key default gen_random_uuid(),
 source_vault uuid not null references kokoway_private.vaults(id) on delete cascade,
 target_vault uuid not null unique references kokoway_private.vaults(id) on delete cascade,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 points int not null default 0 check((status='approved' and points=100) or (status<>'approved' and points=0)),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 qualifying_assignment uuid unique,
 check(source_vault<>target_vault)
);
create index if not exists kw_referral_source on kokoway_private.referral_credits(source_vault);
alter table kokoway_private.bundle_cases enable row level security;
alter table kokoway_private.offer_terms enable row level security;
alter table kokoway_private.invite_codes enable row level security;
alter table kokoway_private.referral_credits enable row level security;
revoke all on kokoway_private.bundle_cases,kokoway_private.offer_terms,kokoway_private.invite_codes,kokoway_private.referral_credits from public,anon,authenticated;
-- Preserve existing housing providers and allow the separate appliance-rental category.
alter table kokoway_private.providers drop constraint if exists providers_category_check;
alter table kokoway_private.providers add constraint providers_category_check check(category in ('internet','mobile','moving','home','rental'));
do $patch$
declare f text; old text:=$old$category in ('internet','mobile','home','moving')$old$;
begin
 f:=pg_get_functiondef('kokoway_private.automation(text,text,jsonb,text)'::regprocedure);
 if position(old in f)>0 then
  if (length(f)-length(replace(f,old,'')))/length(old)<>2 then raise exception 'automation_source_changed'; end if;
  execute replace(f,old,$new$category in ('internet','mobile','home','moving','rental')$new$);
 elsif position($new$category in ('internet','mobile','home','moving','rental')$new$ in f)=0 then raise exception 'automation_source_changed'; end if;
end $patch$;
update kokoway_private.prospects set category='rental' where id='coway' and category='home';

create or replace function kokoway_private.growth(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare v kokoway_private.vaults%rowtype; r kokoway_private.referral_credits%rowtype; o kokoway_private.offers%rowtype;
 tok text; referral_code text; cat text; region text; lang text; stage text; item jsonb; saved_case jsonb; receipts jsonb:='[]';
 cid uuid; source_id uuid; qualified_id uuid; n int; existing_count int; locs text[]; memo text; approved boolean; terms jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>10000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('growth:'||p_ip,60,60);
 delete from kokoway_private.vaults where expires_at<=now();
 if p_op='catalog_compare' then
  cat:=p_data->>'category';
  if cat is not null and cat not in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits') then raise exception 'invalid_input' using errcode='22023'; end if;
  return coalesce((select jsonb_agg(to_jsonb(z)) from (
   select x.id,x.category,x.title,x.provider,x.region,x.description,x.verified_at,
   t.monthly_krw,t.setup_krw,t.contract_months,t.languages,t.conditions,t.verified_at terms_verified_at
   from kokoway_private.offers x join kokoway_private.cases c on c.id=x.partner_case
   left join kokoway_private.offer_terms t on t.offer_id=x.id and t.verified_at>now()-interval '30 days'
   where x.published and x.verified_at>now()-interval '30 days' and c.kind='partner' and c.status='approved' and c.expires_at>now()
   and (cat is null or x.category=cat) order by x.verified_at desc limit 100
  ) z),'[]');
 end if;
 if p_op like 'admin_growth_%' then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_growth_dashboard' then
   return jsonb_build_object('offers',coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.title,x.provider,x.category,x.region,x.verified_at,t.monthly_krw,t.setup_krw,t.contract_months,t.languages,t.conditions,t.verified_at terms_verified_at
    from kokoway_private.offers x join kokoway_private.cases c on c.id=x.partner_case left join kokoway_private.offer_terms t on t.offer_id=x.id where x.published and c.status='approved' and c.expires_at>now() and x.verified_at>now()-interval '30 days' order by x.verified_at desc limit 100) z),'[]'),
    'referrals',coalesce((select jsonb_agg(to_jsonb(z)) from (select q.id,q.status,q.points,q.created_at,q.reviewed_at,exists(select 1 from kokoway_private.bundle_cases vc join kokoway_private.assignments a on a.case_id=vc.case_id join kokoway_private.settlements s on s.assignment_id=a.id where vc.vault_id=q.target_vault and s.collected_at is not null and a.status='settled' and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id)) eligible from kokoway_private.referral_credits q order by q.created_at desc limit 200) z),'[]'),
    'bundled_cases',(select count(*) from kokoway_private.bundle_cases),
    'business_inquiries',(select count(*) from kokoway_private.cases where kind='partner' and category='general' and subject like 'KokoWay Business:%'));
  elsif p_op='admin_growth_offer' then
   if p_data->>'verified' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
   select x.* into o from kokoway_private.offers x join kokoway_private.cases c on c.id=x.partner_case where x.id=(p_data->>'id')::uuid and x.published and x.verified_at>now()-interval '30 days' and c.status='approved' and c.expires_at>now() for update of x;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   select array_agg(distinct value) into locs from jsonb_array_elements_text(p_data->'languages');
   if locs is null or not locs <@ array['en','ko','vi'] then raise exception 'invalid_input' using errcode='22023'; end if;
   memo:=kokoway_private.clean(p_data->>'conditions',600);
   insert into kokoway_private.offer_terms(offer_id,monthly_krw,setup_krw,contract_months,languages,conditions)
   values(o.id,(p_data->>'monthly_krw')::bigint,(p_data->>'setup_krw')::bigint,(p_data->>'contract_months')::int,locs,memo)
   on conflict(offer_id) do update set monthly_krw=excluded.monthly_krw,setup_krw=excluded.setup_krw,contract_months=excluded.contract_months,languages=excluded.languages,conditions=excluded.conditions,verified_at=now();
   insert into kokoway_private.audit(actor,action) values(auth.uid(),'growth_offer_terms');
   return '{"ok":true}';
  elsif p_op='admin_growth_referral' then
   select * into r from kokoway_private.referral_credits where id=(p_data->>'id')::uuid and status='pending' for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if p_data->>'action'='approve' and p_data->>'verified'='true' then
    select a.id into qualified_id from kokoway_private.bundle_cases vc join kokoway_private.assignments a on a.case_id=vc.case_id join kokoway_private.settlements s on s.assignment_id=a.id where vc.vault_id=r.target_vault and a.status='settled' and s.collected_at is not null and not exists(select 1 from kokoway_private.referral_credits u where u.qualifying_assignment=a.id) order by s.collected_at limit 1;
    if qualified_id is null then raise exception 'invalid_input' using errcode='22023'; end if;
    update kokoway_private.referral_credits set status='approved',points=100,reviewed_at=now(),qualifying_assignment=qualified_id where id=r.id;
   elsif p_data->>'action'='reject' then update kokoway_private.referral_credits set status='rejected',points=0,reviewed_at=now() where id=r.id;
   else raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.audit(actor,action) values(auth.uid(),'growth_referral_review');return '{"ok":true}';
  end if;
  raise exception 'invalid_input' using errcode='22023';
 end if;

 tok:=p_data->>'vault';
 if tok is null or tok !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='bundle' then
  if p_data->>'consent' is distinct from 'bundle-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
  if jsonb_typeof(p_data->'items') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023'; end if;
  n:=jsonb_array_length(p_data->'items');
  if n<1 or n>6 then raise exception 'invalid_input' using errcode='22023'; end if;
  if (select count(distinct x->>'category') from jsonb_array_elements(p_data->'items') x)<>n or (select count(distinct x->>'token') from jsonb_array_elements(p_data->'items') x)<>n then raise exception 'invalid_input' using errcode='22023'; end if;
  region:=p_data->>'region';lang:=p_data->>'lang';stage:=p_data->>'stage';
  if region is null or region not in ('seoul','metro','other','unknown') or lang is null or lang not in ('en','ko','vi') or stage is null or stage not in ('new','planning','settled') then raise exception 'invalid_input' using errcode='22023'; end if;
  memo:=kokoway_private.clean(p_data->>'detail',480);
  select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(tok,'UTF8')) and expires_at>now() for update;
  if not found then
   perform kokoway_private.automation(p_key,'vault_create',jsonb_build_object('vault',tok,'consent','vault-v1'),p_ip);
   select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(tok,'UTF8')) and expires_at>now() for update;
  end if;
  if v.id is null then raise exception 'not_found' using errcode='P0002'; end if;
  select count(*) into existing_count from kokoway_private.vault_cases where vault_id=v.id;
  referral_code:=nullif(p_data->>'referral','');
  if referral_code is not null then
   if p_data->>'referral_consent' is distinct from 'true' or referral_code !~ '^[a-f0-9]{32}$' then raise exception 'invalid_input' using errcode='22023'; end if;
   select i.vault_id into source_id from kokoway_private.invite_codes i join kokoway_private.vaults s on s.id=i.vault_id where i.code=referral_code and s.expires_at>now();
   if source_id is null or source_id=v.id then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into r from kokoway_private.referral_credits where target_vault=v.id;
   if not found then
    if existing_count<>0 then raise exception 'invalid_input' using errcode='22023'; end if;
    insert into kokoway_private.referral_credits(source_vault,target_vault) values(source_id,v.id);
   elsif r.source_vault<>source_id then raise exception 'invalid_input' using errcode='22023'; end if;
  end if;
  for item in select value from jsonb_array_elements(p_data->'items') loop
   cat:=item->>'category'; if cat is null or cat not in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits') then raise exception 'invalid_input' using errcode='22023'; end if;
   saved_case:=kokoway_private.dispatch(p_key,'submit',jsonb_build_object('token',item->>'token','kind','customer','category',cat,'region',region,'lang',lang,'subject','Welcome Pack: '||cat,'detail','Stage: '||stage||case when memo<>'' then E'\n'||memo else '' end,'company','','consent','2026-12-18-v1'),p_ip);
   cid:=(saved_case->>'id')::uuid;
   if not exists(select 1 from kokoway_private.cases c where c.id=cid and c.kind='customer' and c.category=cat and c.subject='Welcome Pack: '||cat and c.expires_at>now()) then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.bundle_cases(case_id,vault_id) values(cid,v.id) on conflict(case_id) do nothing;
   if not exists(select 1 from kokoway_private.bundle_cases where case_id=cid and vault_id=v.id) then raise exception 'invalid_input' using errcode='22023'; end if;
   if not exists(select 1 from kokoway_private.vault_cases where vault_id=v.id and case_id=cid) then
    if (select count(*) from kokoway_private.vault_cases where vault_id=v.id)>=50 then raise exception 'invalid_input' using errcode='22023'; end if;
    insert into kokoway_private.vault_cases(vault_id,case_id) values(v.id,cid) on conflict do nothing;
   end if;
   receipts:=receipts||jsonb_build_array(saved_case||jsonb_build_object('category',cat));
  end loop;
  return jsonb_build_object('cases',receipts,'vault_expires_at',v.expires_at);
 end if;
 select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(tok,'UTF8')) and expires_at>now();
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='invite_create' then
  if p_data->>'consent' is distinct from 'invite-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
  insert into kokoway_private.invite_codes(vault_id,code) values(v.id,replace(gen_random_uuid()::text,'-','')) on conflict(vault_id) do nothing;
 elsif p_op<>'invite_get' then raise exception 'invalid_input' using errcode='22023'; end if;
 return jsonb_build_object('code',(select i.code from kokoway_private.invite_codes i where i.vault_id=v.id),'expires_at',v.expires_at,
 'pending',(select count(*) from kokoway_private.referral_credits where source_vault=v.id and status='pending'),
 'approved',(select count(*) from kokoway_private.referral_credits where source_vault=v.id and status='approved'),
 'points',coalesce((select sum(points) from kokoway_private.referral_credits where source_vault=v.id and status='approved'),0));
end $$;
revoke all on function kokoway_private.growth(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.growth(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_growth(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language sql security invoker set search_path='' as $$ select kokoway_private.growth(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_growth(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_growth(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
