begin;

create table public.square_post (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references auth.users(id) on delete cascade,
  category text not null check (category in ('today','question','review')),
  title text not null check (char_length(btrim(title)) between 1 and 100),
  body text not null check (char_length(btrim(body)) between 1 and 5000),
  industry text check (industry in ('외식업','소매업','서비스업','기타')),
  region text check (region in ('안양','군포','의왕','기타')),
  resource text check (resource in ('cost','closure')),
  operator boolean not null default false,
  sponsored boolean not null default false,
  poll_date date,
  poll_choices text[],
  check (poll_date is null or (
    cardinality(poll_choices) = 2 and
    coalesce(char_length(btrim(poll_choices[1])),0) between 1 and 40 and
    coalesce(char_length(btrim(poll_choices[2])),0) between 1 and 40 and
    btrim(poll_choices[1]) <> btrim(poll_choices[2])
  ) is true),
  hidden boolean not null default false,
  deleted boolean not null default false,
  created_at timestamptz not null default now(),
  check (poll_date is null or (operator and category = 'today'))
);
create unique index square_daily_poll on public.square_post (poll_date) where poll_date is not null;
create index square_recent on public.square_post (category, created_at desc, id desc) where not hidden and not deleted;

create table public.square_comment (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.square_post on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  operator boolean not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index square_comment_thread on public.square_comment (post_id, created_at, id);

create table public.square_vote (
  post_id uuid references public.square_post on delete cascade,
  voter_id uuid references auth.users(id) on delete cascade,
  choice integer not null check (choice in (0,1)),
  operator boolean not null,
  created_at timestamptz not null default now(),
  primary key (post_id, voter_id)
);

create table public.square_report (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  post_id uuid not null references public.square_post on delete cascade,
  comment_id uuid references public.square_comment on delete cascade,
  reason text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references auth.users(id) on delete set null
);
create unique index square_one_post_report on public.square_report (reporter_id, post_id) where comment_id is null;
create unique index square_one_comment_report on public.square_report (reporter_id, comment_id) where comment_id is not null;

alter table public.square_post enable row level security;
alter table public.square_comment enable row level security;
alter table public.square_vote enable row level security;
alter table public.square_report enable row level security;
revoke all on public.square_post, public.square_comment, public.square_vote, public.square_report from public, anon, authenticated;

create function public.square_public_post(p public.square_post, viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'category', p.category, 'title', p.title, 'industry', p.industry,
    'region', p.region, 'operator', p.operator, 'sponsored', p.sponsored,
    'createdAt', p.created_at, 'mine', coalesce(p.author_id = viewer, false),
    'pollDate', p.poll_date, 'choices', p.poll_choices
  )
$$;
revoke all on function public.square_public_post(public.square_post, uuid) from public, anon, authenticated;

create function public.owner_square(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  viewer uuid := auth.uid();
  staff boolean := coalesce(public.my_role()::text in ('staff','admin'), false);
  post public.square_post;
  report public.square_report;
  post_id_arg uuid := nullif(payload->>'id','')::uuid;
  comment_id_arg uuid := nullif(payload->>'comment','')::uuid;
  category_arg text := payload->>'category';
  offset_arg integer := greatest(0, least(100000, coalesce((payload->>'offset')::integer,0)));
  body_arg text := btrim(payload->>'body');
  today date := (now() at time zone 'Asia/Seoul')::date;
  result jsonb;
begin
  if action = 'list' then
    select * into post from public.square_post p
      where p.poll_date <= today and not p.hidden and not p.deleted
      order by p.poll_date desc limit 1;
    return jsonb_build_object('admin', staff,
      'poll', case when post.id is null then null else public.square_public_post(post, viewer) end,
      'posts', coalesce((
        select jsonb_agg(public.square_public_post(p, viewer) order by p.created_at desc,p.id desc)
        from (select * from public.square_post
          where not hidden and not deleted and (poll_date is null or poll_date <= today)
            and (category_arg is null or category = category_arg)
          order by created_at desc,id desc offset offset_arg limit 21) p
      ), '[]'::jsonb));
  end if;

  if action = 'detail' then
    select * into post from public.square_post p where p.id = post_id_arg and not p.deleted
      and (not p.hidden or staff or p.author_id = viewer)
      and (p.poll_date is null or p.poll_date <= today or staff);
    if not found then return null; end if;
    return public.square_public_post(post, viewer) ||
      jsonb_build_object('body', post.body, 'resource', post.resource, 'hidden', post.hidden, 'admin', staff,
        'comments', coalesce((
          select jsonb_agg(jsonb_build_object(
            'id', c.id, 'body', c.body, 'operator', c.operator,
            'createdAt', c.created_at, 'hidden', c.hidden
          ) order by c.created_at,c.id)
          from (select * from public.square_comment
            where post_id = post.id and (not hidden or staff)
            order by created_at,id offset offset_arg limit 51) c
        ), '[]'::jsonb),
        'vote', (select choice from public.square_vote where post_id = post.id and voter_id = viewer),
        'results', case when post.poll_date is not null then (
          select jsonb_build_array(count(*) filter (where choice = 0), count(*) filter (where choice = 1))
          from public.square_vote where post_id = post.id
        ) end);
  end if;

  if viewer is null then raise insufficient_privilege; end if;
  if action = 'reports' and staff then
    return coalesce((select jsonb_agg(to_jsonb(r) order by r.created_at,r.id)
      from (select q.id, q.post_id, q.comment_id, q.reason, q.created_at, p.title, c.body as comment_body
        from public.square_report q join public.square_post p on p.id = q.post_id
        left join public.square_comment c on c.id = q.comment_id
        where q.resolved_at is null order by q.created_at,q.id limit 100) r), '[]'::jsonb);
  end if;
  if action = 'resolve' and staff then
    select * into report from public.square_report where id = post_id_arg and resolved_at is null for update;
    if not found then raise no_data_found; end if;
    if payload->>'hide' = 'true' then
      if report.comment_id is null then
        update public.square_post set hidden = true where id = report.post_id;
      else
        update public.square_comment set hidden = true where id = report.comment_id;
      end if;
    end if;
    update public.square_report set resolved_at = now(), resolved_by = viewer where id = report.id;
    return '{}'::jsonb;
  end if;

  if action = 'create' then
    insert into public.square_post (author_id, category, title, body, industry, region, resource, operator, sponsored, poll_date, poll_choices)
      values (viewer, category_arg, btrim(payload->>'title'), body_arg,
        nullif(payload->>'industry',''), nullif(payload->>'region',''),
        case when staff then nullif(payload->>'resource','') end, staff,
        coalesce((payload->>'sponsored')::boolean, false),
        case when staff then nullif(payload->>'pollDate','')::date end,
        case when staff and nullif(payload->>'pollDate','') is not null
          then array[btrim(payload->>'choiceA'), btrim(payload->>'choiceB')] end)
      returning * into post;
    return jsonb_build_object('id', post.id);
  end if;

  select * into post from public.square_post p where p.id = post_id_arg and not p.deleted for update;
  if not found then raise no_data_found; end if;
  if action = 'edit' and post.author_id = viewer and not post.hidden then
    update public.square_post set category = category_arg, title = btrim(payload->>'title'), body = body_arg,
      industry = nullif(payload->>'industry',''), region = nullif(payload->>'region',''),
      resource = case when staff then nullif(payload->>'resource','') else resource end,
      sponsored = coalesce((payload->>'sponsored')::boolean, false)
      where id = post.id;
  elsif action = 'delete' and post.author_id = viewer then
    update public.square_post set deleted = true where id = post.id;
  elsif action = 'hide' and staff then
    update public.square_post set hidden = true where id = post.id;
  elsif action = 'hideComment' and staff then
    update public.square_comment set hidden = true where id = comment_id_arg and post_id = post.id;
    if not found then raise no_data_found; end if;
  elsif not post.hidden and (post.poll_date is null or post.poll_date <= today) then
    if action = 'comment' then
      insert into public.square_comment (post_id, author_id, body, operator) values (post.id, viewer, body_arg, staff);
    elsif action = 'vote' and post.poll_date is not null then
      insert into public.square_vote (post_id, voter_id, choice, operator)
        values (post.id, viewer, (payload->>'choice')::integer, staff)
        on conflict (post_id, voter_id) do nothing;
    elsif action = 'report' then
      if comment_id_arg is not null and not exists (
        select 1 from public.square_comment where id = comment_id_arg and post_id = post.id and not hidden
      ) then raise no_data_found; end if;
      insert into public.square_report (post_id, comment_id, reporter_id, reason)
        values (post.id, comment_id_arg, viewer, body_arg) on conflict do nothing;
    else
      raise insufficient_privilege;
    end if;
  else
    raise insufficient_privilege;
  end if;
  return '{}'::jsonb;
end
$$;
revoke all on function public.owner_square(text, jsonb) from public, anon, authenticated;
grant execute on function public.owner_square(text, jsonb) to anon, authenticated;

insert into public.square_post (category, title, body, operator, poll_date, poll_choices)
values ('today', '마감 10분 전 단체 손님, 받으세요?',
  '주문을 받는다면 어디까지 가능한지, 마감하신다면 손님께 어떻게 안내하는지 댓글로 들려주세요.',
  true, (now() at time zone 'Asia/Seoul')::date, array['받아요','마감해요']);

insert into schema_version (n, name) values (90, '0090_owner_square');

commit;
