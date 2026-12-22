begin;
-- Independent HANPORT member accounts. Recovery codes and sessions are 256-bit random secrets; only hashes persist.
create table if not exists kokoway_private.hp_members(id uuid primary key default gen_random_uuid(), recovery_hash bytea unique not null, restricted boolean not null default false, created_at timestamptz default now(), phone_hash bytea unique, phone_verified_at timestamptz);
create table if not exists kokoway_private.hp_sessions(token_hash bytea primary key, member_id uuid not null references kokoway_private.hp_members(id) on delete cascade, expires_at timestamptz not null);
create table if not exists kokoway_private.hp_documents(member_id uuid references kokoway_private.hp_members(id) on delete cascade, kind text check(kind in ('profile','planner','answers','favorites','preferences')), payload jsonb not null check(length(payload::text)<=28000), rev int not null default 1, primary key(member_id,kind));
create table if not exists kokoway_private.hp_posts(id uuid primary key, owner uuid references kokoway_private.hp_members(id) on delete cascade not null, kind text not null check(kind in ('used','connect')), title text not null, description text not null, region text not null check(region in ('seoul','metro','other')), lang text not null check(lang in ('ko','en','vi','zh-CN','ja','other')), category text not null, detail jsonb not null, price bigint, state text not null default 'pending' check(state in ('pending','approved','held','rejected','closed','completed')), risk text[] not null default '{}', rev int not null default 1, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(owner,kind,id));
create table if not exists kokoway_private.hp_actions(post_id uuid references kokoway_private.hp_posts(id) on delete cascade, member_id uuid references kokoway_private.hp_members(id) on delete cascade, status text not null check(status in ('requested','approved','waitlisted','cancelled','declined','buyer_confirmed','completed')), owner_confirmed boolean not null default false, member_confirmed boolean not null default false, created_at timestamptz default now(), primary key(post_id,member_id));
create table if not exists kokoway_private.hp_reviews(post_id uuid references kokoway_private.hp_posts(id) on delete cascade, member_id uuid references kokoway_private.hp_members(id) on delete cascade, rating int not null check(rating between 1 and 5), ratings jsonb not null, text text not null, state text not null default 'pending' check(state in ('pending','approved','held')), created_at timestamptz default now(), primary key(post_id,member_id));
create table if not exists kokoway_private.hp_reports(post_id uuid references kokoway_private.hp_posts(id) on delete cascade, reporter uuid references kokoway_private.hp_members(id) on delete cascade, reason text not null, state text not null default 'open' check(state in ('open','closed')), created_at timestamptz default now(), resolved_at timestamptz, primary key(post_id,reporter));
create table if not exists kokoway_private.hp_blocks(member_id uuid references kokoway_private.hp_members(id) on delete cascade, blocked uuid references kokoway_private.hp_members(id) on delete cascade, primary key(member_id,blocked), check(member_id<>blocked));
create table if not exists kokoway_private.hp_messages(id uuid primary key, post_id uuid not null, sender uuid not null references kokoway_private.hp_members(id) on delete cascade, participant uuid not null, body text not null, created_at timestamptz default now(), foreign key(post_id,participant) references kokoway_private.hp_actions(post_id,member_id) on delete cascade);
create table if not exists kokoway_private.hp_notices(member_id uuid references kokoway_private.hp_members(id) on delete cascade, notice_key text, kind text not null, title text not null, href text not null, created_at timestamptz default now(), read_at timestamptz, deleted boolean not null default false, primary key(member_id,notice_key));
create table if not exists kokoway_private.hp_facilities(id uuid primary key, name text not null, category text not null, region text not null, address text not null, lat double precision not null check(lat between 32 and 39), lng double precision not null check(lng between 124 and 132), phone text, hours text, languages text[], services text, price text, source_url text not null, checked_at date not null, partner_case uuid references kokoway_private.cases(id), state text not null default 'held' check(state in ('approved','held')));
create table if not exists kokoway_private.hp_receipt_links(member_id uuid references kokoway_private.hp_members(id) on delete cascade, case_id uuid references kokoway_private.cases(id) on delete cascade, proof_hash bytea not null, linked_at timestamptz default now(), primary key(member_id,case_id));
create table if not exists kokoway_private.hp_push(member_id uuid references kokoway_private.hp_members(id) on delete cascade, endpoint text primary key, last_sent timestamptz, created_at timestamptz default now());
create table if not exists kokoway_private.hp_health(id boolean primary key default true check(id), last_run_at timestamptz not null);
do $$declare t text;begin foreach t in array array['hp_members','hp_sessions','hp_documents','hp_posts','hp_actions','hp_reviews','hp_reports','hp_blocks','hp_messages','hp_notices','hp_facilities','hp_receipt_links','hp_push','hp_health'] loop execute format('alter table kokoway_private.%I enable row level security',t);execute format('revoke all on kokoway_private.%I from public,anon,authenticated',t);end loop;end$$;
create index if not exists hp_posts_browse on kokoway_private.hp_posts(kind,state,region,created_at desc);
create index if not exists hp_actions_member on kokoway_private.hp_actions(member_id);
create index if not exists hp_documents_kind on kokoway_private.hp_documents(kind);
create index if not exists hp_notices_member_recent on kokoway_private.hp_notices(member_id,created_at desc);
-- Only approved posts from non-restricted accounts. Contact, private addresses, external links and payments excluded.
create or replace function kokoway_private.hp_public_text(s text,n int) returns text language plpgsql immutable set search_path='' as $$
begin s:=trim(coalesce(s,''));if length(s)<1 or length(s)>n or s~*'(https?://|www\.|[[:alnum:]_.+-]+@[[:alnum:].-]+\.[a-z]{2,}|[0-9][0-9 ()-]{7,}[0-9]|카카오톡|텔레그램|whatsapp|line id|wechat|계좌번호|여권번호|외국인등록번호|신분증)' then raise exception 'personal_data' using errcode='22023';end if;return s;end$$;
revoke all on function kokoway_private.hp_public_text(text,int) from public,anon,authenticated;
create or replace function kokoway_private.hp_notify(mid uuid) returns void language plpgsql security invoker set search_path='' as $$
#variable_conflict use_column
declare p jsonb;pr jsonb;t jsonb;k text;due date;delta int;notice text;reg text;lk text;last_day date:=(now() at time zone 'Asia/Seoul')::date;
begin
 select payload into p from kokoway_private.hp_documents where member_id=mid and kind='preferences';
 if p is null then return;end if;
 select payload into pr from kokoway_private.hp_documents where member_id=mid and kind='profile';
 reg:=coalesce(pr->>'region','all');lk:=coalesce(pr->>'lang','all');
 if p->'categories' ? 'deadline' then
  for t in select value from jsonb_array_elements(coalesce((select payload->'items' from kokoway_private.hp_documents where member_id=mid and kind='planner'),'[]')) loop
   if t->>'done'='true' or coalesce(t->>'date','')='' then continue;end if;
   due:=(t->>'date')::date;
   if t->>'monthly'='true' and due<last_day then
    due:=date_trunc('month',last_day)::date+least(extract(day from (t->>'date')::date)::int-1,extract(day from (date_trunc('month',last_day)+interval '1 month - 1 day'))::int-1);
    if due<last_day then due:=(date_trunc('month',last_day)+interval '1 month')::date+least(extract(day from (t->>'date')::date)::int-1,extract(day from (date_trunc('month',last_day)+interval '2 month - 1 day'))::int-1);end if;
   end if;
   delta:=due-last_day;
   if coalesce(t->'reminders','[]') @> jsonb_build_array(delta) then
    insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href) values(mid,'due:'||(t->>'id')||':'||due||':'||delta,'deadline',left(t->>'title',100),'/life-plan') on conflict do nothing;
   end if;
  end loop;
 end if;
 if p->'categories' ? 'used' then
  insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href)
  select mid,'price:'||x.id||':'||x.price,'price',x.title,'/market?member=1'
  from kokoway_private.hp_posts x join kokoway_private.hp_members mm on mm.id=x.owner
  join lateral jsonb_array_elements(coalesce((select payload->'items' from kokoway_private.hp_documents where member_id=mid and kind='favorites'),'[]')) f on f->>'id'=x.id::text and f->>'kind'='used'
  where x.kind='used' and x.state='approved' and not mm.restricted and x.price<(f->>'price')::bigint and f->>'price' is not null
   and not exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=mid and b.blocked=x.owner) or (b.member_id=x.owner and b.blocked=mid))
  on conflict do nothing;
 end if;
 if p->'categories' ? 'consultation' then
  insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href)
  select mid,'reply:'||mm.id,'consultation','HANPORT · 상담 답변 / Consultation reply','/inbox'
  from kokoway_private.hp_receipt_links l join kokoway_private.cases c on c.id=l.case_id and c.token_hash=l.proof_hash join kokoway_private.messages mm on mm.case_id=c.id and mm.author='operator'
  where l.member_id=mid and c.expires_at>now() and c.status not in ('cancelled','closed') and mm.created_at>=l.linked_at-interval '7 days'
  on conflict do nothing;
 end if;
 if p->'categories' ? 'provider' and p->>'marketing'='true' then
  insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href)
  select mid,'provider:'||o.id||':'||o.verified_at,'provider',o.title,'/listing?id='||o.id
  from jsonb_array_elements(coalesce((select payload->'items' from kokoway_private.hp_documents where member_id=mid and kind='favorites'),'[]')) f
  join kokoway_private.offers source on source.id::text=f->>'id' and f->>'kind'='provider'
  join kokoway_private.offers o on o.partner_case=source.partner_case and o.verified_at>now()-interval '7 days'
  where kokoway_private.market_listing(o.id) is not null
  on conflict do nothing;
 end if;
 -- No unsolicited advertising: only explicitly opted-in promotional notices.
 insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href)
 select mid,'post:'||x.id||':'||x.rev,x.kind,x.title,case x.kind when 'used' then '/market?member=1' else '/club?member=1' end
 from kokoway_private.hp_posts x join kokoway_private.hp_members m on m.id=x.owner
 where x.state='approved' and not m.restricted and x.owner<>mid and p->'categories' ? x.kind and (reg='all' or x.region=reg) and (lk='all' or lk=x.lang) and x.updated_at>now()-interval '7 days'
 and (x.price is null or coalesce((p->>'maxPrice')::bigint,0)=0 or x.price<=(p->>'maxPrice')::bigint)
 and not exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=mid and b.blocked=x.owner) or (b.member_id=x.owner and b.blocked=mid))
 on conflict do nothing;
 insert into kokoway_private.hp_notices(member_id,notice_key,kind,title,href)
 select mid,'offer:'||o.id||':'||o.verified_at,o.category,o.title,'/listing?id='||o.id
 from kokoway_private.offers o join kokoway_private.cases c on c.id=o.partner_case
 where o.published and o.verified_at>now()-interval '7 days' and c.kind='partner' and c.status='approved' and c.expires_at>now()
 and p->'categories' ? o.category and (reg='all' or o.region=reg) and (lk='all' or exists(select 1 from kokoway_private.offer_terms ot where ot.offer_id=o.id and ot.verified_at>now()-interval '30 days' and lk=any(ot.languages))) and kokoway_private.market_listing(o.id) is not null
 and (o.category<>'jobs' or coalesce((p->>'minSalary')::bigint,0)=0 or exists(select 1 from kokoway_private.offer_terms ot where ot.offer_id=o.id and ot.verified_at>now()-interval '30 days' and jsonb_typeof(ot.specs->'salary_krw')='number' and (ot.specs->>'salary_krw')::bigint>=(p->>'minSalary')::bigint))
 and (o.category<>'home' or ((coalesce((p->>'maxRent')::bigint,0)=0 or exists(select 1 from kokoway_private.offer_terms ot where ot.offer_id=o.id and ot.verified_at>now()-interval '30 days' and ot.monthly_krw<=(p->>'maxRent')::bigint)) and (coalesce((p->>'maxDeposit')::bigint,0)=0 or exists(select 1 from kokoway_private.offer_terms ot where ot.offer_id=o.id and ot.verified_at>now()-interval '30 days' and jsonb_typeof(ot.specs->'deposit_krw')='number' and (ot.specs->>'deposit_krw')::bigint<=(p->>'maxDeposit')::bigint)))) and (o.category not in ('internet','mobile','benefits') or p->>'marketing'='true')
 on conflict do nothing;
