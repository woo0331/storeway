-- KokoWay-only additive migration. No changes to existing Storeway/Golf tables or data.
begin;
create table if not exists kokoway_private.monthly_operating_costs (
 month date primary key check(extract(day from month)=1),
 payroll bigint not null check(payroll between 0 and 1000000000000),
 marketing bigint not null check(marketing between 0 and 1000000000000),
 outsourcing bigint not null check(outsourcing between 0 and 1000000000000),
 technology bigint not null check(technology between 0 and 1000000000000),
 operations bigint not null check(operations between 0 and 1000000000000),
 refunds bigint not null check(refunds between 0 and 1000000000000),
 other bigint not null check(other between 0 and 1000000000000),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now(),
 updated_by uuid not null
);
alter table kokoway_private.monthly_operating_costs enable row level security;
revoke all on kokoway_private.monthly_operating_costs from public,anon,authenticated;

create or replace function kokoway_private.finance(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare m date; start_at timestamptz; end_at timestamptz; rev integer; n int;
 cost kokoway_private.monthly_operating_costs%rowtype;
 vals bigint[]; field text; raw text;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if not exists(select 1 from kokoway_private.admin_allowlist ka join public.account u on u.id=ka.user_id join auth.users au on au.id=u.id join auth.sessions se on se.user_id=au.id where u.id=auth.uid() and u.role::text='admin' and au.email_confirmed_at is not null and se.id::text=auth.jwt()->>'session_id') then raise exception 'forbidden' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>3000 or p_data->>'month' is null or p_data->>'month' !~ '^(20[2-9][0-9])-(0[1-9]|1[0-2])$' then raise exception 'invalid_input' using errcode='22023'; end if;
 m:=((p_data->>'month')||'-01')::date;
 if m>date_trunc('month',now() at time zone 'Asia/Seoul')::date then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('finance:'||p_ip,60,60);
 start_at:=m::timestamp at time zone 'Asia/Seoul';
 end_at:=(m+interval '1 month') at time zone 'Asia/Seoul';
 if p_op='admin_finance_save' then
  if p_data->>'confirmed' is distinct from 'true' or p_data->>'revision' is null or p_data->>'revision' !~ '^[0-9]{1,9}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  rev:=(p_data->>'revision')::int;
  vals:=array[]::bigint[];
  foreach field in array array['payroll','marketing','outsourcing','technology','operations','refunds','other'] loop
   raw:=p_data->>field;
   if raw is null or raw !~ '^[0-9]{1,13}$' then raise exception 'invalid_input' using errcode='22023'; end if;
   if raw::numeric>1000000000000 then raise exception 'invalid_input' using errcode='22023'; end if;
   vals:=array_append(vals,raw::bigint);
  end loop;
  if rev=0 then
   insert into kokoway_private.monthly_operating_costs(month,payroll,marketing,outsourcing,technology,operations,refunds,other,updated_by)
   values(m,vals[1],vals[2],vals[3],vals[4],vals[5],vals[6],vals[7],auth.uid()) on conflict(month) do nothing;
  else
   update kokoway_private.monthly_operating_costs set payroll=vals[1],marketing=vals[2],outsourcing=vals[3],technology=vals[4],operations=vals[5],refunds=vals[6],other=vals[7],revision=revision+1,updated_at=now(),updated_by=auth.uid() where month=m and revision=rev;
  end if;
  get diagnostics n=row_count;
  if n<>1 then raise exception 'closed' using errcode='22023'; end if;
  insert into kokoway_private.audit(actor,action) values(auth.uid(),'finance_month_costs');
 elsif p_op<>'admin_finance_get' then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into cost from kokoway_private.monthly_operating_costs where month=m;
 return jsonb_build_object(
  'month',to_char(m,'YYYY-MM'),
  'verified_krw',coalesce((select sum(commission) from kokoway_private.settlements where verified_at>=start_at and verified_at<end_at),0),
  'collected_krw',coalesce((select sum(commission) from kokoway_private.settlements where collected_at>=start_at and collected_at<end_at),0),
  'verified_count',(select count(*) from kokoway_private.settlements where verified_at>=start_at and verified_at<end_at),
  'collected_count',(select count(*) from kokoway_private.settlements where collected_at>=start_at and collected_at<end_at),
  'uncollected_at_end_krw',coalesce((select sum(commission) from kokoway_private.settlements where verified_at<end_at and (collected_at is null or collected_at>=end_at)),0),
  'cohort',jsonb_build_object(
   'retained',(select count(*) from kokoway_private.cases c where c.kind='customer' and c.created_at>=start_at and c.created_at<end_at and c.expires_at>now()),
   'matched',(select count(*) from kokoway_private.cases c where c.kind='customer' and c.created_at>=start_at and c.created_at<end_at and c.expires_at>now() and exists(select 1 from kokoway_private.assignments a where a.case_id=c.id)),
   'contract_confirmed',(select count(*) from kokoway_private.cases c where c.kind='customer' and c.created_at>=start_at and c.created_at<end_at and c.expires_at>now() and exists(select 1 from kokoway_private.assignments a where a.case_id=c.id and a.status in ('confirmed','verified','settled'))),
   'settled',(select count(*) from kokoway_private.cases c where c.kind='customer' and c.created_at>=start_at and c.created_at<end_at and c.expires_at>now() and exists(select 1 from kokoway_private.assignments a where a.case_id=c.id and a.status='settled'))),
  'costs',case when cost.month is null then null else to_jsonb(cost)-'updated_by' end);
end $$;
revoke all on function kokoway_private.finance(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.finance(text,text,jsonb,text) to authenticated;
create or replace function public.kokoway_finance(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.finance(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_finance(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_finance(text,text,jsonb,text) to authenticated;
notify pgrst,'reload schema';
commit;
