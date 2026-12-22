-- HANPORT marketplace extension: public item/storefront projection, scoped analytics,
-- reviewed multilingual copy and profiles, and renewal/review lifecycle.
begin;
alter table kokoway_private.partner_proposals add column if not exists copy_lang text check(copy_lang in ('ko','en','vi'));
alter table kokoway_private.partner_proposals add column if not exists translations jsonb not null default '{}'::jsonb check(jsonb_typeof(translations)='object' and length(translations::text)<=12000);
alter table kokoway_private.offer_terms add column if not exists copy_lang text check(copy_lang in ('ko','en','vi'));
alter table kokoway_private.offer_terms add column if not exists translations jsonb not null default '{}'::jsonb check(jsonb_typeof(translations)='object' and length(translations::text)<=12000);
create table if not exists kokoway_private.market_profiles(
 partner_case uuid primary key references kokoway_private.cases(id) on delete cascade,
 draft jsonb not null default '{}' check(jsonb_typeof(draft)='object' and length(draft::text)<=3000),
 published jsonb not null default '{}' check(jsonb_typeof(published)='object' and length(published::text)<=3000),
 state text not null default 'pending' check(state in ('pending','approved','returned')),
 revision int not null default 1 check(revision>0),
 updated_at timestamptz not null default now(), verified_at timestamptz
);
create table if not exists kokoway_private.market_view_days(
 offer_id uuid not null references kokoway_private.offers(id) on delete cascade,
 day date not null, views int not null default 0 check(views>=0), primary key(offer_id,day)
);
create table if not exists kokoway_private.market_view_dedupe(
 offer_id uuid not null references kokoway_private.offers(id) on delete cascade, day date not null,
 digest bytea not null, primary key(offer_id,day,digest)
);
create table if not exists kokoway_private.market_inquiries(
 case_id uuid primary key references kokoway_private.cases(id) on delete cascade,
 offer_id uuid not null references kokoway_private.offers(id) on delete cascade,
 created_at timestamptz not null default now()
);
create index if not exists kw_market_inquiries_offer on kokoway_private.market_inquiries(offer_id,created_at);
create table if not exists kokoway_private.market_maintenance_state(id boolean primary key default true check(id),last_run_at timestamptz not null);
alter table kokoway_private.market_profiles enable row level security;
alter table kokoway_private.market_view_days enable row level security;
alter table kokoway_private.market_view_dedupe enable row level security;
alter table kokoway_private.market_inquiries enable row level security;
alter table kokoway_private.market_maintenance_state enable row level security;
revoke all on kokoway_private.market_profiles,kokoway_private.market_view_days,kokoway_private.market_view_dedupe,kokoway_private.market_inquiries,kokoway_private.market_maintenance_state from public,anon,authenticated;
create or replace function kokoway_private.market_copy(raw jsonb,source_lang text) returns jsonb
language plpgsql immutable security invoker set search_path='' as $$
declare k text; v jsonb; result jsonb:='{}'; t text; d text; c text;
begin
 if source_lang is not null and source_lang not in ('ko','en','vi') then raise exception 'invalid_input' using errcode='22023';end if;
 if raw is null then return '{}';end if;
 if jsonb_typeof(raw)<>'object' or length(raw::text)>12000 then raise exception 'invalid_input' using errcode='22023';end if;
 for k,v in select key,value from jsonb_each(raw) loop
  if k not in ('ko','en','vi') or source_lang is null or k=source_lang or jsonb_typeof(v) is distinct from 'object' or (v - array['title','description','conditions'])<>'{}'::jsonb or jsonb_typeof(v->'title') is distinct from 'string' or jsonb_typeof(v->'description') is distinct from 'string' or jsonb_typeof(v->'conditions') is distinct from 'string' then raise exception 'invalid_input' using errcode='22023';end if;
  t:=kokoway_private.clean(v->>'title',120);d:=kokoway_private.clean(v->>'description',1000);c:=kokoway_private.clean(v->>'conditions',600);
  if t='' or d='' or c='' then raise exception 'invalid_input' using errcode='22023';end if;
  result:=result||jsonb_build_object(k,jsonb_build_object('title',t,'description',d,'conditions',c));
 end loop;
 return result;
