begin;

create table public.sales_team_application (
  id uuid primary key,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  phone text not null check (phone ~ '^01[016789][0-9]{7,8}$'),
  region text not null check (char_length(btrim(region)) between 1 and 40),
  plan text not null check (char_length(btrim(plan)) between 1 and 500),
  agreed_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index sales_team_application_recent on public.sales_team_application (created_at desc);
alter table public.sales_team_application enable row level security;
revoke all on public.sales_team_application from public, anon, authenticated;
grant select, delete on public.sales_team_application to authenticated;
grant insert, select on public.sales_team_application to service_role;
create policy sales_team_admin_read on public.sales_team_application
  for select to authenticated using (public.my_role() = 'admin');
create policy sales_team_admin_delete on public.sales_team_application
  for delete to authenticated using (public.my_role() = 'admin');

insert into schema_version (n, name) values (94, '0094_sales_team_application');

commit;
