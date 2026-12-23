# KokoWay — Phase 1
A standalone static, responsive foreign-resident lifestyle platform. This branch replaces the former site tree, while its main branch and Git history remain unchanged until a separately verified production cutover.

## Preview
Run `python3 -m http.server 8787 --directory public` and visit http://localhost:8787.
The build requires no third party dependencies. Configure Vercel static output using vercel.json.

## Implemented
- Responsive home, 12 service categories, keyword search, relevant service routes (accessible dialogs).
- English, Korean and Vietnamese interface and guides.
- Service checklist and saved services persisted locally on the device.
- Deterministic multilingual service routing; no external AI or real-time offers.
- Landing information for planned B2B services.

## Next stages
1. Verified partner onboarding and permission-scoped admin, new data model and audit logs.
2. Real internet, mobile, rental and moving offers plus comparison and application lifecycle.
3. Authentication and privacy controls; server-side saved items and localization QA.
4. AI integration, human escalation, abuse handling, verified jobs/housing marketplace and transaction tracking.
5. Paid business subscriptions and reconciliation.

This preview accepts no PII, submits no applications, displays no invented prices, discounts, partner or customer counts, and is blocked from search indexing. It does not call the prior site's APIs or databases. Do not deploy to production until partner terms, privacy policies, regulatory checks, end-to-end testing and operational readiness are verified.

The hero photograph is AI generated for this project, not a photograph of real customers. KokoWay is a working brand name; trademark clearance is still pending.

Test: `node --check public/assets/kokoway-v2.js`. Browser smoke test: `node test.mjs` with Playwright installed and Chromium available. Set CHROME_PATH to use a system Chromium, or let Playwright launch its bundled browser. 

## Phase 2 — first category: Internet · TV
Standalone route `/services/internet` with reusable category-detail styling and English/Korean/Vietnamese localization. Main service grid, search, saved services, journey and assistant pathways lead to this page; other categories retain their existing guide dialogs.
- Educational speed comparison (100/500/1 Gbps categories), usage-based suggestion and selectable comparison table.
- Installation requirement form, local-only request summary and downloadable text file. No personal information, partner transmission, address-availability lookup, carrier quotes or actual application submission.
- Saved service and installation checklist use the same local storage keys as the homepage.
- Responsive layout and localized FAQs.

## Phase 3 — complete category preview and local planning workflows
All 12 category routes now provide individual detail pages. The 11 added pages share one data-driven, multilingual detail UI (English/Korean/Vietnamese) with tailored service options, selectable comparison, specific preparation fields, user-input calculators/date planners, checklist, FAQ and related service links.
All categories now route from home search, service grid, guided assistant, recommended journeys and saved activity to each service detail. My plans (/my-plans) aggregates locally saved service plans, favorites and checklist progress, with filtering and combined text export. The partner workspace (/partners) supports private service catalogue draft creation, editing, deleting and JSON export. It does not perform partner approval or publish a listing.
Category images were created for KokoWay as a single AI-generated editorial contact sheet and separately cropped for each service; they are not real customers, listings or providers. Assets: public/assets/category-*.webp.
Production integration is intentionally not live: no real provider offers, address lookup, PII intake, authentication, job/housing listings, application dispatch, publication, payment, settlement or external AI inference. Official links for administrative and employment preparation: Hi Korea, Government24, Work24 and Danuri. The app does not decide immigration, work or driving eligibility. User-entered calculator results are simple arithmetic rather than market estimates or advice.

## Phase 4 — minimal-data live consultation pilot
- `/request` sends consultation and partner/rights inquiries to a same-origin Vercel Node API. All 12 service pages link to the real intake and prefill selected conditions (customer reviews before sending).
- `/inbox` authenticates an individual request with a cryptographically random 256-bit key; the DB stores a hash, and no key appears in URLs. Customer replies, cancellation, and erasure are real. Expired cases cannot be viewed and opportunistic maintenance purges them.
- `/admin` authenticates an existing confirmed-email Storeway administrator through Supabase; HttpOnly Secure SameSite cookie, role enforcement at DB; request processing, replies, partner approval, verified offer publication/unpublication, confirmed transaction/commission manual ledger. No actual payments, funds movement, provider contracts, external transfer, or eligibility decisions.
- `/catalog` only lists operator-approved offers, initially empty; `/privacy` is a minimal-data data-processing and service notice. No contact/identity/document/payment information requested; do not enter personal details. Personal contact intake, identity/legal entity details, full commercial privacy/legal review, real partner feeds, automated payment and live AI remain blocked pending operator details/agreements/credentials. Search indexing deliberately disabled until commercial launch.
- Uses only namespaced `kokoway_private` tables and a gated RPC in existing active Seoul Supabase DB; historical Storeway and Golf tables are not changed. All KokoWay tables have RLS without direct user grants. Deployment configuration uses `KOKOWAY_DB_URL`, `KOKOWAY_DB_PUBLIC_KEY`, `KOKOWAY_DB_GATE` set privately in Vercel; never put the gate in source or browser. Database migration: `db/kokoway_launch.sql`. The configuration row holds SHA-256 of the separately provisioned gate, not plaintext. 
- Data scope: private inbox requests expire in 30 days, no phone/email signup; existing admin email password auth is separately available. Support staff must check admin queue for new messages (email/SMS notification not wired).
- Security QA: direct anon SQL data access denied; no public table reads; gate required, admin role enforced, receipt isolation, retry idempotency, PII pattern check, consent, reply, cancellation, deletion, partner approval, offer publication/hide, manual revenue record. Do not populate with fictitious providers. 
- Launch hardening: `db/kokoway_launch_hardening.sql` narrows operator access to the initially verified existing Storeway email-admin allowlist, checks live Supabase Auth session IDs, hides withdrawn partner offers, and limits public offers to those verified within 30 days. No role is assigned to an unrelated customer or partner.

