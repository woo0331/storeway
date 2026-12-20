-- Private partner proposals and explicit operator publication. No new identity/contact fields.
begin;
create table if not exists kokoway_private.partner_proposals(
 id uuid primary key, partner_case uuid not null references kokoway_private.cases(id) on delete cascade,
 title text not null check(length(title) between 1 and 120), description text not null check(length(description) between 1 and 1000),
 monthly_krw bigint check(monthly_krw between 0 and 1000000000), setup_krw bigint check(setup_krw between 0 and 1000000000),
 contract_months int check(contract_months between 0 and 120), languages text[] not null check(cardinality(languages) between 1 and 3 and languages <@ array['en','ko','vi']),
 conditions text not null check(length(conditions) between 1 and 600),
 jpeg text check(jpeg is null or (length(jpeg) between 100 and 65000 and jpeg ~ '^/9j/[A-Za-z0-9+/]+={0,2}$')),
 state text not null default 'pending' check(state in ('pending','returned','published','withdrawn')),
 review_reason text check(review_reason in ('price','terms','photo','eligibility','other')),
 offer_id uuid unique references kokoway_private.offers(id) on delete set null,
 revision int not null default 1 check(revision>0), created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists kw_proposals_owner on kokoway_private.partner_proposals(partner_case,updated_at desc);
create index if not exists kw_proposals_review on kokoway_private.partner_proposals(state,updated_at);
alter table kokoway_private.partner_proposals enable row level security;
revoke all on kokoway_private.partner_proposals from public,anon,authenticated;
create or replace function kokoway_private.partner_studio(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare c kokoway_private.cases%rowtype; p kokoway_private.partner_proposals%rowtype; v kokoway_private.providers%rowtype;
 k text; rid uuid; expected int; ttl text; descr text; cond text; img text; langs text[]; price bigint; setup bigint; term int; why text; action text; out_id uuid; result jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>72000 or (p_op<>'partner_studio_submit' and length(p_data::text)>4000) then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('studio:'||p_ip,60,45);
 if p_op in ('admin_studio_queue','admin_studio_detail','admin_studio_review') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  if p_op='admin_studio_queue' then
   return jsonb_build_object('pending',(select count(*) from kokoway_private.partner_proposals q join kokoway_private.cases s on s.id=q.partner_case where q.state='pending' and s.status='approved' and s.expires_at>now()),
    'rows',coalesce((select jsonb_agg(to_jsonb(q)) from (select r.id,r.title,r.state,r.revision,r.updated_at,s.company,s.category,s.region,(r.jpeg is not null) photo
    from kokoway_private.partner_proposals r join kokoway_private.cases s on s.id=r.partner_case where s.status='approved' and s.expires_at>now() and r.state='pending' order by r.updated_at,r.id limit 50) q),'[]'::jsonb));
  end if;
  rid:=(p_data->>'id')::uuid;
  select s.* into c from kokoway_private.cases s join kokoway_private.partner_proposals r on r.partner_case=s.id where r.id=rid and s.kind='partner' and s.status='approved' and s.expires_at>now() for update of s;
  if c.id is null then raise exception 'not_found' using errcode='P0002'; end if;
  select * into p from kokoway_private.partner_proposals where id=rid and partner_case=c.id for update;
  if p.id is null then raise exception 'not_found' using errcode='P0002';end if;
  if p_op='admin_studio_detail' then return (to_jsonb(p)-'partner_case')||jsonb_build_object('company',c.company,'category',c.category,'region',c.region);end if;
  expected:=(p_data->>'revision')::int;action:=p_data->>'action';why:=p_data->>'reason';
  if action='publish' and p.state='published' and p.offer_id is not null and expected=p.revision-1 then return jsonb_build_object('offer_id',p.offer_id,'state',p.state);end if;
  if p.state<>'pending' or expected is null or p.revision<>expected then raise exception 'conflict' using errcode='40001';end if;
  if action='return' and why in ('price','terms','photo','eligibility','other') then
   update kokoway_private.partner_proposals set state='returned',review_reason=why,revision=revision+1,updated_at=now() where id=p.id;
   return '{"state":"returned"}'::jsonb;
  elsif action='publish' and p_data->>'verified'='true' and c.category<>'general' then
   -- Existing public offer and structured terms tables remain authoritative.
   insert into kokoway_private.offers(partner_case,category,title,provider,region,description,published,verified_at)
    values(c.id,c.category,p.title,c.company,c.region,p.description,true,now()) returning id into out_id;
   insert into kokoway_private.offer_terms(offer_id,monthly_krw,setup_krw,contract_months,languages,conditions)
    values(out_id,p.monthly_krw,p.setup_krw,p.contract_months,p.languages,p.conditions);
   if p.jpeg is not null then insert into kokoway_private.offer_photos(offer_id,jpeg) values(out_id,p.jpeg);end if;
   update kokoway_private.partner_proposals set state='published',offer_id=out_id,review_reason=null,revision=revision+1,updated_at=now() where id=p.id;
   insert into kokoway_private.audit(actor,action,case_id) values(auth.uid(),'studio_offer_publish',c.id);
   return jsonb_build_object('offer_id',out_id,'state','published');
  end if;
  raise exception 'invalid_input' using errcode='22023';
 end if;
 if p_op not in ('partner_studio_dashboard','partner_studio_detail','partner_studio_submit','partner_studio_withdraw') then raise exception 'invalid_input' using errcode='22023'; end if;
 k:=p_data->>'token';
 if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
 select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='partner' and status='approved' and expires_at>now() and category<>'general' for update;
 if c.id is null then raise exception 'not_found' using errcode='P0002';end if;
 if p_op='partner_studio_dashboard' then
  select * into v from kokoway_private.providers where application_id=c.id;
  return jsonb_build_object('company',c.company,'category',c.category,'region',c.region,'expires_at',c.expires_at,
   'matching_ready',coalesce(v.enabled and v.ready and v.verified_until>now(),false),
   'counts',jsonb_build_object('pending',(select count(*) from kokoway_private.partner_proposals where partner_case=c.id and state='pending'),
    'published',(select count(*) from kokoway_private.offers where partner_case=c.id and published and verified_at>now()-interval '30 days'),
    'assigned',(select count(*) from kokoway_private.assignments where provider_id=v.id),
    'accepted',(select count(*) from kokoway_private.assignments where provider_id=v.id and status in ('accepted','reported','confirmed','disputed','verified','settled')),
    'completed',(select count(*) from kokoway_private.assignments where provider_id=v.id and status in ('verified','settled')),
    'verified_value',coalesce((select sum(s.amount) from kokoway_private.settlements s join kokoway_private.assignments a on a.id=s.assignment_id where a.provider_id=v.id),0),
    'due_fee',coalesce((select sum(s.commission-coalesce((select sum(d.amount) from kokoway_private.settlement_adjustments d where d.assignment_id=s.assignment_id and d.kind='waiver'),0)) from kokoway_private.settlements s join kokoway_private.assignments a on a.id=s.assignment_id where a.provider_id=v.id and s.collected_at is null),0),
    'paid_fee',coalesce((select sum(s.commission-coalesce((select sum(d.amount) from kokoway_private.settlement_adjustments d where d.assignment_id=s.assignment_id),0)) from kokoway_private.settlements s join kokoway_private.assignments a on a.id=s.assignment_id where a.provider_id=v.id and s.collected_at is not null),0)),
   'rows',coalesce((select jsonb_agg(to_jsonb(q)) from (select r.id,r.title,r.state,r.revision,r.review_reason,r.offer_id,r.updated_at,(r.jpeg is not null) photo,
     coalesce(o.published and o.verified_at>now()-interval '30 days',false) is_live from kokoway_private.partner_proposals r left join kokoway_private.offers o on o.id=r.offer_id where r.partner_case=c.id order by r.updated_at desc limit 50) q),'[]'::jsonb));
 end if;
 rid:=(p_data->>'id')::uuid; if rid is null then raise exception 'invalid_input' using errcode='22023';end if;
 select * into p from kokoway_private.partner_proposals where id=rid and partner_case=c.id for update;
 if p_op='partner_studio_detail' then
   if p.id is null then raise exception 'not_found' using errcode='P0002';end if;return to_jsonb(p)-'partner_case';
 elsif p_op='partner_studio_withdraw' then
   if p.id is null then raise exception 'not_found' using errcode='P0002';end if;
   if p.state='withdrawn' then return '{"state":"withdrawn"}'::jsonb;end if;
   if p.state not in ('pending','returned') or p.revision is distinct from (p_data->>'revision')::int then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.partner_proposals set state='withdrawn',jpeg=null,revision=revision+1,updated_at=now() where id=p.id;
   return '{"state":"withdrawn"}'::jsonb;
 end if;
 if p_data->>'confirmed' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023';end if;
 ttl:=kokoway_private.clean(p_data->>'title',120);descr:=kokoway_private.clean(p_data->>'description',1000);cond:=kokoway_private.clean(p_data->>'conditions',600);
 price:=nullif(p_data->>'monthly_krw','')::bigint;setup:=nullif(p_data->>'setup_krw','')::bigint;term:=nullif(p_data->>'contract_months','')::int;
 if jsonb_typeof(p_data->'languages') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023';end if;
 select array_agg(distinct x order by x) into langs from jsonb_array_elements_text(p_data->'languages') x;
 if langs is null or cardinality(langs) not between 1 and 3 or not langs <@ array['en','ko','vi'] then raise exception 'invalid_input' using errcode='22023';end if;
 img:=nullif(p_data->>'jpeg','');
 if img is not null and (p_data->>'photo_rights' is distinct from 'true' or length(img) not between 100 and 65000 or img !~ '^/9j/[A-Za-z0-9+/]+={0,2}$') then raise exception 'invalid_input' using errcode='22023';end if;
 if img is not null and right(encode(decode(img,'base64'),'hex'),4)<>'ffd9' then raise exception 'invalid_input' using errcode='22023';end if;
 expected:=coalesce((p_data->>'revision')::int,0);
 if p.id is not null then
   if p.state='pending' and p.title=ttl and p.description=descr and p.conditions=cond and p.monthly_krw is not distinct from price and p.setup_krw is not distinct from setup and p.contract_months is not distinct from term and p.languages=langs and p.jpeg is not distinct from img then return jsonb_build_object('id',p.id,'state',p.state);end if;
   if p.state<>'returned' or p.revision<>expected then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.partner_proposals set title=ttl,description=descr,conditions=cond,monthly_krw=price,setup_krw=setup,contract_months=term,languages=langs,jpeg=img,state='pending',review_reason=null,revision=revision+1,updated_at=now() where id=p.id;
 else
   if expected<>0 or (select count(*) from kokoway_private.partner_proposals where partner_case=c.id)>=50 or exists(select 1 from kokoway_private.partner_proposals where id=rid) then raise exception 'invalid_input' using errcode='22023';end if;
   insert into kokoway_private.partner_proposals(id,partner_case,title,description,conditions,monthly_krw,setup_krw,contract_months,languages,jpeg) values(rid,c.id,ttl,descr,cond,price,setup,term,langs,img);
 end if;
 return jsonb_build_object('id',rid,'state','pending');
end $$;
revoke all on function kokoway_private.partner_studio(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.partner_studio(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_partner_studio(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.partner_studio(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_partner_studio(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_partner_studio(text,text,jsonb,text) to anon,authenticated;
create or replace function kokoway_private.studio_unpublish_expired() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.kind='partner' then
  update kokoway_private.offers set published=false where id in (select offer_id from kokoway_private.partner_proposals where partner_case=old.id);
  delete from kokoway_private.offer_photos where offer_id in (select offer_id from kokoway_private.partner_proposals where partner_case=old.id);
 end if;
 return old;
end $$;
revoke all on function kokoway_private.studio_unpublish_expired() from public,anon,authenticated;
create trigger kw_studio_unpublish_before_case_delete before delete on kokoway_private.cases for each row execute function kokoway_private.studio_unpublish_expired();
notify pgrst,'reload schema';
commit;
