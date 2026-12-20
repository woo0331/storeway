-- Launch progress from existing operational records; internal operator checks never
-- grant approval, publish an offer, alter matching, or record a payment.
begin;
create table if not exists kokoway_private.partner_launch_reviews (
 partner_case uuid primary key references kokoway_private.cases(id) on delete cascade,
 checks text[] not null default '{}' check(cardinality(checks)<=4 and checks <@ array['business','eligibility','agreement','privacy']),
 owner_group text not null default 'operations' check(owner_group in ('operations','sales','cs')),
 followup_on date, revision int not null default 1 check (revision>0), updated_at timestamptz not null default now()
);
create index if not exists kw_partner_launch_followup on kokoway_private.partner_launch_reviews(followup_on,partner_case);
alter table kokoway_private.partner_launch_reviews enable row level security;
revoke all on kokoway_private.partner_launch_reviews from public,anon,authenticated;

-- Only callable by the gated dispatcher below; no direct client access.
create or replace function kokoway_private.launch_partner_snapshot(p_id uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('company',c.company,'category',c.category,'region',c.region,'status',c.status,'expires_at',c.expires_at,
 'supports_auto',c.category in ('internet','mobile','rental','moving','home'),
 'provider',case when p.id is null then null else jsonb_build_object('enabled',p.enabled,'ready',p.ready,
 'verified_until',p.verified_until,'valid',p.verified_until>now(),'languages',p.languages,'capacity',p.capacity,'in_use',ma.capacity_used,
 'can_match',c.status='approved' and c.expires_at>now() and p.enabled and p.ready and p.verified_until>now() and p.category=c.category and (p.region=c.region or p.region='unknown') and ma.capacity_used<p.capacity) end,
 'counts',jsonb_build_object('pending',ps.pending,'returned',ps.returned,'published',coalesce(ofs.published,0),'reviewed_terms',coalesce(ofs.terms,0),
 'staff',st.active,'handlers',st.handlers,'assigned',ma.assigned,'accepted',ma.accepted,'reported',ma.reported,
 'confirmed',ma.confirmed,'verified',ma.verified,'collected',ma.collected,'disputed',ma.disputed),
 'renewal',r.status)
 from kokoway_private.cases c
 left join kokoway_private.providers p on p.application_id=c.id
 left join kokoway_private.provider_renewals r on r.provider_id=p.id
 cross join lateral (select count(*) filter(where state='pending') pending,count(*) filter(where state='returned') returned from kokoway_private.partner_proposals z where z.partner_case=c.id) ps
 cross join lateral (select count(*) published,count(*) filter(where t.verified_at>now()-interval '30 days' and t.conditions<>'' and cardinality(t.languages)>0
 and (o.category not in ('internet','mobile','rental') or (t.monthly_krw is not null and t.setup_krw is not null and t.contract_months is not null))) terms
 from kokoway_private.offers o left join kokoway_private.offer_terms t on t.offer_id=o.id
 where o.partner_case=c.id and o.published and o.verified_at>now()-interval '30 days' and c.status='approved' and o.category=c.category) ofs
 cross join lateral (select count(*) filter(where active) active,count(*) filter(where active and 'work'=any(permissions)) handlers from kokoway_private.partner_staff z where z.partner_case=c.id) st
 cross join lateral (
 select count(*) filter(where a.status in ('assigned','accepted','reported','confirmed','disputed')) capacity_used,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and a.status in ('assigned','accepted','reported','confirmed','disputed','verified','settled')) assigned,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and a.status in ('accepted','reported','confirmed','disputed','verified','settled')) accepted,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and a.status in ('reported','confirmed','verified','settled')) reported,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and a.status in ('confirmed','verified','settled')) confirmed,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and s.assignment_id is not null and a.status in ('verified','settled')) verified,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and s.collected_at is not null and a.status='settled') collected,
 count(*) filter(where cc.expires_at>now() and cc.status not in ('cancelled','rejected') and a.status='disputed') disputed
 from kokoway_private.assignments a join kokoway_private.cases cc on cc.id=a.case_id left join kokoway_private.settlements s on s.assignment_id=a.id
 where a.provider_id=p.id and a.consent='match-v1') ma
 where c.id=p_id and c.kind='partner' and c.expires_at>now()
$$;
revoke all on function kokoway_private.launch_partner_snapshot(uuid) from public,anon,authenticated;