## 운영 자동화 (2026-12-18)
- /advisor: 12개 서비스별 영어·한국어·베트남어 체크리스트. AI Gateway 연결 코드는 포함하지만 실제 AI 사용은 기본 비활성화. 운영센터에서 비용/예산 승인 후 활성화해야 하며 연결 실패 시 명시적으로 기준형 안내로 전환. 사용자 입력 원문/상담 내용은 모델에 전송하지 않음. 하루 5회/IP, 전체 50회, 고정 30일 윈도우 500회 제한.
- /account: 180일 익명 관리키를 이용한 고객 상담 묶음. 원본 상담키를 보유한 경우에만 연결, 원본 상담 30일 만료는 그대로 적용. 복구 불가/키 보관 필요.
- /matching: 검증되고 준비 완료한 인터넷·휴대폰·이사·가전 제휴사만 자동 후보 선정 (분야·지역·언어·수용량·최근 배정수). 고객이 명시적으로 특정 업체를 선택하고 제공에 동의해야 배정. 수락 기한 24시간. 기존 상담 본문은 공유하지 않고 전용 메시지만 교환. 파트너가 없어도 기존 상담은 운영센터에 유지. 만료·취소는 다음 API 이용 시 자동 반영.
- /partner-center: 승인받은 신청키로 제휴사 수락·거절·답변·실제 완료 신고. 계약조건은 운영자가 외부 증빙을 확인 후 등록. 고객이 완료 여부를 별도 확인. 누적 수익/수수료 검증·입금은 자동 계산 후 운영자가 증빙 확인 및 기록 (결제·송금은 미제공).
- /operations: 기존 관리자 세션과 허용 목록을 사용. 실제 상담/매칭/검증 수수료/수납 지표, 후보 업체/진행 상태, 계약조건 및 수용량 검증, 수납 기록 및 AI 설정. 기존 수동 수익 기록과 신규 검증 정산 장부는 별도이므로 중복 합산하지 않는다.
- 개인정보 정책: 기존 상담 본문은 제휴사에 공유되지 않으며 데이터 접근은 RPC의 비밀 게이트+권한/키 검증. 외부 문자·메일, 법률·금융 중개, 실결제는 미활성화. 새 기능의 만료/기록 정리는 요청 시 실행; 별도 상시 스케줄러 없음.
- DB: db/kokoway_automation.sql (기존 kokoway_private 영역 외 변경 없음; RLS 및 게이트 RPC). 제휴 영업 후보 8개는 공개 서비스 페이지 조사 결과이며 제휴사로 승인되지 않음. 실제 영업 연락·조건 협의·계약을 수행하지 않았음.

## 영어·한국어 병기
영어 선택 상태에서 기존 영문 안내 아래 한국어를 제공한다. 번역은 기존 3개 언어 데이터에서 생성하여 외부 자동번역이나 고객 입력 처리에 의존하지 않는다. 한국어/베트남어 선택 상태의 기존 UI는 유지한다. 선택 상자(네이티브 select)는 한 줄만 표시 가능해 영어 옆에 한국어를 함께 표시하고 값은 그대로 유지한다. 신규 문구의 번역을 수정하면 `node build-bilingual.mjs`를 실행하여 번역 데이터 파일을 갱신한다. 운영센터 및 관리자 페이지는 기존 한국어 UI 유지.

## 모바일 앱형 홈
모바일(640px 이하) 홈의 독립 레이아웃은 `public/assets/mobile-home-v1.css`에서 관리한다. 고해상도 서울 야경은 내장 이미지 생성 도구로 만든 1774×887 배경을 `public/assets/seoul-mobile-v1.webp`로 최적화해 사용한다(프롬프트: 차분한 블루아워 서울, 남산타워를 오른쪽에 배치, 왼쪽에 실사용 텍스트 여백, 사람·로고·텍스트·기기 프레임 없음). PC 홈과 기존 상세·상담 기능은 그대로 유지된다. 미확정 혜택 금액을 표기하지 않고 실제 비교 페이지로 연결한다.

## 성장 단계 — 정착 패키지·상품 비교·추천·기업 상담 (2026-12-18)
- /welcome: 1~6개 서비스 선택, 상황별 필수 서비스, 같은 트랜잭션으로 실제 상담 접수 및 관리함 연결. 요청별·관리함 조회키를 다운로드할 수 있으며 세션에 재시도 키를 보관하여 중복 접수를 방지한다. 고객별 개인 식별 정보는 수집하지 않는다.
- /compare: 검증 후 공개된 실제 상품만 대상으로 지역별 필터 및 3개까지 조건 비교, 확인된 가격·약정·지원 언어·조건 표시. 가격 미확정 시 견적 문의, 실제 상품이 없으면 상담 연결. 
- /invites: 별도 공개 랜덤 추천코드, 새 관리함의 명시적 선택 동의, 추천인은 집계 건수만 조회. 실제 정산·수납 완료된 패키지 건 및 운영자 검수 후 비현금 100 활동 포인트, 환금/교환/양도 없음. 삭제·만료 시 추천 연결 및 포인트도 제거. 실제 할인/리워드 정책 추후 승인 필요.
- /business: 기업명(업체명만), 인원 구간·지역·필요 서비스를 실제 운영센터 제휴 문의로 접수; 구독 요금 협의 단계이며 결제 및 유료 구독 활성화 미포함.
- /growth-ops: 기존 관리자 세션으로 실제 제휴 상품 조건 관리 및 추천 실적 검수. 관리자 승인, 가격 검증, 정산 증빙 확인 필요. 기존 운영센터에서 연결.
- DB: db/kokoway_growth.sql, private schema only; RLS/no direct row grants, existing private gate, authenticated admin session. 가전 렌탈/주거 카테고리 이름 및 매칭 대상 오류 교정. AI는 기존 설정/쿼터로 유지, 예산 승인 전 비활성화. 자동 추천은 고객이 명시적으로 업체 연결에 동의한 뒤 배정된다.

## 채용·중고장터·31개 언어 선택 (2026-12-18)
- `/jobs`: 검증·공개된 채용 분야 데이터만 기존 `catalog_compare`를 통해 읽기 전용으로 조회. 지역·비자 문구·급여 키워드·숙소 제공 문구 필터, 관심 목록, 개인 기기 내 이력서 초안 작성/다운로드, 기업 문의 및 기존 취업/비자 준비 가이드 연결. 채용 자격이나 실제 급여를 판정하지 않는다.
- `/market`: 검증·공개된 중고거래 분야 상품 정보만 조회. 검색, 지역/상품 분류 키워드, 관심 목록, 개인 등록 초안 저장/다운로드 및 기존 상담 접수로 운영 검토 요청. 공개 직거래 게시글 자동 게시, 사용자 간 실시간 채팅, 결제, 거래 후기/지역 인증은 활성화하지 않았다. 샘플 상품과 허위 공고를 운영 사이트에 노출하지 않는다.
- `locale-v2.js`: 31개 언어 선택/검색/저장, 28개 추가 언어의 홈 카테고리·핵심 메뉴 번역. 영어/한국어/베트남어는 기존 상세 콘텐츠 지원. 추가 언어 선택 시 미번역 상세 안내는 영어·한국어 병기라는 명시적 안내를 표시한다. 법률/비자/결제 관련 문구의 전체 언어 번역과 원어민 검수는 후속 범위. 선택 언어를 기존 3개 언어 API 필드와 분리해 기존 상담 데이터 제한을 유지한다.
- 홈 12개 카테고리와 기존 경로 유지; 홈 일자리·중고거래 카드 및 하단 중고장터 메뉴는 새 허브로 연결. 기존 `/services/jobs` 및 `/services/used` 가이드도 유지한다. 운영센터는 기존 한국어 UI 및 권한 유지. 실데이터가 없는 시에는 빈 상태를 표시한다.

