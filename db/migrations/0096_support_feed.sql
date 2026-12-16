begin;

create table if not exists public.support_feed (
  id integer primary key check (id = 1),
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  refreshed_at timestamptz not null
);
alter table public.support_feed enable row level security;
revoke all on public.support_feed from public, anon, authenticated;
grant select, insert, update on public.support_feed to service_role;
create policy support_feed_service on public.support_feed for all to service_role using (true) with check (true);

create or replace function public.store_support_feed(p_items jsonb, p_refreshed_at timestamptz)
returns void language sql set search_path = '' as $$
  insert into public.support_feed (id, items, refreshed_at)
  values (1, p_items, p_refreshed_at)
  on conflict (id) do update set items = excluded.items, refreshed_at = excluded.refreshed_at
  where support_feed.refreshed_at < excluded.refreshed_at;
$$;
revoke all on function public.store_support_feed(jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.store_support_feed(jsonb, timestamptz) to service_role;
notify pgrst, 'reload schema';
insert into schema_version (n, name) values (96, '0096_support_feed');

commit;
