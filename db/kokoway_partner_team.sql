-- Team roster and internal allocation. Existing approved company key is the sole
-- credential; individual staff authentication is deliberately not enabled.
begin;
create table if not exists kokoway_private.partner_staff (
 id uuid primary key, partner_case uuid not null references kokoway_private.cases(id) on delete cascade,
 label text not null check(length(label) between 1 and 40),
 role text not null check(role in ('manager','support','field','product','finance','viewer','custom')),
 permissions text[] not null check(cardinality(permissions) between 1 and 6 and permissions <@ array['customers','work','products','appointments','finance','reports']),
 active boolean not null default true, revision int not null default 1 check(revision>0),
 updated_at timestamptz not null default now(), unique(partner_case,id)
);
create unique index if not exists kw_staff_label on kokoway_private.partner_staff(partner_case,lower(label));
create sequence if not exists kokoway_private.partner_task_revision;
revoke all on sequence kokoway_private.partner_task_revision from public,anon,authenticated;
create table if not exists kokoway_private.partner_staff_tasks (
 assignment_id uuid primary key references kokoway_private.assignments(id) on delete cascade,
 partner_case uuid not null references kokoway_private.cases(id) on delete cascade,
 staff_id uuid not null, stage text not null default 'todo' check(stage in ('todo','doing','done')),
 revision int not null default nextval('kokoway_private.partner_task_revision') check(revision>0), updated_at timestamptz not null default now(),
 foreign key(partner_case,staff_id) references kokoway_private.partner_staff(partner_case,id) on delete cascade
);
create index if not exists kw_staff_tasks on kokoway_private.partner_staff_tasks(partner_case,staff_id,stage);
create table if not exists kokoway_private.partner_staff_audit (
 id bigint generated always as identity primary key, partner_case uuid not null references kokoway_private.cases(id) on delete cascade,
 event text not null check(event in ('staff_added','staff_changed','task_assigned','task_released','task_stage','auto_assigned')),
 staff_label text, assignment_id uuid references kokoway_private.assignments(id) on delete cascade, created_at timestamptz not null default now()
);
create index if not exists kw_staff_audit on kokoway_private.partner_staff_audit(partner_case,id desc);
alter table kokoway_private.partner_staff enable row level security;
alter table kokoway_private.partner_staff_tasks enable row level security;
alter table kokoway_private.partner_staff_audit enable row level security;
revoke all on kokoway_private.partner_staff,kokoway_private.partner_staff_tasks,kokoway_private.partner_staff_audit from public,anon,authenticated;