## 영업·성장센터 및 지역 커뮤니티 (2026-12-19)
- `/sales`: 기존 검증 관리자 세션 및 허용 목록 사용. 제휴 후보 추가·검색·진행 단계·후속 확인일, 실제 유효 기업 문의의 제안 단계/후속일, 지역/언어/서비스별 캠페인 링크 생성·중지·재개. 계약 증빙 확인은 기록 단계이며 결제나 실계약 체결이 아니다. 후보 상태는 기존 운영센터와 동일한 prospects 테이블을 재사용한다. 계약 완료 후보는 검증된 제휴사로 자동 전환하지 않는다.
- 캠페인 연결은 `/welcome`에서 별도 동의한 신규 상담에 한하여 기존 패키지 접수 트랜잭션 안에서 기록. 중지/없는 캠페인도 일반 상담이 가능하다. 상담당 최초 하나만 기록하고 상담 삭제 시 FK cascade, 만료 상담은 집계 제외. 방문자·광고 노출·기기 추적, 외부 발송·광고 집행 없음. 유효 상담/실제 확인 수납 건수 및 수납 수수료만 집계(전체 역사/고객수/순이익이 아님).
- `/community`: 기존 정착 가이드에서 검토한 전국/서울/경기 공식 자료, 검토된 community/benefits 상품 안내, 지역 및 언어 선택 보존, 31개 언어 선택(상세 UI 한·영·베, 기타 언어 영어·한국어 안내), 행사 제보 및 안전 관련 비공개 상담, 중고장터 연결. 공개 게시판·실시간 사용자 채팅·중고상품 결제 미제공. 자료 부재 시 전국 공식 안내와 상담 경로.
- `/invites`: 기존 정산 검수 기반 비현금 포인트 정책 유지, 추천 링크와 다국어 안내 문구 복사. 실제 현금/상품권 보상은 승인 및 법적 검토 전 미제공. `/business` 기존 실제 문의 접수 및 `/sales` 후속 관리, 유료 구독은 별도 협의.
- DB: `db/kokoway_sales.sql`, private schema RLS default-deny, 기존 비밀 게이트/관리자 JWT 세션 검증. 운영 DB의 초기 후보는 기존 조사 자료로 등록했으며 실제 연락이나 계약은 아님. 고객 사례나 테스트 캠페인은 운영 DB에 넣지 않는다.
- QA: `CHROME_PATH=/path/to/chromium node sales-test.mjs` (로컬 mock API, 실제 고객 접수 없음).

### Daily life hub (2026-12-19)
- The original 12 homepage service categories and all prior routes remain unchanged. An additional everyday essentials group introduces six internal topic guides: hospitals/pharmacies, public transport, Korean/education, banking/remittance information, international food, and neighborhood essentials. Each topic contains a checklist, relevant Korean question with clipboard copy, preselected local search, and related KokoWay routes.
- `/daily?tab=life|phrases|map|budget`. Legacy `?tab=apps` redirects in the client to the same topic list; the commercial third-party directory is removed. Two official public-information links remain secondary, and KakaoMap is used only on deliberate map clicks. No competitor directory, provider listing claims, live integrations, bookings, transfers, financial/medical advice, or collection of sensitive identifiers. No DB or existing backend changes.
- Existing 17 Korean phrases, public-region/facility map search and device-local cost calculator remain. All new content is in English (with Korean labels), Korean and Vietnamese. Existing 31-language selector retains labeled fallback for the other languages.
- Tests: `node validate.mjs`, `CHROME_PATH=/tmp/chromium node daily-test.mjs`, `CHROME_PATH=/tmp/chromium node sales-test.mjs` validate new routes, preserved 12 categories, search, detail links, clipboard, regional choice, language persistence, valid/invalid calculation, save/clear, back navigation and 360/390/1440 widths using a local server and mocked API. No actual requests, partner transmissions or bookings.

### Release QA
- Fixed mobile overflow on the launch/account administration footer by wrapping its links and constraining the mobile grid. Updated the launch test to exercise the actual inbox link and visible 31-language selector. Added `route-test.cjs` for all public/admin entry pages and daily-topic paths, against the deployed CSP and mock-only API.
- Verified `node validate.mjs`, `test.mjs`, `launch-test.mjs`, `sales-test.mjs`, `daily-test.mjs`, `route-test.cjs` in Chromium; route-level checks: 46 routes x 3 widths (360, 390, 1440) = 138, no horizontal overflow, missing assets, automatic external requests or JS page errors. Authenticated and unauthenticated admin layout tested with synthetic API data. No live customer submissions, partner dispatch, AI billing or financial operations.

### 통합 업무센터 (2026-12-19)
- `/workdesk`: 기존 인증된 운영자 전용 조회 API 5개를 재사용해 접수, 업체 매칭, 영업 후속, 상품 검수, 수납 및 월별 운영비를 한 화면에 표시합니다. 고객상담/운영·영업 업무 필터, 접수 24시간 경과, 후속 기한, 분쟁, 정산 검수, 매출 분야 준비 현황, 해당 월 상담 전환 상태, 연결된 기존 관리 화면을 제공합니다. 목록 기준 건수·집계 중복·미확인 데이터를 명시하고 현재 표시된 탭에서 60초마다 새로 조회합니다. 외부 알림·자동 발송·계약·결제 및 신규 DB 변경을 수행하지 않습니다.
- 기존 관리자 화면에 접수 단계/24시간 경과 링크 필터, 한국어·영어·베트남어 고정 답변 초안 추가(검수 및 기존 발송 버튼 필요), 매칭 상태 및 영업 후속일 필터 연결을 추가했습니다. 기존 세션과 권한 검증을 유지하며 실제 계약 등은 직접 증빙 검수해야 합니다.
- `CHROME_PATH=/tmp/chromium node workdesk-test.mjs`는 인증 거절/세션 종료, 5개 조회 소스, 일부 장애와 0건 상태, 업무 분류, 링크별 필터, 360/390/1440 반응형, 고객 언어 초안(자동 전송 없음)을 테스트합니다. `SCREENSHOT_DIR`를 지정하면 예시 데이터가 명시된 검수 화면을 생성합니다. 운영 DB에 테스트 데이터는 생성하지 않습니다.

### Customer return and private consultation access
- `/account`: the private dashboard key still links status and matching records, but original conversations require independent, unchecked-by-default consent from the original receipt holder. Access can be revoked from the dashboard or original inbox. Cancellation and deletion still require the original receipt.
- `/conversation`: original consultation and reply, authorized by scoped, expiring dashboard access; idempotent reply IDs and manual retry after uncertain delivery in the same browser session. Never enter identifying details. Session-only pending drafts can survive a refresh; close the tab to clear them.
- `/request`: uncertain submissions can retry the same token in the same session, without auto-send, preventing duplicate intake. `/inbox`: import an existing plaintext key file locally rather than uploading it. `/share`: public introduction and canonical URL, no analytics referral or private key.
- Apply `db/kokoway_customer_threads.sql` after the original launch and automation migrations. Test with `node customer-threads-db-test.mjs` (requires @electric-sql/pglite) and `node customer-threads-test.mjs` (requires Playwright/Chromium). No real customer submissions or third-party transmissions in these tests.

