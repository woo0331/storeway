# 스토어웨이 앱 (Android · iOS)

storeway.co.kr 을 그대로 띄우는 앱입니다 (Capacitor 9).
**화면 · 기능 · DB 가 사이트와 한 벌**이라, 사이트를 고쳐 배포하면 앱도
그 자리에서 같이 바뀝니다. 앱을 다시 올려야 하는 것은 **앱 껍데기**
(아이콘 · 권한 · 네이티브 기능)를 바꿀 때뿐입니다.

```
app/
  capacitor.config.json   앱 이름 · 주소 · 앱 안에서 열어도 되는 주소
  www/offline.html        인터넷이 끊겼을 때 보이는 화면
  assets/                 아이콘 · 스플래시 원본 (tools/make-assets.js 가 그립니다)
  android/                안드로이드 프로젝트 (Android Studio 로 엽니다)
  ios/                    아이폰 프로젝트 (Mac 의 Xcode 로 엽니다)
```

사이트 쪽에 붙은 것은 `js/app-bridge.js` 하나입니다 — 앱 안에서만
(`StorewayApp/` 사용자 에이전트) `<html class="is-app">` 를 붙이고,
공유 단추를 앱의 공유 창으로 이어 줍니다. 브라우저 손님에게는 아무
일도 안 합니다.

## 만들기

```bash
cd app
npm install
npx cap sync              # 설정 · 플러그인을 android / ios 에 반영
```

- Node **24 이상**이 필요합니다 (Capacitor CLI 9).
- 안드로이드: JDK 21 · Android SDK (platform 37) · `android/local.properties` 에 `sdk.dir=…`
- 아이폰: **Mac + Xcode** 가 있어야 합니다. 이 저장소를 만든 환경(리눅스)에서는
  iOS 를 빌드할 수 없어서 **한 번도 빌드해 보지 않았습니다.**

### 시험용 APK (서명 없음 · 폰에 직접 설치)

```bash
cd app/android && ./gradlew assembleDebug
# → app/build/outputs/apk/debug/app-debug.apk
```

### 출시용 (플레이스토어)

1. 업로드 키를 만듭니다 — **이 파일과 비밀번호를 잃으면 앱을 다시 못 올립니다.**
   ```bash
   keytool -genkey -v -keystore storeway-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
   ```
   ⚠️ `.jks` · 비밀번호를 **저장소에 넣지 마세요** (공개 저장소입니다 · `.gitignore` 에 있습니다).
2. Android Studio → Build → Generate Signed App Bundle → `.aab`
3. Play Console 에 올립니다 (Play 앱 서명 사용).

### 아이콘 다시 그리기

```bash
node app/tools/make-assets.js        # 저장소 뿌리에서 · js/data/brand.js 의 로고로
cd app && npx @capacitor/assets generate --iconBackgroundColor '#6A4B3B' --splashBackgroundColor '#F5F0E7'
```

## 앱 안에서 어떻게 도나

| 무엇 | 어떻게 |
|---|---|
| 카카오 로그인 | 카카오 로그인 화면을 **앱 안에서** 엽니다 (`allowNavigation`). 로그인이 끝나면 사이트로 돌아와 그대로 로그인돼 있습니다. "카카오톡으로 로그인" 의 `intent://` 주소는 `IntentLinkPlugin.java` 가 카카오톡 앱을 엽니다 (없으면 대체 웹 주소 → 플레이스토어) |
| 사진 첨부 | 사이트의 파일 칸을 누르면 카메라 · 앨범 고르기가 뜹니다 (Capacitor 기본 · iOS 는 Info.plist 의 사용 이유 두 줄) |
| 공유 | 광장 · 매물의 공유 단추 → 폰의 공유 창 (`js/app-bridge.js`) |
| 전화 · 문자 · 다른 사이트 | 폰의 전화 앱 · 브라우저로 나갑니다 (앱 안에 남의 사이트를 띄우지 않습니다) |
| 뒤로 가기 | 앱 안 이전 화면 → 첫 화면에서 한 번 더 누르면 앱이 닫힙니다 |
| 인터넷 끊김 | `www/offline.html` — "다시 시도" 단추 |
| storeway.co.kr 링크 | 앱으로 열리게 설정은 돼 있습니다. ⚠️ 사이트에 `/.well-known/assetlinks.json`(안드로이드) · `apple-app-site-association`(아이폰)을 **출시 서명 키 지문**과 함께 올려야 실제로 앱으로 열립니다. 그 전에는 브라우저로 열립니다 |