end$$;
revoke all on function kokoway_private.hp_notify(uuid) from public,anon,authenticated;
create or replace function kokoway_private.hp_life(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare mid uuid; m kokoway_private.hp_members%rowtype; x kokoway_private.hp_posts%rowtype; a kokoway_private.hp_actions%rowtype; k text; oid uuid; target uuid; sess text; rec text; d jsonb; r text; l text; c text; t text; ds text; pricev bigint; risk text[]; v int; n int; res jsonb; admin boolean:=false;
begin
 if p_key is null or not exists(select 1 from kokoway_private.config where id and key_hash=sha256(convert_to(p_key,'UTF8'))) or p_ip is null or p_ip !~ '^[a-f0-9]{64}$' then raise exception 'unauthorized' using errcode='42501';end if;
 if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text)>35000 then raise exception 'invalid_input' using errcode='22023';end if;
 perform kokoway_private.hit('hp:'||p_ip,60,100);
 if p_op='push_pending' then
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select s.endpoint from kokoway_private.hp_push s join kokoway_private.hp_members mm on mm.id=s.member_id join kokoway_private.hp_documents p on p.member_id=s.member_id and p.kind='preferences' where not mm.restricted and p.payload->>'push'='true'
   and (case when (p.payload->>'quietStart')::int<(p.payload->>'quietEnd')::int then extract(hour from now() at time zone 'Asia/Seoul') not between (p.payload->>'quietStart')::int and (p.payload->>'quietEnd')::int-1 when (p.payload->>'quietStart')::int>(p.payload->>'quietEnd')::int then extract(hour from now() at time zone 'Asia/Seoul')<(p.payload->>'quietStart')::int and extract(hour from now() at time zone 'Asia/Seoul')>=(p.payload->>'quietEnd')::int else true end)
   and (s.last_sent is null or s.last_sent<now()-case p.payload->>'frequency' when 'weekly' then interval '7 days' when 'instant' then interval '1 hour' else interval '20 hours' end)
   and exists(select 1 from kokoway_private.hp_notices n where n.member_id=s.member_id and not n.deleted and n.read_at is null and n.created_at>coalesce(s.last_sent,s.created_at-interval '1 day') and p.payload->'categories' ? (case n.kind when 'price' then 'used' else n.kind end) and (n.kind not in ('provider','internet','mobile','benefits') or p.payload->>'marketing'='true'))
   order by s.last_sent nulls first limit 30)z),'[]'));
 elsif p_op='push_result' then
  if p_data->>'status'='sent' then update kokoway_private.hp_push set last_sent=now() where endpoint=p_data->>'endpoint';
  elsif p_data->>'status'='gone' then delete from kokoway_private.hp_push where endpoint=p_data->>'endpoint';end if;return '{"ok":true}';
 end if;
 if p_op='maintenance' then
  delete from kokoway_private.hp_sessions where expires_at<=now();
  update kokoway_private.hp_posts set state='closed',rev=rev+1 where kind='connect' and state in ('approved','pending','held') and (detail->>'starts')::timestamptz<=now();
  -- Bound cron work; all other members get the same reconciliation on opening Today.
  for mid in select member_id from kokoway_private.hp_documents where kind='preferences' order by member_id limit 1000 loop perform kokoway_private.hp_notify(mid);end loop;
  delete from kokoway_private.hp_notices where created_at<now()-interval '90 days';
  insert into kokoway_private.hp_health values(true,now()) on conflict(id) do update set last_run_at=excluded.last_run_at;
  return '{"ok":true}';
 end if;
 if p_op='create_account' or p_op='restore_account' then
  perform kokoway_private.hit('hp_auth:'||p_ip,3600,10);
  rec:=p_data->>'recovery';sess:=p_data->>'new_session';
  if coalesce(rec,'')!~'^[a-f0-9]{64}$' or coalesce(sess,'')!~'^[a-f0-9]{64}$' then raise exception 'invalid_input' using errcode='22023';end if;
  if p_op='create_account' then insert into kokoway_private.hp_members(recovery_hash) values(sha256(convert_to(rec,'UTF8'))) on conflict(recovery_hash) do nothing;end if;
  select * into m from kokoway_private.hp_members where recovery_hash=sha256(convert_to(rec,'UTF8'));
  if not found then raise exception 'unauthorized' using errcode='42501';end if;
  delete from kokoway_private.hp_sessions where member_id=m.id and expires_at<=now();
  insert into kokoway_private.hp_sessions values(sha256(convert_to(sess,'UTF8')),m.id,now()+interval '30 days');
  return jsonb_build_object('id',m.id,'restricted',m.restricted,'phone_verified',m.phone_verified_at is not null);
 end if;
 sess:=p_data->>'session';
 if coalesce(sess,'')~'^[a-f0-9]{64}$' then select mm.* into m from kokoway_private.hp_sessions s join kokoway_private.hp_members mm on mm.id=s.member_id where s.token_hash=sha256(convert_to(sess,'UTF8')) and s.expires_at>now();mid:=m.id;end if;
 if p_op='facilities' then
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select f.id,f.name,f.category,f.region,f.address,f.lat,f.lng,f.phone,f.hours,f.languages,f.services,f.price,f.source_url,f.checked_at from kokoway_private.hp_facilities f left join kokoway_private.cases pc on pc.id=f.partner_case where f.state='approved' and f.checked_at>=current_date-90 and (f.partner_case is null or (pc.kind='partner' and pc.status='approved' and pc.expires_at>now())) order by f.name limit 500) z),'[]'));
 end if;
 if p_op='public_reviews' then
  oid:=(p_data->>'id')::uuid;
  select * into x from kokoway_private.hp_posts where id=oid and state in ('approved','completed','closed');
  if not found then raise exception 'not_found' using errcode='P0002';end if;
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select rr.rating,rr.ratings,rr.text from kokoway_private.hp_reviews rr join kokoway_private.hp_posts pp on pp.id=rr.post_id where rr.state='approved' and (case when x.kind='used' then pp.owner=x.owner and pp.kind='used' else pp.id=x.id end) order by rr.created_at desc limit 50)z),'[]'));
 end if;
 if p_op='browse' then
  k:=p_data->>'kind';r:=coalesce(p_data->>'region','all');l:=coalesce(p_data->>'lang','all');c:=coalesce(p_data->>'category','all');
  if k not in ('used','connect') then raise exception 'invalid_input' using errcode='22023';end if;
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select x.id,x.kind,x.title,x.description,x.region,x.lang,x.category,x.detail,x.price,x.rev,x.created_at,x.updated_at, mm.phone_verified_at is not null phone_verified,
   (select count(*) from kokoway_private.hp_actions aa join kokoway_private.hp_posts pp on pp.id=aa.post_id where pp.owner=x.owner and pp.kind='used' and aa.status='completed') completed_trades,
   (select round(avg(rr.rating),1) from kokoway_private.hp_reviews rr join kokoway_private.hp_posts pp on pp.id=rr.post_id where pp.owner=x.owner and rr.state='approved') rating,
   (select count(*) from kokoway_private.hp_reviews rr join kokoway_private.hp_posts pp on pp.id=rr.post_id where pp.owner=x.owner and rr.state='approved') review_count,
   (select count(*) from kokoway_private.hp_actions aa where aa.post_id=x.id and aa.status in ('approved','completed')) joined,
   (select count(*) from kokoway_private.hp_actions aa where aa.post_id=x.id and aa.status='waitlisted') waiting,
   x.owner=mid as mine
   from kokoway_private.hp_posts x join kokoway_private.hp_members mm on mm.id=x.owner where x.kind=k and x.state='approved' and not mm.restricted
   and (x.kind<>'connect' or (x.detail->>'starts')::timestamptz>now())
   and (r='all' or x.region=r) and (l='all' or x.lang=l) and (c='all' or x.category=c)
   and (mid is null or not exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=mid and b.blocked=x.owner) or (b.member_id=x.owner and b.blocked=mid)))
   order by x.created_at desc limit 100) z),'[]'));
 end if;
 if p_op like 'admin_%' then
  perform kokoway_private.dispatch(p_key,'admin_me','{}',p_ip);admin:=true;
  if p_op='admin_dashboard' then return jsonb_build_object('posts',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,kind,title,description,region,lang,category,detail,price,state,risk,rev,owner,updated_at from kokoway_private.hp_posts where state in ('pending','held','approved') order by (state='approved'),created_at desc limit 150) z),'[]'),
  'reports',coalesce((select jsonb_agg(to_jsonb(z)) from (select post_id,reporter,reason,state,created_at,resolved_at from kokoway_private.hp_reports order by (state='closed'),created_at desc limit 150)z),'[]'),
  'reviews',coalesce((select jsonb_agg(to_jsonb(z)) from (select post_id,member_id,rating,ratings,text,state from kokoway_private.hp_reviews where state='pending' order by created_at limit 100)z),'[]'),
  'facilities',coalesce((select jsonb_agg(to_jsonb(z)) from (select * from kokoway_private.hp_facilities order by name limit 150)z),'[]'),
  'members',(select count(*) from kokoway_private.hp_members),'last_run',(select last_run_at from kokoway_private.hp_health where id));
  elsif p_op='admin_post' then
   oid:=(p_data->>'id')::uuid;k:=p_data->>'action';
   if k not in ('approved','held','rejected') or (k='approved' and p_data->>'confirmed' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023';end if;
   update kokoway_private.hp_posts set state=k,rev=rev+1,updated_at=now() where id=oid and rev=(p_data->>'rev')::int and state in ('pending','held','approved','rejected');if not found then raise exception 'conflict' using errcode='40001';end if;
  elsif p_op='admin_report' then update kokoway_private.hp_reports set state='closed',resolved_at=now() where post_id=(p_data->>'id')::uuid and reporter=(p_data->>'reporter')::uuid;
  elsif p_op='admin_review' then update kokoway_private.hp_reviews set state=case when p_data->>'approve'='true' then 'approved' else 'held' end where post_id=(p_data->>'id')::uuid and member_id=(p_data->>'member')::uuid and state='pending';
  elsif p_op='admin_restrict' then update kokoway_private.hp_members set restricted=(p_data->>'restricted')::boolean where id=(p_data->>'member')::uuid;
  elsif p_op='admin_facility' then
   d:=p_data->'facility';oid:=(d->>'id')::uuid;
   if d->>'state' not in ('approved','held') or d->>'source_url' !~ '^https://[a-zA-Z0-9.-]+/' or (d->>'state'='approved' and p_data->>'confirmed' is distinct from 'true') then raise exception 'invalid_input' using errcode='22023';end if;
   if d->>'category' not in ('hospital','pharmacy','support','immigration','housing','mobile','food','bank','license','convenience') then raise exception 'invalid_input' using errcode='22023';end if;
   -- Public facilities only through this form. Private facilities require a currently approved partner case.
   target:=nullif(d->>'partner_case','')::uuid;
   if target is null and (d->>'source_url' !~ '^https://([a-zA-Z0-9-]+\.)*(go\.kr|or\.kr|ac\.kr)/' or d->>'category' not in ('hospital','pharmacy','support','immigration','license','convenience')) then raise exception 'invalid_input' using errcode='22023';end if;
   if target is not null and not exists(select 1 from kokoway_private.cases where id=target and kind='partner' and status='approved' and expires_at>now()) then raise exception 'forbidden' using errcode='42501';end if;
   insert into kokoway_private.hp_facilities(id,name,category,region,address,lat,lng,phone,hours,languages,services,price,source_url,checked_at,partner_case,state) values(oid,left(d->>'name',120),d->>'category',d->>'region',left(d->>'address',200),(d->>'lat')::float8,(d->>'lng')::float8,left(d->>'phone',40),left(d->>'hours',200),array(select jsonb_array_elements_text(coalesce(d->'languages','[]'))),left(d->>'services',200),left(d->>'price',120),d->>'source_url',(d->>'checked_at')::date,target,d->>'state')
   on conflict(id) do update set name=excluded.name,category=excluded.category,region=excluded.region,address=excluded.address,lat=excluded.lat,lng=excluded.lng,phone=excluded.phone,hours=excluded.hours,languages=excluded.languages,services=excluded.services,price=excluded.price,source_url=excluded.source_url,checked_at=excluded.checked_at,partner_case=excluded.partner_case,state=excluded.state;
  else raise exception 'invalid_input' using errcode='22023';end if;
  insert into kokoway_private.audit(actor,action,case_id) values(auth.uid(),'hp:'||p_op,oid);return '{"ok":true}';
 end if;
 if mid is null then raise exception 'unauthorized' using errcode='42501';end if;
 if p_op='push_subscribe' then
  if length(p_data->>'endpoint')>1800 or p_data->>'endpoint' not like 'https://%' then raise exception 'invalid_input';end if;
  insert into kokoway_private.hp_push(member_id,endpoint) values(mid,p_data->>'endpoint') on conflict(endpoint) do update set member_id=excluded.member_id,last_sent=null,created_at=now();return '{"ok":true}';
 elsif p_op='push_unsubscribe' then delete from kokoway_private.hp_push where member_id=mid and endpoint=p_data->>'endpoint';return '{"ok":true}';
 end if;
 if p_op='phone_check' then perform kokoway_private.hit('hp_phone:'||mid,3600,5);return '{"ok":true}';end if;
 if p_op='phone_link' then
  if coalesce(p_data->>'phone_hash','')!~'^[a-f0-9]{64}$' then raise exception 'invalid_input';end if;
  if exists(select 1 from kokoway_private.hp_members where phone_hash=decode(p_data->>'phone_hash','hex') and id<>mid) then raise exception 'conflict' using errcode='40001';end if;
  update kokoway_private.hp_members set phone_hash=decode(p_data->>'phone_hash','hex'),phone_verified_at=now() where id=mid;return '{"ok":true}';
 end if;
 if p_op='me' then return jsonb_build_object('id',mid,'restricted',m.restricted,'phone_verified',m.phone_verified_at is not null);end if;
 if p_op='logout' then delete from kokoway_private.hp_sessions where token_hash=sha256(convert_to(sess,'UTF8'));return '{"ok":true}';end if;
 if p_op='delete_account' then if p_data->>'confirmed' is distinct from 'true' then raise exception 'invalid_input';end if;delete from kokoway_private.hp_members where id=mid;return '{"ok":true}';end if;
 if p_op='load' then return jsonb_build_object('docs',coalesce((select jsonb_object_agg(kind,jsonb_build_object('payload',payload,'rev',rev)) from kokoway_private.hp_documents where member_id=mid),'{}'));end if;
 if p_op='save' then
  k:=p_data->>'kind';d:=p_data->'payload';v:=coalesce((p_data->>'rev')::int,0);
  if k not in ('profile','planner','answers','favorites','preferences') or jsonb_typeof(d)<>'object' or length(d::text)>28000 then raise exception 'invalid_input' using errcode='22023';end if;
  if v=0 then insert into kokoway_private.hp_documents(member_id,kind,payload) values(mid,k,d) on conflict do nothing returning rev into n;else update kokoway_private.hp_documents set payload=d,rev=rev+1 where member_id=mid and kind=k and rev=v returning rev into n;end if;
  if n is null then raise exception 'conflict' using errcode='40001';end if;return jsonb_build_object('rev',n);
 end if;
 if p_op='link_receipt' then
  rec:=p_data->>'receipt';
  if coalesce(rec,'')!~'^[a-f0-9]{64}$' then raise exception 'invalid_input';end if;
  perform kokoway_private.hit('hp_receipt:'||mid,3600,10);
  select id into oid from kokoway_private.cases where token_hash=sha256(convert_to(rec,'UTF8')) and kind='customer' and expires_at>now() and status<>'cancelled';
  if oid is null then raise exception 'not_found' using errcode='P0002';end if;
  insert into kokoway_private.hp_receipt_links(member_id,case_id,proof_hash) values(mid,oid,sha256(convert_to(rec,'UTF8'))) on conflict do nothing;
  return '{"ok":true}';
 elsif p_op='receipt_links' then
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select l.case_id,l.linked_at from kokoway_private.hp_receipt_links l join kokoway_private.cases c on c.id=l.case_id and c.token_hash=l.proof_hash where l.member_id=mid and c.expires_at>now())z),'[]'));
 elsif p_op='unlink_receipt' then
  oid:=(p_data->>'id')::uuid;
  update kokoway_private.hp_notices set deleted=true where member_id=mid and kind='consultation' and notice_key in (select 'reply:'||id from kokoway_private.messages where case_id=oid);
  delete from kokoway_private.hp_receipt_links where member_id=mid and case_id=oid;return '{"ok":true}';
 end if;
 if p_op='notices' then
  perform kokoway_private.hp_notify(mid);
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select notice_key,kind,title,href,created_at,read_at from kokoway_private.hp_notices where member_id=mid and not deleted order by created_at desc limit 100)z),'[]'));
 elsif p_op='notice_action' then
  if p_data->>'action' not in ('read','all_read','delete','all_delete') then raise exception 'invalid_input';end if;
  update kokoway_private.hp_notices set read_at=coalesce(read_at,now()),deleted=deleted or p_data->>'action' in ('delete','all_delete') where member_id=mid and (p_data->>'action' in ('all_read','all_delete') or notice_key=p_data->>'key');return '{"ok":true}';
 end if;
 if p_op='unblock_member' then delete from kokoway_private.hp_blocks where member_id=mid and blocked=(p_data->>'member')::uuid;return '{"ok":true}';end if;
 if p_op='mine' then
 return jsonb_build_object('posts',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,kind,title,description,region,lang,category,detail,price,state,rev,risk from kokoway_private.hp_posts where owner=mid order by created_at desc limit 100)z),'[]'),
 'actions',coalesce((select jsonb_agg(to_jsonb(z)) from (select aa.post_id,aa.member_id,aa.status,aa.owner_confirmed,aa.member_confirmed,x.title,x.kind,x.state,x.owner=mid as host from kokoway_private.hp_actions aa join kokoway_private.hp_posts x on x.id=aa.post_id where aa.member_id=mid or x.owner=mid order by aa.created_at desc limit 150)z),'[]'),
 'blocked',coalesce((select jsonb_agg(jsonb_build_object('id',b.blocked,'label',coalesce((select title from kokoway_private.hp_posts where owner=b.blocked order by created_at desc limit 1),'Blocked account'))) from kokoway_private.hp_blocks b where b.member_id=mid),'[]'));
 end if;
 if m.restricted then raise exception 'forbidden' using errcode='42501';end if;
 if p_op='post_create' then
  oid:=(p_data->>'id')::uuid;k:=p_data->>'kind';r:=p_data->>'region';l:=p_data->>'lang';c:=p_data->>'category';d:=p_data->'detail';t:=kokoway_private.hp_public_text(p_data->>'title',100);ds:=kokoway_private.hp_public_text(p_data->>'description',800);risk:='{}';
  if p_data->>'adult' is distinct from 'true' or k not in ('used','connect') or r not in ('seoul','metro','other') or l not in ('ko','en','vi','zh-CN','ja','other') or jsonb_typeof(d)<>'object' then raise exception 'invalid_input' using errcode='22023';end if;
  if k='used' then
   if c not in ('electronics','furniture','clothes','household','other') then raise exception 'invalid_input';end if;
   pricev:=(p_data->>'price')::bigint;if pricev is null or pricev<0 or pricev>100000000 then raise exception 'invalid_input';end if;
   if (t||' '||ds)~*'(선입금|계좌이체|입금 먼저|deposit first|prepay|wire transfer|chuyển khoản trước|đặt cọc trước|외부결제)' then risk:=array_append(risk,'advance_payment');end if;
   if exists(select 1 from kokoway_private.hp_posts where kind='used' and lower(title)=lower(t) and lower(description)=lower(ds) and (owner=mid or price=pricev) and state not in ('closed','completed','rejected')) then risk:=array_append(risk,'duplicate');end if;
   if m.phone_verified_at is null then risk:=array_append(risk,'phone_unverified');end if;
   if d->'translated' is not null then
    for k in select jsonb_object_keys(d->'translated') loop
     if k not in ('ko','en','vi','zh-CN','ja') then raise exception 'invalid_input';end if;
     perform kokoway_private.hp_public_text(d->'translated'->>k,800);
    end loop;
   end if;
   k:='used';
   d:=jsonb_build_object('condition',kokoway_private.hp_public_text(d->>'condition',100),'translated',coalesce(d->'translated','{}'));
   -- approved original or reviewed user-provided translations only; no generated review or price
  else
   if c not in ('friends','ko_exchange','language','students','travel','food','football','golf','hiking','fitness','culture','regular') or coalesce((d->>'capacity')::int,0) not between 2 and 30 or (d->>'starts')::timestamptz<now()+interval '2 hours' or (d->>'starts')::timestamptz>now()+interval '60 days' or d->>'age' not in ('18+','18-29','30-49','50+') then raise exception 'invalid_input' using errcode='22023';end if;
   if (t||' '||ds)~*'(구인|급여|job offer|hiring|채용|salary|tuyển dụng|유료|paid event|dating|소개팅|마사지)' then risk:=array_append(risk,'commercial_or_safety');end if;
   d:=jsonb_build_object('starts',d->>'starts','capacity',(d->>'capacity')::int,'age',d->>'age','venue',kokoway_private.hp_public_text(d->>'venue',100));
  end if;
  perform kokoway_private.hit('hp_post:'||mid,86400,5);
  insert into kokoway_private.hp_posts(id,owner,kind,title,description,region,lang,category,detail,price,risk) values(oid,mid,k,t,ds,r,l,c,d,pricev,risk) on conflict(id) do nothing;
  if not exists(select 1 from kokoway_private.hp_posts where id=oid and owner=mid) then raise exception 'conflict';end if;
  return jsonb_build_object('ok',true,'state','pending','risk',risk);
 end if;
 oid:=(p_data->>'id')::uuid;select * into x from kokoway_private.hp_posts where id=oid for update;if not found then raise exception 'not_found' using errcode='P0002';end if;
 if p_op='block' then if x.owner=mid then raise exception 'invalid_input';end if;insert into kokoway_private.hp_blocks values(mid,x.owner) on conflict do nothing;return '{"ok":true}';end if;
 if p_op='unblock' then delete from kokoway_private.hp_blocks where member_id=mid and blocked=x.owner;return '{"ok":true}';end if;
 if p_op='report' then
  if x.owner=mid or p_data->>'reason' not in ('scam','privacy','spam','danger','other') then raise exception 'invalid_input';end if;
  insert into kokoway_private.hp_reports(post_id,reporter,reason) values(oid,mid,p_data->>'reason') on conflict do nothing;
  if (select count(*) from kokoway_private.hp_reports where post_id=oid and state='open')>=3 and x.state='approved' then update kokoway_private.hp_posts set state='held',rev=rev+1 where id=oid;end if;return '{"ok":true}';
 end if;
 if p_op='post_update' then
  if x.owner<>mid or x.rev<>(p_data->>'rev')::int then raise exception 'forbidden' using errcode='42501';end if;
  if p_data->>'action'='close' and x.state in ('approved','pending','held') then update kokoway_private.hp_posts set state='closed',rev=rev+1 where id=oid;
  elsif p_data->>'action'='lower_price' and x.kind='used' and x.state='approved' and (p_data->>'price')::bigint between 0 and x.price-1 then update kokoway_private.hp_posts set price=(p_data->>'price')::bigint,state='pending',rev=rev+1,updated_at=now() where id=oid;else raise exception 'invalid_input';end if;
  return '{"ok":true}';
 end if;
 if exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=mid and b.blocked=x.owner) or (b.member_id=x.owner and b.blocked=mid)) then raise exception 'forbidden' using errcode='42501';end if;
 if p_op='request' then
  if x.owner=mid or x.state<>'approved' or p_data->>'adult' is distinct from 'true' or (x.kind='connect' and (x.detail->>'starts')::timestamptz<=now()) or exists(select 1 from kokoway_private.hp_members where id=x.owner and restricted) then raise exception 'forbidden' using errcode='42501';end if;
  k:='requested';if x.kind='connect' and (select count(*) from kokoway_private.hp_actions where post_id=oid and status='approved') >= (x.detail->>'capacity')::int then k:='waitlisted';end if;
  insert into kokoway_private.hp_actions(post_id,member_id,status) values(oid,mid,k) on conflict(post_id,member_id) do update set status=case when hp_actions.status in ('cancelled','declined') then excluded.status else hp_actions.status end;
  return '{"ok":true}';
 end if;
 target:=case when x.owner=mid then (p_data->>'participant')::uuid else mid end;
 select * into a from kokoway_private.hp_actions where post_id=oid and member_id=target for update;if not found then raise exception 'not_found' using errcode='P0002';end if;
 if exists(select 1 from kokoway_private.hp_blocks b where (b.member_id=target and b.blocked=x.owner) or (b.member_id=x.owner and b.blocked=target)) then raise exception 'forbidden' using errcode='42501';end if;
 if p_op='decide' then
  if x.owner<>mid or x.state<>'approved' or a.status not in ('requested','waitlisted') or p_data->>'decision' not in ('approve','decline') then raise exception 'forbidden' using errcode='42501';end if;
  k:=case when p_data->>'decision'='decline' then 'declined' else 'approved' end;
  if k='approved' and ((x.kind='connect' and (select count(*) from kokoway_private.hp_actions where post_id=oid and status='approved') >= (x.detail->>'capacity')::int) or (x.kind='used' and exists(select 1 from kokoway_private.hp_actions where post_id=oid and status in ('approved','buyer_confirmed','completed')))) then k:='waitlisted';end if;
  update kokoway_private.hp_actions set status=k where post_id=oid and member_id=target;return jsonb_build_object('status',k);
 elsif p_op='cancel_request' then
  if a.status not in ('requested','waitlisted','approved') or a.owner_confirmed or a.member_confirmed then raise exception 'invalid_input';end if;update kokoway_private.hp_actions set status='cancelled' where post_id=oid and member_id=target;return '{"ok":true}';
 elsif p_op='confirm_trade' then
  if x.kind<>'used' or x.state<>'approved' or a.status not in ('approved','buyer_confirmed') or p_data->>'confirmed' is distinct from 'true' then raise exception 'invalid_input';end if;
  update kokoway_private.hp_actions set owner_confirmed=owner_confirmed or mid=x.owner,member_confirmed=member_confirmed or mid=target,status='buyer_confirmed' where post_id=oid and member_id=target returning * into a;
  if a.owner_confirmed and a.member_confirmed then update kokoway_private.hp_actions set status='completed' where post_id=oid and member_id=target;update kokoway_private.hp_posts set state='completed',rev=rev+1 where id=oid;end if;return '{"ok":true}';
 elsif p_op='review' then
  if x.owner=mid or (x.kind='used' and a.status<>'completed') or (x.kind='connect' and (a.status<>'approved' or (x.detail->>'starts')::timestamptz>now())) then raise exception 'forbidden' using errcode='42501';end if;
  d:=p_data->'ratings';if jsonb_typeof(d)<>'object' or (d->>'communication')::int not between 1 and 5 or (d->>'accuracy')::int not between 1 and 5 then raise exception 'invalid_input';end if;
  insert into kokoway_private.hp_reviews(post_id,member_id,rating,ratings,text) values(oid,mid,(p_data->>'rating')::int,jsonb_build_object('communication',(d->>'communication')::int,'accuracy',(d->>'accuracy')::int),kokoway_private.hp_public_text(p_data->>'text',400)) on conflict do nothing;
  return '{"ok":true}';
 elsif p_op='messages' or p_op='send_message' then
  if a.status not in ('approved','buyer_confirmed','completed') or x.state not in ('approved','completed','closed') then raise exception 'forbidden' using errcode='42501';end if;
  if p_op='send_message' then perform kokoway_private.hit('hp_chat:'||mid,3600,30);t:=kokoway_private.hp_public_text(p_data->>'text',500);if t~*'(선입금|계좌이체|deposit first|prepay|wire transfer|외부결제)' then raise exception 'invalid_input';end if;insert into kokoway_private.hp_messages(id,post_id,sender,participant,body) values((p_data->>'message_id')::uuid,oid,mid,target,t) on conflict do nothing;return '{"ok":true}';end if;
  return jsonb_build_object('items',coalesce((select jsonb_agg(to_jsonb(z)) from (select id,sender=mid as mine,body,created_at from kokoway_private.hp_messages where post_id=oid and participant=target order by created_at desc limit 50)z),'[]'));
 end if;
 raise exception 'invalid_input' using errcode='22023';