### Customer UX reinforcement
- Home keeps its approved visual system and original shortcuts. An optional, device-local visit-purpose selector prioritizes travel, study, work, long-term or family links; no inferred nationality or eligibility, and all services remain accessible.
- Chinese (simplified/traditional), Indonesian and Thai translations cover essential consultation/inbox controls, consent, notices and common statuses. Long-form guides and some secondary controls still use the prior English fallback. This is not a claim of 31 fully translated interfaces.
- The customer request records an explicitly chosen reply language among 31 options. Provider matching remains limited to verified language compatibility; actual replies in a chosen language are not guaranteed. New 7-language static drafts for operators require review and manual send. No paid or automatic translation is enabled.
- Optional quote preparation for internet, mobile, rental and moving appends an editable Korean/local-language summary to the existing request, without submission. If internet is included, existing service confirmation is explicitly prioritized. Changing interface language preserves editable request text in the current tab but resets consent.
- Apply `db/kokoway_reply_languages.sql` after launch migrations. Run `customer-ux-db-test.mjs` using PGlite and `customer-ux-test.mjs` using local Playwright/Chromium. Tests use mock requests, no actual customer submissions.

### Explore Korea / travel hub
- `/explore` includes curated sightseeing, activities and accommodation types, 17-province filtering, interest and keyword search, optional first-trip highlights, per-item official links/source-check date and externally opened Kakao Map searches.
- All detailed guides and controls are authored in English, Korean and Vietnamese. Other selected locales retain the existing clearly labeled English/Korean fallback. Homepage quick entry labels support the additional previously supported consultation languages.
- Save favorite ideas and assign them to days 1–7, manage a travel preparation checklist, enter an own-budget total in KRW, and export a local text plan. No personal data, location collection, account or booking is required; storage is device-local. Travel distances/routes are not calculated.
- Homepage retains the original twelve service categories; travel-purpose profile, separate travel card, travel-keyword discovery and My Plans link point to the new hub. Real-time rooms, ticket availability, prices, bookings, payments or commission tracking are not offered. The hero is the existing illustrative Seoul asset, not an attraction-specific photo.
- Editorial research: Korea Tourism Organization VISITKOREA and official Templestay pages, source date 2026-12-19. Links are for checking real current details; descriptions are original and prices / operating hours are not copied. Never publish source material without rights or imply a partnership.
- Run `node travel-test.mjs` and `node route-test.cjs` using Playwright/Chromium. All test traffic is local/mocked; no reservation, external transmission or customer record.

### Native partner marketplace: tailored consultation and inventory discovery
All 12 existing category details have the shared `kw-fit` section (`fit-data-v1.js`, `fit-v1.js`, `fit-v1.css`), plus tailored consultation in the direct jobs, market, community and travel hubs. Customers can choose 17 areas or nationwide, a preferred reply language (31 selectable), and category-specific optional preferences. English/Korean/Vietnamese content with Korean supporting labels; existing language fallback remains explicit. Choices are browser session data; no registration, phone, ID number, precise address, medical data or payment data collected by this panel. A Korean enquiry phrase can be copied locally.
Only published, unexpired, admin-reviewed partner results returned by the existing `catalog_compare` RPC are displayed. Filters are registered broad region, literal listing keyword and **verified** language (when explicitly selected). Other category preferences are carried to consultation, not represented as verified listing facts. For internet already included, suppress new offer recommendations and allow existing connection help. A selected offer, requested region, language and conditions prefill the existing private intake with review and consent; no request is submitted automatically. No outside commercial listing links. No database migrations, new payments, provider approval, or assignment logic changes; categories outside the existing automation coverage continue to the operations inbox and require manual handling. Legal eligibility and the final partner service/terms require separate confirmation.
`fit-test.mjs` uses mock approved records, mocks API failure/zero results and checks all category and direct hub routes, the three full UI languages at required widths, clipboard, selected terms, session/back navigation, and prefilled request fields with consent still unchecked.

### Premium category presentation and verified marketplace trust (2026-12-19)
- Original locally served WebP imagery for the 12 category heroes, travel tabs, six daily essentials and housing/moving type guides; all AI imagery is clearly illustrative and never used as real partner inventory. Existing main layout and saved paths retained. All substantial guide text remains accessible.
- Approved listings can show only an explicitly operator-verified actual photo, confirmed terms/languages, matching readiness and provider-level anonymous ratings (minimum three active verified completed transactions). Missing/unconfirmed values are distinguished from quotations and actual availability.
- /growth-ops photo management: explicit proof-of-rights and privacy checkbox; only JPEG/PNG/WebP source, client-side re-encoding to JPEG under 60KB, no metadata, preview and separate confirmation; remove function. Photos expire from public display after 30 days; only active approved listings may display them.
- /matching: optional 1–5 rating after verified/settled transaction, scoped original or dashboard key, no free text, one rating per assignment, edit or delete. Ratings disappear with the consultation/assignment data and public aggregate only includes valid non-cancelled records. DB migration: db/kokoway_offer_cards.sql. No payment, unsolicited review, provider contact or real transaction is created.
- /workdesk category readiness expands to all twelve categories; five existing automated matching categories remain gated; others route to manual operations and must be legally cleared. Existing verified commission accounting unchanged. /compare suppresses internet new-contract offers where already included.
- Original full language support en/ko/vi and clearly stated other language fallback preserved; actual native-speaker review and partner inventory/contracts are external dependencies.

## 운영 안정화 2차 — 상담 일정·복구·갱신·수납 자동화 (2026-12-20 KST)
- `/service-desk`: 고객 비공개 진행 현황, 답변/상태 변화 감지(45초, 화면이 열려 있을 때), 선택형 브라우저 기기 알림(메시지/개인정보 미포함), 매칭 수락 후 상담 시간 요청·취소, 일회용 사전 발급 복구키 및 관리함 키 재발급. 원본 상담키는 변경하지 않으며 기존 만료 기간 유지. 사전 복구키가 없는 경우 자동 복구 불가.
- `/service-desk?mode=partner`: 검수 완료 업체가 향후 14일 30분 슬롯 관리, 고객 선택/동의 및 업체 확정, 2시간 임시 보류, 취소/완료, 만료 전 갱신 신청. 운영 증빙 검수 후 갱신하며 준비 확인을 다시 해야 한다. 실제 계약/결제 아님.
- `/service-desk?mode=admin`: 기존 운영자 인증, 월별 검수 수수료/실제 수납/감액/환수/미수액, 증빙 확인 필수, 익명화된 정산 맥락의 별도 보관 및 CSV, 상담 예약 및 갱신 대기/공개상품/준비 완료 업체 지표. 기존 총액과 중복 합산 금지. 실제 결제/송금 없음.
- 7개 언어의 정해진 상담 문구와 한국어 원문 복사. 업그레이드 화면의 완전 UI 번역은 한·영·베, 기존 전역 31개 언어 선택은 유지. 메시지 임의 번역/외부 AI 발송, SMS/메일/카카오, 페이지 닫힌 뒤의 푸시는 미활성화. 실제 상품이나 계약을 만들지 않는다.
- `db/kokoway_operations_plus.sql`은 KokoWay 영역만 additive migration. RLS 직접 접근 거부, 게이트, 역할·키 검증, 정산 감액 이벤트 ID 중복 방지, 예약 동시성 제한. 이전 정산 API의 실제 수납 처리는 새 장부의 검증 함수로 통합. 배포 순서: DB migration → API/UI 배포. 앱 롤백 시 새 DB 객체는 남겨 기존 데이터를 삭제하지 않는다(새 감액/환수 기록이 있는 경우 정산 화면을 되돌리기 전에 운영자가 대조).
- `/api/kw-maintenance`: 기존 환경의 CRON_SECRET을 이용한 인증 전용 GET. 매일 09:15 KST 예약(호스팅 제공자의 실행 시각 허용 오차 적용). 상태 만료 및 예약/갱신 수명주기 정리; 유효 고객 데이터 삭제/외부 알림 발송 없음. 접근 실패 시 외부 오류 내용 반환 금지. Vercel 스케줄 등록/최초 실행 확인은 별도 운영 점검.
- 실제 상품 데이터, 제휴 약관·사업자 정보·개인정보 처리/위탁·관련 업종 등록 검토와 검색 색인 개방은 별도. 검색 색인 차단 유지. 실제 고객 접수/외부 전송/실결제 없이 시험한다.
- 검수: `node validate.mjs`, `node ops-plus-api-test.cjs`, `PGLITE_MODULE=/path/to/pglite/dist/index.js node ops-plus-db-test.mjs` (별도 일회성 로컬 DB), `CHROME_PATH=/path/to/chromium node ops-plus-ui-test.mjs`, `node route-test.cjs` (Playwright 및 Chromium 필요). 기존 테스트도 실행한다.

