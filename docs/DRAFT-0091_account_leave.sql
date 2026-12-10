-- ════════════════════════════════════════════════════════════════════
-- DRAFT-0091 회원 탈퇴 (2026-12-10)
--
-- ⚠️ 초안입니다 — db/migrations 가 아닙니다. 시험 DB · 운영 DB 적용은
--    대표 승인 뒤에 0092 같은 다음 번호로 옮깁니다 (돌린 번호는 다시 쓰지 않습니다).
--
-- 왜 — 구글 플레이 · 애플 둘 다 "로그인이 있는 앱은 앱 안에서 계정 삭제" 를
--      요구합니다. 개인정보보호법 제36조 · 제37조의 삭제 · 동의 철회 요구를
--      받을 창구이기도 합니다.
--
-- 무엇이 지워지나 — 실제 삭제는 서버(api/auth.js op "leave")가 Supabase 의
--   auth.users 줄을 지우는 것이고, 나머지는 0001 이 이미 정해 둔 외래키가 합니다.
--     account · user_state(회원 메모장)          → on delete cascade (지워짐)
--     request.user_id · audit_log.by_user …       → on delete set null (줄은 남고 "누가" 만 빔)
--   그래서 이 파일은 **지우는 코드를 갖지 않습니다.** 하는 일은 둘입니다.
--     ① leave_check()   — 지우기 전에 "진행 중인 건이 있나" 를 알려 줍니다
--     ② prepare_leave() — 막아야 할 경우를 거르고, 탈퇴 이유를 **누구인지 없이** 남깁니다
--
-- 무엇이 남나 (전자상거래법 시행령 제6조 — 방침 제5조에 적습니다)
--   견적 신청 · 계약 기록 5년, 대금 결제 5년, 불만 · 분쟁 처리 3년.
--   신청 줄의 성함 · 연락처는 이 기록의 일부라 **남깁니다** — 계정과의 연결만 끊깁니다.
--
-- ⚠️⚠️ 직원 · 관리자는 앱에서 탈퇴하지 못합니다 — 혼자 남은 관리자가 지워지면
--      아무도 /admin 에 들어올 수 없습니다. 역할을 고객으로 내린 뒤에 탈퇴합니다.
-- ⚠️⚠️ 업체 계정은 **진행 중인 배정**이 있으면 막습니다 — 손님 건이 맡을 사람
--      없이 공중에 뜹니다. 운영자가 다른 계정으로 잇거나 건을 정리한 뒤 탈퇴합니다.
-- ════════════════════════════════════════════════════════════════════
begin;

-- 탈퇴 이유 — **누구인지 남기지 않습니다** (계정 id · 이메일 · 이름 칸이 없습니다).
-- 지운 사람을 다른 칸으로 다시 알아볼 수 있으면 지운 것이 아닙니다.
create table if not exists account_leave (
  id       bigserial primary key,
  left_at  timestamptz not null default now(),
  role     app_role not null,
  reason   text not null check (reason in ('done','closed','other_site','privacy','hard','etc'))
);
alter table account_leave enable row level security;
-- 읽기는 관리자만 (숫자 통계용). 쓰기는 prepare_leave() 로만.
drop policy if exists account_leave_admin on account_leave;
create policy account_leave_admin on account_leave for select using (my_role() = 'admin');
revoke all on account_leave from anon, authenticated;
grant select on account_leave to authenticated;
grant usage, select on sequence account_leave_id_seq to service_role;

-- 진행 중인 신청 상태 (끝난 것 · 취소 · 정산 완료를 뺀 것 — js/data/deal.js 의 end)
create or replace function leave_open_states() returns text[]
  language sql immutable as $$
  select array['new','check','assigned','accepted','consult','quoted','nego','signed','done','hold','fee_wait']
$$;

-- ① 탈퇴 전에 보여 줄 것 — 숫자만 돌려줍니다 (성함 · 내용 없이)
create or replace function leave_check() returns jsonb
  language plpgsql stable security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_role app_role;
  v_pid  text;
  v_req  int := 0;
  v_asg  int := 0;
begin
  if v_uid is null then raise exception 'leave: 로그인이 필요합니다'; end if;
  select role, provider_id into v_role, v_pid from account where id = v_uid;
  v_role := coalesce(v_role, 'customer');
  select count(*) into v_req from request
    where user_id = v_uid and state::text = any(leave_open_states());
  if v_role = 'provider' and v_pid is not null then
    select count(*) into v_asg from assignment a join request r on r.id = a.request_id
      where a.provider_id = v_pid and a.state <> 'declined'
        and r.state::text = any(leave_open_states());
  end if;
  return jsonb_build_object('role', v_role, 'open_requests', v_req, 'open_assignments', v_asg,
    'blocked', (v_role in ('staff','admin')) or v_asg > 0);
end $$;

-- ② 막을 것을 거르고, 이유를 남깁니다. 실제 삭제는 서버가 이 다음에 합니다.
create or replace function prepare_leave(p_reason text) returns jsonb
  language plpgsql security definer set search_path = public as $$
declare
  v_uid  uuid := auth.uid();
  v_role app_role;
  v_c    jsonb;
begin
  if v_uid is null then raise exception 'leave: 로그인이 필요합니다'; end if;
  if p_reason is null or p_reason not in ('done','closed','other_site','privacy','hard','etc') then
    raise exception 'leave: 탈퇴 이유를 골라 주세요';
  end if;
  v_c := leave_check();
  v_role := (v_c->>'role')::app_role;
  if v_role in ('staff','admin') then
    raise exception 'leave: 직원 · 관리자 계정은 여기서 탈퇴할 수 없습니다. 역할을 넘긴 뒤 운영자에게 요청해 주세요';
  end if;
  if (v_c->>'open_assignments')::int > 0 then
    raise exception 'leave: 진행 중인 배정 건이 있어 지금은 탈퇴할 수 없습니다. 운영자에게 정리를 요청해 주세요';
  end if;
  insert into account_leave (role, reason) values (v_role, p_reason);
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function leave_check()        from public, anon;
revoke execute on function prepare_leave(text)  from public, anon;
revoke execute on function leave_open_states()  from public, anon;
grant  execute on function leave_check()        to authenticated;
grant  execute on function prepare_leave(text)  to authenticated;
grant  execute on function leave_open_states()  to authenticated;

commit;
