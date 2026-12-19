-- Additive, KokoWay-only. Existing receipt and vault APIs remain unchanged.
begin;
create table if not exists kokoway_private.vault_thread_grants (
 vault_id uuid not null, case_id uuid not null, consent text not null check(consent='vault-thread-v1'), created_at timestamptz not null default now(),
 primary key(vault_id,case_id),
 foreign key(vault_id,case_id) references kokoway_private.vault_cases(vault_id,case_id) on delete cascade
);
create index if not exists kw_vault_thread_case_idx on kokoway_private.vault_thread_grants(case_id);
create table if not exists kokoway_private.vault_thread_sends (
 case_id uuid not null references kokoway_private.cases(id) on delete cascade,
 request_id uuid not null, message_id uuid not null references kokoway_private.messages(id) on delete cascade,
 primary key(case_id,request_id)
);
alter table kokoway_private.vault_thread_grants enable row level security;
alter table kokoway_private.vault_thread_sends enable row level security;
revoke all on kokoway_private.vault_thread_grants,kokoway_private.vault_thread_sends from public,anon,authenticated;
create or replace function kokoway_private.customer_threads(p_key text,p_op text,p_data jsonb,p_ip text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v kokoway_private.vaults%rowtype; c kokoway_private.cases%rowtype;
 k text; rid uuid; nonce uuid; msg text; mid uuid;
begin
 -- The existing server gate and the customer's high-entropy bearer keys are both required.
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if p_data is null or jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>5000 then raise exception 'invalid_input' using errcode='22023'; end if;
 if p_op not in ('vault_thread_list','vault_thread_enable','vault_thread_read','vault_thread_reply','vault_thread_revoke','receipt_thread_revoke') or p_op is null then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('ip:'||p_ip,60,60);
 if p_op='receipt_thread_revoke' then
   k:=p_data->>'token';
   if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now() for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   delete from kokoway_private.vault_thread_grants where case_id=c.id;
   return '{"ok":true}'::jsonb;
 end if;
 k:=p_data->>'vault';
 if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
 select * into v from kokoway_private.vaults where token_hash=sha256(convert_to(k,'UTF8')) and expires_at>now() for update;
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='vault_thread_list' then
   return jsonb_build_object('ids',coalesce((select jsonb_agg(g.case_id) from kokoway_private.vault_thread_grants g join kokoway_private.cases q on q.id=g.case_id where g.vault_id=v.id and q.kind='customer' and q.expires_at>now()),'[]'::jsonb));
 end if;
 if p_op='vault_thread_enable' then
   if p_data->>'consent' is distinct from 'vault-thread-v1' then raise exception 'invalid_input' using errcode='22023'; end if;
   k:=p_data->>'token';
   if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   select * into c from kokoway_private.cases where token_hash=sha256(convert_to(k,'UTF8')) and kind='customer' and expires_at>now() for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if not exists(select 1 from kokoway_private.vault_cases where vault_id=v.id and case_id=c.id) and (select count(*) from kokoway_private.vault_cases where vault_id=v.id)>=50 then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.vault_cases(vault_id,case_id) values(v.id,c.id) on conflict do nothing;
   insert into kokoway_private.vault_thread_grants(vault_id,case_id,consent) values(v.id,c.id,'vault-thread-v1') on conflict do nothing;
   return jsonb_build_object('id',c.id);
 end if;
 if coalesce(p_data->>'case_id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then raise exception 'not_found' using errcode='P0002'; end if;
 rid:=(p_data->>'case_id')::uuid;
 -- Lock the original case before reading the grant, so a concurrent revocation cannot race a reply.
 select q.* into c from kokoway_private.cases q join kokoway_private.vault_cases vc on vc.case_id=q.id and vc.vault_id=v.id where q.id=rid and q.kind='customer' and q.expires_at>now() for update of q;
 if not found or not exists(select 1 from kokoway_private.vault_thread_grants g where g.vault_id=v.id and g.case_id=c.id) then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='vault_thread_revoke' then
   delete from kokoway_private.vault_thread_grants where vault_id=v.id and case_id=c.id;
   return '{"ok":true}'::jsonb;
 end if;
 if p_op='vault_thread_reply' then
   if coalesce(p_data->>'request_id','') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then raise exception 'invalid_input' using errcode='22023'; end if;
   nonce:=(p_data->>'request_id')::uuid;
   if not exists(select 1 from kokoway_private.vault_thread_sends where case_id=c.id and request_id=nonce) then
     if c.status in ('closed','cancelled','rejected') then raise exception 'closed' using errcode='22023'; end if;
     perform kokoway_private.hit('reply:'||encode(c.token_hash,'hex'),3600,10);
     if (select count(*) from kokoway_private.messages where case_id=c.id)>=100 then raise exception 'message_limit' using errcode='22023'; end if;
     msg:=kokoway_private.clean(p_data->>'text',1000);
     if length(msg)=0 then raise exception 'invalid_input' using errcode='22023'; end if;
     insert into kokoway_private.messages(case_id,author,body) values(c.id,'customer',msg) returning id into mid;
     insert into kokoway_private.vault_thread_sends(case_id,request_id,message_id) values(c.id,nonce,mid);
     update kokoway_private.cases set status='reviewing',updated_at=now() where id=c.id and status in ('received','replied','reviewing') returning * into c;
   end if;
 end if;
 return jsonb_build_object('id',c.id,'category',c.category,'subject',c.subject,'detail',c.detail,'region',c.region,'lang',c.lang,'status',c.status,'created_at',c.created_at,'updated_at',c.updated_at,'expires_at',c.expires_at,'messages',coalesce((select jsonb_agg(jsonb_build_object('author',m.author,'body',m.body,'created_at',m.created_at) order by m.created_at,m.id) from kokoway_private.messages m where m.case_id=c.id),'[]'::jsonb));
end $$;
revoke all on function kokoway_private.customer_threads(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.customer_threads(text,text,jsonb,text) to anon,authenticated;
create or replace function public.kokoway_customer_threads(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$ select kokoway_private.customer_threads(p_key,p_op,p_data,p_ip) $$;
revoke all on function public.kokoway_customer_threads(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.kokoway_customer_threads(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