### 배포 조정 — 로그인 보류
- 기존 로그인·회원가입·조회키는 변경하지 않는다. 신규 관리함 복구 기능은 API/DB 모두 비활성화하고 고객 공개 화면에서 숨긴다.
- 자동 유지관리 성공 시각을 비개인정보 단일 상태 레코드로 남기고 관리자 업무함에서 최근 성공 및 36시간 이상 지연 여부를 확인한다. 기존 로그인으로만 볼 수 있다.

### 고객 상담 관리 · 다국어 지원
- 기존 로그인·제휴 영업·상품 및 정산 기록은 변경하지 않는다. 기존 관리자 계정으로 `/customer-care` 진입: 언어/상태 필터, 24시간 미답변, 우선순위와 담당 분류, 후속 확인일, 상담 만료 알림, 50건 페이지네이션, 상세 이동. 열린 화면에서 60초마다 조회(미저장 변경 중에는 중지). 실제 메시지는 자동으로 발송하지 않는다.
- 기존 31개 선택 언어에 고정 상담 UI 9개 용어, 운영 답변 초안 3종, 고객 빠른 문구 2~5종(7개 언어 5종, 24개 언어 2종)을 제공한다. 모든 문구는 현지 사용자 검수가 필요하며 전문 분야 자유문 자동 번역이나 사이트 전체 번역을 의미하지 않는다.
- `db/kokoway_customer_care.sql`은 기존 상담에 연결하는 신규 비공개 테이블 2개만 추가한다. 이전 상담을 수정·이관하지 않고, 상담 삭제·만료와 함께 부가 데이터를 삭제한다. RLS, 게이트, 기존 인증, 전송 중복 방지 및 낙관적 버전 충돌 검증. 배포 순서 DB → API/UI. 앱 롤백 때 새 테이블은 보존한다.
- 테스트: `node validate.mjs`, `node customer-care-api-test.cjs`, `PGLITE_MODULE=... node customer-care-db-test.mjs`, `CHROME_PATH=... node customer-care-ui-test.mjs`, 기존 회귀 및 전체 route-test. PGlite 및 모의 API로 테스트만 수행. 실제 운영 계정 인증과 실고객/외부 전송은 제외.

### 제휴 영업 준비 · 파트너 센터
- `/partner-join`: 12개 서비스 입점 안내, 기존 제휴 문의로 연결. 수수료는 실제 협의하며 고객·제휴 수·입점 수익을 보장하지 않는다.
- `/partner-studio`: 승인되고 유효한 기존 제휴 신청키만 사용. 가격·초기 비용·약정·검증 언어(en/ko/vi)·서비스 조건·사용 권한 있는 사진(JPEG로 리사이즈) 제출, 대기/보완/공개/철회 상태 및 업체 본인의 보존된 매칭/검수 거래·수수료 확인. 미확정 금액은 공란 유지, 방문/전체 기간 매출로 표현하지 않는다. 기존 상담·일정 관리로 연결. `?demo=1`은 별도 인메모리 예시로 실제 API 또는 저장 없음.
- `/partner-review`: 기존 관리자 인증 필수. 검수 대기 목록, 운영자의 실제 상품·조건·업종 자격·사진 권한 확인과 명시적 공개 승인, 보완 요청. 검수 확인 시 기존 offers/offer_terms/offer_photos에 원자적으로 반영하고 중복 공개 방지. 기존 상품 숨김/검수 및 매칭 경로 유지. 운영 업무센터에 검수 대기 자동 분류. 신규 로그인·자동 결제·업체 영업/외부 메시지 없음.
- `db/kokoway_partner_studio.sql`: RLS/게이트/키 소유권 및 기존 관리자 세션, 낙관적 충돌 검증, 외부 고객 개인정보 수집 금지. 원본 신청 삭제 시 신규 제출·사진 제거 및 해당 공개 상품 숨김. 기존 데이터 보존. 배포 순서 DB → API/UI, 앱 롤백 시 신규 테이블 보존.
- 테스트: validate, partner-studio-api-test, partner-studio-db-test (PGlite actual hardened dispatch with synthetic auth & data), partner-studio-ui-test (Playwright, mock API, no live submissions) 및 route-test, workdesk-test, launch-test. 실제 업체 자격 증빙·약관·수수료 계약·개인정보 정책 검토 및 실제 운영자 로그인/입점은 별도.

### 파트너 직원 및 업무 관리
- `/partner-team`: 기존 승인된 업체 전용 조회키로 업체 직원 표시 이름/사번, 기본 직무 또는 맞춤 권한, 활동 여부를 등록·수정한다. 직원 비밀번호/이메일/전화번호는 수집하지 않는다. 업체 조회키 공유 금지. 이 키는 업체 인증일 뿐 대표 개인 신원 인증이 아니다.
- `/partner-team?demo=1`: 서버를 호출하지 않는 체험용 직원 등록·권한 조정·직원 화면·상담 배정/처리·정산 예시. 권한별 직원 화면은 가상 데이터만 표시한다. 실제 직원 로그인, 인증, 초대, 계정 연결, 직원별 실제 고객 메시지 및 상품·일정·정산 접근은 보류한다. 권한 설정은 추후 인증 연결 시 서버에서 강제해야 한다.
- 기존 고객 명시적 연결 동의가 있는 해당 업체의 진행 중 상담만 표시한다. 대표가 내부 담당을 수동 지정하거나 버튼으로 최대 50건을 업무 권한이 있는 활동 직원의 미완료 건수 기준으로 배정한다. 내부 완료는 기존 상담/계약/설치/정산 상태를 변경하지 않는다. 직원 활동 중지 또는 업무 권한 해제 시 내부 배정 해제. 최근 변경 기록은 업체 수준이며 개인별 인증 이력은 아니다.
- `db/kokoway_partner_team.sql`: 기존 스키마에 비공개 RLS 테이블 3개와 제한된 RPC를 추가. 기존 승인/만료/업체 범위 및 고객 연결 동의 검증, 수정 버전과 재시도 방어, 최대 100명/업무 100건 표시, 개인정보 최소화. 기존 상품/매칭/정산 로직 유지.
- QA: `node partner-team-api-test.cjs`, `PGLITE_MODULE=... node partner-team-db-test.mjs`, `CHROME_PATH=... node partner-team-ui-test.mjs`.

