# 기능 묶음 ② 운영 반영 — 적용 순서와 되돌리는 법 (2026-11-29)

> 범위: 견적 · 사진 · 상품 등록 · 내 계정 (홈 · 카테고리 화면은 PR #5 로 이미 운영 반영 — main `32f5ea2b0`).
> ⚠️⚠️ **이 문서는 계획입니다.** 운영 DB 변경 · 기능 배포 · 접수 개방은 대표 승인 뒤에 합니다.

## 지금 상태 (2026-11-29 읽기 전용으로 잰 값)

| | 운영 DB (`igig…`) | 시험 DB (`gxjz…`) |
|---|---|---|
| 판 번호 (`schema_version`) | 84 | 84 |
| `product` · `product_photo` 표 | 없음 | 있음 (초안 0087) |
| `quote` 의 `kind` · `site` · `items` · `buy_amount` + `quote_rev` 표 | 없음 | 있음 (초안 0088) |
| 함수 `save_product` · `claim_product_photo_slot` · `set_quote_terms` | 없음 | 있음 |
| 사진 버킷 | **없음** | `request-photos` (비공개) |
| 초안 0085(견적 없이 quoted 금지) · 0086(입점 · 업체 사진) | 없음 | 없음 — **둘 다 아직 어디에도 안 돌렸습니다** |

## 적용 순서

1. **백업** — Supabase 운영 프로젝트 → Database → Backups (또는 덤프). 덤프 파일은 저장소에 넣지 않습니다 (손님 연락처).
2. **마이그레이션 확정** — `docs/DRAFT-0087_product.sql` · `docs/DRAFT-0088_quote_terms.sql` 을 다음 번호(예: `0085_product.sql` · `0086_quote_terms.sql`)로 `db/migrations` 에 옮기고 `schema_version` insert 를 붙입니다.
   - 같이 고칠 것: `db/verify.sql` 기대값(판 · 표 · 함수) · `api/_migrations.js`(빌드가 다시 씀) · `tools/test-sql.js` 목록.
   - ⚠️ 초안 0085 · 0086 은 이번 묶음에 **필요 없습니다** (넣을지는 따로 정합니다).
   - `node tools/test-sql.js` 로 실제 Postgres 에서 돌려 봅니다.
3. **운영 DB 적용** — Supabase 운영 → SQL Editor 에서 두 파일을 번호 차례로 실행 → `db/verify.sql` 실행 → 전부 ✅ 확인.
4. **비공개 버킷** — Storage → New bucket `request-photos` · **Public 끔** · 파일 크기 8MB · 허용 형식 `image/jpeg, image/png, image/webp, application/pdf` (`api/upload.js` 의 `OK_MIME` · `MAX_BYTES` 와 같게).
5. **운영 환경변수 (Vercel → Production)**
   - `INTAKE_BUCKET=request-photos` — 사진 · 상품 사진
   - 카카오: 운영은 이미 켜져 있습니다 (`/api/session` 의 `kakao:true` · 운영 DB 카카오 로그인 11-28 성공). 새로 넣을 것 없음.
   - 넣은 뒤 **다시 배포**해야 적용됩니다.
   - 방침의 수탁자: 사진은 Supabase(이미 수탁자) 저장소라 새 회사가 늘지 않습니다.
6. **코드 배포** — 기능 묶음 PR (견적 · 사진 · 상품 · 내 계정 · `vercel.json` CSP · `_consent.js` 고지 버전).
   - ⚠️⚠️ `js/data/site.js` 는 **넣지 않습니다** (시험 브랜치의 `sosReady:true` 는 시험 전용).
7. **확인** — `/admin` 1번 칸: 남은 마이그레이션 0 · 버킷 비공개 · 상한 일치. 운영에서 로그인 → 내 계정 → 내 신청 · 상품 올리기(검수 대기) 한 건.
8. **접수 개방은 별도 승인** — `sosReady` · `STOREWAY_INTAKE_OPEN` · 접수처 환경변수 · 방침 수탁자는 늘 같이 움직입니다.

## 되돌리는 법

| 무엇 | 어떻게 | 비고 |
|---|---|---|
| 코드 | GitHub 에서 기능 PR 의 병합 커밋을 **Revert** → main 이 되돌아가고 Vercel 이 다시 배포 | 화면 · API 가 전 판으로. DB 는 그대로 남아도 안전합니다 (추가만 했기 때문) |
| 환경변수 | `INTAKE_BUCKET` 을 지우고 다시 배포 → 사진 칸이 **구간째 안 나옵니다** (fail-closed) | 버킷 안 파일은 그대로 |
| DB (가능하면 그대로 둠) | 0087 · 0088 은 **추가만** 합니다 (표 · 칸 · 함수 · 정책). 코드만 되돌리면 아무도 안 부릅니다 | 꼭 지워야 하면 아래 |
| DB (지울 때) | `drop function save_product(jsonb), claim_product_photo_slot(uuid,text,bigint), set_quote_terms(uuid,jsonb) …; drop table product_photo, product, quote_rev; alter table quote drop column kind, site, items, buy_amount;` → `delete from schema_version where n in (…)` | ⚠️ 그 사이 들어온 상품 · 견적 조건이 **같이 지워집니다** — 백업 먼저 |
| 버킷 | 비공개 그대로 두거나, 비운 뒤 삭제 | 손님 사진이 있으면 보존 기간(방침)대로 |
