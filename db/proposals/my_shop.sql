-- Review separately before enabling account sync. All mutations go through the signed-in server.
begin;
create table public.marketing_shop (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 profile jsonb not null,
 result jsonb,
 generated_on date,
 lease uuid,
 lease_time timestamptz
);
create table public.marketing_usage (
 owner_id uuid references auth.users(id) on delete cascade,
 stamp date not null, attempts int not null,primary key(owner_id,stamp)
);
create table public.kim_usage (
 owner_id uuid references auth.users(id) on delete cascade,
 stamp date not null, kind text not null, attempts int not null,
 primary key(owner_id,stamp,kind)
);
alter table public.kim_usage enable row level security;
revoke all on public.kim_usage from public,anon,authenticated;
grant select,insert,update,delete on public.kim_usage to service_role;
alter table public.marketing_shop enable row level security;
alter table public.marketing_usage enable row level security;
revoke all on public.marketing_shop,public.marketing_usage from public,anon,authenticated;
grant select,insert,update,delete on public.marketing_shop,public.marketing_usage to service_role;
create function public.storeway_shop(who uuid, action text, payload jsonb default '{}')
returns jsonb language plpgsql security invoker set search_path='' as $$
declare s public.marketing_shop; d date:=(now() at time zone 'Asia/Seoul')::date; n integer;
begin
 if action='save' then
  insert into public.marketing_shop(owner_id,profile) values(who,payload)
   on conflict(owner_id) do update set profile=excluded.profile,result=null,generated_on=null,lease=null,lease_time=null
   where marketing_shop.profile is distinct from excluded.profile;
 elsif action='delete' then
  delete from public.marketing_shop where owner_id=who;
  return '{}';
 end if;
 select * into s from public.marketing_shop where owner_id=who for update;
 if not found then return '{}'; end if;
 if action='kim' then
  if coalesce(payload->>'kind','') not in ('chat','local','trends','weather','shops','toss','google') then return '{}';end if;
  insert into public.kim_usage values(who,d,payload->>'kind',1)
    on conflict(owner_id,stamp,kind) do update set attempts=kim_usage.attempts+1
    where kim_usage.attempts < (case when payload->>'kind'='chat' then 15 else 30 end) returning attempts into n;
  if n is null then return '{"limited":true}'; end if;
  return jsonb_build_object('allowed',true,'profile',s.profile);
 elsif action='claim' then
  if s.profile->>'consent' is distinct from 'true' then return '{}';end if;
  if s.generated_on=d then return jsonb_build_object('result',s.result);end if;
  if s.lease_time>now()-interval '60 seconds' then return '{"busy":true}';end if;
  insert into public.marketing_usage values(who,d,1) on conflict(owner_id,stamp) do update set attempts=marketing_usage.attempts+1
   where marketing_usage.attempts<3 returning attempts into n;
  if n is null then return '{"limited":true}';end if;
  update public.marketing_shop set lease=gen_random_uuid(),lease_time=now() where owner_id=who returning * into s;
  return jsonb_build_object('lease',s.lease,'profile',s.profile);
 elsif action in ('finish','release') then
  if s.lease is null or s.lease::text is distinct from payload->>'lease' then return '{}'; end if;
  update public.marketing_shop set result=payload->'result',generated_on=case when action='finish' then d end,lease=null,lease_time=null where owner_id=who returning * into s;
 end if;
 return jsonb_build_object('profile',s.profile,'result',case when s.generated_on=d then s.result end);
end $$;
revoke all on function public.storeway_shop(uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.storeway_shop(uuid,text,jsonb) to service_role;
commit;
