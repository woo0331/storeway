-- KokoWay: pilot operating report, category direct cost attribution, research-only CRM candidates.
begin;
create table if not exists kokoway_private.category_direct_costs (
 month date not null check(extract(day from month)=1),
 category text not null check(category in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','general','unclassified')),
 amount bigint not null check(amount between 0 and 1000000000000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 primary key(month,category)
);
alter table kokoway_private.category_direct_costs enable row level security;
revoke all on kokoway_private.category_direct_costs from public,anon,authenticated;

-- These are publicly advertised partnership inquiry routes, NOT signed partners.
-- Sources reviewed 2026-12-21 KST. No contact, external submission, or status promotion.
insert into kokoway_private.prospects(id,name,category,url)
select v.id,v.name,v.category,v.url from (values
 ('pilot-taemo','태모커머스','internet','https://topnet.kr/v4/index.php'),
 ('pilot-eum','이음통신','internet','https://eumnetwork.kr/partner/'),
 ('pilot-freet','프리티 모바일','mobile','https://www.freet.co.kr/company/agencyInquiry'),
 ('pilot-da24','다이사','moving','https://da24.co.kr/partner-application'),
 ('pilot-modoo','모두이사','moving','https://modoo24.com/partnership')
) v(id,name,category,url)
where not exists(select 1 from kokoway_private.prospects p where lower(p.name)=lower(v.name) and p.category=v.category or p.url=v.url)
on conflict(id) do nothing;

create or replace function kokoway_private.pilot(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 m date; start_at timestamptz; end_at timestamptz; today date:=(now() at time zone 'Asia/Seoul')::date;
 cat text; cost_v bigint; rev int; old_cost kokoway_private.category_direct_costs%rowtype; result jsonb;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if not exists(select 1 from kokoway_private.admin_allowlist ka join public.account u on u.id=ka.user_id join auth.users au on au.id=u.id join auth.sessions se on se.user_id=au.id where u.id=auth.uid() and u.role::text='admin' and au.email_confirmed_at is not null and se.id::text=auth.jwt()->>'session_id') then raise exception 'forbidden' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>2000 or coalesce(p_data->>'month','') !~ '^20[2-9][0-9]-(0[1-9]|1[0-2])$' then raise exception 'invalid_input' using errcode='22023'; end if;
 m:=((p_data->>'month')||'-01')::date;
 if m>date_trunc('month',today)::date then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('pilot:'||p_ip,60,60);
 start_at:=m::timestamp at time zone 'Asia/Seoul';
 end_at:=(m+interval '1 month') at time zone 'Asia/Seoul';
 if p_op='admin_pilot_cost_save' then
  cat:=p_data->>'category';
  if cat is null or cat not in ('internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','general','unclassified') or p_data->>'confirmed' is distinct from 'true' or coalesce(p_data->>'amount','') !~ '^[0-9]{1,13}$' or coalesce(p_data->>'revision','') !~ '^[0-9]{1,9}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  cost_v:=(p_data->>'amount')::bigint; rev:=(p_data->>'revision')::int;
  if cost_v>1000000000000 then raise exception 'invalid_input' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtext('kokoway_pilot_cost:'||m::text||':'||cat));
  select * into old_cost from kokoway_private.category_direct_costs where month=m and category=cat;
  if coalesce(old_cost.revision,0)<>rev then
   if old_cost.revision is not null and old_cost.amount=cost_v then return jsonb_build_object('ok',true,'revision',old_cost.revision); end if;
   raise exception 'conflict' using errcode='40001';
  end if;
  insert into kokoway_private.category_direct_costs(month,category,amount) values(m,cat,cost_v)
  on conflict(month,category) do update set amount=excluded.amount,revision=kokoway_private.category_direct_costs.revision+1,updated_at=now();
  insert into kokoway_private.audit(actor,action) values(auth.uid(),'pilot_category_cost_saved');
  return jsonb_build_object('ok',true,'revision',rev+1);
 elsif p_op<>'admin_pilot_dashboard' then raise exception 'invalid_input' using errcode='22023'; end if;
 with cats as (select unnest(array['internet','mobile','moving','rental','home','car','jobs','visa','shopping','used','community','benefits','general','unclassified']) category),
 active as (
  select c.id,c.category,c.created_at,c.status,coalesce(x.customer_last,c.created_at) last_customer,x.operator_last,
  c.status not in ('closed','cancelled','rejected') operational
  from kokoway_private.cases c
  left join lateral (select max(created_at) filter(where author='customer') customer_last,max(created_at) filter(where author='operator') operator_last from kokoway_private.messages where case_id=c.id) x on true
  where c.kind='customer' and c.expires_at>now()
 ), cohort as (
  select c.category,count(*) retained,count(*) filter(where exists(select 1 from kokoway_private.assignments a where a.case_id=c.id)) matched,
   count(*) filter(where exists(select 1 from kokoway_private.assignments a where a.case_id=c.id and a.status in ('confirmed','verified','settled'))) confirmed,
   count(*) filter(where exists(select 1 from kokoway_private.assignments a join kokoway_private.settlements s on s.assignment_id=a.id where a.case_id=c.id and s.collected_at is not null)) paid,
   count(*) filter(where c.status='cancelled') cancelled
  from active c where c.created_at>=start_at and c.created_at<end_at group by c.category
 ), cs as (
  select category,count(*) filter(where operational and (operator_last is null or last_customer>operator_last) and last_customer<=now()-interval '24 hours') reply_late
  from active group by category
 ), risk as (
  select c.category,
   count(*) filter(where c.operational and a.status='assigned' and a.deadline<=now()) acceptance_late,
   count(*) filter(where c.operational and a.status='accepted' and a.updated_at<=now()-interval '48 hours') service_stale,
   count(*) filter(where c.operational and a.status='reported' and a.updated_at<=now()-interval '24 hours') confirmation_late,
   count(*) filter(where a.status='disputed') disputes,
   count(*) filter(where a.status='expired' and c.operational and not exists(select 1 from kokoway_private.assignments a2 where a2.case_id=c.id and a2.created_at>a.created_at)) expired_latest
  from active c join kokoway_private.assignments a on a.case_id=c.id group by c.category
 ), ledger as (
  select case when ctx.category in (select category from cats) then ctx.category else 'unclassified' end category,
   s.verified_at,s.collected_at,s.commission,
   coalesce(j.waived,0) waived,coalesce(j.refunded_month,0) refunded_month,coalesce(j.waived_before_end,0) waived_before_end,
   coalesce(j.waived_month,0) waived_month
  from kokoway_private.settlements s left join kokoway_private.settlement_context ctx on ctx.assignment_id=s.assignment_id
  left join lateral (select sum(amount) filter(where kind='waiver') waived,
    sum(amount) filter(where kind='refund' and recorded_at>=start_at and recorded_at<end_at) refunded_month,
    sum(amount) filter(where kind='waiver' and recorded_at<end_at) waived_before_end,
    sum(amount) filter(where kind='waiver' and recorded_at>=start_at and recorded_at<end_at) waived_month
    from kokoway_private.settlement_adjustments j where j.assignment_id=s.assignment_id) j on true
 ), amounts as (
  select category,
   coalesce(sum(commission) filter(where verified_at>=start_at and verified_at<end_at),0) verified,
   coalesce(sum(commission-waived) filter(where collected_at>=start_at and collected_at<end_at),0) receipts,
   count(*) filter(where collected_at>=start_at and collected_at<end_at) receipt_count,
   sum(refunded_month) refunds,sum(waived_month) waivers,
   coalesce(sum(commission-waived_before_end) filter(where verified_at<end_at and (collected_at is null or collected_at>=end_at)),0) pending_at_end
  from ledger group by category
 ), providers as (
  select p.category,count(*) filter(where p.enabled and p.ready and p.verified_until>now()) ready,
  count(*) filter(where p.enabled and p.ready and p.verified_until>now() and (select count(*) from kokoway_private.assignments a where a.provider_id=p.id and a.status in ('assigned','accepted','reported','confirmed','disputed'))<p.capacity) available
  from kokoway_private.providers p join kokoway_private.cases c on c.id=p.application_id where c.kind='partner' and c.status='approved' and c.expires_at>now() group by p.category
 ), prospects as (
  select p.category,count(*) candidates,count(*) filter(where status='agreement') agreements,
   count(*) filter(where status not in ('agreement','rejected') and f.next_date<=today) due,
   count(*) filter(where status not in ('agreement','rejected') and f.next_date is null) unscheduled
  from kokoway_private.prospects p left join kokoway_private.prospect_followups f on f.prospect_id=p.id group by p.category
 ), rows as (
  select cats.category,coalesce(pr.candidates,0) candidates,coalesce(pr.agreements,0) agreements,coalesce(pr.due,0) due,coalesce(pr.unscheduled,0) unscheduled,
   coalesce(p.ready,0) ready,coalesce(p.available,0) available,
   coalesce(c.retained,0) retained,coalesce(c.matched,0) matched,coalesce(c.confirmed,0) confirmed,coalesce(c.paid,0) paid,coalesce(c.cancelled,0) cancelled,
   coalesce(cs.reply_late,0) reply_late,coalesce(r.acceptance_late,0) acceptance_late,coalesce(r.service_stale,0) service_stale,coalesce(r.confirmation_late,0) confirmation_late,coalesce(r.disputes,0) disputes,coalesce(r.expired_latest,0) expired_latest,
   coalesce(a.verified,0) verified,coalesce(a.receipts,0) receipts,coalesce(a.receipt_count,0) receipt_count,coalesce(a.refunds,0) refunds,coalesce(a.waivers,0) waivers,coalesce(a.pending_at_end,0) pending_at_end,
   coalesce(a.receipts,0)-coalesce(a.refunds,0) net_receipts,dc.amount direct_cost,coalesce(dc.revision,0) revision,
   case when dc.amount is null then null else coalesce(a.receipts,0)-coalesce(a.refunds,0)-dc.amount end contribution
  from cats left join cohort c using(category) left join cs using(category) left join risk r using(category) left join amounts a using(category) left join providers p using(category) left join prospects pr using(category)
  left join kokoway_private.category_direct_costs dc on dc.category=cats.category and dc.month=m
 )
 select jsonb_build_object('month',to_char(m,'YYYY-MM'),'today',today,'rows',coalesce((select jsonb_agg(to_jsonb(rows)) from rows),'[]'::jsonb),
 'prospects',coalesce((select jsonb_agg(to_jsonb(q)) from (select p.id,p.name,p.category,p.url,p.status,f.next_date from kokoway_private.prospects p left join kokoway_private.prospect_followups f on f.prospect_id=p.id where p.category in ('internet','mobile','moving') and p.status not in ('agreement','rejected') order by (p.id like 'pilot-%') desc, f.next_date asc nulls last,p.name limit 30) q),'[]'::jsonb)) into result;
 return result;
end $$;
revoke all on function kokoway_private.pilot(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.pilot(text,text,jsonb,text) to authenticated;
create or replace function public.kokoway_pilot(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.pilot(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_pilot(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_pilot(text,text,jsonb,text) to authenticated;
notify pgrst,'reload schema';
commit;