end $$;
revoke all on function kokoway_private.market_copy(jsonb,text) from public,anon,authenticated;
-- Strictly use explicitly reviewed terms/copy; do not expose raw partner/consumer records.
create or replace function kokoway_private.market_listing(oid uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select to_jsonb(z) from (
 select o.id,o.category,o.title,o.provider,o.region,o.description,o.verified_at,
  t.monthly_krw,t.setup_krw,t.contract_months,t.languages,t.conditions,t.specs,t.copy_lang,t.translations,t.verified_at terms_verified_at,
  least(o.verified_at+interval '30 days',c.expires_at) public_until
 from kokoway_private.offers o join kokoway_private.cases c on c.id=o.partner_case
 left join kokoway_private.offer_terms t on t.offer_id=o.id and t.verified_at>now()-interval '30 days'
 where o.id=oid and o.published and o.verified_at>now()-interval '30 days' and c.kind='partner' and c.status='approved' and c.expires_at>now()
 ) z
$$;
revoke all on function kokoway_private.market_listing(uuid) from public,anon,authenticated;

create or replace function kokoway_private.market_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare o kokoway_private.offers%rowtype; c kokoway_private.cases%rowtype; p kokoway_private.partner_proposals%rowtype; pf kokoway_private.market_profiles%rowtype;
 oid uuid; rid uuid; v jsonb; source text; profile_data jsonb; result jsonb; affected int; today date:=(now() at time zone 'Asia/Seoul')::date; k text; h bytea; desc_text text; hours text; rev int;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>10000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('market:'||p_ip,60,60);
 if p_op='market_maintenance' then
  -- Only non-personal analytics maintenance. Expired listings are already hidden by every public query.
  delete from kokoway_private.market_view_dedupe where day<today-1;
  delete from kokoway_private.market_view_days where day<today-90;
  insert into kokoway_private.market_maintenance_state(id,last_run_at) values(true,now()) on conflict(id) do update set last_run_at=excluded.last_run_at;
  return '{"ok":true}';
 end if;
 if p_op in ('market_detail','market_store','market_view') then
  oid:=(p_data->>'id')::uuid; v:=kokoway_private.market_listing(oid);
  if v is null then raise exception 'not_found' using errcode='P0002';end if;
  select * into o from kokoway_private.offers where id=oid;
  if p_op='market_view' then
   -- Daily network-level deduplication: no raw IP or persistent browser identifier.
   h:=sha256(convert_to(p_ip||':'||today::text||':'||oid::text,'UTF8'));
   insert into kokoway_private.market_view_dedupe(offer_id,day,digest) values(oid,today,h) on conflict do nothing;
   get diagnostics affected=row_count;
   if affected=1 then insert into kokoway_private.market_view_days(offer_id,day,views) values(oid,today,1) on conflict(offer_id,day) do update set views=kokoway_private.market_view_days.views+1;end if;
   return '{"ok":true}';
  end if;
  select coalesce(published,'{}') into profile_data from kokoway_private.market_profiles where partner_case=o.partner_case and verified_at>now()-interval '90 days';
  return jsonb_build_object('item',v,'profile',coalesce(profile_data,'{}'),'items',coalesce((select jsonb_agg(z.item) from (select kokoway_private.market_listing(x.id) item from kokoway_private.offers x where x.partner_case=o.partner_case and x.published and x.verified_at>now()-interval '30 days' order by x.verified_at desc,x.id limit 50) z where z.item is not null),'[]'));
 end if;
 if p_op='market_submit' then
  -- Link an explicitly selected, live offer to the existing consented request atomically. Never route it to a partner here.
  if p_data->>'kind' is distinct from 'customer' or p_data->>'consent' is distinct from '2026-12-18-v1' then raise exception 'invalid_input' using errcode='22023';end if;
  k:=p_data->>'token';if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'invalid_input' using errcode='22023';end if;
  perform pg_advisory_xact_lock(hashtextextended(k,0));
  if exists(select 1 from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8'))) then return kokoway_private.dispatch(p_key,'submit',p_data-'offer_id',p_ip);end if;
  oid:=(p_data->>'offer_id')::uuid; v:=kokoway_private.market_listing(oid);
  if v is null or v->>'category' is distinct from p_data->>'category' then raise exception 'invalid_input' using errcode='22023';end if;
  result:=kokoway_private.dispatch(p_key,'submit',p_data-'offer_id',p_ip);
  insert into kokoway_private.market_inquiries(case_id,offer_id) values((result->>'id')::uuid,oid) on conflict(case_id) do nothing;
  return result;
 end if;
 if p_op in ('admin_market_dashboard','admin_market_profile_review') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_market_profile_review' then
   rid:=(p_data->>'id')::uuid; rev:=(p_data->>'revision')::int;
   select * into pf from kokoway_private.market_profiles where partner_case=rid for update;
   if pf.partner_case is null or not exists(select 1 from kokoway_private.cases where id=rid and kind='partner' and status='approved' and expires_at>now()) then raise exception 'not_found' using errcode='P0002';end if;
   if pf.state<>'pending' or pf.revision is distinct from rev then raise exception 'conflict' using errcode='40001';end if;
   if p_data->>'action'='publish' and p_data->>'verified'='true' then
    update kokoway_private.market_profiles set published=draft,state='approved',verified_at=now(),revision=revision+1,updated_at=now() where partner_case=rid;
   elsif p_data->>'action'='return' then update kokoway_private.market_profiles set state='returned',revision=revision+1,updated_at=now() where partner_case=rid;
   else raise exception 'invalid_input' using errcode='22023';end if;
   insert into kokoway_private.audit(actor,action,case_id) values(auth.uid(),'market_profile_review',rid);
   return '{"ok":true}';
  end if;
  return jsonb_build_object(
   'checked_at',now(),'maintenance_at',(select last_run_at from kokoway_private.market_maintenance_state where id),
   'counts',jsonb_build_object(
    'live',(select count(*) from kokoway_private.offers x join kokoway_private.cases pc on pc.id=x.partner_case where x.published and x.verified_at>now()-interval '30 days' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now()),
    'expiring',(select count(*) from kokoway_private.offers x join kokoway_private.cases pc on pc.id=x.partner_case where x.published and x.verified_at>now()-interval '30 days' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now() and least(x.verified_at+interval '30 days',pc.expires_at)<=now()+interval '7 days'),
    'expired',(select count(*) from kokoway_private.offers x join kokoway_private.cases pc on pc.id=x.partner_case where x.published and pc.kind='partner' and pc.status='approved' and (x.verified_at<=now()-interval '30 days' or pc.expires_at<=now())),
    'product_pending',(select count(*) from kokoway_private.partner_proposals x join kokoway_private.cases pc on pc.id=x.partner_case where x.state='pending' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now()),
    'profile_pending',(select count(*) from kokoway_private.market_profiles x join kokoway_private.cases pc on pc.id=x.partner_case where x.state='pending' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now()),
    'reply_late',(select count(*) from kokoway_private.cases cx where cx.kind='customer' and cx.expires_at>now() and cx.status in ('received','reviewing') and cx.updated_at<now()-interval '24 hours'),
    'uncollected',(select count(*) from kokoway_private.settlements t where t.collected_at is null and t.commission>coalesce((select sum(a.amount) from kokoway_private.settlement_adjustments a where a.assignment_id=t.assignment_id and a.kind='waiver'),0)),
    'views',(select coalesce(sum(views),0) from kokoway_private.market_view_days where day>=today-29),
    'inquiries',(select count(*) from kokoway_private.market_inquiries i join kokoway_private.cases cx on cx.id=i.case_id where i.created_at>now()-interval '30 days' and cx.expires_at>now() and cx.status not in ('cancelled','rejected'))),
   'profiles',coalesce((select jsonb_agg(to_jsonb(z)) from (select f.partner_case id,pc.company,pc.category,f.revision,f.draft,f.updated_at from kokoway_private.market_profiles f join kokoway_private.cases pc on pc.id=f.partner_case where f.state='pending' and pc.kind='partner' and pc.status='approved' and pc.expires_at>now() order by f.updated_at limit 50) z),'[]'),
   'renewals',coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.title,x.provider,x.category,least(x.verified_at+interval '30 days',pc.expires_at) expires_at from kokoway_private.offers x join kokoway_private.cases pc on pc.id=x.partner_case where x.published and pc.kind='partner' and pc.status='approved' and least(x.verified_at+interval '30 days',pc.expires_at)<=now()+interval '7 days' order by expires_at limit 50) z),'[]')
  );
 end if;
 if p_op not in ('market_partner_dashboard','market_profile_submit','market_renew','market_translation_source') then raise exception 'invalid_input' using errcode='22023';end if;
 k:=p_data->>'token';if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002';end if;
 select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='partner' and status='approved' and expires_at>now() and category<>'general' for update;
 if c.id is null then raise exception 'not_found' using errcode='P0002';end if;
 if p_op='market_translation_source' then
  source:=p_data->>'source';k:=p_data->>'target';
  if source is null or k is null or source=k or source not in ('ko','en','vi') or k not in ('ko','en','vi') or p_data->>'consent' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  v:=kokoway_private.market_copy(jsonb_build_object(k,jsonb_build_object('title',p_data->>'title','description',p_data->>'description','conditions',p_data->>'conditions')),source);
  perform kokoway_private.hit('market_translation:'||c.id::text,86400,8);
  perform kokoway_private.hit('market_translation:global',86400,80);
  return jsonb_build_object('source',source,'target',k,'text',v->k);
 elsif p_op='market_profile_submit' then
  desc_text:=kokoway_private.clean(p_data->>'about',600);hours:=kokoway_private.clean(p_data->>'hours',150);
  if length(desc_text)<1 or p_data->>'confirmed' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
  profile_data:=jsonb_build_object('about',desc_text,'hours',hours);rev:=coalesce((p_data->>'revision')::int,0);
  select * into pf from kokoway_private.market_profiles where partner_case=c.id for update;
  if pf.partner_case is not null then
   if pf.state='pending' and pf.draft=profile_data then return '{"ok":true}';end if;
   if pf.revision<>rev or pf.state='pending' then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.market_profiles set draft=profile_data,state='pending',revision=revision+1,updated_at=now() where partner_case=c.id;
  else if rev<>0 then raise exception 'conflict' using errcode='40001';end if;
   insert into kokoway_private.market_profiles(partner_case,draft) values(c.id,profile_data);
  end if;
  return '{"ok":true}';
 elsif p_op='market_renew' then
  rid:=(p_data->>'id')::uuid;rev:=(p_data->>'revision')::int;
  select * into p from kokoway_private.partner_proposals where id=rid and partner_case=c.id for update;
  if p.id is null or p.offer_id is null then raise exception 'not_found' using errcode='P0002';end if;
  if p.state='pending' and p.revision=rev+1 then return '{"ok":true}';end if;
  if p.state not in ('published','withdrawn') or p.revision is distinct from rev or p_data->>'confirmed' is distinct from 'true' then raise exception 'conflict' using errcode='40001';end if;
  update kokoway_private.partner_proposals set state='pending',revision=revision+1,updated_at=now(),review_reason=null where id=rid;
  return '{"ok":true}';
 end if;
 select * into pf from kokoway_private.market_profiles where partner_case=c.id;
 return jsonb_build_object('company',c.company,'category',c.category,'profile',case when pf.partner_case is not null then to_jsonb(pf)-'partner_case' else null end,
 'counts',jsonb_build_object(
  'views',(select coalesce(sum(vd.views),0) from kokoway_private.market_view_days vd join kokoway_private.offers x on x.id=vd.offer_id where x.partner_case=c.id and vd.day>=today-29),
  'inquiries',(select count(*) from kokoway_private.market_inquiries i join kokoway_private.offers x on x.id=i.offer_id join kokoway_private.cases cx on cx.id=i.case_id where x.partner_case=c.id and i.created_at>now()-interval '30 days' and cx.expires_at>now() and cx.status not in ('cancelled','rejected')),
  'completed',(select count(*) from kokoway_private.assignments a join kokoway_private.providers pr on pr.id=a.provider_id where pr.application_id=c.id and a.status in ('verified','settled')),
  'net_collected',(select coalesce(sum(t.commission-coalesce((select sum(ad.amount) from kokoway_private.settlement_adjustments ad where ad.assignment_id=t.assignment_id),0)),0) from kokoway_private.settlements t join kokoway_private.assignments a on a.id=t.assignment_id join kokoway_private.providers pr on pr.id=a.provider_id where pr.application_id=c.id and t.collected_at is not null)),
 'rows',coalesce((select jsonb_agg(to_jsonb(z)) from (select pp.id,pp.title,pp.state,pp.revision,pp.offer_id,x.published and x.verified_at>now()-interval '30 days' live,least(x.verified_at+interval '30 days',c.expires_at) expires_at,
 (select coalesce(sum(vd.views),0) from kokoway_private.market_view_days vd where vd.offer_id=pp.offer_id and vd.day>=today-29) views,
 (select count(*) from kokoway_private.market_inquiries i join kokoway_private.cases cx on cx.id=i.case_id where i.offer_id=pp.offer_id and i.created_at>now()-interval '30 days' and cx.expires_at>now() and cx.status not in ('cancelled','rejected')) inquiries
 from kokoway_private.partner_proposals pp left join kokoway_private.offers x on x.id=pp.offer_id where pp.partner_case=c.id order by pp.updated_at desc limit 50) z),'[]'));
