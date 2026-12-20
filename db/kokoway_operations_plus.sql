-- Additive, isolated KokoWay operations pilot. Keep the 30-day private consultation policy.
begin;
create table if not exists kokoway_private.service_slots (
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references kokoway_private.providers(id) on delete cascade,
 starts_at timestamptz not null, enabled boolean not null default true,
 created_at timestamptz not null default now(), unique(provider_id,starts_at)
);
create table if not exists kokoway_private.service_appointments (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null references kokoway_private.assignments(id) on delete cascade,
 slot_id uuid not null references kokoway_private.service_slots(id) on delete cascade,
 status text not null check(status in ('requested','confirmed','cancelled','expired','completed')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 deadline timestamptz not null
);
create unique index if not exists kw_plus_active_slot on kokoway_private.service_appointments(slot_id) where status in ('requested','confirmed');
create unique index if not exists kw_plus_active_assignment on kokoway_private.service_appointments(assignment_id) where status in ('requested','confirmed');
create index if not exists kw_plus_slot_provider on kokoway_private.service_slots(provider_id,starts_at);
create table if not exists kokoway_private.provider_renewals (
 provider_id uuid primary key references kokoway_private.providers(id) on delete cascade,
 requested_at timestamptz not null default now(), status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_at timestamptz
);
create table if not exists kokoway_private.vault_recovery (
 vault_id uuid primary key references kokoway_private.vaults(id) on delete cascade,
 key_hash bytea not null unique, created_at timestamptz not null default now()
);
-- Never retain customer identity, conversation, key, or case ID in the commercial ledger.
create table if not exists kokoway_private.settlement_context (
 assignment_id uuid primary key references kokoway_private.settlements(assignment_id) on delete restrict,
 category text not null, provider_label text not null, created_at timestamptz not null default now()
);
create table if not exists kokoway_private.settlement_adjustments (
 id uuid primary key, assignment_id uuid not null references kokoway_private.settlements(assignment_id) on delete restrict,
 kind text not null check(kind in ('waiver','refund')), amount bigint not null check(amount>0 and amount<=1000000000),
 recorded_at timestamptz not null default now()
);
create index if not exists kw_plus_adjustment_ref on kokoway_private.settlement_adjustments(assignment_id);
-- Single heartbeat: no customer data; only successful maintenance time.
create table if not exists kokoway_private.maintenance_state (
 id boolean primary key default true check(id), last_run_at timestamptz not null
);
alter table kokoway_private.maintenance_state enable row level security;
revoke all on kokoway_private.maintenance_state from public,anon,authenticated;
alter table kokoway_private.service_slots enable row level security;
alter table kokoway_private.service_appointments enable row level security;
alter table kokoway_private.vault_recovery enable row level security;
alter table kokoway_private.provider_renewals enable row level security;
alter table kokoway_private.settlement_context enable row level security;
alter table kokoway_private.settlement_adjustments enable row level security;
revoke all on kokoway_private.provider_renewals,kokoway_private.service_slots,kokoway_private.service_appointments,kokoway_private.vault_recovery,kokoway_private.settlement_context,kokoway_private.settlement_adjustments from public,anon,authenticated;
create or replace function kokoway_private.capture_settlement_context() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 insert into kokoway_private.settlement_context(assignment_id,category,provider_label)
 select new.assignment_id,c.category,a.provider_name from kokoway_private.assignments a
 join kokoway_private.cases c on c.id=a.case_id where a.id=new.assignment_id
 on conflict(assignment_id) do nothing;
 return new;
end $$;
revoke all on function kokoway_private.capture_settlement_context() from public,anon,authenticated;
drop trigger if exists kw_capture_settlement_context on kokoway_private.settlements;
create trigger kw_capture_settlement_context after insert on kokoway_private.settlements for each row execute function kokoway_private.capture_settlement_context();
insert into kokoway_private.settlement_context(assignment_id,category,provider_label)
select s.assignment_id,c.category,a.provider_name from kokoway_private.settlements s join kokoway_private.assignments a on a.id=s.assignment_id join kokoway_private.cases c on c.id=a.case_id on conflict do nothing;

create or replace function kokoway_private.plus_expire() returns void
language plpgsql security definer set search_path='' as $$
begin
 update kokoway_private.assignments set status='expired',updated_at=now() where status='assigned' and deadline<=now();
 update kokoway_private.service_appointments x set status='expired',updated_at=now()
 where x.status='requested' and (x.deadline<=now() or exists(select 1 from kokoway_private.service_slots s where s.id=x.slot_id and s.starts_at<=now()));
 update kokoway_private.service_appointments x set status='cancelled',updated_at=now()
 where x.status in ('requested','confirmed') and exists(select 1 from kokoway_private.assignments a join kokoway_private.cases c on c.id=a.case_id where a.id=x.assignment_id and (a.status in ('declined','expired','cancelled') or c.status in ('closed','cancelled') or c.expires_at<=now()));
end $$;
revoke all on function kokoway_private.plus_expire() from public,anon,authenticated;

create or replace function kokoway_private.operations_plus(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 c kokoway_private.cases%rowtype; p kokoway_private.providers%rowtype; a kokoway_private.assignments%rowtype;
 v kokoway_private.vaults%rowtype; s kokoway_private.service_slots%rowtype;
 ap kokoway_private.service_appointments%rowtype; z kokoway_private.settlements%rowtype;
 adj kokoway_private.settlement_adjustments%rowtype; k text; nextkey text; recovery text;
 recovery_release constant boolean := false; h bytea; result jsonb; ids uuid[]; when_at timestamptz; n bigint; deducted bigint; kind text; action text; month_start timestamptz; month_end timestamptz;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>4000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('plus:'||p_ip,60,45);
 if p_op='plus_maintenance' then
  perform kokoway_private.plus_expire();
  insert into kokoway_private.maintenance_state(id,last_run_at) values(true,now()) on conflict(id) do update set last_run_at=excluded.last_run_at;
  return '{"ok":true}';
 end if;
 if p_op like 'admin_plus_%' then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
  perform kokoway_private.plus_expire();
  if p_op='admin_plus_collect' then
   if p_data->>'verified' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into z from kokoway_private.settlements where assignment_id=(p_data->>'id')::uuid for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if z.collected_at is null then
    select coalesce(sum(amount),0) into deducted from kokoway_private.settlement_adjustments where assignment_id=z.assignment_id;
    if z.commission-deducted<=0 then raise exception 'closed' using errcode='22023'; end if;
    update kokoway_private.settlements set collected_at=now() where assignment_id=z.assignment_id;
    update kokoway_private.assignments set status='settled',updated_at=now() where id=z.assignment_id and status='verified';
    insert into kokoway_private.audit(actor,action) values(auth.uid(),'plus_collect');
   end if;
   return '{"ok":true}';
  elsif p_op='admin_plus_adjust' then
   if p_data->>'verified' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
   kind:=p_data->>'kind';n:=(p_data->>'amount')::bigint;
   if kind is null or kind not in ('waiver','refund') or n is null or n<=0 then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into z from kokoway_private.settlements where assignment_id=(p_data->>'id')::uuid for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   select * into adj from kokoway_private.settlement_adjustments where id=(p_data->>'event_id')::uuid;
   if found then
    if adj.assignment_id=z.assignment_id and adj.kind=kind and adj.amount=n then return '{"ok":true}'; end if;
    raise exception 'invalid_input' using errcode='22023';
   end if;
   if (kind='refund' and z.collected_at is null) or (kind='waiver' and z.collected_at is not null) then raise exception 'invalid_input' using errcode='22023'; end if;
   select coalesce(sum(amount),0) into deducted from kokoway_private.settlement_adjustments where assignment_id=z.assignment_id;
   if n>z.commission-deducted then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.settlement_adjustments(id,assignment_id,kind,amount) values((p_data->>'event_id')::uuid,z.assignment_id,kind,n);
   insert into kokoway_private.audit(actor,action) values(auth.uid(),'plus_adjust_'||kind);
   return '{"ok":true}';
  elsif p_op='admin_plus_renewal' then
   if p_data->>'verified' is distinct from 'true' or coalesce(p_data->>'action','') not in ('approve','reject') then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into p from kokoway_private.providers where id=(p_data->>'provider_id')::uuid for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where id=p.application_id and kind='partner' and status='approved' and expires_at>now() for update;
   if not found or not exists(select 1 from kokoway_private.provider_renewals r where r.provider_id=p.id and r.status='pending' and r.requested_at>now()-interval '14 days') then raise exception 'closed' using errcode='22023'; end if;
   if p_data->>'action'='approve' then
    if not p.enabled then raise exception 'closed' using errcode='22023'; end if;
    -- A partner explicitly opted into another 30 days; customer records are never extended.
    update kokoway_private.cases set expires_at=greatest(expires_at,now()+interval '30 days') where id=c.id;
    update kokoway_private.providers set verified_until=greatest(verified_until,now()+interval '30 days'),ready=false,updated_at=now() where id=p.id;
   end if;
   update kokoway_private.provider_renewals set status=case when p_data->>'action'='approve' then 'approved' else 'rejected' end,decided_at=now() where provider_id=p.id;
   insert into kokoway_private.audit(actor,action) values(auth.uid(),'plus_partner_renewal_'||(p_data->>'action'));
   return '{"ok":true}';
  elsif p_op='admin_plus_dashboard' then
   if coalesce(p_data->>'month','') !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' then raise exception 'invalid_input' using errcode='22023'; end if;
   month_start:=((p_data->>'month')||'-01')::date::timestamp at time zone 'Asia/Seoul'; month_end:=((month_start at time zone 'Asia/Seoul')+interval '1 month') at time zone 'Asia/Seoul';
   return jsonb_build_object(
    'verified_gross',coalesce((select sum(commission) from kokoway_private.settlements where verified_at>=month_start and verified_at<month_end),0),
    'collected_gross',coalesce((select sum(commission-coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=t.assignment_id and j.kind='waiver'),0)) from kokoway_private.settlements t where collected_at>=month_start and collected_at<month_end),0),
    'refunds',coalesce((select sum(amount) from kokoway_private.settlement_adjustments where kind='refund' and recorded_at>=month_start and recorded_at<month_end),0),
    'waivers',coalesce((select sum(amount) from kokoway_private.settlement_adjustments where kind='waiver' and recorded_at>=month_start and recorded_at<month_end),0),
    'pending',coalesce((select sum(t.commission-coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=t.assignment_id),0)) from kokoway_private.settlements t where collected_at is null),0),
    'records',coalesce((select jsonb_agg(to_jsonb(q)) from (select t.assignment_id id,t.amount,t.commission,t.verified_at,t.collected_at,coalesce(x.provider_label,'') provider,coalesce(x.category,'') category,
      coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=t.assignment_id and j.kind='waiver'),0) waived,
      coalesce((select sum(j.amount) from kokoway_private.settlement_adjustments j where j.assignment_id=t.assignment_id and j.kind='refund'),0) refunded,
      not exists(select 1 from kokoway_private.assignments a where a.id=t.assignment_id) archived
      from kokoway_private.settlements t left join kokoway_private.settlement_context x on x.assignment_id=t.assignment_id order by (t.collected_at is not null),t.verified_at desc limit 200) q),'[]'),
     'renewals',coalesce((select jsonb_agg(to_jsonb(q)) from (select p.id provider_id,p.name,p.category,r.requested_at,c.expires_at from kokoway_private.provider_renewals r join kokoway_private.providers p on p.id=r.provider_id join kokoway_private.cases c on c.id=p.application_id where r.status='pending' and r.requested_at>now()-interval '14 days' and c.status='approved' and c.expires_at>now() order by c.expires_at limit 100) q),'[]'),
    'appointments',coalesce((select jsonb_agg(to_jsonb(q)) from (select x.id,x.status,s.starts_at,x.deadline,p.name provider,p.category from kokoway_private.service_appointments x join kokoway_private.service_slots s on s.id=x.slot_id join kokoway_private.providers p on p.id=s.provider_id where x.status in ('requested','confirmed') order by s.starts_at limit 200) q),'[]'),
     'maintenance_last_run',(select last_run_at from kokoway_private.maintenance_state where id),
     'ready_providers',(select count(*) from kokoway_private.providers p join kokoway_private.cases c on c.id=p.application_id where p.enabled and p.ready and p.verified_until>now() and c.status='approved' and c.expires_at>now()),
    'published_offers',(select count(*) from kokoway_private.offers o join kokoway_private.cases c on c.id=o.partner_case where o.published and o.verified_at>now()-interval '30 days' and c.status='approved' and c.expires_at>now()),
    'expiring_confirmed',(select count(*) from kokoway_private.assignments a join kokoway_private.cases c on c.id=a.case_id where a.status='confirmed' and c.expires_at>now() and c.expires_at<now()+interval '7 days'));
  end if;
  raise exception 'invalid_input' using errcode='22023';
 end if;
 if p_op in ('plus_recovery_setup','plus_recovery_rotate') then
  if not recovery_release then raise exception 'closed' using errcode='22023'; end if; -- Login / key recovery release paused.
  if p_data->>'consent' is distinct from 'recovery-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
  recovery:=p_data->>'recovery';
  if recovery is null or recovery !~ '^[a-f0-9]{64}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  if p_op='plus_recovery_setup' then
   k:=p_data->>'vault';
   if k is null or k !~ '^[a-f0-9]{64}$' or k=recovery then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(k,'UTF8')) and expires_at>now() for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   insert into kokoway_private.vault_recovery(vault_id,key_hash) values(v.id,sha256(convert_to(recovery,'UTF8'))) on conflict(vault_id) do update set key_hash=excluded.key_hash,created_at=now();
  else
   perform kokoway_private.hit('plus_recover:'||p_ip,3600,8);
   nextkey:=p_data->>'next';
   if nextkey is null or nextkey !~ '^[a-f0-9]{64}$' or nextkey=recovery then raise exception 'invalid_input' using errcode='22023'; end if;
   select q.* into v from kokoway_private.vaults q join kokoway_private.vault_recovery r on r.vault_id=q.id where r.key_hash=sha256(convert_to(recovery,'UTF8')) and q.expires_at>now() for update of q;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   -- Recheck after acquiring the vault lock to prevent concurrent replay.
   if not exists(select 1 from kokoway_private.vault_recovery where vault_id=v.id and key_hash=sha256(convert_to(recovery,'UTF8'))) then raise exception 'not_found' using errcode='P0002'; end if;
   update kokoway_private.vaults set token_hash=sha256(convert_to(nextkey,'UTF8')) where id=v.id;
   delete from kokoway_private.vault_recovery where vault_id=v.id;
  end if;
  return '{"ok":true}';
 end if;
 perform kokoway_private.plus_expire();
 -- Authenticate either a customer receipt, explicitly linked vault, or approved provider key.
 if p_op like 'plus_partner_%' then
  k:=p_data->>'token';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
  select q.* into c from kokoway_private.cases q where q.token_hash=sha256(convert_to(k,'UTF8')) and q.kind='partner' and q.status='approved' and q.expires_at>now();
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  select * into p from kokoway_private.providers where application_id=c.id for update;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if p_op='plus_partner_renewal' then
   if p_data->>'consent' is distinct from 'renewal-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
   if not p.enabled or c.expires_at>now()+interval '14 days' then raise exception 'closed' using errcode='22023'; end if;
   insert into kokoway_private.provider_renewals(provider_id,requested_at,status) values(p.id,now(),'pending') on conflict(provider_id) do update set requested_at=now(),status='pending',decided_at=null;
  elsif p_op='plus_partner_slot' then
   action:=p_data->>'action';
   if action='add' then
    when_at:=(p_data->>'starts_at')::timestamptz;
    if not p.enabled or not p.ready or p.verified_until<=now() or when_at is null or when_at<=now()+interval '1 hour' or when_at>now()+interval '14 days' or extract(epoch from when_at)::bigint%1800<>0 then raise exception 'invalid_input' using errcode='22023'; end if;
    if (select count(*) from kokoway_private.service_slots s where s.provider_id=p.id and s.enabled and s.starts_at>now())>=60 then raise exception 'invalid_input' using errcode='22023'; end if;
    insert into kokoway_private.service_slots(provider_id,starts_at) values(p.id,when_at) on conflict(provider_id,starts_at) do update set enabled=true;
   elsif action='remove' then
    select * into s from kokoway_private.service_slots where id=(p_data->>'slot_id')::uuid and provider_id=p.id for update;
    if not found then raise exception 'not_found' using errcode='P0002'; end if;
    if exists(select 1 from kokoway_private.service_appointments where slot_id=s.id and status in ('requested','confirmed')) then raise exception 'closed' using errcode='22023'; end if;
    update kokoway_private.service_slots set enabled=false where id=s.id;
   else raise exception 'invalid_input' using errcode='22023'; end if;
  elsif p_op='plus_partner_appointment' then
   select x.* into ap from kokoway_private.service_appointments x join kokoway_private.service_slots s on s.id=x.slot_id join kokoway_private.assignments a on a.id=x.assignment_id where x.id=(p_data->>'id')::uuid and s.provider_id=p.id and a.provider_id=p.id;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   select x.* into a from kokoway_private.assignments x join kokoway_private.cases c on c.id=x.case_id where x.id=ap.assignment_id and x.provider_id=p.id and x.status in ('accepted','reported','confirmed','disputed','verified','settled') and c.expires_at>now() and c.status not in ('cancelled','closed') for update of x;
   if not found then raise exception 'closed' using errcode='22023'; end if;
   select * into ap from kokoway_private.service_appointments where id=ap.id for update;
   select * into s from kokoway_private.service_slots where id=ap.slot_id;
   action:=p_data->>'action';
   if action='confirm' and ap.status='requested' and ap.deadline>now() and s.starts_at>now() and p.enabled and p.ready and p.verified_until>now() then update kokoway_private.service_appointments set status='confirmed',updated_at=now() where id=ap.id;
   elsif action='cancel' and ap.status in ('requested','confirmed') then update kokoway_private.service_appointments set status='cancelled',updated_at=now() where id=ap.id;
   elsif action='complete' and ap.status='confirmed' and s.starts_at<=now() then update kokoway_private.service_appointments set status='completed',updated_at=now() where id=ap.id;
   else raise exception 'closed' using errcode='22023'; end if;
  elsif p_op<>'plus_partner_dashboard' then raise exception 'invalid_input' using errcode='22023'; end if;
  return jsonb_build_object('provider',p.name,'ready',p.ready and p.enabled and p.verified_until>now(),'expires_at',c.expires_at,'renewal_status',(select status from kokoway_private.provider_renewals where provider_id=p.id),
   'slots',coalesce((select jsonb_agg(to_jsonb(q)) from (select s.id,s.starts_at,exists(select 1 from kokoway_private.service_appointments x where x.slot_id=s.id and x.status in ('requested','confirmed')) busy from kokoway_private.service_slots s where s.provider_id=p.id and s.enabled and s.starts_at>now() order by s.starts_at limit 60) q),'[]'),
   'appointments',coalesce((select jsonb_agg(to_jsonb(q)) from (select x.id,x.status,s.starts_at,x.deadline,a.id assignment_id,c.category,c.lang from kokoway_private.service_appointments x join kokoway_private.service_slots s on s.id=x.slot_id join kokoway_private.assignments a on a.id=x.assignment_id join kokoway_private.cases c on c.id=a.case_id where s.provider_id=p.id and a.provider_id=p.id and c.expires_at>now() order by x.updated_at desc limit 100) q),'[]'),
   'waiting',(select count(*) from kokoway_private.assignments where provider_id=p.id and status='assigned' and deadline>now()));
 end if;
 if p_op not in ('plus_customer_dashboard','plus_customer_appointment') then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_data ? 'vault' then
  k:=p_data->>'vault';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
  select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(k,'UTF8')) and expires_at>now();
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  select array_agg(c.id) into ids from kokoway_private.vault_cases vc join kokoway_private.cases c on c.id=vc.case_id where vc.vault_id=v.id and c.kind='customer' and c.expires_at>now();
 else
  k:=p_data->>'token';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
  select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now();
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  ids:=array[c.id];
 end if;
 if p_op='plus_customer_appointment' then
  action:=p_data->>'action';
  select x.* into a from kokoway_private.assignments x join kokoway_private.cases c on c.id=x.case_id where x.id=(p_data->>'assignment_id')::uuid and x.case_id=any(ids) and c.status not in ('closed','cancelled') and c.expires_at>now() for update of x;
  if not found then raise exception 'not_found' using errcode='P0002'; end if;
  if action='request' then
   if a.status<>'accepted' or p_data->>'consent' is distinct from 'appointment-v1' then raise exception 'closed' using errcode='22023'; end if;
   select * into s from kokoway_private.service_slots where id=(p_data->>'slot_id')::uuid and provider_id=a.provider_id and enabled and starts_at>now()+interval '1 hour' for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if not exists(select 1 from kokoway_private.providers p where p.id=a.provider_id and p.enabled and p.ready and p.verified_until>now()) then raise exception 'closed' using errcode='22023'; end if;
   if exists(select 1 from kokoway_private.service_appointments where assignment_id=a.id and slot_id=s.id and status in ('requested','confirmed')) then return '{"ok":true}'; end if;
   if exists(select 1 from kokoway_private.service_appointments where (assignment_id=a.id or slot_id=s.id) and status in ('requested','confirmed')) then raise exception 'closed' using errcode='22023'; end if;
   insert into kokoway_private.service_appointments(assignment_id,slot_id,status,deadline) values(a.id,s.id,'requested',least(now()+interval '2 hours',s.starts_at));
  elsif action='cancel' then
   update kokoway_private.service_appointments set status='cancelled',updated_at=now() where id=(p_data->>'id')::uuid and assignment_id=a.id and status in ('requested','confirmed');
   if not found then raise exception 'closed' using errcode='22023'; end if;
  else raise exception 'invalid_input' using errcode='22023'; end if;
  return '{"ok":true}';
 end if;
 -- Return only status metadata, not private messages or subjects; vault message contents still need original grants.
 return jsonb_build_object('recovery_enabled',case when v.id is null then false else exists(select 1 from kokoway_private.vault_recovery where vault_id=v.id) end,
  'cases',coalesce((select jsonb_agg(to_jsonb(q)) from (select c.id,c.category,c.status,c.updated_at,c.expires_at,
   (select count(*) from kokoway_private.messages m where m.case_id=c.id and m.author='operator') replies,
   coalesce((select jsonb_agg(to_jsonb(y)) from (select a.id,a.status,a.provider_name,a.updated_at,
    (select count(*) from kokoway_private.relay m where m.assignment_id=a.id and m.sender='partner') partner_replies,
    coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.status,s.starts_at,x.deadline from kokoway_private.service_appointments x join kokoway_private.service_slots s on s.id=x.slot_id where x.assignment_id=a.id order by x.updated_at desc limit 5) z),'[]') appointments,
    case when a.status='accepted' and c.status not in ('closed','cancelled') then coalesce((select jsonb_agg(to_jsonb(z)) from (select s.id,s.starts_at from kokoway_private.service_slots s join kokoway_private.providers p on p.id=s.provider_id where s.provider_id=a.provider_id and s.enabled and s.starts_at>now()+interval '1 hour' and p.enabled and p.ready and p.verified_until>now() and not exists(select 1 from kokoway_private.service_appointments x where x.slot_id=s.id and x.status in ('requested','confirmed')) order by s.starts_at limit 20) z),'[]') else '[]'::jsonb end slots
    from kokoway_private.assignments a where a.case_id=c.id order by a.updated_at desc limit 1) y),'[]') assignments
   from kokoway_private.cases c where c.id=any(ids) order by c.updated_at desc limit 50) q),'[]'));
end $$;
revoke all on function kokoway_private.operations_plus(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.operations_plus(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_operations_plus(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.operations_plus(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_operations_plus(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_operations_plus(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