create or replace function kokoway_private.partner_launch(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
 language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare c kokoway_private.cases%rowtype; r kokoway_private.partner_launch_reviews%rowtype;
 k text; rid uuid; f text; q text; cat text; off integer; d date; expect integer; ck text[]; grp text; today date:=(now() at time zone 'Asia/Seoul')::date; result jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>4000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('partner-launch:'||p_ip,60,60);
 if p_op='partner_launch_status' then
  k:=p_data->>'token';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002';end if;
  select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='partner' and expires_at>now();
  if c.id is null then raise exception 'not_found' using errcode='P0002';end if;
  -- Company scope only, no identities, keys, internal operator flags or other tenants.
  return kokoway_private.launch_partner_snapshot(c.id);
 end if;
 if p_op not in ('admin_partner_launch_list','admin_partner_launch_update') then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
 if p_op='admin_partner_launch_list' then
  f:=coalesce(p_data->>'filter','active');q:=lower(btrim(coalesce(p_data->>'search','')));cat:=coalesce(p_data->>'category','all');off:=coalesce((p_data->>'offset')::int,0);
  if f not in ('active','all','due','unscheduled','review','approved','terminal') or cat not in ('all','internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','general') or length(q)>120 or off<0 or off>100000 or mod(off,30)<>0 then raise exception 'invalid_input' using errcode='22023';end if;
  with base as materialized (select s.id,s.category,s.company,s.status,s.updated_at,s.expires_at,coalesce(v.checks,'{}') checks,coalesce(v.owner_group,'operations') owner_group,v.followup_on,coalesce(v.revision,0) revision
   from kokoway_private.cases s left join kokoway_private.partner_launch_reviews v on v.partner_case=s.id
   where s.kind='partner' and s.expires_at>now()),
  filtered as materialized (select * from base x where (cat='all' or x.category=cat) and (q='' or position(q in lower(x.company))>0) and
   case f when 'all' then true when 'active' then x.status not in ('closed','cancelled','rejected')
   when 'due' then x.status not in ('closed','cancelled','rejected') and x.followup_on<=today
   when 'unscheduled' then x.status not in ('closed','cancelled','rejected') and x.followup_on is null
   when 'review' then x.status in ('received','reviewing','replied') when 'approved' then x.status='approved' else x.status in ('closed','cancelled','rejected') end),
  page as (select * from filtered order by (followup_on is not null and followup_on<=today) desc,followup_on nulls last,updated_at desc,id limit (case when p_data->>'summary_only'='true' then 0 else 30 end) offset off)
  select jsonb_build_object('today',today,'total',(select count(*) from filtered),'offset',off,
   'summary',(select jsonb_build_object('active',count(*) filter(where status not in ('closed','cancelled','rejected')),
    'review',count(*) filter(where status in ('received','reviewing','replied')),'approved',count(*) filter(where status='approved'),
    'due',count(*) filter(where status not in ('closed','cancelled','rejected') and followup_on<=today),
    'unscheduled',count(*) filter(where status not in ('closed','cancelled','rejected') and followup_on is null)) from base),
   'rows',coalesce((select jsonb_agg(kokoway_private.launch_partner_snapshot(x.id)||jsonb_build_object('id',x.id,'review',jsonb_build_object('checks',x.checks,'owner_group',x.owner_group,'followup_on',x.followup_on,'revision',x.revision)) order by (x.followup_on is not null and x.followup_on<=today) desc,x.followup_on nulls last,x.updated_at desc,x.id) from page x),'[]'::jsonb)) into result;
  return result;
 end if;
 rid:=(p_data->>'id')::uuid;expect:=(p_data->>'revision')::int;grp:=p_data->>'owner_group';
 if rid is null or expect is null or expect<0 or grp is null or grp not in ('operations','sales','cs') or jsonb_typeof(p_data->'checks') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023';end if;
 if jsonb_array_length(p_data->'checks')>4 then raise exception 'invalid_input' using errcode='22023';end if;
 select coalesce(array_agg(distinct v order by v),'{}') into ck from jsonb_array_elements_text(p_data->'checks') v;
 if array_position(ck,null) is not null or not ck <@ array['business','eligibility','agreement','privacy'] then raise exception 'invalid_input' using errcode='22023';end if;
 if nullif(p_data->>'followup_on','') is not null and p_data->>'followup_on' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'invalid_input' using errcode='22023';end if;
 d:=nullif(p_data->>'followup_on','')::date;
 select * into c from kokoway_private.cases where id=rid and kind='partner' and expires_at>now() and status not in ('cancelled','closed','rejected') for update;
 if c.id is null then raise exception 'not_found' using errcode='P0002';end if;
 if d is not null and (d<today-365 or d>(c.expires_at at time zone 'Asia/Seoul')::date) then raise exception 'invalid_input' using errcode='22023';end if;
 select * into r from kokoway_private.partner_launch_reviews where partner_case=rid for update;
 if r.partner_case is not null and r.checks=ck and r.owner_group=grp and r.followup_on is not distinct from d then return jsonb_build_object('revision',r.revision);end if;
 if coalesce(r.revision,0)<>expect then raise exception 'conflict' using errcode='40001';end if;
 insert into kokoway_private.partner_launch_reviews(partner_case,checks,owner_group,followup_on) values(rid,ck,grp,d)
 on conflict(partner_case) do update set checks=excluded.checks,owner_group=excluded.owner_group,followup_on=excluded.followup_on,revision=kokoway_private.partner_launch_reviews.revision+1,updated_at=now() returning revision into expect;
 insert into kokoway_private.audit(actor,action,case_id) values(auth.uid(),'partner_launch_review_updated',rid);
 return jsonb_build_object('revision',expect);
end $$;
revoke all on function kokoway_private.partner_launch(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.partner_launch(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_partner_launch(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.partner_launch(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_partner_launch(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_partner_launch(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
