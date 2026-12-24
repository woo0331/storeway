-- Additive administrator-only operational dashboard. No public account/login changes.
begin;
create table if not exists kokoway_private.hp_business_goals(
 key text primary key check(key in ('partners','channels','promoters','members','mau','consultations')),
 target integer not null check(target between 1 and 1000000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
alter table kokoway_private.hp_business_goals enable row level security;
revoke all on kokoway_private.hp_business_goals from public,anon,authenticated;
insert into kokoway_private.hp_business_goals(key,target) values
 ('partners',100),('channels',300),('promoters',20),('members',3000),('mau',1000),('consultations',100)
on conflict(key) do nothing;

create or replace function kokoway_private.hp_business_overview(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 d date := (now() at time zone 'Asia/Seoul')::date;
 m date := date_trunc('month',d::timestamp)::date;
 ms timestamptz := m::timestamp at time zone 'Asia/Seoul';
 me timestamptz := (m+interval '1 month')::timestamp at time zone 'Asia/Seoul';
 k text; v integer; r integer; changed integer;
begin
 -- This existing dispatcher validates both service gate and allowlisted administrator JWT.
 perform kokoway_private.dispatch(p_key,'admin_me','{}'::jsonb,p_ip);
 if jsonb_typeof(p_data) is distinct from 'object' then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_op='admin_business_goals_update' then
  if (select count(*) from jsonb_object_keys(p_data))<>3 or not (p_data ?& array['key','target','revision'])
   or jsonb_typeof(p_data->'target') is distinct from 'number' or jsonb_typeof(p_data->'revision') is distinct from 'number'
   or coalesce(p_data->>'target','') !~ '^[1-9][0-9]{0,6}$' or coalesce(p_data->>'revision','') !~ '^[1-9][0-9]{0,8}$'
   or coalesce(p_data->>'key','') not in ('partners','channels','promoters','members','mau','consultations')
  then raise exception 'invalid_input' using errcode='22023'; end if;
  k:=p_data->>'key';v:=(p_data->>'target')::integer;r:=(p_data->>'revision')::integer;
  if v>1000000 then raise exception 'invalid_input' using errcode='22023'; end if;
  update kokoway_private.hp_business_goals set target=v,revision=revision+1,updated_at=now() where key=k and revision=r returning revision into changed;
  if changed is null then raise exception 'conflict' using errcode='40001'; end if;
  return jsonb_build_object('key',k,'target',v,'revision',changed);
 elsif p_op<>'admin_business_overview' or p_data<>'{}'::jsonb then
  raise exception 'invalid_input' using errcode='22023';
 end if;
 return (
 with cohort as (
  select c.id,c.category,c.lang,
    exists(select 1 from kokoway_private.assignments a where a.case_id=c.id and a.status in ('accepted','reported','confirmed','verified','settled')) valid,
    exists(select 1 from kokoway_private.assignments a where a.case_id=c.id and a.status in ('verified','settled')) verified
  from kokoway_private.cases c
  where c.kind='customer' and c.created_at>=ms and c.created_at<me and c.expires_at>now()
 ),
 device_days as (
  select device_hash,day from kokoway_private.daily_device_days where day between d-29 and d
 ),
 device_counts as (
  select device_hash,count(*) n30,count(*) filter(where day>=d-6) n7,count(*) filter(where day=d) n1 from device_days group by device_hash
 ),
 members_active as (
  select member_id from kokoway_private.hp_pass_checkins where day between d-29 and d
  union select member_id from kokoway_private.hp_daily_quiz where day between d-29 and d
 ),
 ledger as (
  select coalesce(sum(s.commission-coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=s.assignment_id and j.kind='waiver'),0)),0) collected
  from kokoway_private.settlements s where s.collected_at>=ms and s.collected_at<me
 )
 select jsonb_build_object(
 'as_of',d,'month',to_char(m,'YYYY-MM'),'target_date','2027-03-31',
 'goals',(select jsonb_agg(jsonb_build_object('key',g.key,'target',g.target,'revision',g.revision) order by g.key) from kokoway_private.hp_business_goals g),
 'metrics',jsonb_build_object(
   'partners',(select count(*) from kokoway_private.cases where kind='partner' and status='approved' and expires_at>now()),
   'channels',null,'promoters',null,'members',null,'mau',null,
   'consultations',(select count(*) from cohort where valid),
   'registered_accounts',(select count(*) from kokoway_private.hp_members),
   'member_daily_activity30',(select count(*) from members_active),
   'registered_active_campaigns',(select count(*) from kokoway_private.campaigns where active),
   'device1',(select count(*) from device_counts where n1>0),
   'device7',(select count(*) from device_counts where n7>0),
   'device30',(select count(*) from device_counts where n30>0),
   'repeat7',(select count(*) from device_counts where n7>=2),
   'repeat30',(select count(*) from device_counts where n30>=2),
   'consultations_total',(select count(*) from cohort),
   'verified_contracts',(select count(*) from cohort where verified),
   'approved_offers',(select count(*) from kokoway_private.offers o join kokoway_private.cases c on c.id=o.partner_case where o.published and o.verified_at>now()-interval '30 days' and c.status='approved' and c.expires_at>now()),
   'used_approved',(select count(*) from kokoway_private.hp_posts where kind='used' and state='approved'),
   'used_completed',(select count(*) from kokoway_private.hp_posts where kind='used' and state='completed'),
   'club_approved',(select count(*) from kokoway_private.hp_posts where kind='connect' and state='approved'),
   'reports_open',(select count(*) from kokoway_private.hp_reports where state='open'),
   'daily_quiz_completed',(select count(*) from kokoway_private.hp_daily_quiz where day>=m and day<=d),
   'daily_checkins',(select count(*) from kokoway_private.hp_pass_checkins where day>=m and day<=d),
   'offer_views',(select coalesce(sum(views),0) from kokoway_private.market_view_days where day>=m and day<=d),
   'collected_commission',(select collected from ledger),
   'refunds',(select coalesce(sum(j.amount),0) from kokoway_private.settlement_adjustments j where j.kind='refund' and j.recorded_at>=ms and j.recorded_at<me),
   'marketing_cost',(select marketing from kokoway_private.monthly_operating_costs where month=m)
 ),
 'categories',(select coalesce(jsonb_agg(to_jsonb(z) order by z.category),'[]'::jsonb) from (select category,count(*) total,count(*) filter(where valid) valid,count(*) filter(where verified) verified from cohort group by category) z),
 'languages',(select coalesce(jsonb_agg(to_jsonb(z) order by z.lang),'[]'::jsonb) from (select lang,count(*) total from cohort group by lang) z),
 'campaigns',(select coalesce(jsonb_agg(to_jsonb(z) order by z.channel),'[]'::jsonb) from (select c.channel,count(distinct c.id) campaigns,count(distinct co.id) consultations,count(distinct co.id) filter(where co.valid) valid from kokoway_private.campaigns c left join kokoway_private.campaign_cases cc on cc.campaign_id=c.id left join cohort co on co.id=cc.case_id group by c.channel) z)
 ));
end;
$$;
revoke all on function kokoway_private.hp_business_overview(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_business_overview(text,text,jsonb,text) to authenticated;
create or replace function public.hanport_business_overview(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language sql security invoker set search_path='' as $$
 select kokoway_private.hp_business_overview(p_key,p_op,p_data,p_ip)
$$;
revoke all on function public.hanport_business_overview(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_business_overview(text,text,jsonb,text) to authenticated;
commit;