end$$;
revoke all on function kokoway_private.hp_life(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function kokoway_private.hp_life(text,text,jsonb,text) to anon,authenticated;
create or replace function public.hanport_life(p_key text,p_op text,p_data jsonb,p_ip text) returns jsonb language sql security invoker set search_path='' as $$select kokoway_private.hp_life(p_key,p_op,p_data,p_ip)$$;
revoke all on function public.hanport_life(text,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.hanport_life(text,text,jsonb,text) to anon,authenticated;
-- Reviewed official facility, address from Seoul Facilities Corporation and center contact notice.
-- Coordinates are approximate building centroid from published road address data; not a live position.
insert into kokoway_private.hp_facilities(id,name,category,region,address,lat,lng,phone,hours,languages,services,price,source_url,checked_at,state)
values('b5e38cad-acb1-4dcf-89af-32f7ff5bc071','서울글로벌센터 / Seoul Global Center','support','seoul','서울특별시 종로구 종로 38',37.56995658,126.98152162,'02-735-8454',null,array['ko','en','vi','zh-CN'],'외국인 생활·정착 상담 / Foreign resident support',null,'https://global.seoul.go.kr/web/news/news/bordContDetail.do?brd_no=2&lang=KO&mode=W&post_no=3A66833BED2F018CE063C0A8A0234084','2026-12-22','approved') on conflict(id) do nothing;
insert into kokoway_private.hp_facilities(id,name,category,region,address,lat,lng,phone,hours,languages,services,price,source_url,checked_at,state) values
('b5e38cad-acb1-4dcf-89af-32f7ff5bc072','수원출입국·외국인청 / Suwon Immigration Office','immigration','metro','경기도 수원시 영통구 반달로 39',37.25071038,127.07647139,'031-695-3817',null,null,'출입국·체류 민원 / Immigration inquiries',null,'https://www.immigration.go.kr/immigration/1613/subview.do','2026-12-22','approved'),
('b5e38cad-acb1-4dcf-89af-32f7ff5bc073','강남운전면허시험장 / Gangnam Driver License Center','license','seoul','서울특별시 강남구 테헤란로114길 23',37.50821022,127.06713965,null,null,null,'운전면허 관련 안내 / Driver licensing',null,'https://www.safedriving.or.kr/etGuide/selectEtGuide05.do?menuCd=MN-PO-1713','2026-12-22','approved'),
('b5e38cad-acb1-4dcf-89af-32f7ff5bc074','서울의료원 / Seoul Medical Center','hospital','seoul','서울특별시 중랑구 신내로 156',37.61287382,127.09671971,'02-2276-7000',null,null,'공공 의료기관 / Public hospital',null,'https://www.seoulmc.or.kr/pms/contents/contents.do?decorator=pmsweb&menucdv=02030000&sitecdv=S0000100','2026-12-22','approved') on conflict(id) do nothing;
commit;
