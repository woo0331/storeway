# 인수인계 (STOREWAY)

자영업의 시작과 끝을 돕는 서비스 플랫폼. 창업 준비, 매장 운영, 양도양수, 폐업·철거의 네 분야를 중심으로 서비스 탐색과 견적 요청, 매물 조회, 사업 계산도구, 전문가 상담, 사장님 커뮤니티를 제공합니다.

## 개발 및 검증
정적 HTML/JavaScript/CSS와 Vercel 서버리스 API, Supabase Auth 및 PostgreSQL을 사용합니다. 주소별 HTML과 사이트맵은 빌드 시 생성합니다. 파일을 직접 열지 말고 로컬 HTTP 서버를 이용합니다.

```bash
node build-pages.js
node tools/test-gate.js
node tools/test-auth.js
node tools/test-intake.js
node tools/test-daily-api.js
node tools/test-support-feed.js
node tools/test-sql.js
# 로컬 개발 환경에서 playwright 및 @electric-sql/pglite 설치 필요
node tools/test-daily-sql-pglite.js
CHROMIUM_PATH=/path/to/chromium node tools/test-home-package.js
CHROMIUM_PATH=/path/to/chromium node tools/test-listing-launch.js
CHROMIUM_PATH=/path/to/chromium node tools/test-launch-sweep.js
```

브라우저 테스트는 운영 서비스가 아닌 로컬 서버와 모의 API를 사용합니다. 실제 외부 인증·메일·공공 API·실기기 검증은 별도로 진행해야 합니다. 과거 `tools/test-api.js`는 폐기된 접수 구현용이며 현재 접수 검증은 `test-intake.js`, `test-w02-api.js`, `test-gate.js`를 이용합니다.

## 주요 경로
- `/startup` 업종별 창업 준비·패키지, `/operation` 운영 서비스, `/transfer` 양도양수, `/closure` 폐업
- `/stores` 공개 승인 매물, `/listing?id=…` 매물 상세
- `/square` 커뮤니티, `/support` 지원 정보, `/my` 내 기록과 요청
- `/quote` 견적 접수, `/admin` 관리자 업무

공개 매물은 검수된 DB 데이터와 사진만 표시합니다. 사용자 신고와 등록자 변경 요청은 직원 검수를 거치며, 브라우저 찜 기록은 기기 내에 저장됩니다. 공공 API 미설정 또는 장애 시 가짜 수치·목록을 생성하지 않습니다.

## 릴리스 주의사항
- 데이터베이스 스키마 99는 개발 검증 대상입니다. 운영 스키마 97에 대한 신규 0098 및 0099 적용은 승인 후 별도 작업입니다 (0099와 새 알림 코드는 함께 전환).
- 서비스 환경변수, 실계정 권한, 개인정보·약관, 사업자 정보, 제휴업체 및 접수 운영 여부를 오픈 직전에 확인합니다. 키·비밀값은 소스나 결과물에 기록하지 않습니다.
- `db/README.md`, `db/verify.sql`, `docs/DAILY-HUB-RELEASE.md`의 세부 절차를 확인합니다.
- 승인 없는 운영 DB 변경, 원격 브랜치 푸시, 병합, 배포 금지. 접수 상태와 운영 인력 준비 여부를 확인한 후 공개합니다.
