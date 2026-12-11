-- 인수인계 매물 공개 전용 테이블. 기존 listing과 독립적으로 운영합니다.
begin;

create table if not exists storeway_listing (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique default ('L' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)),
  kind         text not null,
  request_id   uuid unique references request(id) on delete set null,
  state        text not null default 'live',
  title        text not null,
  industry     text,
  region       text,
  gu           text,
  deal         text,
  pyeong       numeric,
  deposit      bigint,
  rent         bigint,
  premium      bigint,
  equip_cost   bigint,
  since        int,
  want_at      text,
  with_equip   boolean not null default false,
  sales        bigint,
  item         text,
  brand        text,
  year         int,
  qty          int,
  price        bigint,
  cond         text,
  body         text,
  cover_photo  uuid,
  published_by uuid,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint listing_kind_ok  check (kind in ('store','asset')),
  constraint listing_state_ok check (state in ('live','hidden')),
  constraint listing_title_ok check (btrim(title) <> '' and length(title) <= 80),
  constraint listing_body_ok  check (body is null or length(body) <= 3000),
  constraint listing_gu_ok    check (gu is null or length(gu) <= 20),
  -- ⚠️ 공개 문구에 전화번호를 못 넣게 — 숫자 아홉 개 이상이 이어지면(하이픈 · 공백 사이 포함) 거절
  constraint listing_no_tel   check (coalesce(title,'') || ' ' || coalesce(body,'') !~ '[0-9][0-9 \-\.]{7,}[0-9]')
);
create index if not exists storeway_listing_state_idx on storeway_listing (kind, state, published_at desc);

create table if not exists storeway_listing_photo (
  listing_id uuid not null references storeway_listing(id) on delete cascade,
  photo_id   uuid not null references request_photo(id) on delete cascade,
  sort       int  not null default 0,
  primary key (listing_id, photo_id)
);

alter table storeway_listing enable row level security;
alter table storeway_listing_photo enable row level security;
drop policy if exists listing_live on storeway_listing;
create policy listing_live on storeway_listing for select using (state = 'live');
drop policy if exists listing_staff on storeway_listing;
create policy listing_staff on storeway_listing for select using (my_role() in ('staff','admin'));
drop policy if exists lphoto_staff on storeway_listing_photo;
create policy lphoto_staff on storeway_listing_photo for select using (my_role() in ('staff','admin'));
grant select on storeway_listing, storeway_listing_photo to authenticated;
-- ⚠️ 공개 목록은 서버(service key)가 읽습니다 — Supabase 기본 권한에 기대지 않고 적습니다 (0001 GRANT 사고).
--   쓰기는 주지 않습니다: 바꾸는 길은 아래 두 문뿐입니다.
grant select on storeway_listing, storeway_listing_photo, request_photo to service_role;

