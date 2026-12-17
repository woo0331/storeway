begin;
create table if not exists kokoway_private.providers (
 id uuid primary key default gen_random_uuid(), application_id uuid unique references kokoway_private.cases(id) on delete cascade,
 name text not null, category text not null check(category in ('internet','mobile','moving','home')),
 region text not null check(region in ('seoul','metro','other','unknown')),
 languages text[] not null check(cardinality(languages) between 1 and 3 and languages <@ array['en','ko','vi']),
 capacity int not null check(capacity between 1 and 50), fee_type text not null check(fee_type in ('fixed','rate')),
 fee_value int not null check(fee_value between 0 and 100000000 and (fee_type<>'rate' or fee_value<=10000)),
 enabled boolean not null default false, ready boolean not null default false, verified_until timestamptz not null,
 updated_at timestamptz not null default now()
);
create table if not exists kokoway_private.assignments (
 id uuid primary key default gen_random_uuid(), case_id uuid not null references kokoway_private.cases(id) on delete cascade,
 provider_id uuid references kokoway_private.providers(id) on delete set null, provider_name text not null,
 fee_type text not null, fee_value int not null,
 status text not null default 'assigned' check(status in ('assigned','accepted','declined','expired','reported','confirmed','disputed','verified','settled','cancelled')),
 consent text not null check(consent='match-v1'), amount bigint check(amount between 0 and 1000000000),
 commission bigint check(commission between 0 and 1000000000), created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(), deadline timestamptz not null default now()+interval '24 hours'
);
create unique index if not exists kw_active_match on kokoway_private.assignments(case_id) where status in ('assigned','accepted','reported','confirmed','disputed','verified','settled');
create index if not exists kw_partner_queue on kokoway_private.assignments(provider_id,status);
create table if not exists kokoway_private.relay (
 id uuid primary key default gen_random_uuid(), assignment_id uuid not null references kokoway_private.assignments(id) on delete cascade,
 sender text not null check(sender in ('customer','partner')), body text not null check(length(body) between 1 and 600), created_at timestamptz not null default now()
);
create table if not exists kokoway_private.settlements (
 assignment_id uuid primary key, amount bigint not null check(amount between 0 and 1000000000), commission bigint not null check(commission between 0 and amount),
 verified_at timestamptz not null default now(), collected_at timestamptz
);
create table if not exists kokoway_private.vaults (
 id uuid primary key default gen_random_uuid(), token_hash bytea not null unique, expires_at timestamptz not null default now()+interval '180 days'
);
create table if not exists kokoway_private.vault_cases (
 vault_id uuid not null references kokoway_private.vaults(id) on delete cascade, case_id uuid not null references kokoway_private.cases(id) on delete cascade,
 primary key(vault_id,case_id)
);
create table if not exists kokoway_private.automation_settings (id boolean primary key default true check(id), ai_enabled boolean not null default false);
insert into kokoway_private.automation_settings(id) values(true) on conflict do nothing;
alter table kokoway_private.providers enable row level security;
alter table kokoway_private.assignments enable row level security;
alter table kokoway_private.relay enable row level security;
alter table kokoway_private.settlements enable row level security;
alter table kokoway_private.vaults enable row level security;
alter table kokoway_private.vault_cases enable row level security;
alter table kokoway_private.automation_settings enable row level security;
create table if not exists kokoway_private.prospects (
 id text primary key, name text not null, category text not null, url text not null check(url like 'https://%'), status text not null default 'research' check(status in ('research','contacted','discussion','agreement','rejected')), updated_at timestamptz not null default now()
);
alter table kokoway_private.prospects enable row level security;
insert into kokoway_private.prospects(id,name,category,url) values
('kt','KT','internet','https://m.help.kt.com/serviceinfo/s_ServiceJoinGuideL4.do'),
('skb','SK브로드밴드','internet','https://www.bworld.co.kr/shop/product/prd/inet_list.do'),
('lgu','LG유플러스','internet','https://www.lguplus.com/internet/plan?subtab=all&tab=lIN'),
('woori','우리모바일','mobile','https://woorimobile.kr/'),
('chingu','친구모바일','mobile','https://chingumobile.com/en/about'),
('coway','코웨이','home','https://coway.com/product/water-purifier/all/all'),
('miso','미소','moving','https://miso.kr/'),
('zimssa','짐싸','moving','https://www.zimssa.com/guide?tab=extraPriceGuide')
on conflict(id) do nothing;
revoke all on all tables in schema kokoway_private from public,anon,authenticated;