end $$;
revoke all on function kokoway_private.market_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.market_hub(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_market_hub(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.market_hub(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_market_hub(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_market_hub(text,text,jsonb,text) to anon,authenticated;
-- Extend the reviewed publication flow. A renewal refreshes the same listing, never a duplicate.
do $patch$
declare f text; old text;
begin
 f:=pg_get_functiondef('kokoway_private.partner_studio(text,text,jsonb,text)'::regprocedure);
 if position('copy_value jsonb' in f)=0 then
  f:=replace(f,'spec_value jsonb;','spec_value jsonb; copy_value jsonb; copy_source text;');
  f:=replace(f,'spec_value:=kokoway_private.market_specs','copy_source:=nullif(p_data->>''copy_lang'',''''); copy_value:=kokoway_private.market_copy(p_data->''translations'',copy_source); spec_value:=kokoway_private.market_specs');
  f:=replace(f,'p.specs=spec_value then','p.specs=spec_value and p.copy_lang is not distinct from copy_source and p.translations=copy_value then');
  f:=replace(f,'specs=spec_value,state=','specs=spec_value,copy_lang=copy_source,translations=copy_value,state=');
  f:=replace(f,'languages,jpeg,specs) values(rid,c.id,ttl,descr,cond,price,setup,term,langs,img,spec_value)','languages,jpeg,specs,copy_lang,translations) values(rid,c.id,ttl,descr,cond,price,setup,term,langs,img,spec_value,copy_source,copy_value)');
  f:=replace(f,'insert into kokoway_private.offers(partner_case,category,title,provider,region,description,published,verified_at)','insert into kokoway_private.offers(id,partner_case,category,title,provider,region,description,published,verified_at)');
  f:=replace(f,'values(c.id,c.category,p.title,c.company,c.region,p.description,true,now()) returning id into out_id;','values(coalesce(p.offer_id,gen_random_uuid()),c.id,c.category,p.title,c.company,c.region,p.description,true,now()) on conflict(id) do update set title=excluded.title,provider=excluded.provider,region=excluded.region,description=excluded.description,published=true,verified_at=now() where kokoway_private.offers.partner_case=c.id returning id into out_id;');
  f:=replace(f,'conditions,specs)'||chr(10),'conditions,specs,copy_lang,translations)'||chr(10));
  f:=replace(f,'p.conditions,p.specs);','p.conditions,p.specs,p.copy_lang,p.translations) on conflict(offer_id) do update set monthly_krw=excluded.monthly_krw,setup_krw=excluded.setup_krw,contract_months=excluded.contract_months,languages=excluded.languages,conditions=excluded.conditions,specs=excluded.specs,copy_lang=excluded.copy_lang,translations=excluded.translations,verified_at=now();');
  f:=replace(f,'if p.jpeg is not null then insert into kokoway_private.offer_photos(offer_id,jpeg) values(out_id,p.jpeg);end if;','if p.jpeg is not null then insert into kokoway_private.offer_photos(offer_id,jpeg) values(out_id,p.jpeg) on conflict(offer_id) do update set jpeg=excluded.jpeg,verified_at=now(); else delete from kokoway_private.offer_photos where offer_id=out_id;end if;');
  if position('copy_value,copy_source' in f)>0 or position('img,spec_value,copy_source,copy_value)' in f)=0 or position('p.specs,p.copy_lang,p.translations)' in f)=0 or position('coalesce(p.offer_id,gen_random_uuid())' in f)=0 or position('copy_lang=copy_source,translations=copy_value' in f)=0 or position('conditions,specs,copy_lang,translations)' in f)=0 then raise exception 'marketplace_pro_studio_source_changed';end if;
  execute f;
 end if;
 f:=pg_get_functiondef('kokoway_private.growth(text,text,jsonb,text)'::regprocedure);
 if position('t.specs,t.copy_lang,t.translations,t.verified_at' in f)=0 then
  old:='t.specs,t.verified_at terms_verified_at';
  if position(old in f)=0 then raise exception 'marketplace_pro_growth_source_changed';end if;
  f:=replace(f,old,'t.specs,t.copy_lang,t.translations,t.verified_at terms_verified_at');
  f:=replace(f,'specs=''{}''::jsonb,verified_at=now()','specs=''{}''::jsonb,copy_lang=null,translations=''{}''::jsonb,verified_at=now()');
  execute f;
 end if;
end $patch$;
notify pgrst,'reload schema';
commit;
