# DRAFT-0089 (매물 검수 → 공개) — 시험 DB 적용 · 검증 · 롤백 절차

> **상태: 승인 대기.** 아직 어느 Supabase 에도 적용하지 않았습니다 (로컬 시험 스택에서만 돌려 봤습니다).
> 운영 DB 에는 이 문서로 적용하지 않습니다 — 운영은 번호를 정해 `db/migrations` 로 옮긴 뒤
> `verify.sql` 기대값과 같이 따로 승인받습니다.

## 0. 범위

| 무엇 | 내용 |
|---|---|
| 표 2 | `listing` (공개 문구 · 지역 시군구까지 · 상태 live/hidden) · `listing_photo` (공개할 사진 · 차례) |
| 함수 2 | `publish_listing(p jsonb)` · `set_listing_state(p_listing, p_state, p_why)` — **직원 · 관리자만**, 감사 기록과 한 트랜잭션 |
| RLS | 공개는 `state='live'` 줄만 · 직원/관리자는 전부 읽기 · 쓰기 권한 없음 (문으로만) |
| 권한 | `authenticated` 읽기 · `service_role` 읽기(listing · listing_photo · request_photo) |
| 건드리는 기존 줄 | 공개할 때 `request.listing_state` 를 `approved` 로 (0082 의 칸) |
| 연락처 · 성함 · 상세 주소 | **칸이 없습니다.** 공개 문구에 숫자 아홉 개 이상(전화번호 꼴)이 들어가면 문이 거절합니다 |
| 원본 첨부 | 그대로 비공개 버킷 · 공개 화면은 운영자가 고른 사진만 서명된 주소로 받습니다 |

코드 쪽(`api/listing.js` · `/admin` 공개 칸 · `/stores` · `/assets` · `/listing`)은 시험 브랜치에 이미 있고,
**표가 없으면 `/api/listing` 이 `ready:false`** 라 화면은 정적 목록만 냅니다 (실패로 보이지 않습니다).

## 1. 적용 전 확인 (시험 DB · 읽기만)

```sql
select max(n) from schema_version;                          -- 시험 DB 판 (0084 이상)
select to_regclass('public.listing'), to_regclass('public.listing_photo');  -- 둘 다 null 이어야 처음 적용
select count(*) from request where form = 'sell';           -- 검수 대기 매물 접수 수 (참고)
```

- ⚠️ 시험 DB 의 접수 번호 `SW-0EZR-Z3G7` 은 **읽기 전용**으로 둡니다 — 이 절차는 그 줄을 고치지 않습니다
  (공개하는 매물 접수에만 `listing_state` 가 바뀝니다).

## 2. 적용 (승인 뒤)

Supabase(시험 프로젝트) → SQL Editor 에 `docs/DRAFT-0089_listing.sql` **전체**를 붙여 넣고 Run.
파일 안이 `begin … commit` 한 덩어리라 중간에 실패하면 아무것도 남지 않습니다.

## 3. 검증 — SQL (읽기만)

```sql
-- 표 2 · RLS 켜짐
select relname, relrowsecurity from pg_class where relname in ('listing','listing_photo');   -- 둘 다 t
-- 함수 2
select proname from pg_proc where proname in ('publish_listing','set_listing_state');       -- 2줄
-- 정책 3
select policyname from pg_policies where tablename in ('listing','listing_photo');           -- listing_live · listing_staff · lphoto_staff
-- 쓰기 권한이 없다 (표에는 select 만)
select grantee, privilege_type from information_schema.role_table_grants
 where table_name in ('listing','listing_photo') and privilege_type <> 'SELECT';             -- 0줄
-- 익명에게 실행 권한이 없다
select has_function_privilege('anon', 'publish_listing(jsonb)', 'execute');                   -- f
```

## 4. 검증 — 화면 (시험판 · 매장 1건 · 집기 1건)

각각 **매장(`/sell`) 1건 · 집기(`/sell?t=asset`) 1건**으로:

| # | 어디서 | 확인할 것 |
|---|---|---|
| 1 | 손님 `/sell` · `/sell?t=asset` | 사진 2장 이상 첨부 → 완료 화면 **'등록 신청 완료 · 검수 대기'** · 접수번호 |
| 2 | 공개 목록 `/stores` · `/assets` | **아직 안 보임** (검수 대기) |
| 3 | `/admin` (직원 계정) | 그 접수 펼치기 → 매물 공개 칸에 첨부 사진 · **대표 사진 고르기** · 공개 문구 |
| 4 | `/admin` | '공개하기' → 상태 공개 · `request.listing_state = approved` |
| 5 | 공개 목록 | 카드에 **대표 사진** · 시군구까지 · 연락처 없음 |
| 6 | 상세 `/listing?id=…` | 고른 사진만 · 문의 단추 → 견적 화면에 '문의 매물' 이 실림 |
| 7 | `/admin` '숨기기' | 목록 · 상세에서 빠짐 (상세는 '이 매물은 지금 볼 수 없습니다') |
| 8 | 직원이 아닌 계정 | `/api/listing` POST 가 403 (화면에 공개 단추 없음) |

같은 흐름을 로컬 시험 스택(실제 Postgres + PostgREST)에서 **54/54** 로 확인했습니다 (`listing-e2e`).
시험 DB 에서는 **미확인**입니다 — 승인 뒤 위 표로 확인합니다.

## 5. 롤백 (시험 DB)

```sql
begin;
-- 공개했던 접수의 검수 상태를 되돌립니다 (원본 접수 · 사진은 그대로)
update request set listing_state = 'review'
 where listing_state = 'approved' and id in (select request_id from listing);
drop function if exists set_listing_state(uuid, text, text);
drop function if exists publish_listing(jsonb);
drop table if exists listing_photo;
drop table if exists listing;
commit;
```

- 사라지는 것: **공개된 시험 매물 줄**과 공개용 사진 선택 기록뿐입니다.
- 남는 것: 접수(`request`) · 원본 첨부(`request_photo` · 비공개 버킷) · 감사 기록(고치거나 지울 수 없는 기록이라 그대로).
- 롤백 뒤 화면: `/api/listing` 이 `ready:false` → `/stores` · `/assets` 는 정적 목록만 (0건이면 0건이 사실).

## 6. 운영에 올릴 때 (별도 승인)

1. 번호를 정해 `db/migrations/00NN_listing.sql` 로 옮김 (판 번호 insert 포함)
2. `db/verify.sql` 기대값(표 · 함수 · 판) 갱신 → `checkMigDocs()` 가 맞춰 봄
3. `tools/test-sql.js` 에 넣어 실제 Postgres 에서 돌림
4. 운영 CSP 에 사진 서명 주소 호스트(`img-src`) — 별도 승인
5. 운영 DB 적용 · 확인 · 접수 개방은 각각 따로 승인