### 입점 운영 연결 및 첫 상담·수납 진행 (2026-12-21 KST)
- `/partner-launch`: 기존 유효한 입점 신청 조회키로 자신의 신청 상태와 상품 검수·검증업체 준비·수용량·직원 등록·유효 상담·실제 수납 기록을 확인한다. `/partner-ops`: 기존 관리자 인증으로 업체별 실제 진행 상태, 내부 검수 체크 4항목, 담당 분류 및 한국시간 후속일을 저장하고 상태/분야/업체명 검색·30건 페이지네이션·기한 필터를 사용한다. 같은 업체의 여러 신청은 개별 신청 건으로 집계한다.
- 기존 업무센터에 입점 후속일 도래/미지정 업무를 자동 표시한다(열린 화면 60초 조회, 별도 외부 알림이나 자동 고객 연결 없음). 두 화면의 `?demo=1`은 실제 DB를 호출하지 않는 시연이다. 새 로그인·계정·직원별 접근은 보류 상태이며 기존 조회키/관리자 인증을 재사용한다.
- 신규 `db/kokoway_partner_launch.sql`은 기존 운영 기록을 읽는 스냅샷과 비공개 후속관리 테이블 하나만 추가한다. RLS 테이블 접근 거부, 관리자 세션과 유효 신청 키 범위, 낙관적 버전 충돌 및 재시도, 기존 감사 기록, 신청 만료/삭제 시 FK cascade. 검수 체크는 실제 증빙 확인 후 작성하는 내부 기록이며 자동 입점승인·등록 자격 인증·공개·매칭·결제·수납을 바꾸지 않는다. 상품 및 기술 매칭 준비 상태는 서로 분리하며 고객의 명시적 연결 동의와 매 건 호환 조건이 필요하다. 실제 수납은 유효하게 보존된 해당 상담 기록 기준으로 전체 누적 수익이 아니다. 신규 개인 식별정보나 증빙 파일은 수집하지 않는다.
- QA: `node partner-launch-api-test.cjs`, `PGLITE_MODULE=... node partner-launch-db-test.mjs`, `CHROME_PATH=... node partner-launch-ui-test.mjs`, 기존 workdesk 및 partner-team UI, 전 경로 360/390/1440. 실제 고객·업체 접수·전송·계약·결제 없이 테스트. 앱 롤백 시 새 테이블은 그대로 보존한다.

### 실전 운영 분석 및 우선 제휴 후보 (2026-12-21 KST)
- `/pilot`은 기존 관리자 인증으로 유효 상담 품질·기술 연결 준비, 우선 영업 후보, KST 월별 실제 수납/감액/환수/미수납을 분야별로 집계한다. 대시보드는 현재 유효 문의와 과거 독립 정산 장부를 분리하며, 접수 전환 집계는 보관 중인 건만 반영한다. 24/48시간은 내부 확인 기준이지 서비스 약속이나 자동 해지 규칙이 아니다.
- `db/kokoway_pilot.sql`: 관리용 비공개 분야 직접비 테이블과 관리자 전용 RPC 추가. 실제 직접비 확인, 버전 충돌 및 재시도 방어, 감사 기록. 비용 미입력은 null, 실제 0과 구분. 수납 차감액은 분야별 직접비만 차감하며 월별 총비용과 중복 합산하거나 세무/회계상 순이익으로 간주하지 않는다. 상품·매칭·취소·정산 상태 변경이나 외부 통신 없음.
- 공식 제휴 문의 페이지를 확인한 5개 후보(태모커머스, 이음통신, 프리티 모바일, 다이사, 모두이사)를 조사 상태로만 중복 없이 등록한다. 기존 URL 또는 이름/분야가 일치하면 재등록하지 않는다. 상대 업체의 공급 가능성, 제휴 수락, 계약 조건은 별도 실제 협의를 거쳐야 한다.
- `/pilot?demo=1`은 가상 비용까지 화면 내에서만 체험하며 서버 호출하지 않는다. 기존 업무센터/입점 운영센터 링크 및 고객 상담 지연 필터를 연결한다. 열린 실제 분석 화면만 60초 갱신한다. 로그인 개발, 실제 발송, 제휴 계약, 실제 결제는 이번 범위에서 제외.
- 테스트: `node validate.mjs`, `node pilot-api-test.cjs`, `PGLITE_MODULE=... node pilot-db-test.mjs`, `CHROME_PATH=... node pilot-ui-test.mjs`, `CHROME_PATH=... node route-test.cjs`.

### 운영 준비 점검·통합 리허설 (2026-12-22 KST)
- 현재 운영 브랜드/도메인 및 모든 기존 로그인·신청·파트너 권한 방식을 유지한다. `/launch-ready`는 기존 관리자 세션으로만 실제 데이터를 조회하는 업무센터 진입점이다. `admin_launch_readiness`는 서버에서 기존 인증을 먼저 검증하고 여섯 기존 RPC의 수납·검수·CS·입점·추천·영업 자료를 집계한다. 상담 내용·업체명·정산 상세·조회키는 새 응답에 포함하지 않는다. 권한 오류는 전체 차단, 기술 실패는 미조회(실제 0과 구분), 60초 갱신은 열린 화면에서만 수행한다.
- 최근 실제 수납(감액·환수 반영), 전체 현재 미수납, 정기 유지관리 성공 시각 및 36시간 지연 표시, 우선 업무 링크(분쟁·CS 지연·업체 수락·만료·완료 확인·입점·상품·영업·예약·갱신·추천), 핵심 인터넷·휴대폰·렌탈·이사·관광 5개 분야의 공급/후보 점검을 한곳으로 모은다. 상품 최근 100건 및 후보 최대 300건의 조회 범위를 표시한다. 준비 업체와 상품은 별도 집계이며 실제 매칭을 보장하지 않는다. 여행은 공식 가이드 및 수동 제휴·상담 검토, 예약 결제·자동 매칭 미활성화. 수수료 계약 또는 실제 외부 영업·결제는 하지 않는다.
- `/launch-ready?demo=1`: 7단계 가상 체험(입점·상품·고객 접수·연결·서비스 완료·검수·수납), 검수 상품 없음/고객 연결 동의 거절/적합 업체 없음/이의/미수납 5가지 예외에서 진행을 보류한다. 모든 표시 수치와 기록은 가상이며 서버 호출, 로컬 저장, 실제 승인/결제 없음.
- `db/kokoway_growth.sql`: 실제 운영 함수와 같은 추천코드 변수 명칭으로 통일하고 사용하지 않던 kind 변수가 SQL 열 이름을 가리던 충돌을 제거했다. `db/kokoway_growth_repair.sql`: **operations_plus 이후** 적용하는 기존 함수에 대한 idempotent migration. 추천 보상 검수 후보 및 승인에 실제 수납 이후 감액·환수 차감액이 0보다 큰지 확인한다. 과거 승인 포인트를 소급 차감하지 않는다. 기존 gate, 관리자 인증, RLS, DB 레코드 변경 없음.
- `launch-lifecycle-db-test.mjs`: 운영과 동일한 16개 SQL 및 repair를 일회성 PGlite에 적용, DB 직접 INSERT로 상태를 건너뛰지 않고 실제 RPC로 입점→상품 제출/승인 및 조회→베트남어 렌탈 상담·추천→고객 동의/지역/언어/수용량 검증→예약 및 메시지→완료 신고→고객 확인→증빙 검수→수납·환수 및 추천 검수까지 연결. 입점·품목·수납 재시도 및 중복 방지, 전액 환수 뒤 추천 승인 거절, 기한 만료, 관리자·업체 키 검증, 집계 응답 개인정보 비노출을 확인. 정기 배포 시각이 아닌 DB 함수 동작을 격리 테스트한다.
- `launch-readiness-api-test.cjs`, `launch-readiness-ui-test.mjs`: 권한/Origin, RPC 집계, 부분 실패, 인증 취소, 음수 순수납, 예시와 실제 분리, 예외 진행 중단, 360/390/1440 레이아웃 및 시험 데이터만 사용. 기존 전체 경로 회귀와 API/DB/UI 테스트를 시행한다. 실제 고객·제휴사 모집, 업무 계정 로그인, 사용자 정보 전송, 외부 메시지, 실제 결제 및 유료 AI 활성화는 제외한다.

