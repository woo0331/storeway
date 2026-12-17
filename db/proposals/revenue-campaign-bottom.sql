-- Proposal only; no production migration executed. Verify independent DB first.
-- Additive campaign workflow; no existing rows, tables, roles or grants modified.
begin;
create table public.rev_campaign (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null,
 platform text not null check (platform in ('storeway','golf')),
 placement text not null check (placement in ('home','category','recommended')),
 category text not null default '',
 advertiser text not null check (char_length(advertiser) between 1 and 60),
 headline text not null check (char_length(headline) between 1 and 80),
 description text not null default '' check (char_length(description)<=160),
 link text not null check (link ~ '^https://[^/@[:space:]]+(/|$)' and char_length(link)<=500 and link !~ '[[:cntrl:]]'),
 creative text check (creative is null or (creative ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$' and char_length(creative)<=400000)),
 starts_on date not null,
 ends_on date not null check (ends_on>=starts_on and ends_on-starts_on<=90),
 state text not null default 'pending' check (state in ('pending','approved','live','rejected','stopped')),
 quoted_won integer check (quoted_won between 1 and 100000000),
 paid_at timestamptz,
 created_at timestamptz not null default now(),
 check ((placement='category' and category<>'') or (placement<>'category' and category='')),
 check (state<>'live' or (quoted_won is not null and paid_at is not null))
);
create table public.rev_event (
 campaign_id uuid not null references public.rev_campaign(id),
 nonce uuid not null, kind text not null check(kind in ('view','click')),
 at timestamptz not null default now(), primary key(campaign_id,nonce,kind)
);
create table public.rev_audit (
 id uuid primary key default gen_random_uuid(), campaign_id uuid not null references public.rev_campaign(id),
 actor uuid not null, action text not null, at timestamptz not null default now(),
 amount_won integer
);
alter table public.rev_campaign enable row level security;
alter table public.rev_event enable row level security;
alter table public.rev_audit enable row level security;
revoke all on public.rev_campaign,public.rev_event,public.rev_audit from public,anon,authenticated,service_role;
grant select,insert,update on public.rev_campaign to service_role;
grant select,insert on public.rev_event,public.rev_audit to service_role;
create index rev_campaign_active on public.rev_campaign(platform,placement,category,starts_on,ends_on) where state='live';
create index rev_campaign_owner on public.rev_campaign(owner_id,platform,created_at desc);
create index rev_event_at on public.rev_event(campaign_id,at);
create or replace function public.rev_campaign_api(p_op text,p_platform text,p_actor uuid,p jsonb)
returns jsonb language plpgsql security invoker set search_path=pg_catalog,public as $$
declare d date := (now() at time zone 'Asia/Seoul')::date; admin boolean := false;
 c public.rev_campaign%rowtype; result jsonb; uid uuid; amt integer;
begin
 if p_platform not in ('storeway','golf') or p_platform is null then raise exception 'invalid platform'; end if;
 if p_op='public' then
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from (
    select id,placement,category,advertiser,headline,description,link,creative
    from public.rev_campaign where platform=p_platform and state='live' and d between starts_on and ends_on
      and placement=p->>'placement' and category=coalesce(p->>'category','')
    order by paid_at,id limit 1
  ) x; return result;
 elsif p_op='event' then
  if p->>'kind' not in ('view','click') then raise exception 'invalid event'; end if;
  insert into public.rev_event(campaign_id,nonce,kind)
   select id,(p->>'nonce')::uuid,p->>'kind' from public.rev_campaign where id=(p->>'id')::uuid
    and platform=p_platform and state='live' and d between starts_on and ends_on
   on conflict do nothing;
  return jsonb_build_object('ok',true);
 end if;
 if p_actor is null then raise exception 'authentication required' using errcode='42501'; end if;
 select exists(select 1 from public.account a where a.id=p_actor and a.role::text in ('admin','staff')) into admin;
 if p_op='mine' or p_op='admin' then
  if p_op='admin' and not admin then raise exception 'forbidden' using errcode='42501'; end if;
  select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result from (
   select a.id,a.placement,a.category,a.advertiser,a.headline,a.description,a.link,a.starts_on,a.ends_on,a.state,
      a.quoted_won,a.paid_at,a.created_at,a.creative,
      (select count(*) from public.rev_event e where e.campaign_id=a.id and e.kind='view') as views,
      (select count(*) from public.rev_event e where e.campaign_id=a.id and e.kind='click') as clicks
   from public.rev_campaign a where a.platform=p_platform and (p_op='admin' or a.owner_id=p_actor)
   order by a.created_at desc,a.id limit 100
  ) x; return result;
 elsif p_op='submit' then
  if (p->>'starts_on')::date<d or (p->>'starts_on')::date>d+180 then raise exception 'invalid date'; end if;
  perform pg_advisory_xact_lock(hashtext(p_platform||':'||p_actor::text));
  if (select count(*) from public.rev_campaign where platform=p_platform and owner_id=p_actor and state='pending')>=10 then raise exception 'pending limit'; end if;
  insert into public.rev_campaign(owner_id,platform,placement,category,advertiser,headline,description,link,creative,starts_on,ends_on)
   values(p_actor,p_platform,p->>'placement',coalesce(p->>'category',''),p->>'advertiser',p->>'headline',coalesce(p->>'description',''),p->>'link',nullif(p->>'creative',''),(p->>'starts_on')::date,(p->>'ends_on')::date)
   returning id into uid;
  insert into public.rev_audit(campaign_id,actor,action) values(uid,p_actor,'submit');
  return jsonb_build_object('id',uid,'state','pending');
 end if;
 if not admin then raise exception 'forbidden' using errcode='42501'; end if;
 select * into c from public.rev_campaign where id=(p->>'id')::uuid and platform=p_platform for update;
 if not found then raise exception 'not found'; end if;
 if p_op='approve' and c.state='pending' then
  amt:=(p->>'amount')::integer;
  if amt is null or amt<1 or amt>100000000 then raise exception 'invalid amount'; end if;
  update public.rev_campaign set state='approved',quoted_won=amt where id=c.id;
 elsif p_op='activate' and c.state='approved' and c.ends_on>=d then
  -- Requires verified manual receipt, not an online collection or payout.
  if p->>'receipt_confirmed' is distinct from 'true' then raise exception 'receipt confirmation required'; end if;
  -- serialize competing activations by slot; prevent overlapping paid bookings.
  perform pg_advisory_xact_lock(hashtext(p_platform||':'||c.placement||':'||c.category));
  if exists(select 1 from public.rev_campaign x where x.id<>c.id and x.platform=p_platform and x.placement=c.placement and x.category=c.category and x.state='live' and daterange(x.starts_on,x.ends_on,'[]') && daterange(c.starts_on,c.ends_on,'[]')) then raise exception 'slot already booked'; end if;
  update public.rev_campaign set state='live',paid_at=now() where id=c.id;
 elsif p_op='reject' and c.state='pending' then
  update public.rev_campaign set state='rejected' where id=c.id;
 elsif p_op='stop' and c.state in ('live','approved') then
  update public.rev_campaign set state='stopped' where id=c.id;
 else raise exception 'invalid transition'; end if;
 insert into public.rev_audit(campaign_id,actor,action,amount_won) values(c.id,p_actor,p_op,amt);
 return jsonb_build_object('ok',true);
end $$;
revoke all on function public.rev_campaign_api(text,text,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.rev_campaign_api(text,text,uuid,jsonb) to service_role;
notify pgrst,'reload schema';
commit;
