# STOREWAY 인수인계 — 매일 방문 서비스 / 배포 전 인수인계
작성일: 2026-12-16 (KST)
기준: woo0331/storeway main 4fb63717d4daec4834cf1bb2379209d90e25d086 (PR #45)
상태: **로컬 구현 및 검증. 배포·원격 push·PR merge·운영 SQL 적용 금지 상태.**
기존 PR #46 지원사업 자동 수집 초안은 이 작업본에 통합·보완했다. 이 패치와 #46을 별도로 연달아 적용하지 말 것(충돌/마이그레이션 중복 가능). 기준 main이 변경되면 먼저 rebase/검토.

> 후속 2026-12-16 오픈 전 종합 점검에서 메인 창업 패키지 배치, 매물 필터·찜·신고·소유자 수정 요청·관리 검수 및 0098을 추가했다. 이전 시점의 운영 조회는 아래 기록에 보존했다. 이후 승인된 0096/0097 및 CRON_SECRET 적용은 완료되었으나 서비스 코드는 미배포다. 0098은 격리 DB 검증 전용이며 기존 운영에서 다시 0096/0097을 실행하지 않는다. 운영 0098 적용과 코드 배포는 별도 승인 필요.

## 1. 이번 작업의 실제 사용 경로
- 홈 사업계산도구·AI 김실장 영역의 오늘의 내 가게, 매장 운영 전문관, PC/모바일 커뮤니티 펼침 메뉴, 내 기록에서 진입.
- /operation?daily=1 : 어제 마감(기존 StoreMarketing의 이 기기 장부 참조), 일별 체크 4개, 최근 7일 달성, 오늘까지의 일정, 최근 기업마당 공고, 하루 한 편의 기존 가이드, 빠른 서비스 연결.
- &tab=feed : 주제·지역·업종 관심 설정, 최근 서버 검색 결과, 확인 이후 새 글 표시, 게시글 저장/해제 및 장애 재시도. 지역 범위는 선택 지역 또는 전국. 관심 주제로 익명 게시판 구독; 개인 식별 공개 프로필을 만들지 않음.
- /square : 서버 제목·본문 검색, 지역/업종 태그 필터, 21건 페이지(20건 표시 + 다음 페이지 판단), 기존 질문·경험·댓글·신고·운영자 투표 유지. 별도 diary(장사 일기) 게시판에 기존 익명 게시/수정/삭제/신고 규칙 적용.
- &tab=magazine : 기존 작성된 정보 가이드 검색/읽기/기기 저장(처음 24개 결과 표시), 하루 추천과 기사 본문 저장 버튼. 새 뉴스를 지어내지 않음.
- &tab=prices : 실제 직접 입력 매입액/수량/단위의 원가 계산 및 이전 동일 품목·단위 비교, 기록 보존·삭제. KAMIS 최근 조사일 도·소매 가격 스냅샷 검색/구분 필터. 데이터 부재·갱신 지연·출처/조사일 명시. 실제 납품가 보장하지 않음.
- &tab=saved : 글 저장/해제, 날짜 지정 할 일/완료/삭제, 예정일 경과 표시. 명시적 계정 백업/가져오기/삭제(동의 및 교체 확인, 버전 충돌 방지). 자동 동기화와 푸시 알림은 없음. 김실장 장부와 지원사업 목록의 별도 저장 공고는 백업에 포함하지 않음을 UI에 표시.
- /support : 기업마당 API에서 공식 공고 URL만 저장/검색, 창업·폐업 분류, 저장한 공고, 마지막 수집일/갱신 실패 안내. 명확한 기간 형식의 미래/오늘 마감일만 내 일정에 추가 가능(원문 확인 필수). 기기별/계정별 보관. 운영 공고에 관한 자격/지원금액/접수 상태 추정 금지.
- /admin.html 기존 설정 화면 : 백업 DB 판, 기업마당/KAMIS 키 설정 및 마지막 수집 상태, 생성형 김실장 환경 설정 체크. 비밀 값이나 개인 백업 내용은 출력하지 않음.

## 2. 기술·배포 범위
- 기존 HTML/JS 구조 및 URL, 견적 접수 게이트, 승인된 메인 레이아웃, 14업종 창업 패키지, 계산도구와 기존 김실장/관리자 유지.
- 새 엔드포인트는 기존 api/session.js rewrite multiplex 사용(서버 함수 수 증가 방지):
  - GET/POST /api/daily-backup — 계정 게이트 및 실제 인증된 세션 sub 고정, 입력 화이트리스트/크기 제한, 명시적 동의, optimistic version.
  - GET /api/support-feed 와 보호된 /api/support-refresh.
  - GET /api/kamis-feed 와 보호된 /api/kamis-refresh.
  - 기존 /api/square-public 및 /api/square list의 검색 조건은 owner_square_search RPC에 전달.
- 신규 마이그레이션 0096_support_feed, 0097_daily_hub. 각 표 RLS, anon/authenticated 직접 접근 및 백업 RPC 제한, service_role 권한. 검색 RPC는 기존 공개 projection만, 삭제·숨김·미래 투표 제외. shared auth 계정 탈퇴 시 백업 삭제. 스냅샷은 최신 갱신시각만 받아들임.
- Cron UTC 00:00 및 06:00 매일 = 한국시간 09:00 / 15:00. 실제 공공데이터 수집시간/휴일은 각 기관 사정에 따름. 배포/크론 활성화 전 키와 plan 확인.
- 외부 원문: 기업마당 https://www.bizinfo.go.kr/apiDetail.do?id=bizinfoApi / KAMIS https://www.kamis.or.kr/customer/reference/openapi_list.do?action=detail&boardno=6 . Feed JSON parser는 공개 명세와 로컬 mock 검증까지, 발급 키 실제 응답과 HTTPS 접속을 별도 확인.

## 3. 테스트
- node build-pages.js 성공(171페이지, sitemap 165 URL). node tools/make-restore-public.js 성공(175 HTML).
- CHROMIUM_PATH=/tmp/chromium node tools/test-daily-hub.js — 320/390/768/1440 px, 체크/새로고침, 관심 설정·검색 결과, 저장, 원가, 공고·시세, 일정, 계정 백업·복원·삭제 (mock), 계정 분리 및 오류 복구, 관리자 상태. mock은 시험 안에서만.
- CHROMIUM_PATH=/tmp/chromium node tools/test-home-package.js — 기존 320/360/390/768/1440, 메인 원래 우선순위·14업종 선택·패키지 추가/삭제·금액·견적 메모·가로 overflow 회귀.
- CHROMIUM_PATH=/tmp/chromium node tools/test-support-ui.js — 390/1440, 검색·저장 지속·오래된 데이터·장애 fallback.
- node tools/test-daily-api.js — 인증/권한/동의/검증/충돌/검색 라우팅/KAMIS 인증·정규화/기존 snapshot 보존.
- node tools/test-support-feed.js — 9개 mock API 항목 통과.
- node tools/test-gate.js 49/49, test-auth.js 349/349, test-intake.js 58/58, test-w02-api.js 66/66. 모두 local/mock, 운영 제출 없음.
- node tools/test-daily-sql-pglite.js — 격리된 PGlite PostgreSQL 엔진에서 저장소 30개 마이그레이션 전부 실행, 판 97. 두 계정 백업 CRUD/권한·충돌, 최신 스냅샷 보존, 일기 공개 검색(숨김/삭제/업종/작성자 미노출), 회원 탈퇴 시 삭제 확인. PGlite 0.6.3 (PostgreSQL WASM)이며 운영 PostgreSQL 17 및 Supabase PostgREST 연결과 동일하다고 주장하지 않는다. 저장소의 일반 test-sql.js는 initdb/psql 부재로 실행하지 못함; 새 SQL 테스트를 일반 harness에도 추가했다.
- 최종 패치 적용 여부는 git apply --check로 검증. 생성 파일은 node build-pages.js로 다시 만들 것. 실제 소스 전체 Git clone이 아니라 기준 파일 blob 확인 및 작업본 기반의 수정 패치.

## 4. 실제 운영에서 확인한 현황(읽기 전용; 변경하지 않음)
- Vercel 최신 production READY, main 4fb63717... (PR #45). 이 파일의 변경사항은 미배포.
- Supabase 접근 가능한 활성 공유 구조의 DB 조회: 판 95, square/post 및 storeway_shop RPC 존재. 새 support_feed/kamis_feed/daily_hub_backup 없음. 별도 이름이 storeway인 프로젝트는 INACTIVE. 운영 SUPABASE_URL 값은 직접 연결 식별 확인이 되지 않아, 적용 전 실제 Vercel 대상 DB ref 반드시 재검증!
- 활성 DB provider 0개, request 2줄, square_post 17줄, square_comment 21줄(행 수일 뿐 정상 고객·실사용 트래픽이 아님).
- Vercel production 설정 이름 존재: SUPABASE_URL/ANON_KEY/SERVICE_KEY, STOREWAY_ACCOUNTS_OPEN, AUTH_KAKAO 및 카카오 키, STOREWAY_INTAKE_OPEN, RESEND_API_KEY 및 수신/발신 변수, INTAKE_BUCKET. 값과 실제 전송/로그인은 미검증.
- 조회된 Production 환경 설정 목록에 BIZINFO_API_KEY, KAMIS_API_ID / KAMIS_API_KEY, CRON_SECRET, OPENAI_API_KEY / STOREWAY_MARKETING_AI 없음. 발급/설정 전 자동 공고, 시세 및 생성형 AI는 사용할 수 없음; 기본 안내와 기본 김실장만 정상 동작.
- 로컬 기존 빌드 경고: 상호/대표자/사업자등록번호/통신판매업 신고번호/사업장 주소/전화/이메일/개인정보 보호책임자 8개 항목 비어 있음. 사업자 정보는 실제 정보로 운영자가 채울 것. 접수 전달 설정 경고 역시 실제 전송 확인 필요.
- 초기 정책인 폐업·철거만 실제 접수 상태 유지; 이번 작업에서 타 서비스 개통, 파트너 초대/가짜 매물 등록, 운영 데이터 수정을 하지 않음.

## 5. 승인 후 배포 체크리스트(순서 준수)
1. 실제 main head와 patch 기준 비교. #46과 중복 제거. 로컬 코드 리뷰, 전체 정적 빌드, API 및 브라우저 테스트 실행. 실제 영업 운영 환경에 연결되지 않는 시험 DB 확보.
2. preview 전용 Supabase DB에서 baseline 복제(운영 PII 미복사) → SQL 0096/0097 순서 → db/verify.sql 및 tools/test-sql.js, PostgREST 권한/탈퇴/동시성 확인. 실제 공급사 발급된 KAMIS·기업마당 API 키의 스키마와 응답 검증. 잘못된 API 응답이 이전 데이터 삭제하지 않는지 확인.
3. Preview 환경에 키·cron·AI 환경값 및 카카오 callback 설정. 시험 계정 A/B 및 운영 관리자(역할별 권한)로 실제 글 생성/검색/댓글/투표/신고 처리, 일기 작성, 계정 백업/복원/삭제, 로그인 만료·탈퇴 검증. 모바일 Safari/Android 실제 기기.
4. 사용자 승인 받은 뒤 운영 DB 확인 및 백업, 새 SQL 적용(중복 적용 금지). Production env 설정 및 본인정보·정책 고지 확인. Vercel build/promotion. 새 기능 첫 수집은 운영자가 검증하며 cron 상태 확인. 생성형 AI 실제 비용·요청 한도/응답 확인. 기존 production rollback 후보 4fb63717 유지.
5. 승인된 서비스만 접수 개통. 실제 견적 담당자·업체 배정, 수신/재시도·고객 문의 응대, 서비스별 처리 기준 및 CS, 운영자 신고 큐. 공급처·중개 파트너 미확보 항목은 기존대로 닫힘.
6. 공고 원문 검증 및 운영자가 주간 편집 콘텐츠/투표를 관리. 공개 게시물에 개인정보·광고·스팸 신고 대기시간 모니터링. 실제 사용자 모집과 재방문 측정(일일 활성, 일/주차 재방문, 기록 완료, 게시글/댓글, 저장·지원공고 원문 클릭)부터 시작. 수치가 없으면 0/미집계로 표시하며 추정 KPI를 실적인 것처럼 제시하지 않는다.

## 6. 남은 범위와 의식적인 결정
- 계정 백업은 명시적인 백업/복원이지 무조건 자동 동기화가 아니다. 브라우저 기기별 기록이 중심이며 푸시/메일 발송은 만들지 않았다(권한/수신 동의, 운영 발송 인프라 미확정). 인앱 일정 알림은 작동.
- 익명 게시판 기존 개인 정보 보호 유지. 공개 프로필·사장님 개인 팔로우·사진/동영상 업로드·DM·실시간 채팅은 추가하지 않았다. 사진/영상은 공개 콘텐츠 저장소·검수/신고/용량·저작권 운영 정책을 먼저 정해야 함. 주제 구독/장사 일기/가이드·게시글 저장이 이번 커뮤니티 중심 기능.
- 기존 서비스 제공자 등록/거래/견적/관리자 영역은 보존 및 주요 회귀 검사. 모든 카테고리 실제 계약·업체 입점·결제·PG 연동이 완료됐다고 표시하지 않는다. 인프라·업체·실고객 운영은 출시 전 검증과 확보 필요.
- 개인 지표·공고·시세는 직접 입력 또는 공식 소스로만. 가짜 매장·후기·게시글·시세·지원금·트래픽 지표 생성 금지.
