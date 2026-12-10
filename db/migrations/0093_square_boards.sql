begin;

alter table public.square_post add column board text not null default 'daily'
  check (board in ('daily','startup','cost','equipment','staff','marketing','handover','notice'));
create index square_board_recent on public.square_post (board, created_at desc, id desc)
  where not hidden and not deleted;

alter function public.owner_square(text,jsonb) rename to owner_square_photo_core;
revoke all on function public.owner_square_photo_core(text,jsonb) from public, anon, authenticated;

create function public.owner_square(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  result jsonb;
  requested_board text := nullif(payload->>'board','');
  requested_kind text := nullif(payload->>'category','');
  search_term text := nullif(left(btrim(payload->>'q'),80),'');
  today date := (now() at time zone 'Asia/Seoul')::date;
  page_offset integer := greatest(0,least(100000,coalesce((payload->>'offset')::integer,0)));
  staff_user boolean := coalesce(public.my_role()::text in ('staff','admin'),false);
  selected_post uuid;
  feed jsonb;
  poll jsonb;
begin
  if action = 'list' and payload ? 'board' then
    select public.square_public_post(p,auth.uid()) into poll from public.square_post p
      where p.poll_date <= today and not p.hidden and not p.deleted
      order by p.poll_date desc limit 1;
    select coalesce(jsonb_agg(public.square_public_post(p,auth.uid()) || jsonb_build_object('board',p.board)
        order by p.created_at desc,p.id desc),'[]'::jsonb)
      into feed
      from (
        select p.* from public.square_post p
        where not p.hidden and not p.deleted and (p.poll_date is null or p.poll_date <= today)
          and (requested_board is null or p.board = requested_board)
          and (requested_kind is null or p.category = requested_kind)
          and (search_term is null or strpos(lower(p.title || ' ' || p.body),lower(search_term)) > 0)
          and (coalesce(payload->>'photosOnly','') <> '1' or
            exists (select 1 from public.square_photo i where i.post_id = p.id))
        order by p.created_at desc,p.id desc offset page_offset limit 21
      ) p;
    return jsonb_build_object('admin',staff_user,'poll',poll,'posts',feed);
  end if;

  if action in ('create','edit','create_photos','edit_photos') and requested_board is not null then
    if (requested_board = 'notice' or nullif(payload->>'pollDate','') is not null) and not staff_user then
      raise insufficient_privilege;
    end if;
    if nullif(payload->>'pollDate','') is not null and requested_board <> 'daily' then
      raise exception 'polls belong to the daily board' using errcode = '22023';
    end if;
  end if;

  result := public.owner_square_photo_core(action,payload);
  if action = 'detail' and result is not null then
    return result || jsonb_build_object('board',
      (select board from public.square_post where id = (result->>'id')::uuid));
  end if;

  if action in ('create','edit','create_photos','edit_photos') and requested_board is not null then
    selected_post := coalesce(result->>'id',payload->>'id')::uuid;
    update public.square_post set board = requested_board
      where id = selected_post and author_id = auth.uid();
  end if;
  return result;
end
$$;
revoke all on function public.owner_square(text,jsonb) from public, anon, authenticated;
grant execute on function public.owner_square(text,jsonb) to anon, authenticated;

insert into schema_version (n,name) values (93,'0093_square_boards');
commit;
