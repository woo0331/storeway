begin;
-- Separate from consultation appointments and settlement. There is no payment or contract execution here.
create table if not exists kokoway_private.moving_reservations (
 assignment_id uuid primary key references kokoway_private.assignments(id) on delete cascade,
 revision uuid not null default gen_random_uuid(),
 starts_at timestamptz not null,
 total_krw bigint not null check(total_krw between 0 and 1000000000),
 scope text not null check(length(scope) between 1 and 600),
 status text not null default 'proposed' check(status in ('proposed','customer_agreed','confirmed','cancelled')),
 proposed_at timestamptz not null default now(),
 customer_agreed_at timestamptz,
 confirmed_at timestamptz,
 confirmed_by uuid,
 cancelled_at timestamptz,
 updated_at timestamptz not null default now(),
 check((status not in ('customer_agreed','confirmed') or customer_agreed_at is not null)
   and (status<>'confirmed' or (confirmed_at is not null and confirmed_by is not null))
   and (status<>'cancelled' or cancelled_at is not null))
);
create index if not exists hp_moving_res_status on kokoway_private.moving_reservations(status,updated_at desc);
alter table kokoway_private.moving_reservations enable row level security;
revoke all on kokoway_private.moving_reservations from public,anon,authenticated;
-- Preserve explicit selection of a listed moving provider in both candidate lookup and acceptance.
-- The precise marker is asserted; never replace an unexpected deployed function.
do $patch$
declare f text; marker constant text:='and c.lang=any(v.languages)'; addition constant text:=
 ' and (c.category<>''moving'' or not exists(select 1 from kokoway_private.market_inquiries mi where mi.case_id=c.id) or exists(select 1 from kokoway_private.market_inquiries mi join kokoway_private.offers mo on mo.id=mi.offer_id where mi.case_id=c.id and mo.partner_case=v.application_id))';
begin
 select pg_get_functiondef('kokoway_private.automation(text,text,jsonb,text)'::regprocedure) into f;
 if position(addition in f)>0 then return; end if;
 if (length(f)-length(replace(f,marker,'')))/length(marker)<>2 then raise exception 'moving_match_patch_mismatch'; end if;
 execute replace(f,marker,marker||addition);