create or replace function kokoway_private.partner_team(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare c kokoway_private.cases%rowtype; s kokoway_private.partner_staff%rowtype; t kokoway_private.partner_staff_tasks%rowtype;
 a kokoway_private.assignments%rowtype; v uuid; k text; rid uuid; sid uuid; perms text[]; r text; lbl text; enabled boolean; expected int; st text; event text; n int; released int;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>4000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('team:'||p_ip,60,60);
 -- Never accept an employee ID as a credential or a client-selected actor.
 if p_op not in ('partner_team_dashboard','partner_team_staff','partner_team_task','partner_team_auto') then raise exception 'invalid_input' using errcode='22023';end if;
 k:=p_data->>'token';
 if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002';end if;
 select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='partner' and status='approved' and expires_at>now() and category<>'general' for update;
 if c.id is null then raise exception 'not_found' using errcode='P0002';end if;
 select p.id into v from kokoway_private.providers p where p.application_id=c.id;
 if p_op='partner_team_dashboard' then
  return jsonb_build_object('company',c.company,'category',c.category,'staff_access','deferred',
   'staff',coalesce((select jsonb_agg(to_jsonb(q) order by q.active desc,q.label) from (select id,label,role,permissions,active,revision,updated_at from kokoway_private.partner_staff where partner_case=c.id) q),'[]'::jsonb),
   'counts',jsonb_build_object('open',(select count(*) from kokoway_private.assignments a join kokoway_private.cases x on x.id=a.case_id where a.provider_id=v and a.status in ('assigned','accepted','reported','confirmed','disputed') and a.consent='match-v1' and x.expires_at>now() and x.status not in ('closed','cancelled')),
    'unassigned',(select count(*) from kokoway_private.assignments a join kokoway_private.cases x on x.id=a.case_id left join kokoway_private.partner_staff_tasks t on t.assignment_id=a.id where a.provider_id=v and a.status in ('assigned','accepted','reported','confirmed','disputed') and a.consent='match-v1' and x.expires_at>now() and x.status not in ('closed','cancelled') and t.assignment_id is null)),
   'tasks',coalesce((select jsonb_agg(to_jsonb(q)) from (select a.id,a.status,a.deadline,a.created_at,x.lang,x.region,t.staff_id,coalesce(t.stage,'todo') stage,coalesce(t.revision,0) revision
    from kokoway_private.assignments a join kokoway_private.cases x on x.id=a.case_id left join kokoway_private.partner_staff_tasks t on t.assignment_id=a.id and t.partner_case=c.id
    where a.provider_id=v and a.consent='match-v1' and x.expires_at>now() and x.status not in ('closed','cancelled') and a.status in ('assigned','accepted','reported','confirmed','disputed')
    order by a.deadline,a.id limit 100) q),'[]'::jsonb),
   'audit',coalesce((select jsonb_agg(to_jsonb(q)) from (select event,staff_label,created_at from kokoway_private.partner_staff_audit where partner_case=c.id order by id desc limit 50) q),'[]'::jsonb));
 end if;
 if p_op='partner_team_staff' then
  rid:=(p_data->>'id')::uuid; expected:=(p_data->>'revision')::int;
  if rid is null or expected is null or expected<0 or jsonb_typeof(p_data->'active') is distinct from 'boolean' then raise exception 'invalid_input' using errcode='22023';end if;
  lbl:=kokoway_private.clean(p_data->>'label',40);r:=p_data->>'role';enabled:=(p_data->>'active')::boolean;
  if lbl is null or lbl !~ '^[[:alnum:] _.-]{1,40}$' or r is null or r not in ('manager','support','field','product','finance','viewer','custom') or jsonb_typeof(p_data->'permissions') is distinct from 'array' then raise exception 'invalid_input' using errcode='22023';end if;
  select array_agg(distinct p order by p) into perms from jsonb_array_elements_text(p_data->'permissions') p;
  if perms is null or cardinality(perms) not between 1 and 6 or not perms <@ array['customers','work','products','appointments','finance','reports'] or ('work'=any(perms) and not 'customers'=any(perms)) then raise exception 'invalid_input' using errcode='22023';end if;
  if r<>'custom' and perms is distinct from (case r
   when 'manager' then array['appointments','customers','finance','products','reports','work']
   when 'support' then array['appointments','customers','work']
   when 'field' then array['appointments','customers','work']
   when 'product' then array['products']
   when 'finance' then array['finance','reports']
   when 'viewer' then array['reports'] end) then raise exception 'invalid_input' using errcode='22023';end if;
  select * into s from kokoway_private.partner_staff where id=rid and partner_case=c.id for update;
  if s.id is not null then
   if s.label=lbl and s.role=r and s.permissions=perms and s.active=enabled then return jsonb_build_object('id',rid,'revision',s.revision);end if;
   if s.revision<>expected then raise exception 'conflict' using errcode='40001';end if;
   update kokoway_private.partner_staff set label=lbl,role=r,permissions=perms,active=enabled,revision=revision+1,updated_at=now() where id=rid;
   event:='staff_changed';
  else
   if expected<>0 or exists(select 1 from kokoway_private.partner_staff where id=rid) or (select count(*) from kokoway_private.partner_staff where partner_case=c.id)>=100 then raise exception 'invalid_input' using errcode='22023';end if;
   insert into kokoway_private.partner_staff(id,partner_case,label,role,permissions,active) values(rid,c.id,lbl,r,perms,enabled);
   event:='staff_added';
  end if;
  -- Suspended staff or removal of work permission releases live assignments.
  if not enabled or not 'work'=any(perms) then
   with gone as (delete from kokoway_private.partner_staff_tasks where partner_case=c.id and staff_id=rid returning assignment_id)
   insert into kokoway_private.partner_staff_audit(partner_case,event,staff_label,assignment_id) select c.id,'task_released',lbl,assignment_id from gone;
  end if;
  insert into kokoway_private.partner_staff_audit(partner_case,event,staff_label) values(c.id,event,lbl);
  return jsonb_build_object('id',rid);
 end if;
 if p_op='partner_team_auto' then
  n:=0;
  -- At most 50 active, consented, unallocated items per explicit request.
  for a in select a.* from kokoway_private.assignments a join kokoway_private.cases x on x.id=a.case_id where a.provider_id=v and a.consent='match-v1' and a.status in ('assigned','accepted','reported','confirmed','disputed') and x.expires_at>now() and x.status not in ('closed','cancelled') and not exists(select 1 from kokoway_private.partner_staff_tasks t where t.assignment_id=a.id) order by a.deadline,a.id limit 50 for update of a loop
   select s0.* into s from kokoway_private.partner_staff s0 where s0.partner_case=c.id and s0.active and 'work'=any(s0.permissions)
    order by (select count(*) from kokoway_private.partner_staff_tasks t join kokoway_private.assignments a0 on a0.id=t.assignment_id join kokoway_private.cases x on x.id=a0.case_id where t.staff_id=s0.id and t.stage<>'done' and a0.status in ('assigned','accepted','reported','confirmed','disputed') and x.expires_at>now() and x.status not in ('closed','cancelled')),s0.id limit 1;
   if s.id is null then exit;end if;
   insert into kokoway_private.partner_staff_tasks(assignment_id,partner_case,staff_id) values(a.id,c.id,s.id);
   insert into kokoway_private.partner_staff_audit(partner_case,event,staff_label,assignment_id) values(c.id,'auto_assigned',s.label,a.id);n:=n+1;
  end loop;
  return jsonb_build_object('allocated',n);
 end if;
 rid:=(p_data->>'id')::uuid;expected:=(p_data->>'revision')::int;sid:=nullif(p_data->>'staff_id','')::uuid;st:=p_data->>'stage';
 if rid is null or expected is null or st is null or st not in ('todo','doing','done') then raise exception 'invalid_input' using errcode='22023';end if;
 select a0.* into a from kokoway_private.assignments a0 join kokoway_private.cases x on x.id=a0.case_id where a0.id=rid and a0.provider_id=v and a0.consent='match-v1' and a0.status in ('assigned','accepted','reported','confirmed','disputed') and x.expires_at>now() and x.status not in ('closed','cancelled') for update of a0;
 if a.id is null then raise exception 'not_found' using errcode='P0002';end if;
 select * into t from kokoway_private.partner_staff_tasks where assignment_id=rid and partner_case=c.id for update;
 if sid is null then
  if t.assignment_id is null then return '{"released":true}'::jsonb;end if;
  if t.revision<>expected then raise exception 'conflict' using errcode='40001';end if;
  select * into s from kokoway_private.partner_staff where id=t.staff_id and partner_case=c.id;
  delete from kokoway_private.partner_staff_tasks where assignment_id=rid and partner_case=c.id;
  event:='task_released';
 else
  select * into s from kokoway_private.partner_staff where id=sid and partner_case=c.id and active and 'work'=any(permissions);
  if s.id is null then raise exception 'not_found' using errcode='P0002';end if;
  if t.assignment_id is not null and t.staff_id=sid and t.stage=st then return '{"updated":true}'::jsonb;end if;
  if coalesce(t.revision,0)<>expected then raise exception 'conflict' using errcode='40001';end if;
  -- A changed handler always starts a new internal work stage.
  if t.staff_id is distinct from sid and st<>'todo' then raise exception 'invalid_input' using errcode='22023';end if;
  if t.assignment_id is null then
   insert into kokoway_private.partner_staff_tasks(assignment_id,partner_case,staff_id,stage) values(rid,c.id,sid,st);
  else
   update kokoway_private.partner_staff_tasks set staff_id=sid,stage=st,revision=nextval('kokoway_private.partner_task_revision'),updated_at=now() where assignment_id=rid and partner_case=c.id;
  end if;
  event:=case when t.staff_id is distinct from sid then 'task_assigned' else 'task_stage' end;
 end if;
 insert into kokoway_private.partner_staff_audit(partner_case,event,staff_label,assignment_id) values(c.id,event,s.label,rid);
 return '{"updated":true}'::jsonb;
end $$;
revoke all on function kokoway_private.partner_team(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.partner_team(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_partner_team(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.partner_team(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.kokoway_partner_team(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_partner_team(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
