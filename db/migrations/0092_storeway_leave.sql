-- ════════════════════════════════════════════════════════════════════
-- 0092 인수인계 회원 탈퇴 (2026-12-10)
--
-- 왜 — 구글 플레이 · 애플 둘 다 "로그인이 있는 앱은 앱 안에서 계정 삭제" 를
--      요구합니다. 개인정보보호법 제36조 · 제37조의 삭제 요구를 받을 창구이기도 합니다.
--
-- ⚠️⚠️ 운영 DB 는 **골프올인원(20~81)과 같이 씁니다** — auth.users 와 account 가
--      두 서비스의 것입니다. 그래서 탈퇴는 **인수인계 것만** 정리합니다.
--        · 신청(request)        → 계정 연결만 끊음 (기록은 방침 기간 동안 남음)
--        · 회원 메모장(user_state) → 지움
--        · 광장 글 · 댓글        → 작성자 연결만 끊음 (글은 남음 · 화면에 작성자는 원래 안 나옵니다)
--        · 광장 투표 · 신고      → 지움
--        · account.name · nick → 비움
--      그 다음 **다른 서비스에 남은 것이 하나도 없을 때만** 서버가 로그인 계정
--      (auth.users)까지 지웁니다. 남은 것이 있으면 로그인은 두고 세션만 끊습니다 —
--      골프 쪽 예약 · 매물이 같이 지워지면 안 됩니다.
--
-- ⚠️⚠️ "다른 서비스에 남은 것" 은 **표 목록을 손으로 적지 않고** 찾습니다 —
--      public 의 표 가운데 auth.users 를 on delete cascade 로 가리키는 것 전부에서
--      인수인계 표(STOREWAY_OWN)를 뺀 나머지를 셉니다. 골프 쪽에 표가 늘어도 저절로
--      따라오고, 셀 수 없는 표가 생기면 "남아 있다" 쪽으로 기웁니다 (지우지 않는 쪽).
--
-- ⚠️ 직원 · 관리자는 탈퇴하지 못합니다 (혼자 남은 관리자가 지워지면 아무도 못 들어옵니다).
-- ⚠️ 업체 계정은 진행 중인 배정이 있으면 막습니다 (손님 건이 맡을 사람 없이 남습니다).
-- ⚠️ 탈퇴 이유는 누구인지 없이 숫자로만 남습니다 (account_leave 에 계정 칸이 없습니다).
-- ════════════════════════════════════════════════════════════════════
begin;

-- 광장: 탈퇴해도 글 · 댓글은 남고 작성자 연결만 끊습니다 (전에는 로그인 계정이 지워지면 글이 같이 지워졌습니다)
alter table public.square_post drop constraint square_post_author_id_fkey,
  add constraint square_post_author_id_fkey foreign key (author_id) references auth.users(id) on delete set null;
alter table public.square_comment alter column author_id drop not null;
alter table public.square_comment drop constraint square_comment_author_id_fkey,
  add constraint square_comment_author_id_fkey foreign key (author_id) references auth.users(id) on delete set null;

create table if not exists public.account_leave (
  id       bigserial primary key,
  left_at  timestamptz not null default now(),
  role     public.app_role not null,
  reason   text not null check (reason in ('done','closed','other_site','privacy','hard','etc')),
  login_kept boolean not null default false     -- 다른 서비스 때문에 로그인 계정을 남겼는가
);
alter table public.account_leave enable row level security;
drop policy if exists account_leave_admin on public.account_leave;
create policy account_leave_admin on public.account_leave for select using (public.my_role() = 'admin');
revoke all on public.account_leave from public, anon, authenticated;
grant select on public.account_leave to authenticated;

create or replace function public.leave_open_states() returns text[]
  language sql immutable set search_path = '' as $$
  select array['new','check','assigned','accepted','consult','quoted','nego','signed','done','hold','fee_wait']
$$;

-- 인수인계 표 — 이 표들은 "다른 서비스에 남은 것" 으로 세지 않습니다
create or replace function public.leave_storeway_own() returns text[]
  language sql immutable set search_path = '' as $$
  select array['account','user_state','square_post','square_comment','square_vote','square_report','request']
$$;

-- 다른 서비스에 이 사람의 것이 남아 있나 (true 면 로그인 계정을 지우지 않습니다)
create or replace function public.leave_other_footprint(p_uid uuid) returns boolean
  language plpgsql stable security definer set search_path = '' as $$
