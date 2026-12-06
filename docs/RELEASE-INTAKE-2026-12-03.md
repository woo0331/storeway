# 운영 접수 출시 절차 (2026-12-03)

> **상태: 준비만 했습니다.** 운영 DB · 사진 저장소 · 환경변수 · 병합 · 배포는 하나도 바꾸지 않았습니다.
> 아래 순서의 각 단계가 **따로 승인받을 일**입니다.

## 0. 기준

| | 값 |
|---|---|
| 운영 | `main` = `1bfa752` · storeway.co.kr |
| 운영 DB | Supabase `igignylgzjphtnyxhhsd` (`/api/session` 의 `conf.url` 로 확인) |
| 시험 DB | Supabase `gxjzlkvdbafzfjuunvyx` (Preview 전용 · SW-CG4R-MD59 확인한 곳) |
| 시험판 | `b4d6141` = `main` + 106 커밋 (fast-forward 가능) |
| 이 PR | `claude/release-intake-prod` = `b4d6141` + 아래 두 줄 |

### 이 PR 이 `b4d6141` 에서 바꾼 것 (시험 설정을 통째로 가져오지 않습니다)

| 파일 | 시험판 | 운영 PR | 까닭 |
|---|---|---|---|
| `js/data/site.js` `sosReady` | `true` (시험 전용 주석) | `true` (운영 주석) | 단추는 **이것 + 양식별 서버 게이트**가 둘 다 켜져야 열립니다 (`amIntakeOpen`). 환경변수가 비어 있으면 네 양식 다 닫힌 채입니다 — 실제로 여닫는 스위치는 환경변수입니다 |
| `vercel.json` CSP `img-src` · `connect-src` | `https://*.supabase.co` (모든 Supabase) | **운영 · 시험 두 주소만** | 사진 서명 주소와 브라우저 직접 업로드에 필요합니다. 와일드카드는 남의 Supabase 프로젝트까지 엽니다 |

⚠️ 시험 전용 동작(`VERCEL_ENV=preview` 에서만 도는 단계 기록 · 조회 어댑터)은 코드에 남지만 운영에서는 **아무 일도 안 합니다** (코드가 `VERCEL_ENV` 를 봅니다).

## 1. 운영 DB 대조 (읽기 전용 · 2026-12-03)

| 항목 | 운영 | 시험 | 판정 |
|---|---|---|---|
| `schema_version` | 1~84 전부 | 1~19 · 82~84 | 운영 OK (20~81 은 예전 서비스 것) |
| `request` · `request_item` · `request_photo` · `quote` · `provider_apply` | 있음 · 0줄 | 있음 | OK |
| `request` 0084 칸 (form · channel · listing_state · src · settle · next_due) | 있음 | 있음 | OK |
| 함수 `claim_photo_slot` · `move_state` · `staff_record_quote` · `note_request_open` | 있음 | 있음 | OK |
| **사진 버킷** | **없음 (0개)** · `/api/upload` = `{"up":false}` | `request-photos` 비공개 8MB | **필요** |
| **직원 · 관리자 계정** | **0** (고객 4) | 있음 | **필요** — 관리자 확인 단계에 필요 |
| 카카오 로그인 | `kakao:true` · 카카오 가입 계정 있음 | 확인됨 | OK |
| DRAFT-0088 견적 조건 (`quote.kind · site · items · buy_amount` · `set_quote_terms`) | 없음 | 적용됨(test_draft) | 선택 — 없어도 조회는 됨(서버가 빼고 다시 묻습니다). 직원 화면의 '견적 조건' 저장만 실패 |
| DRAFT-0087 상품 | 없음 | 적용됨 | 접수 4종과 무관 · 이번 범위 밖 |
| DRAFT-0086 입점 사진 | 없음 | 없음 | 입점 접수에 필수 아님 (사진 없이 접수) |
| **DRAFT-0089 매물 공개** | ⚠️ **`listing` 표가 이미 있음** (예전 중고거래용 · 0줄 · 함수 15 · 외래키 4 · 트리거 2) | 없음 | **그대로 적용 금지** — 아래 §6 |

## 2. 양식별로 필요한 것

| 양식 (`STOREWAY_INTAKE_OPEN` 값) | 코드 | 운영 DB | 사진 · CSP | 환경변수 |
|---|---|---|---|---|
| 일반 견적 `quote` | 이 PR | 변경 없음 | 버킷 + `INTAKE_BUCKET` + 이 PR 의 CSP | `quote` 추가 |
| 폐업 견적 `close` | 이 PR | 변경 없음 (지역 · 분류 제한은 0084 `request_scope_guard`) | 같음 | `close` 추가 |
| 매장 · 집기 등록 `sell` | 이 PR | **등록 접수**는 변경 없음 · **공개 목록**은 §6 | 같음 (사진 2장 이상 권장) | `sell` 추가 |
| 업체 입점 `join` | 이 PR | 변경 없음 (`provider_apply` 있음) | 사진 칸 없음 (DRAFT-0086 전) | `join` 추가 |
| 공통 | — | 관리자 계정 1개 (역할 SQL) | — | `SUPABASE_URL` · `SUPABASE_ANON_KEY` · `SUPABASE_SERVICE_KEY` · `STOREWAY_ACCOUNTS_OPEN=1` · `AUTH_KAKAO` (지금 있음 — `/api/session` 이 auth:true · kakao:true) |

