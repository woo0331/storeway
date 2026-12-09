begin;

create table public.square_photo (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.square_post(id) on delete cascade,
  position smallint not null check (position between 1 and 3),
  jpeg bytea not null check (
    octet_length(jpeg) between 5 and 300000
    and substring(jpeg from 1 for 3) = decode('ffd8ff', 'hex')
    and substring(jpeg from octet_length(jpeg)-1) = decode('ffd9', 'hex')
  )
);
create index square_photo_post on public.square_photo (post_id, position);
alter table public.square_photo enable row level security;
revoke all on public.square_photo from public, anon, authenticated;

create or replace function public.square_public_post(p public.square_post, viewer uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'category', p.category, 'title', p.title, 'industry', p.industry,
    'region', p.region, 'operator', p.operator, 'sponsored', p.sponsored,
    'createdAt', p.created_at, 'mine', coalesce(p.author_id = viewer, false),
    'pollDate', p.poll_date, 'choices', p.poll_choices,
    'photos', coalesce((
      select jsonb_agg(i.id order by i.position) from public.square_photo i
      where i.post_id = p.id and not p.hidden and not p.deleted
    ), '[]'::jsonb)
  )
$$;

alter function public.owner_square(text, jsonb) rename to owner_square_core;
revoke all on function public.owner_square_core(text, jsonb) from public, anon, authenticated;

create function public.owner_square(action text, payload jsonb default '{}') returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  result jsonb;
  post_action text := case action when 'create_photos' then 'create' when 'edit_photos' then 'edit' else action end;
  post_id_arg uuid;
  image_id uuid;
  item jsonb;
  kept uuid[] := array[]::uuid[];
  slot smallint := 0;
begin
  if action = 'photo' then
    return (
      select to_jsonb(encode(i.jpeg, 'base64'))
      from public.square_photo i join public.square_post p on p.id = i.post_id
      where i.id = (payload->>'id')::uuid and not p.hidden and not p.deleted
        and (p.poll_date is null or p.poll_date <= (now() at time zone 'Asia/Seoul')::date)
    );
  end if;

  -- Keep the existing authorization and post row lock in the same transaction.
  result := public.owner_square_core(post_action, payload - 'photos');
  if action = 'delete' then
    delete from public.square_photo where post_id = (payload->>'id')::uuid;
  elsif action in ('create_photos','edit_photos') then
    post_id_arg := coalesce(result->>'id', payload->>'id')::uuid;
    if jsonb_typeof(payload->'photos') is distinct from 'array' then
      raise exception 'invalid photos' using errcode = '22023';
    end if;
    if jsonb_array_length(payload->'photos') > 3 then
      raise exception 'too many photos' using errcode = '22023';
    end if;
    for item in select value from jsonb_array_elements(payload->'photos') loop
      slot := slot + 1;
      if jsonb_typeof(item->'id') = 'string' then
        image_id := (item->>'id')::uuid;
        update public.square_photo set position = slot where id = image_id and post_id = post_id_arg;
        if not found or image_id = any(kept) then
          raise exception 'invalid photo id' using errcode = '22023';
        end if;
      elsif jsonb_typeof(item->'jpeg') = 'string' and length(item->>'jpeg') <= 400000 then
        insert into public.square_photo (post_id, position, jpeg)
          values (post_id_arg, slot, decode(item->>'jpeg', 'base64')) returning id into image_id;
      else
        raise exception 'invalid photo' using errcode = '22023';
      end if;
      kept := array_append(kept, image_id);
    end loop;
    delete from public.square_photo where post_id = post_id_arg and not (id = any(kept));
  end if;
  return result;
end
$$;
revoke all on function public.owner_square(text, jsonb) from public, anon, authenticated;
grant execute on function public.owner_square(text, jsonb) to anon, authenticated;

insert into schema_version (n, name) values (92, '0092_square_photos');
commit;
