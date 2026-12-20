-- Additive customer-care workflow. No new contact information, free-text internal notes or login.
begin;
create table if not exists kokoway_private.cs_tasks(
 case_id uuid primary key references kokoway_private.cases(id) on delete cascade,
 priority text not null check(priority in ('normal','high')),
 lane text not null check(lane in ('cs','ops')),
 followup_on date,
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default now()
);
create table if not exists kokoway_private.cs_reply_events(
 case_id uuid not null references kokoway_private.cases(id) on delete cascade,
 author text not null check(author in ('customer','operator')),
 request_id uuid not null, body_hash bytea not null,
 primary key(case_id,author,request_id)
);
alter table kokoway_private.cs_tasks enable row level security;
alter table kokoway_private.cs_reply_events enable row level security;
revoke all on kokoway_private.cs_tasks,kokoway_private.cs_reply_events from public,anon,authenticated;

create or replace function kokoway_private.customer_care(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 c kokoway_private.cases%rowtype; t kokoway_private.cs_tasks%rowtype; previous_hash bytea;
 token text; msg text; who text; req uuid; result jsonb; h bytea;
 f text; language_filter text; page_offset int; priority_value text; lane_value text; due date; expected int;
 today date := (now() at time zone 'Asia/Seoul')::date;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>8000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('cs:'||p_ip,60,45);
 if p_op in ('admin_cs_queue','admin_cs_update','admin_reply_safe') then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);
 end if;
 if p_op in ('receipt_reply_safe','admin_reply_safe') then
   if p_op='receipt_reply_safe' then
    token:=p_data->>'token';
    if token is null or token !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
    select * into c from kokoway_private.cases where token_hash=sha256(convert_to(token,'UTF8')) and expires_at>now() for update;
    who:='customer';
   else
    select * into c from kokoway_private.cases where id=(p_data->>'id')::uuid and expires_at>now() for update;
    who:='operator';
   end if;
   if c.id is null then raise exception 'not_found' using errcode='P0002'; end if;
   req:=(p_data->>'request_id')::uuid; msg:=p_data->>'text';
   if req is null or msg is null or length(msg)<1 or length(msg)>1000 then raise exception 'invalid_input' using errcode='22023'; end if;
   h:=sha256(convert_to(msg,'UTF8'));
   select body_hash into previous_hash from kokoway_private.cs_reply_events where case_id=c.id and author=who and request_id=req;
   if found then
    if previous_hash<>h then raise exception 'invalid_input' using errcode='22023'; end if;
    return kokoway_private.dispatch(p_key,case when who='operator' then 'admin_detail' else 'track' end,p_data-'request_id'-'text',p_ip);
   end if;
   result:=kokoway_private.dispatch(p_key,case when who='operator' then 'admin_reply' else 'reply' end,p_data-'request_id',p_ip);
   insert into kokoway_private.cs_reply_events(case_id,author,request_id,body_hash) values(c.id,who,req,h);
   return result;
 elsif p_op='admin_cs_update' then
   priority_value:=p_data->>'priority';lane_value:=p_data->>'lane';expected:=(p_data->>'revision')::int;
   due:=nullif(p_data->>'followup_on','')::date;
   if priority_value is null or priority_value not in ('normal','high') or lane_value is null or lane_value not in ('cs','ops') or expected is null or expected<0 then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into c from kokoway_private.cases where id=(p_data->>'id')::uuid and kind='customer' and expires_at>now() and status not in ('cancelled','closed','rejected') for update;
   if c.id is null then raise exception 'not_found' using errcode='P0002'; end if;
   if due is not null and (due> (c.expires_at at time zone 'Asia/Seoul')::date or due>today+30) then raise exception 'invalid_input' using errcode='22023'; end if;
   select * into t from kokoway_private.cs_tasks where case_id=c.id;
   if coalesce(t.revision,0)<>expected then
     if t.priority=priority_value and t.lane=lane_value and t.followup_on is not distinct from due then return '{"ok":true}'; end if;
     raise exception 'conflict' using errcode='40001';
   end if;
   insert into kokoway_private.cs_tasks(case_id,priority,lane,followup_on) values(c.id,priority_value,lane_value,due)
    on conflict(case_id) do update set priority=excluded.priority,lane=excluded.lane,followup_on=excluded.followup_on,revision=kokoway_private.cs_tasks.revision+1,updated_at=now();
   return '{"ok":true}';
 elsif p_op='admin_cs_queue' then
   f:=coalesce(p_data->>'filter','all');language_filter:=coalesce(p_data->>'lang','all');page_offset:=coalesce((p_data->>'offset')::int,0);
   if f not in ('all','waiting','late','due','high','expiring','replied','closed') or language_filter !~ '^(all|[a-z]{2,3}(-[A-Z]{2})?)$' or page_offset<0 or page_offset>100000 then raise exception 'invalid_input' using errcode='22023'; end if;
   with base as (
    select c.id,c.subject,c.category,c.region,c.lang,c.status,c.created_at,c.updated_at,c.expires_at,
      coalesce(t.priority,'normal') priority,coalesce(t.lane,'cs') lane,t.followup_on,coalesce(t.revision,0) revision,
      c.status not in ('closed','cancelled','rejected') active,
      coalesce(m.customer_last,c.created_at) last_customer_at,m.operator_last last_operator_at
    from kokoway_private.cases c left join kokoway_private.cs_tasks t on t.case_id=c.id
    left join lateral (select max(created_at) filter(where author='customer') customer_last,max(created_at) filter(where author='operator') operator_last from kokoway_private.messages where case_id=c.id) m on true
    where c.kind='customer' and c.expires_at>now()
   ), flagged as (
    select *, active and (last_operator_at is null or last_customer_at>last_operator_at) waiting,
    active and followup_on is not null and followup_on<=today due,
    active and expires_at<=now()+interval '3 days' expiring
    from base
   ), tagged as (
    select *, waiting and last_customer_at<=now()-interval '24 hours' late from flagged
   ), filtered as (
    select * from tagged where (language_filter='all' or lang=language_filter) and
    case f when 'all' then active when 'waiting' then waiting when 'late' then late when 'due' then due when 'high' then active and priority='high' when 'expiring' then expiring when 'replied' then active and not waiting when 'closed' then not active else false end
   )
   select jsonb_build_object('counts',(select jsonb_build_object('active',count(*) filter(where active),'waiting',count(*) filter(where waiting),'late',count(*) filter(where late),'due',count(*) filter(where due),'expiring',count(*) filter(where expiring),'closed',count(*) filter(where not active)) from tagged),
     'total',(select count(*) from filtered),'today',today,'rows',coalesce((select jsonb_agg(to_jsonb(q)) from (select * from filtered order by late desc,due desc,(priority='high') desc,expiring desc,waiting desc,updated_at desc,id limit 50 offset page_offset) q),'[]'::jsonb)) into result;
   return result;
 end if;
 raise exception 'invalid_input' using errcode='22023';
end $$;
revoke all on function kokoway_private.customer_care(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.customer_care(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_customer_care(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.customer_care(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_customer_care(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_customer_care(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