-- 공개하기 (새로 · 다시) ────────────────────────────────────────────
create or replace function publish_storeway_listing(p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_req  request%rowtype;
  v_kind text;
  v_id   uuid;
  v_slug text;
  v_ph   uuid[];
  v_cov  uuid;
  i      int;
begin
  if v_uid is null then raise exception 'listing: 변경자를 모릅니다'; end if;
  if coalesce(my_role()::text, '') not in ('staff','admin') then raise exception 'listing: 매물 공개는 직원 · 관리자만'; end if;
  select * into v_req from request where id = nullif(p->>'request','')::uuid;
  if not found then raise exception 'listing: 그런 접수가 없습니다'; end if;
  if v_req.form <> 'sell' then raise exception 'listing: 매물 등록 접수가 아닙니다'; end if;
  v_kind := case when v_req.cat = 'asset' then 'asset' else 'store' end;

  select coalesce(array_agg(x::uuid), '{}') into v_ph from jsonb_array_elements_text(coalesce(p->'photos','[]'::jsonb)) x;
  -- ⚠️ 고른 사진이 **그 접수의 사진**인지 봅니다 (남의 매물 사진을 끼워 넣지 못하게)
  if exists (select 1 from unnest(v_ph) u where not exists (select 1 from request_photo rp where rp.id = u and rp.request_id = v_req.id)) then
    raise exception 'listing: 이 접수의 사진이 아닌 것이 섞였습니다';
  end if;
  v_cov := nullif(p->>'cover','')::uuid;
  if array_length(v_ph, 1) > 0 and (v_cov is null or not (v_cov = any(v_ph))) then
    raise exception 'listing: 대표 사진을 공개할 사진 가운데서 골라 주세요';
  end if;
  if coalesce(array_length(v_ph, 1), 0) = 0 then v_cov := null; end if;

  insert into storeway_listing as l (kind, request_id, state, title, industry, region, gu, deal, pyeong, deposit, rent, premium,
                            equip_cost, since, want_at, with_equip, sales, item, brand, year, qty, price, cond, body,
                            cover_photo, published_by, published_at, updated_at)
  values (v_kind, v_req.id, 'live', btrim(p->>'title'), nullif(p->>'industry',''), nullif(p->>'region',''), nullif(p->>'gu',''),
          nullif(p->>'deal',''), nullif(p->>'pyeong','')::numeric, nullif(p->>'deposit','')::bigint, nullif(p->>'rent','')::bigint,
          nullif(p->>'premium','')::bigint, nullif(p->>'equip_cost','')::bigint, nullif(p->>'since','')::int, nullif(p->>'want_at',''),
          coalesce((p->>'with_equip')::boolean, false), nullif(p->>'sales','')::bigint, nullif(p->>'item',''), nullif(p->>'brand',''),
          nullif(p->>'year','')::int, nullif(p->>'qty','')::int, nullif(p->>'price','')::bigint, nullif(p->>'cond',''), nullif(p->>'body',''),
          v_cov, v_uid, now(), now())
  on conflict (request_id) do update set
    state='live', title=excluded.title, industry=excluded.industry, region=excluded.region, gu=excluded.gu, deal=excluded.deal,
    pyeong=excluded.pyeong, deposit=excluded.deposit, rent=excluded.rent, premium=excluded.premium, equip_cost=excluded.equip_cost,
    since=excluded.since, want_at=excluded.want_at, with_equip=excluded.with_equip, sales=excluded.sales, item=excluded.item,
    brand=excluded.brand, year=excluded.year, qty=excluded.qty, price=excluded.price, cond=excluded.cond, body=excluded.body,
    cover_photo=excluded.cover_photo, published_by=v_uid, published_at=now(), updated_at=now()
  returning l.id, l.slug into v_id, v_slug;

  delete from storeway_listing_photo where listing_id = v_id;
  if coalesce(array_length(v_ph, 1), 0) > 0 then
    for i in 1 .. array_length(v_ph, 1) loop
      insert into storeway_listing_photo (listing_id, photo_id, sort) values (v_id, v_ph[i], case when v_ph[i] = v_cov then 0 else i end);
    end loop;
  end if;

  update request set listing_state = 'approved' where id = v_req.id;
  -- ⚠️ 기록에 공개 문구 · 사진 경로를 안 싣습니다 — 무엇을 했는지만
  insert into audit_log (obj, obj_id, from_state, to_state, by_user, by_role, data)
  values ('listing', v_id::text, null, 'live', v_uid, my_role(), jsonb_build_object('photos', coalesce(array_length(v_ph,1),0), 'request', v_req.no));
  return jsonb_build_object('id', v_id, 'slug', v_slug, 'state', 'live');
end $$;
revoke all on function publish_storeway_listing(jsonb) from public, anon;
grant execute on function publish_storeway_listing(jsonb) to authenticated;

-- 숨기기 · 다시 공개 ─────────────────────────────────────────────────
create or replace function set_storeway_listing_state(p_listing uuid, p_state text, p_why text default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_from text;
begin
  if v_uid is null then raise exception 'listing: 변경자를 모릅니다'; end if;
  if coalesce(my_role()::text, '') not in ('staff','admin') then raise exception 'listing: 매물 공개는 직원 · 관리자만'; end if;
  if p_state not in ('live','hidden') then raise exception 'listing: 모르는 상태 %', p_state; end if;
  select state into v_from from storeway_listing where id = p_listing;
  if not found then raise exception 'listing: 그런 매물이 없습니다'; end if;
  update storeway_listing set state = p_state, updated_at = now() where id = p_listing;
  insert into audit_log (obj, obj_id, from_state, to_state, by_user, by_role, why)
  values ('listing', p_listing::text, v_from, p_state, v_uid, my_role(), nullif(left(coalesce(p_why,''), 200), ''));
end $$;
revoke all on function set_storeway_listing_state(uuid, text, text) from public, anon;
grant execute on function set_storeway_listing_state(uuid, text, text) to authenticated;

insert into schema_version (n, name) values (93, '0093_storeway_listing');

commit;
