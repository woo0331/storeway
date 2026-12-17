begin;
create table if not exists kokoway_private.admin_allowlist(user_id uuid primary key, created_at timestamptz not null default now());
alter table kokoway_private.admin_allowlist enable row level security;
revoke all on kokoway_private.admin_allowlist from public,anon,authenticated;
insert into kokoway_private.admin_allowlist(user_id)
select a.id from public.account a join auth.users u on u.id=a.id
where a.role::text='admin' and u.email_confirmed_at is not null
on conflict(user_id) do nothing;
create or replace function kokoway_private.dispatch(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare c kokoway_private.cases%rowtype; k text; h bytea; rid uuid; msg text; actor uuid:=auth.uid(); is_admin boolean:=false; response jsonb; status_new text; cat text; x bigint; y bigint; 
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501'; end if;
 if jsonb_typeof(p_data)<>'object' or length(p_data::text)>8000 then raise exception 'invalid_input' using errcode='22023'; end if;
 perform kokoway_private.hit('ip:'||p_ip,60,60);
 -- Opportunistic purge; data is also excluded by expiry checks.
 delete from kokoway_private.rate_limits where created_at < now()-interval '2 days';
 delete from kokoway_private.cases where expires_at <= now();
 delete from kokoway_private.audit where created_at < now()-interval '90 days';
 if p_op='login_rate' then perform kokoway_private.hit('login:'||p_ip,3600,10); return '{"ok":true}'::jsonb; end if;
 if p_op='catalog' then
   return coalesce((select jsonb_agg(to_jsonb(z)) from (select id,category,title,provider,region,description,verified_at from kokoway_private.offers where published and verified_at>now()-interval '30 days' and (p_data->>'category' is null or category=p_data->>'category') order by verified_at desc limit 100) z),'[]'::jsonb);
 end if;
 if p_op='submit' then
   k:=p_data->>'token'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'invalid_input' using errcode='22023'; end if;
   h:=sha256(convert_to(k,'UTF8'));
   select * into c from kokoway_private.cases where token_hash=h;
   if found then return jsonb_build_object('id',c.id,'status',c.status,'created_at',c.created_at,'expires_at',c.expires_at); end if;
   perform kokoway_private.hit('submit:'||p_ip,86400,12);
   perform kokoway_private.hit('submit:global',3600,300);
   if p_data->>'consent' is distinct from '2026-12-18-v1' or p_data->>'kind' not in ('customer','partner','privacy') then raise exception 'invalid_input' using errcode='22023'; end if;
   if p_data->>'kind'='partner' and length(btrim(coalesce(p_data->>'company','')))=0 then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,company,notice)
   values(h,p_data->>'kind',p_data->>'category',p_data->>'lang',p_data->>'region',kokoway_private.clean(p_data->>'subject',120),kokoway_private.clean(p_data->>'detail',1000),kokoway_private.clean(p_data->>'company',120),'2026-12-18-v1')
   on conflict(token_hash) do nothing returning * into c;
   if c.id is null then select * into c from kokoway_private.cases where token_hash=h; end if;
   return jsonb_build_object('id',c.id,'status',c.status,'created_at',c.created_at,'expires_at',c.expires_at);
 end if;
 if p_op in ('track','reply','cancel','erase') then
   k:=p_data->>'token'; if k is null or k !~ '^[a-f0-9]{64}$' then raise exception 'not_found' using errcode='P0002'; end if;
   h:=sha256(convert_to(k,'UTF8')); select * into c from kokoway_private.cases where token_hash=h and expires_at>now() for update;
   if not found then raise exception 'not_found' using errcode='P0002'; end if;
   if p_op='erase' then if c.kind='partner' then update kokoway_private.offers set published=false where partner_case=c.id; end if; delete from kokoway_private.cases where id=c.id; return '{"erased":true}'::jsonb; end if;
   if p_op='cancel' then update kokoway_private.cases set status='cancelled',updated_at=now() where id=c.id and status not in('closed','cancelled','approved','rejected'); end if;
   if p_op='reply' then
     perform kokoway_private.hit('reply:'||encode(h,'hex'),3600,10);
     if c.status in ('closed','cancelled','rejected') then raise exception 'closed' using errcode='22023'; end if;
     if (select count(*) from kokoway_private.messages where case_id=c.id)>=100 then raise exception 'message_limit' using errcode='22023'; end if;
     msg:=kokoway_private.clean(p_data->>'text',1000);
     insert into kokoway_private.messages(case_id,author,body) values(c.id,'customer',msg);
     update kokoway_private.cases set status='reviewing',updated_at=now() where id=c.id and status in ('received','replied','reviewing');
   end if;
   select * into c from kokoway_private.cases where id=c.id;
   return (to_jsonb(c)-'token_hash'-'notice')||jsonb_build_object('messages',coalesce((select jsonb_agg(jsonb_build_object('author',author,'body',body,'created_at',created_at) order by created_at) from kokoway_private.messages where case_id=c.id),'[]'::jsonb));
 end if;
 -- Existing Storeway administrator authentication, never user-editable metadata.
 if actor is not null then
   select exists(select 1 from kokoway_private.admin_allowlist ka join public.account a on a.id=ka.user_id join auth.users u on u.id=a.id join auth.sessions ses on ses.user_id=u.id where a.id=actor and a.role::text='admin' and u.email_confirmed_at is not null and ses.id::text=auth.jwt()->>'session_id') into is_admin;
 end if;
 if not is_admin then raise exception 'forbidden' using errcode='42501'; end if;
 if p_op='admin_me' then return '{"admin":true}'::jsonb; end if;
 if p_op='admin_list' then
   return jsonb_build_object('cases',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,kind,category,lang,region,subject,company,status,created_at,updated_at,expires_at from kokoway_private.cases order by updated_at desc limit 200) z),'[]'::jsonb),'counts',coalesce((select jsonb_object_agg(status,n) from (select status,count(*) n from kokoway_private.cases group by status) s),'{}'::jsonb),'offers',coalesce((select jsonb_agg(to_jsonb(o) order by created_at desc) from kokoway_private.offers o),'[]'::jsonb),'revenue',coalesce((select jsonb_agg(to_jsonb(r) order by recorded_at desc) from kokoway_private.revenue r),'[]'::jsonb));
 end if;
 if p_op='admin_offer_hide' then
   update kokoway_private.offers set published=false where id=(p_data->>'offer_id')::uuid;
   insert into kokoway_private.audit(actor,action) values(actor,'offer_hide');return '{"ok":true}'::jsonb;
 end if;
 rid:=(p_data->>'id')::uuid; select * into c from kokoway_private.cases where id=rid for update;
 if not found then raise exception 'not_found' using errcode='P0002'; end if;
 if p_op='admin_status' then
   status_new:=p_data->>'status';
   if c.status='cancelled' or status_new not in ('reviewing','closed','replied','approved','rejected') or (status_new in ('approved','rejected') and c.kind<>'partner') then raise exception 'invalid_input' using errcode='22023'; end if;
   update kokoway_private.cases set status=status_new,updated_at=now() where id=rid; if c.kind='partner' and status_new<>'approved' then update kokoway_private.offers set published=false where partner_case=rid; end if;
   insert into kokoway_private.audit(actor,action,case_id) values(actor,'status:'||status_new,rid);
 elsif p_op='admin_reply' then
   if c.status in ('cancelled','closed') then raise exception 'closed' using errcode='22023'; end if;
   if (select count(*) from kokoway_private.messages where case_id=rid)>=100 then raise exception 'message_limit' using errcode='22023'; end if;
   msg:=kokoway_private.clean(p_data->>'text',1000);
   insert into kokoway_private.messages(case_id,author,body) values(rid,'operator',msg);
   update kokoway_private.cases set status=case when status in ('approved','rejected') then status else 'replied' end,updated_at=now() where id=rid;
   insert into kokoway_private.audit(actor,action,case_id) values(actor,'reply',rid);
 elsif p_op='admin_offer' then
   if c.kind<>'partner' or c.status<>'approved' or c.category='general' or p_data->>'verified' is distinct from 'true' then raise exception 'invalid_input' using errcode='22023'; end if;
   insert into kokoway_private.offers(partner_case,category,title,provider,region,description,published,verified_at)
   values(c.id,c.category,kokoway_private.clean(p_data->>'title',120),c.company,c.region,kokoway_private.clean(p_data->>'description',1000),true,now());
   insert into kokoway_private.audit(actor,action,case_id) values(actor,'offer_publish',rid);
 elsif p_op='admin_revenue' then
   if c.kind<>'customer' or c.status<>'closed' then raise exception 'invalid_input' using errcode='22023'; end if;
   x:=(p_data->>'amount')::bigint;y:=(p_data->>'commission')::bigint;
   insert into kokoway_private.revenue(case_id,amount_krw,commission_krw,note) values(rid,x,y,kokoway_private.clean(p_data->>'note',300))
   on conflict(case_id) do update set amount_krw=excluded.amount_krw,commission_krw=excluded.commission_krw,note=excluded.note,recorded_at=now();
   insert into kokoway_private.audit(actor,action,case_id) values(actor,'revenue_record',rid);
 elsif p_op<>'admin_detail' then raise exception 'invalid_input' using errcode='22023'; end if;
 select * into c from kokoway_private.cases where id=rid;
 return (to_jsonb(c)-'token_hash')||jsonb_build_object('messages',coalesce((select jsonb_agg(jsonb_build_object('author',author,'body',body,'created_at',created_at) order by created_at) from kokoway_private.messages where case_id=rid),'[]'::jsonb));
end $$;

revoke all on function kokoway_private.dispatch(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.dispatch(text,text,jsonb,text) to anon,authenticated;
notify pgrst,'reload schema';
commit;