### Category-first partner marketplace (2026-12-22)
- Existing category routes and homepage artwork remain unchanged. Twelve primary categories, the six everyday topic routes and travel now show the verified public inventory before optional consultation conditions; direct jobs/market/community hubs use the same catalogue.
- Each public read uses the existing `catalog_compare` API with its category, operator-approved partner status, current publication/verification dates and structured terms. No sample rows are seeded. Region is the registered broad service area, not a confirmed city; language filters use verified support; other preferences travel to consultation.
- Search listing name/company/description, filter region/language/saved, sort by recent review/name/company, compare up to three, expand details, save up to 50 IDs per category locally; user must consent separately before sending a consultation. The existing approval flow supplies photos and provider rating aggregates when available.
- New intake and publication categories: health, transit, education, banking, food, neighborhood, travel. Apply `db/kokoway_marketplace_categories.sql` before deploying. Automatic matching, referral settlement and pilot financial buckets remain unchanged; these categories are manual information/consultation until appropriate verified partner and industry-specific compliance arrangements are in place. No medical/financial advice, transaction processing or booking is enabled; no new login or personal-data collection.
- Run `node validate.mjs`, `marketplace-db-test.mjs` (isolated PGlite via PGLITE_MODULE), `marketplace-ui-test.mjs` (local Chromium via CHROME_PATH, optional SHOT_DIR); existing fit, offer-cards, daily and partner-studio UI regressions. All screenshots with example inventory are local mocks only.

### Structured partner marketplace attributes (2026-12-22)
- All 19 categories share the schema in `public/assets/market-schema-v1.js`, with industry-specific fields, guided partner inputs, per-category quick and detailed filters, visible prices and conditions, and up to 3 side-by-side listings with verified terms. Existing locale, saved items, consent and intake paths remain. New UI copy is authored in Korean, English and Vietnamese; other locales use the existing fallback. Health and banking remain informational.
- Apply `db/kokoway_market_specs.sql` after `kokoway_marketplace_categories.sql`. The additive migration validates enumerations and bounded non-negative integers, restricts province to the registered region when known, rejects unknown keys, makes specs visible only with reviewed terms, and clears them on unrelated legacy terms re-verification. A missing spec remains unknown, not a matched condition. No seed data or customer information is added.
- `market-specs-db-test.mjs` tests all 19 categories, migration replay, bad keys/region/numbers, publication gating and expiry in isolated PGlite. `market-specs-ui-test.mjs` verifies the existing catalogue regression, category filters and fixtures at 360/390/1440 widths. Fixtures are illustrative and never submitted to a production API.

### Marketplace Pro — 2026-12-22
- Additive migration: `db/kokoway_market_pro.sql` (apply after market specs). Approved public listing details and provider storefront are at `/listing?id=...` and `/storefront?id=...`. Only currently valid reviewed listings and their reviewed public fields are displayed.
- Explicit condition sorting, saved listings, selected-listing inquiry with existing consent/duplicate protections. Reviewed listing-copy translation (KO/EN/VI) with original fallback. Existing language selection is retained; additional languages use fallback rather than claiming full translation.
- `/partner-insights` uses the existing approved partner key; `/market-ops` uses existing operator authorization. Product renewals and profiles require review. Opt-in daily approximate network-deduplicated listing-open counts are separate from actual consented inquiry counts; no raw IP stored for these metrics. Daily maintenance records a heartbeat and prunes transient dedupe / expired analytics. Expired offers are hidden by live query even between scheduled executions.
- AI translation drafts default to manual mode. Only enable `HANPORT_TRANSLATION_ENABLED=true` after configuring a gateway budget and service credential; explicit partner confirmation and DB quota precede every draft. No automated publication or external customer messaging.
- Test `node market-pro-db-test.mjs`, `node market-pro-api-test.cjs`, `node market-pro-ui-test.mjs`. UI screenshots use synthetic data; no actual provider, inquiry, purchase or messaging is created by tests.

### Daily return experience (HANPORT)
- /today: live approved listings from the existing 19-category marketplace, area filters, saved interest and like-for-like price-change detection on the current device, moderated local community posts and replies, Korean phrases, local reminders, and opt-in receipt-status checks. New listings are genuinely verified records, not examples. /today?demo=1 is explicitly fictional and never writes to the API. No sign-in changes. Browser-local data is not synchronized between devices.
- /daily-ops: existing administrator session required. Reports from distinct rate-limited network digests temporarily hold a post at three reports; an administrator must verify content before approving/restoring it. Pending and held items are never public. Anonymous authors use a per-post removal key. No direct recruiting, private contact, trading or payment on these posts. Community replies and listings need real moderation and verified partners.
- /partner-bulk: existing partner access required. CSV draft validation, review and repeat-safe per-row submissions (up to 20); never automatically publishes listings. No partner identity or login changes.
- Additive migration db/kokoway_daily_pro.sql enables the private RPC, row-level security and explicit access restrictions. Existing authenticated cron also runs daily_maintenance for expired content, report/device retention and operational heartbeat. Opt-in repeat-device measurements are aggregates, not unique people or realized conversions. Confirm first production scheduled run and representative review workflow before launch at scale.
- On-device notices appear when visiting the site; no native pushes, external messaging, payment, or unsupervised regulated service matching. Optional translation is disabled unless explicitly enabled with the configured gateway and reviewed privacy/cost controls. Detailed daily UI is en/ko/vi; other locale choices retain language navigation with an explicit fallback. Public info routes have crawlable canonical URLs and sitemap; operational/private/marketplace pages remain noindex. Search indexing is not guaranteed.
- Tests: node validate.mjs; node daily-pro-api-test.cjs; node market-pro-api-test.cjs; node ops-plus-api-test.cjs; PGLITE_MODULE=… node daily-pro-db-test.mjs; CHROME_PATH=… node daily-pro-ui-test.mjs. Browser and DB tests use synthetic data only.