선택 (켜면 **같은 날 방침 수탁자**를 맞추세요): 접수 알림 `INTAKE_WEBHOOK_URL`(Slack — 방침에 이미 있음) · 고객 안내 메일 `RESEND_API_KEY` + `CUSTOMER_EMAIL_FROM`(Resend — **방침에 없음**, 켜는 날 추가).

⚠️⚠️ **영업 전에 반드시** — `js/data/site.js` 의 사업자 정보 여덟 칸이 **전부 비어 있습니다** (전자상거래법 제10조 · 개인정보 보호책임자). 지어낼 수 없어 비워 두었습니다. 접수를 열기 전에 채워 주세요.

## 3. 적용 순서 (단계마다 승인)

| # | 무엇 | 영향 | 되돌리기 |
|---|---|---|---|
| 1 | 운영 Supabase Storage 에 **비공개 버킷** `request-photos` (8MB · jpeg · png · webp · pdf — `api/upload.js` 의 `OK_MIME` · `MAX_BYTES` 와 같게) | 새 버킷만 · 기존 데이터 없음 | 버킷 삭제 (비어 있을 때) |
| 2 | 운영 DB 관리자 1명: `update account set role='admin' where id='<대표 uuid>';` | 그 계정만 | `role='customer'` |
| 3 | Vercel Production 환경변수 `INTAKE_BUCKET=request-photos` · `STOREWAY_INTAKE_OPEN` **비움** 확인 | 아직 아무 양식도 안 열림 | 값 지우기 |
| 4 | **이 PR 병합 → 운영 배포** (접수는 닫힌 채) | 화면 · CSP 가 바뀜 · 접수 0종 | Vercel 에서 `1bfa752` 배포를 **Promote** (아래 §5) |
| 5 | 닫힌 채 확인 — `/api/session` 의 `intake` 넷 다 false · 신청 단추 안 보임 · 카카오 로그인 · `/api/upload` = `{"up":true}` · `/admin` 접속 | — | — |
| 6 | 양식 하나씩 열기 — `STOREWAY_INTAKE_OPEN=close` → 재배포 → §4 판정 → 통과하면 `close,quote` … | 그 양식만 | §5 의 양식별 닫기 |

⚠️ 환경변수는 **재배포해야** 반영됩니다 (Vercel → Deployments → 최신 Production → Redeploy). 1~2분 걸립니다.

## 4. 실제 접수 가능 판정 (양식마다 여섯 가지가 다 맞아야 통과)

| # | 확인 | 어떻게 |
|---|---|---|
| ① | 버튼 표시 | 그 양식의 단추만 보이고 다른 양식은 닫힘 안내 |
| ② | 서버 접수 | 제출 응답 200 (503 이면 게이트 닫힘) |
| ③ | 접수번호 | 완료 화면에 `SW-XXXX-XXXX` |
| ④ | DB 저장 | `select no, form, channel, state from request where no='<번호>';` 1줄 |
| ⑤ | 첨부 저장 | `request_photo` 의 `bytes` = `storage.objects` 의 크기 · 버킷 비공개 |
| ⑥ | 관리자 확인 | `/admin` 접수함에 그 번호 · 상세에서 사진 |

매장 · 집기(`sell`)는 **등록 접수(①~⑥)** 와 **공개 목록 반영**을 따로 판정합니다. 공개 목록은 §6 이 적용되기 전에는 **반영 안 됨이 정상**입니다 (`/stores` · `/assets` 는 정적 목록 · 0건).

## 5. 되돌리기

**양식 하나만 다시 닫기** (코드 · DB 그대로): Vercel → Settings → Environment Variables (Production) → `STOREWAY_INTAKE_OPEN` 에서 그 낱말만 지움 → Redeploy. 서버가 즉시 503 으로 막고 화면 단추는 닫힘 안내로 바뀝니다. 이미 들어온 접수는 그대로 남습니다.

**전부 닫기**: `STOREWAY_INTAKE_OPEN` 값을 비우고 Redeploy.

**코드까지 되돌리기**: Vercel → Deployments → `1bfa752` 운영 배포 → **Promote to Production** (즉시) → 그다음 GitHub 에서 병합 커밋을 `git revert` 하는 PR (force push 하지 않습니다). ⚠️ 앱을 되돌려도 DB(버킷 · 관리자 역할)는 그대로입니다 — 둘은 해롭지 않아 남겨도 됩니다.

## 6. 매물 공개 (DRAFT-0089) — 별도 변경

운영 DB 에 예전 서비스의 `listing` 표가 이미 있어서 DRAFT-0089 의 `create table if not exists listing` 은 **표를 만들지 않고 건너뛰고**, 정책 · 함수만 **엉뚱한 표에** 붙습니다. 그래서 운영판은:

1. 새 표 이름을 바꿉니다 (예: `store_listing` · `store_listing_photo`) — 예전 표 · 함수 · 외래키는 건드리지 않습니다.
2. `api/listing.js` 와 `/admin` 공개 칸이 그 이름을 쓰게 고칩니다.
3. 번호를 붙여 `db/migrations/0085_store_listing.sql` 로 옮기고 시험 DB 에서 먼저 돌립니다.
4. 그 뒤 운영 DB 적용은 따로 승인받습니다.

이 PR 에는 포함하지 않았습니다.