declare r record; v_n bigint;
begin
  for r in
    select c.conrelid::regclass as tbl, a.attname as col
    from pg_constraint c
    join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey)
    join pg_class k on k.oid = c.conrelid
    join pg_namespace n on n.oid = k.relnamespace
    where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and c.confdeltype = 'c'
      and n.nspname = 'public' and not (k.relname = any(public.leave_storeway_own()))
  loop
    begin
      execute format('select count(*) from %s where %I = $1', r.tbl, r.col) into v_n using p_uid;
    exception when others then return true;   -- 셀 수 없으면 "남아 있다" 쪽 (지우지 않음)
    end;
    if v_n > 0 then return true; end if;
  end loop;
  -- 골프 쪽 자격(account_hat)은 account 를 가리켜서 위에 안 걸립니다 — 따로 봅니다
  if to_regclass('public.account_hat') is not null then
    execute 'select count(*) from public.account_hat where account_id = $1' into v_n using p_uid;
    if v_n > 0 then return true; end if;
  end if;
  return false;
end $$;

create or replace function public.leave_check() returns jsonb
  language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_role public.app_role; v_pid text; v_req int := 0; v_asg int := 0;
begin
  if v_uid is null then raise exception 'leave: 로그인이 필요합니다'; end if;
  select role, provider_id into v_role, v_pid from public.account where id = v_uid;
  v_role := coalesce(v_role, 'customer');
  select count(*) into v_req from public.request
    where user_id = v_uid and state::text = any(public.leave_open_states());
  if v_role = 'provider' and v_pid is not null then
    select count(*) into v_asg from public.assignment a join public.request r on r.id = a.request_id
      where a.provider_id = v_pid and a.state <> 'declined' and r.state::text = any(public.leave_open_states());
  end if;
  return jsonb_build_object('role', v_role, 'open_requests', v_req, 'open_assignments', v_asg,
    'blocked', (v_role in ('staff','admin')) or v_asg > 0);
end $$;

-- 인수인계 것을 정리합니다. 로그인 계정을 지울지는 돌려준 other 를 보고 서버가 정합니다.
create or replace function public.leave_storeway(p_reason text) returns jsonb
  language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid(); v_c jsonb; v_role public.app_role; v_other boolean;
begin
  if v_uid is null then raise exception 'leave: 로그인이 필요합니다'; end if;
  if p_reason is null or p_reason not in ('done','closed','other_site','privacy','hard','etc') then
    raise exception 'leave: 탈퇴 이유를 골라 주세요';
  end if;
  v_c := public.leave_check();
  v_role := (v_c->>'role')::public.app_role;
  if v_role in ('staff','admin') then
    raise exception 'leave: 직원 · 관리자 계정은 여기서 탈퇴할 수 없습니다. 역할을 넘긴 뒤 운영자에게 요청해 주세요';
  end if;
  if (v_c->>'open_assignments')::int > 0 then
    raise exception 'leave: 진행 중인 배정 건이 있어 지금은 탈퇴할 수 없습니다. 운영자에게 정리를 요청해 주세요';
  end if;

  update public.request        set user_id = null   where user_id = v_uid;
  delete from public.user_state where account_id = v_uid;
  update public.square_post    set author_id = null where author_id = v_uid;
  update public.square_comment set author_id = null where author_id = v_uid;
  delete from public.square_vote   where voter_id = v_uid;
  delete from public.square_report where reporter_id = v_uid;
  update public.account set name = null where id = v_uid;
  -- nick 은 운영 DB 에만 있습니다 (골프 판에서 생긴 칸) — 있을 때만 비웁니다
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'account' and column_name = 'nick') then
    execute 'update public.account set nick = null where id = $1' using v_uid;
  end if;

  v_other := public.leave_other_footprint(v_uid);
  insert into public.account_leave (role, reason, login_kept) values (v_role, p_reason, v_other);
  return jsonb_build_object('ok', true, 'other', v_other);
end $$;

revoke execute on function public.leave_check(), public.leave_storeway(text), public.leave_other_footprint(uuid),
  public.leave_open_states(), public.leave_storeway_own() from public, anon;
grant execute on function public.leave_check(), public.leave_storeway(text) to authenticated;
-- ⚠️ leave_other_footprint 는 로그인한 사람도 직접 못 부릅니다 (남의 아이디로 다른 서비스 이용 여부를 떠볼 수 있습니다)
revoke execute on function public.leave_other_footprint(uuid) from authenticated;

insert into schema_version (n, name) values (92, '0092_storeway_leave');

commit;