### HANPORT Korean Quest & Club
- /quest: 12 original practical Korean learning themes, 72 phrases with English/Vietnamese meanings, five daily activities (words, sentences, listening, speaking, review), 30 active minutes, locally saved daily progress and streaks, automatic practice-point credit (once per date; 7/30 consecutive day milestones), review scoring and next-day lesson progression. Audio uses an on-device Korean voice only; availability depends on the device. Speaking is self-practice, not automated pronunciation grading. These are learning aids, not TOPIK accreditation. Korean, English and Vietnamese detailed UI; other current locale selections fall back to English. No registration, microphone, paid AI or external transmission. Local records and practice points are not authoritative, synchronized or redeemable; browser storage can be cleared or manipulated. No coupon fulfillment or currency exchange is active.
- /club: adult-only free public proposals, review queue with existing admin auth, filter by region/interest/language, private random host/participant recovery keys (server hashes only), capacity and waitlist promotion on cancellation, duplicate request protection, host cancellation, next-week repeat proposal requiring new review, report-based temporary hold, closed-event cleanup. No public identity assurance, personal address, direct messaging, payment, recruiting or external links. Admin checks host eligibility and public place before publishing. Anonymous join is a provisional RSVP, not verified attendance. Operationally real identity, roles, chat, image-sharing and live notifications remain disabled pending login/safety review; do not claim these are active.
- /club-ops: existing admin only; event review with revision checks and explicit verification, private reward planning with sponsor/points/stock/terms, idempotent draft creation & archive. Actual rewards remain locked until authenticated user ledger, verified sponsor terms, fraud controls, stock reservation and redemption policy are implemented. Demonstration pages explicitly labelled and never write.
- Cron uses existing authenticated /api/kw-maintenance for prior three tasks plus club_maintenance. No destructive changes outside club-owned tables. New five private tables default deny all direct client reads. The existing private gated RPC is reused for minimal data and protected admin access. Confirm first scheduled run and actual operator moderation before promoting events.
- QA: node validate.mjs; node club-quest-api-test.cjs; node daily-pro-api-test.cjs; node market-pro-api-test.cjs; node ops-plus-api-test.cjs; PGLITE_MODULE=… node club-quest-db-test.mjs; CHROME_PATH=… node club-quest-ui-test.mjs; CHROME_PATH=… node route-test.cjs. Synthetic fixtures only; no real event or rewards published.

## HANPORT life suite — 2026-12-22
Additive migration `db/kokoway_life_suite.sql` and dedicated `/api/life` gate; existing partner approval and consultation routes remain unchanged. Deploy only to HANPORT's existing project. Member recovery code and cookie are pseudonymous credentials (not proof of identity); do not collect passport, alien-registration or bank account numbers. The member's private records are accessible only with their session, and account deletion cascades. New marketplace/Connect posts and reviews require operator moderation; adult self-attestation and mutual offline transaction confirmation do not prove age, identity or payments. No online payment or automatic partner publication.
- Assistant: deterministic multilingual guidance; no external model. Official institutional links are reviewed, not a live legal/medical eligibility engine.
- Map: four manually reviewed public facilities at launch; no nationwide real-time public-data connection. GPS remains on device; optional OpenStreetMap tiles reveal map viewport to tile provider. Public data need recurring review; private facilities require approved partner.
- Member planner, favorites, questions, preferences, notifications, moderation and Connect use real gate-backed persistence. Server-side reminder cron is daily; open Today reconciles too. Base UI en/ko/vi; zh-CN/ja structure with English fallback for untranslated new strings.
- SMS and Web Push are opt-in integrations, disabled unless configured. Never mark phone verified before actual Supabase OTP verification. Real SMS requires provider and `HANPORT_SMS_ENABLED=true`; push requires `HANPORT_WEB_PUSH_ENABLED=true`, `HANPORT_VAPID_PUBLIC_KEY`, `HANPORT_VAPID_PRIVATE_KEY`, `HANPORT_VAPID_SUBJECT`, and existing cron secret. Browser/device delivery requires independent acceptance test. No provider keys, actual notices or fake records are seeded.
- Local checks: `node validate.mjs`, `node life-api-test.cjs`, `node life-db-test.mjs`, `node life-ui-e2e.mjs`, `node route-test.cjs`. Test harnesses require PGlite, Playwright and Chromium (environment variables PGLITE_MODULE, CHROME_PATH); optional SHOT_DIR writes local QA images. QA uses synthetic records exclusively in disposable local DB.

## HANPORT international marketplace usability update (2026-12-23)
- Approved public listings retain their submitted/approved copy, structured KRW price, and original conditions. An optional in-page translation panel shows unreviewed browser-generated text separately, without transmitting content to HANPORT's backend or a configured external AI provider. Unknown source language must be selected by the user. No native model or unsupported language pair means original copy and language-help link remain available.
- Chinese (simplified/traditional) and Japanese listing controls and 19 category-specific Korean question meanings are included; the full site's substantive guides remain primarily Korean/English/Vietnamese, and other language options are not a promise of complete translation.
- Approved partner studio can generate editable draft translations in a supporting browser, while existing submission/review gates are unchanged. The external paid AI path remains disabled unless separately configured. The existing source-language and reviewed translation schema supports ko/en/vi.
- Category comparisons retain up to three current listing IDs and selected month count in session storage; expired/unavailable rows are removed on re-fetch. For internet/mobile/rental, known monthly fee × selected months + verified setup fee is a subtotal, not a quote; unknown charges are not treated as zero, and longer contracts show an early-cancellation warning.
- Local regression/test: `node global-polish-ui-test.cjs` using Playwright. Translation outputs in this test use a deliberately stubbed browser API, so the test validates the interface/fallback, not the real native translation model or translated text accuracy. No live customer submissions or partner publication are performed.

### HANPORT DAILY — repeat visits (2026-12-23)

* `/today` combines check-in, existing device-based Korean practice (10-minute daily target), a daily Korean phrase quiz, personal schedule review, verified local listings and approved community posts. Existing standalone menus remain accessible.
* `db/hanport_daily_cycle.sql` adds the quiz log and official bulletins behind the existing server gate. Apply before deploying the corresponding UI. Check-in and quiz completion award 10 non-cash activity points each per member/day. Device-only guest/practice/schedule records do not confer account points. No redemption/payment/SMS changes or artificial partner or notice data.
* `/life-ops` → DAILY: verify the original official link and all three translations before approving a bulletin. Expired bulletins disappear automatically. Metrics count member activity records, not aggregate visitor retention. Existing notices remain opt-in; background push delivery requires separate configuration and browser verification.
* Test locally using `life-ui-e2e.mjs` (PGlite + Playwright), `route-test.cjs`, `global-polish-ui-test.cjs`, and `validate.mjs`.