## 스토어에 적는 이름 · 설명 (2026-12-10 대표 결정)

| 어디 | 글 | 제한 |
|---|---|---|
| 홈 화면 아이콘 아래 | **스토어웨이** | `capacitor.config.json` 의 `appName` · iOS `CFBundleDisplayName` · Android `app_name` |
| 스토어 앱 이름 (구글 · 애플) | **스토어웨이 - 창업·폐업·매장 양도양수** | 30자 |
| 애플 부제목 | **사장님 창업부터 폐업까지 업체 연결** | 30자 |
| 구글 짧은 설명 | **창업·운영·양도양수·폐업에 필요한 업체를 찾고, 비교하고, 견적받으세요.** | 80자 |

- ⚠️ 사이트 이름(`js/data/brand.js` 의 `name`)과 **같아야** 합니다. 다르면 손님이 앱과 사이트를 다른 서비스로 읽습니다.
- ⚠️ 카카오 로그인 동의 화면에 뜨는 이름은 **카카오 개발자 콘솔 → 앱 설정 → 앱 이름**에서 바꿉니다 (코드가 아닙니다).
- ⚠️ "인기" · "1위" · "검증된" 같은 말을 넣지 마세요 — 근거가 없습니다 (표시 · 광고의 공정화에 관한 법률 제3조).

## ⚠️ 출시 전에 남은 것

| 무엇 | 누가 | 왜 |
|---|---|---|
| ~~회원 탈퇴 — DB 적용~~ | 끝 | 2026-12-10 운영 DB 에 `0092` 를 적용했고 PR #17 로 화면 · 서버가 배포됐습니다. 운영 DB 는 골프올인원과 로그인을 같이 써서 **이 서비스 것만** 정리하고, 다른 서비스에 남은 것이 없을 때만 로그인 계정까지 지웁니다. 카카오 "연결 끊기" 까지 하려면 `KAKAO_ADMIN_KEY` 를 Vercel 에 넣으세요 (없어도 우리 쪽 계정은 지워집니다) |
| 개발자 계정 | 대표 | Google Play Console(1회 25달러) · Apple Developer(연 99달러) — 사업자 명의 권장 |
| 사업자 정보 여덟 칸 | 대표 | 스토어 판매자 정보와 사이트 푸터가 같아야 합니다 (`js/data/site.js`) |
| 개인정보처리방침 주소 | — | 이미 있습니다: https://storeway.co.kr/privacy |
| 스토어 소개 글 · 스크린샷 | 개발 | 폰 · 태블릿 스크린샷, 짧은 설명 80자, 긴 설명 |
| 데이터 보안 양식(구글) · 개인정보 라벨(애플) | 개발 + 대표 | 수집 항목: 이름 · 연락처 · 사진 · 카카오 계정 |
| 푸시 알림 | 개발 + 대표 | 파이어베이스 프로젝트(구글 계정) · 애플 APNs 키가 있어야 합니다. 애플은 "웹사이트를 감싸기만 한 앱"을 거절하는 경우가 있어(심사 지침 4.2) 푸시 같은 앱만의 기능이 있으면 통과에 유리합니다 |
| iOS 빌드 · 실기기 시험 | Mac 이 있는 분 | 이 환경에서는 못 합니다 |