create or replace function kokoway_private.automation(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare c kokoway_private.cases%rowtype; p kokoway_private.providers%rowtype; a kokoway_private.assignments%rowtype;
 v kokoway_private.vaults%rowtype; k text; h bytea; result jsonb; admin boolean; action text; n bigint; comm bigint; ls text[]; msg text;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>8000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('auto:'||p_ip,60,60);
 delete from kokoway_private.rate_limits where created_at<now()-interval '2 days';
 delete from kokoway_private.cases where expires_at<=now();
 delete from kokoway_private.vaults where expires_at<=now();
 update kokoway_private.assignments x set status='expired',updated_at=now() where x.status='assigned' and x.deadline<=now();
 update kokoway_private.assignments x set status='cancelled',updated_at=now() where x.status in ('assigned','accepted','reported','confirmed','disputed') and (x.provider_id is null or exists(select 1 from kokoway_private.cases q where q.id=x.case_id and q.status in ('closed','cancelled')));
 if p_op='guide_quota' then
   if not (select ai_enabled from kokoway_private.automation_settings where id) then return '{"enabled":false}'::jsonb; end if;
   perform kokoway_private.hit('guide:'||p_ip,86400,5);
   perform kokoway_private.hit('guide:global',86400,50);
   perform kokoway_private.hit('guide:month',2592000,500);
   return '{"enabled":true}'::jsonb;
 end if;
 if p_op like 'admin_auto_%' then
   select exists(select 1 from kokoway_private.admin_allowlist ka join public.account u on u.id=ka.user_id join auth.users au on au.id=u.id join auth.sessions se on se.user_id=au.id where u.id=auth.uid() and u.role::text='admin' and au.email_confirmed_at is not null and se.id::text=auth.jwt()->>'session_id') into admin;
   if not admin then raise exception 'forbidden' using errcode='42501'; end if;
   if p_op='admin_auto_dashboard' then
     return jsonb_build_object('providers',coalesce((select jsonb_agg(to_jsonb(q)) from (select v.*,c.status application_status,c.expires_at application_expiry from kokoway_private.providers v join kokoway_private.cases c on c.id=v.application_id order by v.updated_at desc limit 200) q),'[]'),
     'applications',coalesce((select jsonb_agg(to_jsonb(q)) from (select id,company,category,region,lang,expires_at from kokoway_private.cases where kind='partner' and status='approved' and category in ('internet','mobile','home','moving') order by updated_at desc limit 200) q),'[]'),
     'assignments',coalesce((select jsonb_agg(to_jsonb(q)) from (select x.*,c.category,c.region,c.lang from kokoway_private.assignments x join kokoway_private.cases c on c.id=x.case_id order by x.updated_at desc limit 200) q),'[]'),
     'counts',coalesce((select jsonb_object_agg(s,n) from (select status s,count(*) n from kokoway_private.assignments group by status) q),'{}'),
     'customers',(select count(*) from kokoway_private.cases where kind='customer'), 'waiting',(select count(*) from kokoway_private.cases c where c.kind='customer' and c.status not in ('cancelled','closed') and not exists(select 1 from kokoway_private.assignments x where x.case_id=c.id and x.status in ('assigned','accepted','reported','confirmed','disputed','verified','settled'))),
     'settlements',jsonb_build_object('verified',coalesce((select sum(commission) from kokoway_private.settlements),0),'collected',coalesce((select sum(commission) from kokoway_private.settlements where collected_at is not null),0),'count',(select count(*) from kokoway_private.settlements),'records',coalesce((select jsonb_agg(to_jsonb(q)) from (select * from kokoway_private.settlements order by verified_at desc limit 200) q),'[]')),
     'prospects',coalesce((select jsonb_agg(to_jsonb(z) order by z.category,z.name) from kokoway_private.prospects z),'[]'), 'ai_enabled',(select ai_enabled from kokoway_private.automation_settings where id));
   elsif p_op='admin_auto_provider' then
     select * into c from kokoway_private.cases where id=(p_data->>'id')::uuid and kind='partner' and status='approved' and expires_at>now() and category in ('internet','mobile','home','moving') for update;
     if not found or p_data->>'verified' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
     select array_agg(distinct value) into ls from jsonb_array_elements_text(p_data->'languages');
     if ls is null or not ls <@ array['en','ko','vi'] then raise exception 'invalid_input' using errcode='22023'; end if;
     insert into kokoway_private.providers(application_id,name,category,region,languages,capacity,fee_type,fee_value,enabled,verified_until)
      values(c.id,c.company,c.category,c.region,ls,(p_data->>'capacity')::int,p_data->>'fee_type',(p_data->>'fee_value')::int,true,least(c.expires_at,now()+interval '30 days'))
     on conflict(application_id) do update set languages=excluded.languages,capacity=excluded.capacity,fee_type=excluded.fee_type,fee_value=excluded.fee_value,enabled=true,ready=false,verified_until=excluded.verified_until,updated_at=now();
   elsif p_op='admin_auto_prospect' then
     if p_data->>'status' not in ('research','contacted','discussion','agreement','rejected') then raise exception 'invalid_input' using errcode='22023'; end if;
     update kokoway_private.prospects set status=p_data->>'status',updated_at=now() where id=p_data->>'id';
     if not found then raise exception 'not_found' using errcode='P0002'; end if;
   elsif p_op='admin_auto_pause' then
     update kokoway_private.providers set enabled=false,ready=false,updated_at=now() where id=(p_data->>'id')::uuid;
   elsif p_op='admin_auto_ai' then
     if p_data->>'enabled'='true' and p_data->>'approved_budget' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
     update kokoway_private.automation_settings set ai_enabled=coalesce((p_data->>'enabled')::boolean,false) where id;
   elsif p_op='admin_auto_settlement' then
     select * into a from kokoway_private.assignments where id=(p_data->>'id')::uuid for update;
     action:=p_data->>'action';
     if action='verify' and a.status='confirmed' and p_data->>'verified'='true' then
       insert into kokoway_private.settlements(assignment_id,amount,commission) values(a.id,a.amount,a.commission) on conflict do nothing;
       update kokoway_private.assignments set status='verified',updated_at=now() where id=a.id;
     elsif action='collect' and p_data->>'verified'='true' then
       update kokoway_private.settlements set collected_at=coalesce(collected_at,now()) where assignment_id=(p_data->>'id')::uuid;
       if not found then raise exception 'not_found' using errcode='P0002'; end if;
       update kokoway_private.assignments set status='settled',updated_at=now() where id=a.id;
     elsif action='cancel' and a.status in ('assigned','accepted','reported','confirmed','disputed') then
       update kokoway_private.assignments set status='cancelled',updated_at=now() where id=a.id;
     else raise exception 'invalid_input' using errcode='22023'; end if;
   else raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.audit(actor,action) values(auth.uid(),p_op); return '{"ok":true}'::jsonb;
 end if;
 if p_op like 'vault_%' then
   k:=p_data->>'vault'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   h:=sha256(convert_to(k,'UTF8'));
   if p_op='vault_create' then
     if p_data->>'consent' is distinct from 'vault-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
     perform kokoway_private.hit('vault:'||p_ip,86400,5);
     insert into kokoway_private.vaults(token_hash) values(h) on conflict do nothing;
   end if;
   select * into v from kokoway_private.vaults where token_hash=h and expires_at>now() for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if p_op='vault_delete' then delete from kokoway_private.vaults where id=v.id; return '{"ok":true}'::jsonb; end if;
   if p_op='vault_claim' then
     k:=p_data->>'token'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
     select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now();
     if not found then raise exception 'not_found' using errcode='P0002'; end if;
     if (select count(*) from kokoway_private.vault_cases where vault_id=v.id)>=50 then raise exception 'invalid_input' using errcode='22023'; end if;
     insert into kokoway_private.vault_cases(vault_id,case_id) values(v.id,c.id) on conflict do nothing;
   end if;
   if p_op not in ('vault_create','vault_claim','vault_list') then raise exception 'invalid_input' using errcode='22023'; end if;
   return jsonb_build_object('expires_at',v.expires_at,'cases',coalesce((select jsonb_agg(to_jsonb(q)) from (select c.id,c.category,c.subject,c.status,c.updated_at,c.expires_at,(select x.status from kokoway_private.assignments x where x.case_id=c.id order by x.created_at desc limit 1) match_status from kokoway_private.vault_cases vc join kokoway_private.cases c on c.id=vc.case_id where vc.vault_id=v.id order by c.updated_at desc limit 50) q),'[]'));
 end if;
 if p_op like 'partner_auto_%' then
   k:=p_data->>'token'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='partner' and status='approved' and expires_at>now();
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   select * into p from kokoway_private.providers where application_id=c.id;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if p_op='partner_auto_ready' then
     if not p.enabled or p.verified_until<=now() or p_data->>'consent' is distinct from 'ready-v1' then raise exception 'closed' using errcode='22023'; end if;
     update kokoway_private.providers set ready=true,updated_at=now() where id=p.id;
   elsif p_op='partner_auto_action' then
     select x.* into a from kokoway_private.assignments x join kokoway_private.cases q on q.id=x.case_id where x.id=(p_data->>'id')::uuid and x.provider_id=p.id and q.expires_at>now() and q.status not in ('closed','cancelled') for update of x;
     if not found then raise exception 'not_found' using errcode='P0002'; end if;
     action:=p_data->>'action';
     if action='accept' and a.status='assigned' and a.deadline>now() and p.enabled and p.ready and p.verified_until>now() then update kokoway_private.assignments set status='accepted',updated_at=now() where id=a.id;
     elsif action='decline' and a.status in ('assigned','accepted') then update kokoway_private.assignments set status='declined',updated_at=now() where id=a.id;
     elsif action='report' and a.status='accepted' and p_data->>'confirmed'='true' then
       n:=(p_data->>'amount')::bigint;
       if n is null or n<0 or n>1000000000 then raise exception 'invalid_input' using errcode='22023'; end if;
       comm:=case when a.fee_type='fixed' then least(n,a.fee_value) else n*a.fee_value/10000 end;
       update kokoway_private.assignments set status='reported',amount=n,commission=comm,updated_at=now() where id=a.id;
     elsif action='message' and a.status in ('accepted','reported','confirmed','disputed') then
       perform kokoway_private.hit('relay:p:'||p.id::text,3600,40);
       if (select count(*) from kokoway_private.relay where assignment_id=a.id)>=100 then raise exception 'message_limit' using errcode='22023'; end if;
       insert into kokoway_private.relay(assignment_id,sender,body) values(a.id,'partner',kokoway_private.clean(p_data->>'text',600));
     else raise exception 'closed' using errcode='22023'; end if;
   elsif p_op<>'partner_auto_dashboard' then raise exception 'invalid_input' using errcode='22023'; end if;
   return jsonb_build_object('provider',(select to_jsonb(z)-'application_id' from kokoway_private.providers z where z.id=p.id),
     'queue',coalesce((select jsonb_agg(to_jsonb(q)) from (select x.id,x.status,x.amount,x.commission,x.created_at,x.updated_at,x.deadline,c.category,c.lang,c.region,
     coalesce((select jsonb_agg(jsonb_build_object('sender',m.sender,'body',m.body,'created_at',m.created_at) order by m.created_at) from kokoway_private.relay m where m.assignment_id=x.id),'[]') messages
     from kokoway_private.assignments x join kokoway_private.cases c on c.id=x.case_id where x.provider_id=p.id and c.expires_at>now() and c.status not in ('closed','cancelled') and x.status not in ('cancelled','declined','expired') order by x.updated_at desc limit 100) q),'[]'));
 end if;
 if p_op not like 'match_%' then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_data ? 'vault' then
   k:=p_data->>'vault'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select q.* into c from kokoway_private.vaults v join kokoway_private.vault_cases vc on vc.vault_id=v.id join kokoway_private.cases q on q.id=vc.case_id where v.token_hash=sha256(convert_to(k,'UTF8')) and v.expires_at>now() and q.id=(p_data->>'case_id')::uuid and q.kind='customer' and q.expires_at>now() for update of q;
 else
   k:=p_data->>'token'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now() for update;
 end if;
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 select * into a from kokoway_private.assignments where case_id=c.id order by created_at desc limit 1;
 if p_op='match_accept' then
   if c.status in ('closed','cancelled') or p_data->>'consent' is distinct from 'match-v1' or a.status in ('assigned','accepted','reported','confirmed','disputed','verified','settled') then raise exception 'closed' using errcode='22023'; end if;
   select v.* into p from kokoway_private.providers v join kokoway_private.cases q on q.id=v.application_id where v.id=(p_data->>'provider_id')::uuid and v.enabled and v.ready and v.verified_until>now() and q.status='approved' and q.expires_at>now() and v.category=c.category and (v.region=c.region or v.region='unknown') and c.lang=any(v.languages) for update of v;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if (select count(*) from kokoway_private.assignments where provider_id=p.id and status in ('assigned','accepted','reported','confirmed','disputed'))>=p.capacity then raise exception 'closed' using errcode='22023'; end if;
   insert into kokoway_private.assignments(case_id,provider_id,provider_name,fee_type,fee_value,consent) values(c.id,p.id,p.name,p.fee_type,p.fee_value,'match-v1') returning * into a;
 elsif p_op='match_action' then
   select * into a from kokoway_private.assignments where id=(p_data->>'id')::uuid and case_id=c.id for update;
   if not found or c.status in ('closed','cancelled') then raise exception 'not_found' using errcode='P0002'; end if;
   action:=p_data->>'action';
   if action='confirm' and a.status='reported' then update kokoway_private.assignments set status='confirmed',updated_at=now() where id=a.id;
   elsif action='dispute' and a.status in ('accepted','reported','confirmed') then update kokoway_private.assignments set status='disputed',updated_at=now() where id=a.id;
   elsif action='cancel' and a.status in ('assigned','accepted','reported','disputed') then update kokoway_private.assignments set status='cancelled',updated_at=now() where id=a.id;
   elsif action='message' and a.status in ('accepted','reported','confirmed','disputed') then
     perform kokoway_private.hit('relay:c:'||c.id::text,3600,15);
     if (select count(*) from kokoway_private.relay where assignment_id=a.id)>=100 then raise exception 'message_limit' using errcode='22023'; end if;
     insert into kokoway_private.relay(assignment_id,sender,body) values(a.id,'customer',kokoway_private.clean(p_data->>'text',600));
   else raise exception 'closed' using errcode='22023'; end if;
 elsif p_op<>'match_view' then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into a from kokoway_private.assignments where case_id=c.id order by created_at desc limit 1;
 result:=jsonb_build_object('case',jsonb_build_object('id',c.id,'category',c.category,'region',c.region,'lang',c.lang,'status',c.status),
 'assignment',case when a.id is null then null else (to_jsonb(a)-'fee_type'-'fee_value'-'commission'-'provider_id')||jsonb_build_object('messages',coalesce((select jsonb_agg(jsonb_build_object('sender',m.sender,'body',m.body,'created_at',m.created_at) order by m.created_at) from kokoway_private.relay m where m.assignment_id=a.id),'[]')) end,
 'candidates',case when c.status in ('closed','cancelled') or a.status in ('assigned','accepted','reported','confirmed','disputed','verified','settled') then '[]'::jsonb else
 coalesce((select jsonb_agg(to_jsonb(z)) from (select v.id,v.name,v.category,v.region,v.languages from kokoway_private.providers v join kokoway_private.cases q on q.id=v.application_id where v.enabled and v.ready and v.verified_until>now() and q.status='approved' and q.expires_at>now() and v.category=c.category and (v.region=c.region or v.region='unknown') and c.lang=any(v.languages) and (select count(*) from kokoway_private.assignments x where x.provider_id=v.id and x.status in ('assigned','accepted','reported','confirmed','disputed'))<v.capacity order by (v.region=c.region) desc,(select count(*) from kokoway_private.assignments x where x.provider_id=v.id and x.created_at>now()-interval '7 days'),v.updated_at,v.id limit 3) z),'[]') end);
 return result;
end $$;
revoke all on function kokoway_private.automation(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.automation(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_automation(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.automation(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_automation(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_automation(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