end $patch$;
create or replace function kokoway_private.moving_reservations_rpc(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 role_kind text; k text; actor_id uuid; owner_id uuid; customer_ids uuid[];
 a kokoway_private.assignments%rowtype;
 c kokoway_private.cases%rowtype;
 p kokoway_private.providers%rowtype;
 r kokoway_private.moving_reservations%rowtype;
 rid uuid; ver uuid; at_time timestamptz; amount bigint; scope_text text; result jsonb;
 active boolean; action text;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>3500 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('moving_res:'||p_ip,60,30);
 if p_op in ('admin_moving_list','admin_moving_confirm','admin_moving_cancel') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip); role_kind:='admin'; actor_id:=auth.uid();
 elsif p_op in ('moving_partner_list','moving_partner_propose','moving_partner_cancel') then
  role_kind:='partner'; k:=p_data->>'token';
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
  select pp.id into owner_id from kokoway_private.cases pc join kokoway_private.providers pp on pp.application_id=pc.id
   where pc.token_hash=sha256(convert_to(k,'UTF8')) and pc.kind='partner' and pc.status='approved' and pc.expires_at>now() ;
  if owner_id is null then raise exception 'not_found' using errcode='P0002'; end if;
 elsif p_op in ('moving_customer_list','moving_customer_agree','moving_customer_cancel') then
  role_kind:='customer'; k:=coalesce(p_data->>'vault',p_data->>'token');
  if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
  if p_data ? 'vault' then
   select id into owner_id from kokoway_private.vaults where token_hash=sha256(convert_to(k,'UTF8')) and expires_at>now();
   if owner_id is null then raise exception 'not_found' using errcode='P0002'; end if;
   select coalesce(array_agg(q.id),'{}'::uuid[]) into customer_ids from kokoway_private.vault_cases vc join kokoway_private.cases q on q.id=vc.case_id where vc.vault_id=owner_id and q.kind='customer' and q.expires_at>now() and q.category='moving';
  else
   select id into owner_id from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now();
   if owner_id is null then raise exception 'not_found' using errcode='P0002'; end if;
   customer_ids:=array[owner_id];
  end if;
 else raise exception 'invalid_input' using errcode='22023';
 end if;
 if p_op like '%_list' then
  select coalesce(jsonb_agg(to_jsonb(q) order by q.updated_at desc),'[]') into result from (
   select aa.id assignment_id,aa.provider_name,cc.subject,cc.region,
    case when role_kind='partner' and aa.status='accepted' then cc.detail else null end as request_detail,
    rr.revision,rr.starts_at,rr.total_krw,rr.scope,rr.proposed_at,rr.customer_agreed_at,rr.confirmed_at,rr.cancelled_at,
    coalesce(rr.status,'waiting') status,coalesce(rr.updated_at,aa.updated_at) updated_at,
    least(cc.expires_at,pc.expires_at,pp.verified_until) as available_until,
    (aa.status='accepted' and cc.status not in ('closed','cancelled','rejected') and cc.expires_at>now()
      and coalesce(pp.enabled and pp.ready and pp.verified_until>now() and pc.status='approved' and pc.expires_at>now(),false)
      and (rr.starts_at is null or rr.starts_at>now() and rr.starts_at<least(cc.expires_at,pc.expires_at,pp.verified_until))) as active
   from kokoway_private.assignments aa join kokoway_private.cases cc on cc.id=aa.case_id
   left join kokoway_private.providers pp on pp.id=aa.provider_id left join kokoway_private.cases pc on pc.id=pp.application_id
   left join kokoway_private.moving_reservations rr on rr.assignment_id=aa.id
   where cc.category='moving' and cc.kind='customer'
    and (role_kind='admin' and rr.assignment_id is not null or role_kind='partner' and aa.provider_id=owner_id and (aa.status='accepted' or rr.assignment_id is not null) or role_kind='customer' and aa.case_id=any(customer_ids) and (aa.status='accepted' or rr.assignment_id is not null))
   order by coalesce(rr.updated_at,aa.updated_at) desc limit 200
  ) q;
  return jsonb_build_object('rows',result);
 end if;
 rid:=(p_data->>'assignment_id')::uuid;
 if rid is null then raise exception 'invalid_input' using errcode='22023'; end if;
 -- Lock case, provider, assignment in the same order as established service workflows where possible.
 select cc.* into c from kokoway_private.cases cc join kokoway_private.assignments aa on aa.case_id=cc.id
  where aa.id=rid and cc.category='moving' and cc.kind='customer'
    and (role_kind='admin' or role_kind='partner' and aa.provider_id=owner_id or role_kind='customer' and cc.id=any(customer_ids))
  for update of cc;
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 select pp.* into p from kokoway_private.providers pp join kokoway_private.assignments aa on aa.provider_id=pp.id where aa.id=rid for update of pp;
 select * into a from kokoway_private.assignments where id=rid and case_id=c.id for update;
 if not found or (role_kind='partner' and a.provider_id is distinct from owner_id) then raise exception 'not_found' using errcode='P0002'; end if;
 if role_kind='customer' and c.expires_at<=now() then raise exception 'not_found' using errcode='P0002'; end if;
 select * into r from kokoway_private.moving_reservations where assignment_id=rid for update;
 active:=coalesce(a.status='accepted' and c.status not in ('closed','cancelled','rejected') and c.expires_at>now()
   and a.provider_id=p.id and p.enabled and p.ready and p.verified_until>now()
   and exists(select 1 from kokoway_private.cases pc where pc.id=p.application_id and pc.status='approved' and pc.expires_at>now())
   and (not exists(select 1 from kokoway_private.market_inquiries mi where mi.case_id=c.id)
      or exists(select 1 from kokoway_private.market_inquiries mi join kokoway_private.offers mo on mo.id=mi.offer_id where mi.case_id=c.id and mo.partner_case=p.application_id)),false);
 action:=case when p_op='moving_partner_propose' then 'propose' when p_op='moving_customer_agree' then 'agree' when p_op='admin_moving_confirm' then 'confirm' else 'cancel' end;
 if p_data->>'consent' is distinct from 'moving-reservation-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
 if action='propose' then
  if not active or r.status in ('customer_agreed','confirmed','cancelled') then raise exception 'closed' using errcode='22023'; end if;
  if r.assignment_id is not null and p_data->>'revision' is distinct from r.revision::text then raise exception 'conflict' using errcode='22023'; end if;
  if p_data->>'starts_at' is null or p_data->>'starts_at' !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00\+09:00$' or p_data->>'total_krw' is null or p_data->>'total_krw' !~ '^\d{1,10}$' then raise exception 'invalid_input' using errcode='22023'; end if;
  at_time:=(p_data->>'starts_at')::timestamptz; amount:=(p_data->>'total_krw')::bigint; scope_text:=kokoway_private.clean(p_data->>'scope',600);
  if at_time<=now() or at_time>=least(c.expires_at,p.verified_until,(select pc.expires_at from kokoway_private.cases pc where pc.id=p.application_id)) or at_time>now()+interval '1 year' or amount>1000000000 or length(scope_text)<1 then raise exception 'invalid_input' using errcode='22023'; end if;
  if r.assignment_id is not null then
    update kokoway_private.moving_reservations set revision=gen_random_uuid(),starts_at=at_time,total_krw=amount,scope=scope_text,proposed_at=now(),updated_at=now() where assignment_id=rid;
  else insert into kokoway_private.moving_reservations(assignment_id,starts_at,total_krw,scope) values(rid,at_time,amount,scope_text);
  end if;
 else
  if r.assignment_id is null then raise exception 'not_found' using errcode='P0002'; end if;
  if p_data->>'revision' is distinct from r.revision::text then raise exception 'conflict' using errcode='22023'; end if;
  if action='agree' then
   if r.status='customer_agreed' then return '{"ok":true}'; end if;
   if not active or r.status<>'proposed' or r.starts_at<=now() or r.starts_at>=least(c.expires_at,p.verified_until,(select pc.expires_at from kokoway_private.cases pc where pc.id=p.application_id)) then raise exception 'closed' using errcode='22023'; end if;
   update kokoway_private.moving_reservations set status='customer_agreed',customer_agreed_at=now(),updated_at=now() where assignment_id=rid;
  elsif action='confirm' then
   if r.status='confirmed' then return '{"ok":true}'; end if;
   if not active or r.status<>'customer_agreed' or r.starts_at<=now() or r.starts_at>=least(c.expires_at,p.verified_until,(select pc.expires_at from kokoway_private.cases pc where pc.id=p.application_id)) or r.customer_agreed_at is null then raise exception 'closed' using errcode='22023'; end if;
   update kokoway_private.moving_reservations set status='confirmed',confirmed_at=now(),confirmed_by=actor_id,updated_at=now() where assignment_id=rid;
   insert into kokoway_private.audit(actor,action,case_id) values(actor_id,'admin_moving_confirm',c.id);
  else
   if r.status='cancelled' then return '{"ok":true}'; end if;
   if r.status='confirmed' and role_kind<>'admin' then raise exception 'closed' using errcode='22023'; end if;
   update kokoway_private.moving_reservations set status='cancelled',cancelled_at=now(),updated_at=now() where assignment_id=rid;
   if role_kind='admin' then insert into kokoway_private.audit(actor,action,case_id) values(actor_id,'admin_moving_cancel',c.id); end if;
  end if;
 end if;
 return '{"ok":true}';
end $$;
revoke all on function kokoway_private.moving_reservations_rpc(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.moving_reservations_rpc(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_moving_reservations(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.moving_reservations_rpc(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.hanport_moving_reservations(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_moving_reservations(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
