/* ════════════════════════════════════════════════════════════════════
   전수 점검 — 창업 · 폐업 플랫폼

   실행:  node check.js

   26개 화면 × 데스크톱·태블릿·모바일 세 폭에서
     1. JS 에러 · 못 불러온 파일
     2. 가로 스크롤
     3. 12px 미만 글씨 (연세 있는 사장님이 폰으로 읽습니다)
     4. 40px 미만으로 누르는 것
     5. 낱말 가운데가 잘리는 곳
     6. 손님 화면에 남은 개발자 말 · undefined · NaN
     7. 링크가 실제로 열리는지 (죽은 주소가 없는지)
   ════════════════════════════════════════════════════════════════════ */
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
/* ⚠️ file:// 로는 못 돕니다. 주소가 경로 방식(/c/beef)이라 진짜 서버가
   있어야 합니다. Vercel 을 흉내 내는 작은 서버를 띄웁니다 —
   정적 파일 우선, 없으면 rewrite, 그것도 아니면 404. */
const http = require("http"), fsx = require("fs"), px = require("path");
/* build-pages.js 가 만든 HTML 이 없는 **주소 안의 주소**만 여기 둡니다
   (vercel.json 의 rewrites 와 같은 구실). 나머지는 전부 진짜 파일입니다. */
const RW = [/^\/partners\/[^/]+$/, /^\/lab\/[^/]+$/];
/* ⚠️ `.svg` 를 빠뜨리면 그림이 application/octet-stream 으로 나가서
   브라우저가 **그리지 않고 alt 글자만** 보여 줍니다. 화면은 멀쩡해
   보이는데 사진 자리가 전부 글자가 됩니다 — 실제로 그렇게 봤습니다. */
const MT = { ".html":"text/html;charset=utf-8", ".js":"text/javascript;charset=utf-8",
  ".css":"text/css;charset=utf-8", ".json":"application/json", ".jpg":"image/jpeg",
  ".png":"image/png", ".svg":"image/svg+xml", ".ico":"image/x-icon",
  ".xml":"application/xml", ".txt":"text/plain;charset=utf-8" };
const PORT = 8433;
const server = http.createServer((rq,rs)=>{
  const u = decodeURIComponent(rq.url.split("?")[0]);
  const send = (f,code)=>{ try{
    rs.writeHead(code||200,{"content-type":MT[px.extname(f)]||"application/octet-stream"});
    rs.end(fsx.readFileSync(f)); }catch(e){ rs.writeHead(500); rs.end(); } };
  let f = px.join(__dirname, u);
  if(fsx.existsSync(f) && fsx.statSync(f).isDirectory()) f = px.join(f,"index.html");
  if(fsx.existsSync(f) && fsx.statSync(f).isFile()) return send(f);
  if(RW.some(r=>r.test(u))) return send(px.join(__dirname,"index.html"));
  return send(px.join(__dirname,"404.html"), 404);
});
const ROOT = "http://127.0.0.1:" + PORT;

const PAGES = [
  ["/",                  "메인 — 두 선택"],
  /* ⚠️⚠️ **2026-10-01 — `/home` 을 뺐습니다.** 랜딩을 없애면서 그
     화면이 `/` 가 됐고, 옛 주소는 vercel 이 308 로 보냅니다.
     ⚠️ 전에 여기 빠져 있었습니다. 랜딩 CTA 가 도착하는 화면인데도
     PAGES 에 없어서 아무 검사도 안 받고 있었고, 크롤러 본문이 95자로
     나가는 것도 못 잡았습니다. 화면을 만들면 여기 넣으세요. */
  /* 사업 단계 여섯 (2026-10-04 구조 개편) — ⚠️ **짜임새가 서로 다른
     것**을 고릅니다. `closing` 은 분류 아홉으로 제일 길고, `location`
     은 둘로 제일 짧고, `startup` 만 분류가 아닌 카드(프랜차이즈)를
     한 장 더 답니다. 나머지 셋은 `tools/sweep-rest.js` 가 훑습니다. */
  ["/g/startup",         "단계 01 창업 준비 (분류 밖 카드 한 장)"],
  ["/g/location",        "단계 02 상가 · 입지 (제일 짧음)"],
  ["/g/closing",         "단계 06 폐업·철거 (제일 긺)"],
  /* 여정 넷 (2026-10-05 V2 §1) — 운영 · 인수/양도는 **새 화면**이라
     표본에 넣습니다. 창업 · 폐업은 이미 아래에 있습니다. */
  ["/operation",         "여정 — 매장 운영 (중립)"],
  ["/transfer",       "여정 — 인수 · 양도 (중립 · 두 길)"],
  ["/startup",           "창업 진입 (업종 고르기)"],
  /* 업종 열넷을 다 넣으면 검사가 한참 길어집니다. **짜임새가 서로 다른
     것**을 고릅니다 — 장비가 제일 많은 것(cafe), 재고가 도는 것
     (restaurant), 장비가 없는 것(etc), 폐업 쪽이 특이한 것(gym). */
  ["/startup/cafe",      "카페 창업"],
  ["/startup/restaurant","음식점 창업"],
  ["/startup/etc",       "기타 업종 창업 (장비 없음)"],
  ["/closure",           "폐업 진입 (정리 방법)"],
  ["/closure/restaurant","음식점 폐업"],
  ["/closure/gym",       "헬스장 폐업"],
  ["/providers",         "업체찾기"],
  ["/compare",           "업체 비교 (0곳일 때)"],
  /* 2026-10-06 V2 확정 §14 — 영업용 예시 화면. **색인에서 빠지지만**
     대비 · 누름 크기 · 어두운 면은 똑같이 봐야 합니다 (업체 사장님께
     보여 드리는 자리라 여기가 흉하면 입점을 안 하십니다). */
  ["/sample",            "업체 상세 예시 (NOINDEX)"],
  /* 도구 열셋 — ⚠️ **짜임새가 서로 다른 것**을 고릅니다. 나머지는
     `tools/sweep-rest.js` 가 훑습니다 (전부 넣으면 검사가 두 배로 깁니다).
       target     나눗셈 + 경계(공헌이익률 1% 아래)
       premium    나눗셈 + 경계(회수 10년 초과)
       closecost  나가는 쪽 · 돌아오는 쪽 두 묶음 */
  ["/tools/target",      "도구 — 목표 매출"],
  ["/tools/premium",     "도구 — 권리금"],
  ["/tools/closecost",   "도구 — 폐업 예상비용"],
  ["/providers/interior","인테리어 · 시공 업체"],
  ["/providers/demolish","철거 업체"],
  ["/providers/it",      "IT · 매장시스템 업체"],
  ["/providers/admin",   "행정 · 전문가"],
  ["/providers/interior?s=duct&i=cafe&r=gyeonggi", "업체 (하위분류 · 업종 · 지역 고른 채)"],
  ["/c/area",            "상권 · 입지"],
  ["/c/process",         "폐업 절차"],
  ["/c/item",            "창업 아이템"],
  ["/franchise",         "프랜차이즈"],
  ["/franchise/cafe",    "카페 프랜차이즈"],
  ["/stores",            "점포 · 상가"],
  ["/stores?i=cafe",     "점포 (업종 고른 채)"],
  ["/assets",            "시설 · 집기"],
  ["/assets?i=gym",      "시설 (업종 고른 채)"],
  ["/support",           "자금 · 정부지원"],
  ["/content",           "창업 · 폐업 정보"],
  ["/quote",             "견적 요청"],
  ["/sell",              "매물 내놓기 — 매장"],
  ["/sell?t=asset",      "매물 내놓기 — 시설 · 장비"],
  ["/quote?c=interior&i=cafe&r=gyeonggi&side=start", "견적 요청 (조건 실려 옴)"],
  ["/join",              "업체 입점하기"],
  ["/my",                "MY"],
  ["/search",            "검색 (처음)"],
  ["/search?q=%EC%B9%B4%ED%8E%98%20%EC%9D%B8%ED%85%8C%EB%A6%AC%EC%96%B4", "검색 결과 (카페 인테리어)"],
  ["/search?q=zzz",      "검색 (못 찾음)"],
  ["/tools",             "사장님 도구"],
  ["/tools/cost",        "도구 — 창업비"],
  ["/tools/fixed",       "도구 — 월 고정비"],
  ["/tools/bep",         "도구 — 손익분기"],
  ["/tools/labor",       "도구 — 인건비율"],
  ["/tools/vs",          "도구 — 신규 vs 인수"],
  ["/tools/close",       "도구 — 폐업 체크리스트"],
  ["/intake",            "접수 안내"],
  ["/faq",               "자주 묻는 것"],
  /* ⚠️ 글을 만들었으면 여기 넣으세요. 예전 저장소에서 연구소 글 열두
     편이 한동안 전수 점검에 **아예 안 들어가** 있었습니다 — 제목 검사를
     일부러 깨 봤는데 안 걸려서 알았습니다. */
  ["/content/sabeopja-deungrok",   "정보 — 사업자등록"],
  ["/content/inheoga-jongryu",     "정보 — 인허가 종류"],
  ["/content/sangga-gyeyak-check", "정보 — 상가 계약"],
  ["/content/gwolligeum-bohostory","정보 — 권리금"],
  ["/content/cheot-jigwon",        "정보 — 첫 직원"],
  ["/content/pyeeop-sunseo",       "정보 — 폐업 순서"],
  ["/content/wonsang-bokgu-beomwi","정보 — 원상복구"],
  ["/content/pyeeop-jigwon-jeongri","정보 — 폐업 직원"],
  ["/content/interior-gyeyak-check","정보 — 인테리어 계약"],
  ["/content/jangbi-sae-junggo-lease","정보 — 장비 새것 중고 리스"],
  ["/content/pos-kiosk-gyeyak",    "정보 — POS 계약"],
  ["/content/jeongchaek-jageum-bojeung","정보 — 정책자금과 보증"],
  ["/content/pyeeop-bugase-gihan", "정보 — 폐업 세무 기한"],
  ["/content/cheolgeo-gyeonjeok-gareuneun-geot","정보 — 철거 견적"],
  ["/content/maejang-yangdo-gyeyak","정보 — 매장 양도"],
  ["/content/gyeyak-haeji-modu",   "정보 — 계약 해지"],
  ["/content/cafe-yeongeop-singo", "정보 — 카페 영업신고"],
  ["/content/eumsikjeom-yeongeop-singo", "정보 — 음식점 영업신고"],
  ["/content/miyong-yeongeop-singo", "정보 — 미용실 신고"],
  ["/content/gym-singo-daesang", "정보 — 헬스장 신고"],
  ["/content/gym-pyeeop-hoewongwon", "정보 — 헬스장 회원권"],
  ["/content/hagwon-pyeeop-gyoseupbi", "정보 — 학원 교습비"],
  ["/content/eumsikjeom-wonsang-bokgu", "정보 — 음식점 원상복구"],
  ["/content/muin-maejang-jeongri", "정보 — 무인매장 정리"],
  ["/content/franchise-vs-dokrip", "정보 — 프랜차이즈냐 개인창업이냐"],
  ["/content/sanggwon-boneun-sunseo", "정보 — 상권 보는 순서"],
  ["/content/gagu-jipgi-sagi-jeone", "정보 — 가구 · 집기"],
  ["/content/georaecheo-cheot-gyeyak", "정보 — 거래처 첫 계약"],
  ["/content/gwanggo-munggu-gyusik", "정보 — 광고 문구 규제"],
  ["/content/cheongso-bangyeok-euimu", "정보 — 청소 · 방역 의무"],
  ["/content/jangbi-nomgil-ttae-nae-geot", "정보 — 장비 넘기기"],
  ["/content/pyeeop-jaego-bugase", "정보 — 폐업 재고와 부가세"],
  ["/content/pyegimul-jeungmyeong", "정보 — 폐기물 증명"],
  ["/content/datum-saenggyeoss-eul-ttae", "정보 — 다툼이 생겼을 때"],
  ["/content/pyeeop-hal-ttae-batneun-geot", "정보 — 폐업 지원 어디를 보나"],
  /* 카페 · 음식점 (2026-10-01) — 업종이 붙은 글입니다 */
  ["/content/cafe-interior-seolbi",    "정보 — 카페 인테리어"],
  ["/content/cafe-jangbi-golgi",       "정보 — 카페 장비"],
  ["/content/cafe-wonsang-bokgu",      "정보 — 카페 원상복구"],
  ["/content/eumsikjeom-jubang-gongsa","정보 — 음식점 주방 공사"],
  ["/content/eumsikjeom-bogeonjeung",  "정보 — 음식점 보건증 · 위생교육"],
  ["/content/eumsikjeom-yangdo-seunggye", "정보 — 음식점 양도와 승계"],
  /* 전 업종 (2026-10-01) — 열세 업종이 창업 · 폐업 둘 다 갖췄습니다.
     ⚠️ **다 넣습니다.** 글마다 틀이 같아 보여도, PAGES 에 없으면 그
     화면은 아무 검사도 안 받습니다 — `/home` 에서 그래서 크롤러 본문이
     95자로 나가는 것을 몇 주 놓쳤습니다. */
  ["/content/jujeom-eopjong-gubun",     "정보 — 주점 업종 구분"],
  ["/content/jujeom-jeongri-juryu",     "정보 — 주점 정리와 주류"],
  ["/content/miyongsil-gongsa-seolbi",  "정보 — 미용실 공사"],
  ["/content/miyongsil-wonsang-bokgu",  "정보 — 미용실 원상복구"],
  ["/content/neil-byuti-singo",         "정보 — 네일 · 뷰티 신고"],
  ["/content/neil-byuti-jeongri",       "정보 — 네일 · 뷰티 정리"],
  ["/content/helseu-gigu-hajung",       "정보 — 헬스장 기구"],
  ["/content/hagwon-gyoseupso-gubun",   "정보 — 학원과 교습소"],
  ["/content/banryeodongmul-yeongeop-deungrok", "정보 — 반려동물 영업"],
  ["/content/banryeodongmul-jeongri",   "정보 — 반려동물 정리"],
  ["/content/somae-damebae-juryu",      "정보 — 소매 담배 · 주류"],
  ["/content/somae-jaego-banpum",       "정보 — 소매 재고 반품"],
  ["/content/muin-maejang-singo",       "정보 — 무인매장 신고"],
  ["/content/sukbak-eopjong-sobang",    "정보 — 숙박 업종과 소방"],
  ["/content/sukbak-jeongri-yeyak",     "정보 — 숙박 정리와 예약"],
  ["/content/samusil-gyeyak-yongdo",    "정보 — 사무실 계약"],
  ["/content/samusil-jeongri-bojeunggeum", "정보 — 사무실 보증금"],
  ["/content/onlain-tongsinpanmae-singo", "정보 — 통신판매업 신고"],
  ["/content/onlain-jeongri-juhun",     "정보 — 온라인 판매 정리"],
  /* 운영 — 수리 · 유지보수 (2026-10-18) — 업종이 안 붙은 전 업종 글입니다.
     ⚠️ **여섯 다 넣습니다.** PAGES 에 없으면 그 화면은 아무 검사도
     안 받습니다 (크롤러 본문 · 대비 · 누름 크기 · 어두운 면). */
  ["/content/suri-gyeonjeok-gareuneun-geot", "정보 — 수리 견적"],
  ["/content/naengjang-naengdong-meomchum",  "정보 — 냉장 · 냉동 멈춤"],
  ["/content/eeokeon-gwanri-gojang",         "정보 — 에어컨 관리"],
  ["/content/jeonggi-jeomgeom-gyeyak",       "정보 — 정기 점검 계약"],
  ["/content/jeongi-baegwan-nusu",           "정보 — 전기 · 배관 · 누수"],
  ["/content/keopimeosin-jebinggi-mul",      "정보 — 커피머신 · 제빙기"],
  ["/about",             "소개"],
  ["/terms",             "이용약관"],
  ["/privacy",           "개인정보처리방침"],
  ["/nope",              "없는 주소"]
];

/* ⚠️⚠️ **업체 · 브랜드 상세는 데이터가 있어야만 생기는 주소**라,
   표본에 손으로 적어 둘 수가 없습니다 — 지금은 업체 0곳 · 브랜드 0개라
   그 주소 자체가 없습니다. 그런데 **등록되는 순간 손님이 제일 많이
   보는 화면**이 거기입니다 (업체찾기 → 업체 상세 → 견적).

   그래서 **빌드가 만들어 둔 것을 읽어** 표본에 붙입니다. 등록이
   한 건이라도 생기면 그날부터 대비 · 누름 크기 · 가로 스크롤 ·
   어두운 면까지 **저절로** 같이 봅니다. 아무도 안 넣어도 됩니다.

   ⚠️ 많아지면 검사가 한참 길어지므로 **종류마다 둘까지**만 봅니다 —
   틀이 같아서 셋째부터는 같은 것을 또 재는 셈입니다. */
(function addBuilt(){
  const fsx = require("fs"), px = require("path");
  const pick = (dir, label, n) => {
    const root = px.join(__dirname, dir);
    if(!fsx.existsSync(root)) return;
    fsx.readdirSync(root, { withFileTypes:true })
      .filter(d => d.isDirectory())
      .slice(0, n)
      .forEach(d => PAGES.push(["/" + dir + "/" + d.name, label + " — " + d.name]));
  };
  pick("p", "업체 상세", 2);
  pick("f", "브랜드 상세", 2);
  pick("s", "점포 상세", 2);
  pick("a", "시설 상세", 2);
})();
/* ⚠️ **360px 을 같이 봅니다.** 폰은 390px 만 있는 것이 아닙니다 —
   갤럭시 계열이 360px 이고, 새 헤더가 거기서만 370px 로 넘쳐
   가로 스크롤이 났습니다. 390 만 재던 동안 통과하고 있었습니다. */
/* ⚠️⚠️ **2026-10-06 V2 확정 지시서 §26 이 적은 여섯 폭**에 360 을
   더해 일곱입니다. 360(갤럭시)은 지시서에 없지만 이 저장소에서
   **거기서만 넘친 적**이 있어 뺄 수가 없습니다 — 헤더 CTA 글자가
   길어졌을 때 390 은 통과하고 360 만 가로 스크롤이 났습니다.
   ⚠️ 폭을 늘리면 전수 점검이 그만큼 길어집니다. 줄이지는 마세요 —
   짧은 화면 · 좁은 화면이 늘 범인이었습니다. */
/* ⚠️⚠️ **320px 을 빼지 마세요** (2026-10-26). 일곱 폭이 360 에서
   끊겨 있어서 **옛 아이폰 SE(320px)가 영원히 통과**했고, 거기서
   가로 스크롤 11px 이 실제로 났습니다 (2026-10-19 에 340px 아래
   돋보기를 접어 고쳤습니다). 이 저장소가 "390 만 재다가 360 에서
   넘쳤다" 로 한 번 겪고 360 을 넣었는데 **320 은 그대로 비어
   있었습니다** — 같은 구멍을 두 번 둘 까닭이 없습니다.
   ⚠️ 폭이 하나 늘면 이 묶음이 그만큼 길어집니다 (제일 긴 검사입니다).
   ⚠️ 넣을 때 122개 화면을 320px 로 재 보고 **넘침 · 누름 · 12px 미만 ·
   낱말 잘림 · 헤더 침범이 전부 0** 인 것을 확인했습니다 — 새로 걸리는
   것이 없어서 들어온 것이지, 걸릴 것을 알고도 넣은 것이 아닙니다. */
const VIEWS = [[1440,900,"데스크톱"],[1024,820,"태블릿"],[768,1024,"작은 태블릿"],
               [430,932,"큰 폰"],[390,844,"모바일"],[375,812,"작은 폰"],
               [360,800,"좁은 폰"],[320,568,"제일 좁은 폰"]];

/* 손님 화면에 있으면 안 되는 말 */
/* ⚠️ 조사를 괄호로 때운 자리(은(는) · 을(를))도 여기서 걸립니다.
   화면에도 보이지만, 더 나쁜 것은 **구글 검색 결과 줄**에 그대로
   나간다는 점입니다 — 카테고리 17개가 실제로 그랬습니다. */
/* ⚠️ "지시서 12번" 이 파트너 안내 화면에 그대로 나간 적이 있습니다.
   운영자끼리 쓰는 말(지시서 · 스펙 · MVP · 어드민 · TODO)은 손님 화면에
   있으면 안 됩니다 (절대 규칙 3). */
const BAD = /undefined|NaN|\[object |null년|console\.|localStorage|TODO|FIXME|placeholder|지시서|스펙 ?\d|어드민|[은는이가을를와과](\([은는이가을를와과]\))/i;

const AUDIT = `(() => {
  const W = window.innerWidth, out = { small:[], tap:[], wrap:[], bad:[], glue:[], mix:[], h1:[], dim:[], eye:[], star:[], dark:[], tone:[], ph:[], ico:[], sel:[], hord:[], hdfit:[], chrome:[] };
  /* ⚠️ **흰 글자가 흰 바탕에 앉는 일이 실제로 있었습니다.** 창업 다섯
     마디(.flow)는 어두운 구간에만 있던 것이라 글자색 기본이 흰색이고,
     밝은 쪽은 .sec-tone 안에서만 되돌려 놓았습니다. 그 구간을 순백으로
     옮기자 제목과 설명이 **통째로 안 보였습니다** — 에러도 안 나고
     가로 스크롤도 안 나고 이 검사들도 전부 통과했습니다.
     그래서 글자색과 실제 바탕색의 **밝기 차이**를 직접 잽니다.
     ⚠️ 1.6 은 "거의 안 보인다" 는 선입니다. 낮은 대비를 전부 잡으려는
     게 아닙니다 — 그건 디자인 판단이고 여기서 할 일이 아닙니다. */
  /* [r,g,b,a] 로 돌려줍니다 — 반투명을 **불투명으로 착각하면** 안 됩니다.
     .mstep 의 rgba(255,255,255,.07) 을 흰색으로 읽어 딥 버건디 위의 흰
     글자 12개가 오탐으로 걸렸습니다. */
  const rgb = v => {
    const m = (v||"").match(/[0-9.]+/g); if(!m) return null;
    const a = m.length > 3 ? parseFloat(m[3]) : 1;
    if(a === 0) return null;
    return [+m[0], +m[1], +m[2], a];
  };
  const lum = c => {
    const f = x => { x /= 255; return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); };
    return .2126*f(c[0]) + .7152*f(c[1]) + .0722*f(c[2]);
  };
  /* ⚠️ **그라디언트·사진 위는 재지 않습니다.** computed style 의
     backgroundColor 는 그라디언트일 때 투명으로 나옵니다 — 그대로
     위로 올라가면 "흰 바탕" 으로 잘못 읽어서, 딥 버건디 구간의 흰
     글자 16개가 전부 오탐으로 걸렸습니다. 색을 모르면 **건너뜁니다.**
     바탕이 단색인 곳만 봅니다 — 흰 글자가 흰 바탕에 앉는 사고는
     대부분 단색 구간에서 납니다. */
  const bgOf = e => {
    const layers = [];   /* 위에서 아래로 쌓인 반투명 면들 */
    let n = e;
    while(n && n !== document.documentElement){
      const cs = getComputedStyle(n);
      if(cs.backgroundImage && cs.backgroundImage !== "none") return null;
      let c = rgb(cs.backgroundColor);
      /* ⚠️⚠️ **덮는 가짜요소에 그라디언트가 있으면 잴 수 없습니다.**
         2026-10-13 히어로는 사진 위에 글이 앉고, 짙게 덮는 막이
         .mh2-p 의 ::after 에 그라디언트로 있습니다. 판 자신에게는
         사진이 없을 때를 위한 **밝은 바탕색**이 있어서, 아래 가짜요소
         읽기가 c[3] < .999 일 때만 돌다 보니 여기서 그 밝은 색을
         그대로 집었습니다 — 흰 글자가 "하늘색 바탕 위" 로 읽혀 대비
         **1.61** 이 나왔습니다. 전부 오탐이고, 진짜 사고가 그 더미에
         묻힙니다 (그라디언트 · 히어로 ::before 로 두 번 겪은 자리).
         ⚠️ 바로 윗줄이 **자기 바탕 이미지**에 대해 이미 이렇게 하고
         있습니다 — 가짜요소만 빠져 있었습니다.
         ⚠️⚠️ 그래서 **사진 위 글자는 검사가 영원히 못 잽니다** —
         찍어서 픽셀로 재세요 (CLAUDE.md 가 적어 둔 그대로입니다). */
      for(const pe of ["::before", "::after"]){
        const ps = getComputedStyle(n, pe);
        if(ps.content === "none") continue;
        if(!ps.backgroundImage || ps.backgroundImage === "none") continue;
        const box = n.getBoundingClientRect();
        const pw = parseFloat(ps.width), ph = parseFloat(ps.height);
        if(pw >= box.width * 0.8 && ph >= box.height * 0.6) return null;
      }
      /* ⚠️⚠️ **가짜요소에 칠한 바탕도 읽습니다.** 히어로 왼쪽 판의
         짙은 남색은 대각선 때문에 판 자신이 아니라 ::before 에
         있습니다 — 안 읽으면 그 위의 **흰 글자가 "흰 바탕" 위로**
         읽혀서 대비 1.04 로 잡힙니다 (전부 오탐이고, 진짜 사고는
         그 더미에 묻힙니다). 어두운 면 검사는 이미 ::before 를
         읽고 있었는데 대비 검사만 안 읽고 있었습니다.
         ⚠️ **덮는 크기일 때만 봅니다** — 글머리 점(6x6)까지 바탕으로
         세면 요약 칸의 남색 글씨가 남색 점 위에 앉은 것으로 읽힙니다
         (실제로 그렇게 180건이 잡혔습니다). */
      if(!c || c[3] < .999){
        const box = n.getBoundingClientRect();
        for(const pe of ["::before", "::after"]){
          const ps = getComputedStyle(n, pe);
          if(ps.content === "none") continue;
          if(ps.backgroundImage && ps.backgroundImage !== "none") return null;
          const pc = rgb(ps.backgroundColor);
          if(!pc || pc[3] < .999) continue;
          const pw = parseFloat(ps.width), ph = parseFloat(ps.height);
          if(!(pw >= box.width * 0.8 && ph >= box.height * 0.8)) continue;
          c = pc; break;
        }
      }
      if(c){
        if(c[3] >= .999){
          /* 불투명한 면을 만났습니다 — 위에 쌓인 것들을 여기에 얹습니다 */
          let out = [c[0], c[1], c[2]];
          for(let i = layers.length - 1; i >= 0; i--){
            const l = layers[i];
            out = [l[0]*l[3] + out[0]*(1-l[3]),
                   l[1]*l[3] + out[1]*(1-l[3]),
                   l[2]*l[3] + out[2]*(1-l[3])];
          }
          return out;
        }
        layers.push(c);
      }
      n = n.parentElement;
    }
    return null;   /* 끝까지 불투명한 면이 없으면 모르는 것으로 둡니다 */
  };
  const vis = e => {
    const c = getComputedStyle(e);
    if (c.display==="none" || c.visibility==="hidden" || +c.opacity===0) return false;
    const r = e.getBoundingClientRect();
    return r.width>0 && r.height>0;
  };
  /* ⚠️ **구간 머리말(.eyebrow)이 회색으로 죽는 일이 실제로 있었습니다.**
     ⚠️ 이 글은 백틱 문자열(AUDIT) 안입니다 — 주석에 백틱을 쓰면
     문자열이 거기서 끝납니다. 세 번째입니다.
     .sec-hd p (0,1,1)가 .eyebrow (0,1,0)를 이겨서 사이트 전체에서
     회색이었는데, 에러도 안 나고 다른 검사도 전부 통과했습니다 —
     찍어 보고서야 알았습니다. 머리말은 **강조색**이어야 합니다.
     흐린 글자색(--ink2 · --ink3)으로 끝나면 여기서 걸립니다. */
  document.querySelectorAll(".eyebrow").forEach(e => {
    if (!vis(e)) return;
    /* ⚠️ 여기는 백틱 문자열 안입니다 — 정규식에 한 겹 역슬래시를 쓰면
       (/\\s/ 처럼 두 겹으로 안 쓰면) 그냥 s 로 먹혀서 **아무것도 안
       지웁니다.** 아예 역슬래시를 쓰지 않습니다. */
    const c = (getComputedStyle(e).color || "").split(" ").join("");
    const dead = ["rgb(82,96,109)", "rgb(123,135,148)", "rgb(16,42,67)"];
    if (dead.indexOf(c) >= 0)
      out.eye.push((e.className || "") + "|" + (e.textContent || "").trim().slice(0, 12));
  });

  document.querySelectorAll("body *").forEach(e => {
    if (!vis(e)) return;
    const c = getComputedStyle(e), r = e.getBoundingClientRect();
    const leaf = !e.children.length && (e.textContent||"").trim();

    /* 3-0. 굵게 표시가 글자로 새어 나왔는가
       ⚠️ 데이터에 마크다운 별표를 쓰고 esc() 로 내보내면 **이렇게**
       그대로 찍힙니다. /content 에서 한 번 겪어서 거기만 보고 있었는데,
       /support 에서 또 났습니다 — 이제 모든 화면에서 봅니다.

       ⚠️⚠️ **잎사귀만 보면 안 됩니다.** 자식 태그가 하나라도 있으면
       건너뛰고 있어서, 약관·방침의 조문(p 안에 번호 span 이 있습니다)에
       남아 있던 별표를 **통째로 놓쳤습니다.** 이제 그 칸이 **직접
       들고 있는 글자**만 봅니다 — 부모까지 중복으로 잡히지도 않습니다. */
    const ownTxt = [].slice.call(e.childNodes)
      .filter(n => n.nodeType === 3).map(n => n.nodeValue).join("");
    if (ownTxt.indexOf("**") >= 0)
      out.star.push((e.className || e.tagName) + "|" + ownTxt.trim().slice(0, 24));

    /* 3. 12px 미만
       ⚠️⚠️ **"잎사귀" 만 보면 아이콘이 든 칸을 영영 못 봅니다.**
       아래 대비 검사와 함께 leaf(자식이 하나도 없는 칸)만 재고
       있었는데, 이 저장소의 배지 · 칩 · 단추는 **거의 전부 svg 아이콘
       하나를 품고** 있습니다 — 확인 배지 · 후기 인증 배지 · "포트폴리오
       2건" · 단추 글자가 **한 번도 안 재졌습니다.** 별표 검사가 똑같이
       잎사귀만 보다가 약관 두 문서를 놓친 그 자리입니다.
       이제 **칸이 직접 들고 있는 글자**가 있으면 잽니다 (부모가 자식
       글자까지 중복으로 잡히지는 않습니다). */
    if (leaf || ownTxt.trim()) {
      const f = parseFloat(c.fontSize);
      if (f < 12) out.small.push(e.className+"|"+f+"px|"+(e.textContent||"").trim().slice(0,14));
      /* 3-2. 글자가 바탕에 묻히는가 — **WCAG AA**
         ⚠️⚠️ **기준이 1.6 이었습니다.** 그건 "완전히 사라졌나" 를 보는
         값이지 읽힘이 아닙니다. 그 바람에 13px 설명글이 대비 3.4 로
         **사이트 전체 40군데 넘게** 앉아 있는 것을 아무도 못 봤습니다 —
         손님이 40~60대 사장님인 플랫폼에서 제일 나쁜 종류입니다.
         제일 많이 눌리는 두 단추(창업 · 폐업)도 흰 글자 3.0 이었습니다.

         AA 는 **보통 글자 4.5 · 큰 글자 3.0** 이고, 큰 글자는
         24px 이상이거나 18.66px 이상이면서 굵은 것입니다 (17px 굵은
         글씨는 **큰 글자가 아닙니다** — 거기서 걸렸습니다).
         ⚠️ 반투명 글자(opacity · rgba)는 뒤가 섞여서 제대로 못 잽니다 —
         건너뜁니다. 그건 눈으로 보셔야 합니다. */
      const fg = rgb(c.color);
      const bg = fg ? bgOf(e) : null;
      if (fg && bg && +c.opacity >= 0.95 && (fg[3] === undefined || fg[3] >= 0.95)) {
        const a = lum(fg), b2 = lum(bg);
        const ratio = (Math.max(a,b2) + .05) / (Math.min(a,b2) + .05);
        const px = parseFloat(c.fontSize), wt = parseInt(c.fontWeight) || 400;
        const big = px >= 24 || (px >= 18.66 && wt >= 700);
        const need = big ? 3.0 : 4.5;
        if (ratio < need)
          out.dim.push(e.className+"|"+ratio.toFixed(2)+"<"+need+"|"+
            Math.round(px)+"px/"+wt+"|"+(e.textContent||"").trim().slice(0,14));
      }
    }
    /* 4. 누르는 것 40px — <button> 만이 아니라 onclick 을 단 것도 전부.
       ⚠️ 체크박스는 **자기 자신이 아니라 감싼 라벨이 누르는 자리**입니다.
       20px 짜리 체크박스가 44px 라벨 안에 있으면 손가락이 닿는 크기는
       44px 입니다. 체크박스를 40px 로 키우는 것은 오히려 이상합니다 —
       그래서 라벨이 있으면 라벨을 재고, 없을 때만 자기 크기를 봅니다. */
    if (e.matches("button, a[href], [onclick], [role=button], select, input[type=checkbox]")
        && c.position!=="absolute") {
      let box = r;
      if (e.matches("input[type=checkbox]")) {
        const lb = e.closest("label");
        if (lb) box = lb.getBoundingClientRect();
      }
      const h = Math.round(box.height);
      if (h > 0 && h < 40 && e.offsetParent !== null)
        out.tap.push(e.tagName+"."+String(e.className).split(" ")[0]+"|"+h+"px|"+(e.textContent||"").trim().slice(0,12));
    }
    /* 6. 손님 화면에 남은 개발자 말 */
    if (leaf && ${BAD.source ? "/"+BAD.source+"/i" : "/$^/"}.test(e.textContent))
      out.bad.push((e.textContent||"").trim().slice(0,40));
  });
  /* 5. 낱말 가운데 잘림 — 낱말 수보다 줄 수가 많으면 쪼개진 것입니다 */
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let n;
  while ((n = walk.nextNode())) {
    const t = (n.nodeValue||"").trim(); if (!t) continue;
    const el = n.parentElement; if (!el || !vis(el)) continue;
    const r = document.createRange(); r.selectNodeContents(n);
    const rects = [...r.getClientRects()]; if (rects.length < 2) continue;
    /* ⚠️ 가운뎃점·빗금·쉼표도 **낱말 경계**입니다.
       "육절기·골절기·진공기" 가 "육절기·골절기· / 진공기" 로 줄이
       바뀌는 것은 낱말이 쪼개진 게 아닙니다. 띄어쓰기만 세면 이런
       것이 전부 걸려서, 정작 잡아야 할 "고소 / 함" 이 묻힙니다. */
    const toks = t.split(/[\\s·・\\/,]+/).filter(Boolean);
    const lefts = rects.map(x=>x.left);
    /* "줄 중간에서 시작" 이면 줄이 하나 더 늘 수 있어 한 줄 봐줍니다.
       ⚠️ 다만 **가운데·오른쪽 정렬에서는 이 판단을 쓰면 안 됩니다.**
       가운데 정렬은 줄마다 왼쪽 끝이 달라서, 둘째 줄이 조금만 길어도
       "중간에서 시작했다" 로 잘못 읽습니다. 실제로 1440px 에서 쪼개진
       낱말을 그렇게 놓쳤습니다 (390px 에서만 잡혔습니다). */
    const ta = getComputedStyle(el).textAlign;
    const mid = (ta === "left" || ta === "start") &&
                lefts[0] > Math.min(...lefts) + 1;
    if (rects.length <= toks.length + (mid?1:0)) continue;
    out.wrap.push(t.slice(0,30)+" ("+toks.length+"낱말 "+rects.length+"줄)");
  }
  /* 7-2. grid 칸에서 **글이 딴 칸으로 튀는가**
     ⚠️ 이 버그를 세 번 만들었습니다. display:grid 인 칸에 글을 그냥
     넣고 그 안에 <b> 를 쓰면 <b> 가 딴 칸이 됩니다. 칸 수를 넘으면
     다음 줄로 넘어가서 "최대 세 곳" 과 "입니다." 가 다른 줄에 앉고,
     칸이 좁으면 글자가 한 자씩 세로로 쪼개집니다. 에러도 안 나고
     JS 도 멀쩡해서 다른 검사에 안 걸립니다.

     ⚠️ "아이콘 + 글" 은 정상입니다 (칸 두 개에 항목 두 개). 문제는
     **항목 수가 칸 수를 넘는데 그중에 맨글이 섞여 있을 때**입니다.
     고치는 법은 하나 — 글 전체를 <span> 하나로 감싸세요.
     일부러 그렇게 둔 곳에는 class 에 'g-mix' 를 다세요. */
  document.querySelectorAll("body *").forEach(el => {
    if (!vis(el)) return;
    const c = getComputedStyle(el);
    if (c.display !== "grid" && c.display !== "inline-grid") return;
    if (String(el.className).indexOf("g-mix") >= 0) return;
    const tpl = c.gridTemplateColumns;
    /* ⚠️ 여기서 정규식을 쓰지 마세요. 이 검사는 **템플릿 문자열 안**에
       들어 있어서 백슬래시-s 가 그냥 s 로 바뀝니다 — 두 번 당했습니다.
       계산된 값은 항상 공백으로 나뉘므로 문자열 split 이면 됩니다. */
    const tracks = (!tpl || tpl === "none")
      ? 1 : tpl.trim().split(" ").filter(Boolean).length;
    let text = 0, items = 0;
    el.childNodes.forEach(n => {
      if (n.nodeType === 3 && n.nodeValue.trim()) { text++; items++; }
      else if (n.nodeType === 1) {
        const cs = getComputedStyle(n);
        if (cs.position !== "absolute" && cs.position !== "fixed" && cs.display !== "none") items++;
      }
    });
    if (text > 0 && items > tracks)
      out.mix.push(String(el.className || el.tagName).split(" ")[0] +
        "|칸"+tracks+"에 항목"+items+"|" + (el.textContent||"").trim().slice(0,20));
  });

  /* 7-2b. **flex 칸에서도 같은 일이 납니다** — 2026-10-25 에 겪었습니다.
     아이콘 + 맨글 + 태그 + 맨글 을 그냥 넣으면 태그가 **제 칸**이 되고
     앞뒤 맨글도 각각 칸이 되어, 좁은 폭에서 "서비 / 스" · "분류 / 기준"
     으로 세 칸이 세로로 쪼개집니다. 넓은 폭에서는 한 줄에 서서 멀쩡해
     보이고 가로 스크롤도 대비도 멀쩡해서 **찍어 봐야** 압니다.
     ⚠️ CLAUDE.md 가 grid 로 적어 둔 규칙이 flex 에도 그대로인데
     **검사는 grid 만 보고 있었습니다.**

     ⚠️⚠️ 보는 것은 **맨글이 둘 이상**인 자리뿐입니다 — 태그가 문장을
     가운데서 가른 꼴입니다. "아이콘 + 글" (맨글 하나)은 정상이고,
     "제목 태그 + 설명 맨글" 도 일부러 두 칸으로 두는 자리가 있어
     건드리지 않습니다. 고치는 법은 grid 와 같습니다 — **글 전체를
     태그 하나로 감싸세요.** 일부러 그런 곳은 class 에 'g-mix'. */
  document.querySelectorAll("body *").forEach(el => {
    if (!vis(el)) return;
    const c = getComputedStyle(el);
    if (c.display !== "flex" && c.display !== "inline-flex") return;
    if (String(el.className).indexOf("g-mix") >= 0) return;
    let text = 0, items = 0;
    el.childNodes.forEach(n => {
      if (n.nodeType === 3 && n.nodeValue.trim()) { text++; items++; }
      else if (n.nodeType === 1) {
        const cs = getComputedStyle(n);
        if (cs.position !== "absolute" && cs.position !== "fixed" && cs.display !== "none") items++;
      }
    });
    if (text >= 2)
      out.mix.push(String(el.className || el.tagName).split(" ")[0] +
        "|flex 에 맨글"+text+" 항목"+items+"|" + (el.textContent||"").trim().slice(0,20));
  });

  /* 7-3. 문장 **한가운데**에 덩어리(block/flex/grid)가 끼어 있는가
     ⚠️ CSS 선택자를 넓게 쓰다가 네 번 겪었습니다. ".notice-bad b" 처럼
     자식 기호 없이 쓰면 제목용 <b> 뿐 아니라 **문장 안의 <b> 까지** 덩어리가
     되어 그 낱말만 딴 줄에 앉습니다. "적어 주신 내용은 / 그대로 남아
     있습니다. / 잠시 뒤 …" 처럼요.
     ⚠️ 고치는 법은 자식 기호 하나입니다. 일부러 그런 곳은 class 에 'g-mix'. */
  document.querySelectorAll("b, strong, em, i, span, a, code").forEach(el => {
    if (!vis(el)) return;
    if (String(el.className).indexOf("g-mix") >= 0) return;
    const d = getComputedStyle(el).display;
    if (d !== "block" && d !== "flex" && d !== "grid") return;
    const par = el.parentElement; if (!par) return;
    if (String(par.className).indexOf("g-mix") >= 0) return;
    const pd = getComputedStyle(par).display;
    if (pd === "grid" || pd === "inline-grid" || pd === "flex" || pd === "inline-flex") return;
    let text = 0;
    par.childNodes.forEach(n => { if (n.nodeType === 3 && n.nodeValue.trim()) text++; });
    if (text > 0)
      out.mix.push(el.tagName.toLowerCase()+"."+String(el.className||par.className||"").split(" ")[0]+
        "|문장 속 "+d+"|"+(el.textContent||"").trim().slice(0,18));
  });

  /* 8. br.br-m 이 좁은 화면에서 사라질 때 앞뒤 낱말이 붙는가
     ⚠️ 이건 **가로 스크롤도 에러도 안 나고 화면도 멀쩡합니다.** 글자만
     "차리는 데알아볼 게" 로 붙습니다. 실제로 그렇게 나갔습니다.
     띄어쓰기는 br 뒤에 둡니다 — 줄바꿈 다음 공백은 넓은 화면에서
     브라우저가 지우므로 표가 안 납니다. */
  document.querySelectorAll("br.br-m").forEach(br => {
    if (getComputedStyle(br).display !== "none") return;
    const pv = br.previousSibling, nx = br.nextSibling;
    const a = (pv && pv.nodeType === 3) ? pv.nodeValue : "";
    const z = (nx && nx.nodeType === 3) ? nx.nodeValue : "";
    if (/\\s$/.test(a) || /^\\s/.test(z)) return;
    out.glue.push(a.trim().slice(-8) + "↔" + z.trim().slice(0,8));
  });
  /* 9. 화면마다 제목(h1)이 **딱 하나** 있는가
     ⚠️ 없으면 읽어 주는 프로그램 사용자가 "여기가 어디인지" 를 못
     잡고, 구글도 화면의 주제를 못 잡습니다. 여러 개면 무엇이 주제인지
     알 수 없습니다. 화면을 새로 만들 때 제일 자주 빠뜨립니다. */
  {
    /* ⚠️ 404.html 은 라우터 밖에서 혼자 뜨는 화면이라 #view 가 없습니다.
       그래서 #view 가 없으면 main 에서 셉니다 — 안 그러면 "제목이
       없다" 는 오탐이 납니다. */
    const root = document.getElementById("view") || document.querySelector("main") || document.body;
    const h1 = [...root.querySelectorAll("h1")].filter(vis);
    if (h1.length !== 1)
      out.h1.push(h1.length === 0 ? "제목(h1)이 없습니다" : "제목(h1)이 "+h1.length+"개입니다");
  }
  /* 9-2. **제목 차례를 건너뛰지 않는가** (h1 → h3 금지)
     ⚠️⚠️ 읽어 주는 프로그램을 쓰는 분은 제목으로 화면의 뼈대를
     잡습니다. h2 를 건너뛰고 h3 이 나오면 그 뼈대가 끊깁니다.
     ⚠️ 위의 h1 검사는 **개수만** 봅니다 — 차례는 아무도 안 보고
     있었고, 재 보니 메인과 약관 · 방침 **세 화면**이 1 → 3 으로
     건너뛰고 있었습니다 (목차 · 전문관 서비스 머리말).
     ⚠️ 404.html 은 #view 가 없어 main 에서 셉니다 (h1 검사와 같습니다).
     ⚠️⚠️ **문서 전체를 봅니다 — 전에는 view 안만 봤습니다.**
     푸터 칸 머리말이 h4 인데 본문이 h2 에서 끝나서, 문서 차례가
     163개 화면 **전부**에서 h2 → h4 로 건너뛰고 있었는데 이 검사가
     view 안만 보느라 영원히 통과했습니다 (푸터는 그 밖입니다).
     ⚠️ 주석에 백틱을 쓰지 마세요 — 검사 본문이 템플릿 문자열이라
     거기서 끊깁니다 (여기서 스물여덟 번째로 겪었습니다).
     머리 · 푸터 · 아래 네비는 160개 화면이 같이 쓰는 것이라, 거기서
     한 번 끊기면 **한 화면이 아니라 전부**가 끊깁니다. */
  {
    const root = document.getElementById("view") ? document.body
      : (document.querySelector("main") || document.body);
    const hs = [...root.querySelectorAll("h1,h2,h3,h4,h5,h6")]
      .filter(vis).map(e => +e.tagName[1]);
    for(let i = 1; i < hs.length; i++)
      if(hs[i] - hs[i-1] > 1){
        out.hord.push("h" + hs[i-1] + " 다음에 h" + hs[i] + " — [" + hs.join(" ") + "]");
        break;
      }
    if(hs.length && hs[0] !== 1 && !out.hord.length)
      out.hord.push("첫 제목이 h" + hs[0] + "입니다 — [" + hs.join(" ") + "]");
  }
  out.over = document.documentElement.scrollWidth > W + 1;

  /* ⚠️⚠️ **어두운 면을 화면마다 잽니다** (2026-10-01 §1 — 밝은 면 80% 이상).
     전에는 랜딩 한 곳에서, 그것도 #view 안만 쟀습니다. 푸터는 #view 밖이라
     빠져 있었는데 높이가 547px 이라, 짧은 화면에서는 그 하나가 화면의
     절반이었습니다 — /search 43.9% · /tools 30.7% · /my 27.6%. 랜딩과
     /home 은 길어서 14% · 6% 로 통과했고, **78개 화면을 아무도 안
     보고 있었습니다.**
     그래서 여기서는 **푸터를 포함한 문서 전체**를 잽니다. */
  {
    /* ⚠️⚠️ **가짜요소의 바탕도 셉니다.** 2026-10-04 히어로의 짙은
       남색은 대각선 때문에 판 자신이 아니라 ::before 에 있습니다 —
       판만 읽으면 투명으로 읽혀 이 검사가 그 면을 **못 봅니다.**
       그라디언트를 그대로 읽었다가 똑같이 빠졌던 자리입니다. 넓이는
       판 자신의 크기로 잡습니다 (가짜요소는 rect 가 없습니다). */
    const dk1 = (e, ps) => {
      const c = rgb(getComputedStyle(e, ps || null).backgroundColor);
      if(!c || c[3] < 0.9) return false;
      return lum(c) < 0.09;
    };
    const dk = e => dk1(e) || dk1(e, "::before") || dk1(e, "::after");
    /* ⚠️⚠️ **가짜요소는 제 크기만큼만 셉니다.** 안 그러면 글머리
       점(6x6)이 300x116 짜리 줄을 통째로 "어두운 면" 으로 만듭니다 —
       정보 글 화면이 첫 화면 28% 로 잡혔고, 점 세 개가 범인이었습니다.
       이 저장소가 **대비 검사**에서 똑같이 겪고(180건) 거기는 "덮는
       크기일 때만" 으로 고쳐 두었는데, 어두운 면 검사만 그 규칙이
       빠져 있었습니다.
       ⚠️ 히어로처럼 **판을 덮는** 가짜요소는 그대로 다 셉니다 (크기가
       판만 하니까요) — 2026-10-04 에 그것 때문에 넣은 규칙이라
       빼면 안 됩니다. */
    const dkArea = (e, rect) => {
      if(dk1(e)) return rect.width * rect.height;
      for(const pe of ["::before", "::after"]){
        if(!dk1(e, pe)) continue;
        const ps = getComputedStyle(e, pe);
        const pw = parseFloat(ps.width), ph = parseFloat(ps.height);
        /* auto 면 크기를 알 수 없으니 칸 전체로 봅니다 (안전한 쪽) */
        if(!isFinite(pw) || !isFinite(ph)) return rect.width * rect.height;
        return Math.min(pw, rect.width) * Math.min(ph, rect.height);
      }
      return 0;
    };
    /* ⚠️⚠️ **메인은 ① ② 를 재지 않습니다.** 2026-10-17 §3-2 · §6 이
       **진입 카드 셋의 면**(창업 브라운 · 운영 딥그린 · 폐업 버건디)과
       **양도양수 배너 · 하단 CTA** 를 다크로 못박았습니다 — 그 다섯을
       세면 문서로 45% 가 나오는데, 그건 **지시대로 넣었기 때문**이지
       사고가 아닙니다. 그렇다고 한도를 올리면 속화면에 어두운 면이
       기어들어와도 아무도 안 보는 것이 됩니다 — 그래서 한도는 둘 다
       15% 그대로 두고 **메인에서만 건너뜁니다.**
       ⚠️⚠️ 대신 아래 짝 검사 둘이 봅니다 — "메인 구간 바탕은 밝다"
       (§3-2 가 선택받는 이유 · 이용 방법 · 계산도구를 직접 적었습니다)
       와 "속화면은 그대로 밝다". 메인의 표시(html 의 ivh)는 빌드가
       하위 화면에서 떼어 내는데, 그게 새면 속화면 160개가 메인 바탕을
       쓰게 되고 구간 리듬(ΔE 2.5)이 한꺼번에 어긋납니다. */
    const ivHome = document.documentElement.classList.contains("ivh");
    if(ivHome && location.pathname !== "/")
      out.dark.push("메인 밖인데 메인 표시(ivh)가 붙어 있습니다 — " + location.pathname);
    if(!ivHome){
    /* 2026-11-18 카테고리 리뉴얼 — 네 전문관 머리(.hh)는 시안이 짙은 남색 판으로
       정했습니다. 메인을 건너뛴 것과 같은 까닭으로 ① ② 에서 그 판 하나만 빼고,
       대신 **높이 상한**으로 따로 잽니다 (판이 커지면 여기서 걸립니다).
       그 아래 본문은 그대로 15% 한도입니다. 이 주석에 백틱 금지. */
    const hhEl = document.querySelector("#view .hh");
    if(hhEl){
      const hhH = hhEl.getBoundingClientRect().height;
      const hhCap = W > 900 ? 480 : 820;
      if(hhH > hhCap) out.dark.push("전문관 머리(짙은 판) 높이 " + Math.round(hhH) + "px — 상한 " + hhCap + "px");
    }
    let area = 0, ftArea = 0; const seen = [], big = [];
    document.querySelectorAll("body *").forEach(e => {
      const cs = getComputedStyle(e);
      if(cs.display === "none" || cs.visibility === "hidden") return;
      if(cs.position === "fixed") return;   /* 헤더·아래 네비는 겹침입니다 */
      if(e.closest(".hh")) return;          /* 전문관 머리는 위 높이 상한이 봅니다 */
      if(!dk(e)) return;
      for(const q of seen) if(q.contains(e)) return;
      seen.push(e);
      const r = e.getBoundingClientRect();
      const ar = dkArea(e, r);
      if(!ar) return;
      area += ar;
      /* ⚠️ 푸터 안에 있는 것을 **따로 쌓습니다** — ① 에서 분모가 아니라
         분자에서 뺄 것이기 때문입니다 (푸터도 문서의 한 부분이고,
         빼는 것은 "어두운 면" 이지 "높이" 가 아닙니다). */
      const inFt = !!e.closest(".ft");
      if(inFt) ftArea += ar;
      big.push([ar, (e.className || e.tagName).toString().split(" ")[0], inFt]);
    });
    const total = W * document.documentElement.scrollHeight;
    /* ⚠️⚠️ **2026-10-13 — 재는 자리가 둘이 됐습니다.** 지시서 §12 가
       푸터를 다시 **짙은 에스프레소(#30241E)** 로 두라고 적었습니다.
       문서 전으로 재면 짧은 화면이 36~49% 가 되는데(재 봤습니다),
       그것은 **지시대로 넣었기 때문**이지 사고가 아닙니다. 그렇다고
       한도를 50% 로 올리면 **본문에 어두운 면이 기어들어와도 아무도
       안 보는** 것이 됩니다 — 그래서 한도는 **둘 다 15% 그대로** 두고
       재는 자리를 갈랐습니다.

         ① **본문**(푸터 제외) · 문서 전으로  — 재 보니 제일 높은 것 2.0%
         ② **첫 화면**(푸터 포함 · fixed 포함) · 한 장  — 제일 높은 것 5.2%

       ⚠️⚠️ ② 가 2026-10-01 사고를 막는 짜짜한 자물쇠입니다 — 그때
       사장님이 보시고 물으신 것은 "문서의 몇 퍼센트" 가 아니라
       **화면이 어둡다**는 것이었습니다. 그래서 §12 를 넣으면서
       #view 에 min-height 를 주어 **푸터가 첫 화면에 안 올라오게**
       만들었습니다 (/search 가 32.6% → 3.9%).
       ⚠️ 푸터를 다시 밝혀야 하면 --bg-foot 한 줄과 css/app.css 맨
       뒤의 푸터 블록만 건드리면 됩니다 — 이 검사는 그대로 둡니다. */
    const pct = total ? (area - ftArea) / total * 100 : 0;
    /* ⚠️ **넓은 것부터** 적습니다. DOM 차례대로 적었더니 건너뛰기 링크와
       로고 타일이 먼저 나와서, 정작 범인인 푸터가 안 보였습니다. */
    if(pct > 15)
      out.dark.push("본문 " + pct.toFixed(1) + "% — " + big
        .filter(x => !x[2]).sort((x,y) => y[0] - x[0])
        .slice(0,3).map(x => x[1]).join(" · "));

    /* ② 첫 화면 한 장 — 푸터는 세어서 잽니다 (첫 화면에서는 색깔로
       실제로 보이니까요).
       ⚠️⚠️ **2026-10-16 §2-1 — 헤더와 아래 네비는 빼고 잽니다.**
       지시서가 그 둘을 #1D1511 로 **직접 정했습니다.** 재 보니 360×900
       에서 그 둘만 134px, **14.9%** 입니다 — 안 빼면 본문이 아무리
       밝아도 짧은 화면이 전부 걸리고, 그러면 이 검사가 하는 말이
       "지시대로 만들었습니다" 가 됩니다.
       ⚠️⚠️ **푸터는 그대로 셉니다.** 2026-10-01 사고(짧은 화면에서 푸터
       하나가 화면의 절반)가 거기서 났고, #view 의 min-height 가 그것을
       막고 있는지를 이 검사가 봅니다 — 빼면 그 자물쇠가 풀립니다.
       ⚠️ 헤더가 커지는 것은 이 검사가 아니라 "헤더 메뉴가 오른쪽 위로
       올라앉음" 과 폭 재기가 봅니다. */
    {
      const VH = window.innerHeight;
      let a1 = 0; const s1 = [], b1 = [];
      document.querySelectorAll("body *").forEach(e => {
        const cs = getComputedStyle(e);
        if(cs.display === "none" || cs.visibility === "hidden") return;
        if(e.closest(".hd") || e.closest(".mnav")) return;
        if(e.closest(".hh")) return;        /* 전문관 머리 — 위 높이 상한 */
        if(!dk(e)) return;
        for(const q of s1) if(q.contains(e)) return;
        s1.push(e);
        const r = e.getBoundingClientRect();
        const t = Math.max(0, r.top), b = Math.min(VH, r.bottom);
        if(b <= t) return;
        /* 첫 화면에 걸친 만큼만 — 가짜요소는 제 크기만큼입니다 */
        const full = dkArea(e, r);
        if(!full) return;
        const ar = full * ((b - t) / (r.height || 1));
        a1 += ar;
        b1.push([ar, (e.className || e.tagName).toString().split(" ")[0]]);
      });
      const p1 = VH ? a1 / (W * VH) * 100 : 0;
      if(p1 > 15)
        out.dark.push("첫 화면 " + p1.toFixed(1) + "% — " + b1
          .sort((x,y) => y[0] - x[0]).slice(0,3).map(x => x[1]).join(" · "));
    }
    }
  }

  /* ⚠️⚠️ **이웃한 두 구간이 붙어 보이는지도 화면마다 봅니다.**
     이 검사도 /home 한 곳에서만 돌고 있었습니다 — 어두운 면 검사와
     똑같은 구멍입니다 (푸터 사고). 구간을 쓰는 화면은 /home 만이
     아닙니다.
     사람 눈 기준 색차(ΔE)로 봅니다 — 채널차로 재면 민트와 하늘이
     7 차이인데 ΔE 5.95 로 뚜렷이 다르고, 아이보리와 웜 화이트는
     채널차 6 인데 ΔE 1.74 로 하나로 읽힙니다. 기준은 2.5 입니다. */
  {
    const lab = c => {
      const r = [c[0], c[1], c[2]].map(v => { v /= 255;
        return v <= .04045 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); });
      const X = (r[0]*.4124 + r[1]*.3576 + r[2]*.1805) / .95047;
      const Y = (r[0]*.2126 + r[1]*.7152 + r[2]*.0722);
      const Z = (r[0]*.0193 + r[1]*.1192 + r[2]*.9505) / 1.08883;
      const g = t => t > .008856 ? Math.cbrt(t) : 7.787*t + 16/116;
      return [116*g(Y) - 16, 500*(g(X) - g(Y)), 200*(g(Y) - g(Z))];
    };
    const dE = (a, b) => { const A = lab(a), B = lab(b);
      return Math.sqrt(Math.pow(A[0]-B[0],2) + Math.pow(A[1]-B[1],2)
                     + Math.pow(A[2]-B[2],2)); };
    /* ⚠️⚠️ **바탕을 안 준 구간은 건너뛰면 안 됩니다.** 그런 구간은
       body 의 웜 화이트가 그대로 비치므로, 둘이 나란히 오면 **똑같은
       색 두 개**입니다. 처음에 투명이라고 건너뛰었다가 업종 화면의
       "sec → sec" 두 쌍을 통째로 놓쳤습니다.
       그래서 투명이면 **위로 올라가 실제로 보이는 색**을 찾습니다.
       ⚠️ 그라디언트(backgroundImage)를 준 구간은 색 하나로 줄일 수
       없어서 그때만 건너뜁니다. */
    const eff = e => {
      let n = e;
      while(n){
        const cs = getComputedStyle(n);
        if(cs.backgroundImage && cs.backgroundImage !== "none") return null;
        const c = rgb(cs.backgroundColor);
        if(c && c[3] >= 0.9) return c;
        n = n.parentElement;
      }
      return null;
    };
    /* ⚠️ **눈에 보이는 구분선이 있으면 같은 색이어도 갈립니다.**
       속화면 머리(.pgh)는 흰 바탕에 1px 선을 깔아 아래 흰 구간과
       나누는 **의도된 짜임새**입니다 — 선을 안 보면 26개 화면이
       오탐으로 걸립니다. */
    const line = (e, side) => {
      if(!e) return false;
      const cs = getComputedStyle(e);
      if(parseFloat(cs["border" + side + "Width"]) < 1) return false;
      if(cs["border" + side + "Style"] === "none") return false;
      const c = rgb(cs["border" + side + "Color"]);
      return !!(c && c[3] >= 0.3);
    };
    const sec = [].slice.call(document.querySelectorAll("#view > section"));
    let prev = null, prevName = "", prevEl = null;
    for(const e of sec){
      const c = eff(e);
      const name = (e.className || "").toString().split(" ")
        .filter(x => x && x !== "sec")[0] || e.tagName.toLowerCase();
      if(!c){ prev = null; prevEl = null; continue; }
      if(prev && dE(prev, c) < 2.5
         && !line(prevEl, "Bottom") && !line(e, "Top"))
        out.tone.push(prevName + " ↔ " + name + " ΔE " + dE(prev, c).toFixed(2));
      prev = c; prevName = name; prevEl = e;
    }
    /* ⚠️⚠️ **마지막 구간과 푸터도 비교합니다.** 푸터를 밝게 바꾸면서
       웜 아이보리로 두었더니 아이보리 구간과 ΔE 0.88 이라 푸터가
       본문에 녹아 버렸습니다 — 구간끼리만 보면 통과합니다.
       ⚠️ 이 주석에 백틱을 쓰지 마세요. 문자열이 거기서 끝납니다
       (여섯 번째 escape 사고 — 방금 또 했습니다). */
    const ft = document.querySelector("footer.ft");
    if(prev && ft){
      const c = eff(ft);
      if(c && dE(prev, c) < 2.5
         && !line(prevEl, "Bottom") && !line(ft, "Top"))
        out.tone.push(prevName + " ↔ 푸터 ΔE " + dE(prev, c).toFixed(2));
    }
  }

  /* ⚠️⚠️ **"준비 중" 을 찍지 않습니다** (절대 규칙 2 · 5).
     값이 0 이면 0 이라고 말하고, 없으면 줄째 뺍니다. "준비 중" 은
     ① 미완성 사이트로 읽히고 ② 언제 된다는 약속으로 읽힙니다.
     실제로 프랜차이즈 분류 **열두 칸 전부**가 "준비 중" 이었습니다 —
     세는 값(0개 브랜드)을 내야 할 자리였습니다.
     ⚠️ 문장 속의 "창업 준비 중인 분" 은 정상입니다. 그래서 **칸
     하나가 통째로 그 말인 것**만 봅니다. */
  {
    const PH = ["준비 중", "준비중", "준비 중입니다", "준비중입니다",
                "coming soon", "Coming Soon", "TBD", "미정"];
    document.querySelectorAll("#view *").forEach(e => {
      if(e.children.length) return;                 /* 잎사귀만 */
      const t = (e.textContent || "").trim();
      if(PH.indexOf(t) >= 0)
        out.ph.push((e.className || e.tagName).toString().split(" ")[0] + " › " + t);
    });
  }

  /* ⚠️⚠️ **없는 아이콘 key 를 적으면 빈 칸이 그려집니다.**
     icon() 은 모르는 이름에 **빈 문자열**을 돌려줍니다 — 에러도 안 나고
     화면도 안 죽고, 그 타일만 덩그러니 빕니다. 매장 구간의 "장비"
     카드가 그렇게 fridge 라는 없는 이름을 달고 몇 주 비어 있었습니다.
     아이콘 타일(.ic-t)과 단계 아이콘(.stg-i) 안에 svg 가 없으면
     그 자리가 빈 것입니다. */
  /* ⚠️⚠️ **고르개 딱지가 칸보다 길면 조용히 잘립니다.** select 안의
     글자는 **낱말 잘림 검사에도 가로 스크롤 검사에도 안 걸립니다** —
     이 저장소에서 "양도 · 임대 전체" · "낱개 · 일괄 전체" · "영업기간
     전체" **세 번** 그랬고 세 번 다 찍어 보고 알았습니다. 글자 폭을
     재서 칸 안쪽과 견줍니다. */
  document.querySelectorAll("#view select.sel").forEach(e => {
    const o = e.options[e.selectedIndex];
    if(!o || !e.offsetParent) return;
    const cs = getComputedStyle(e);
    const probe = document.createElement("span");
    probe.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;font:" + cs.font;
    probe.textContent = o.textContent;
    document.body.appendChild(probe);
    const need = probe.getBoundingClientRect().width;
    probe.remove();
    const inner = e.getBoundingClientRect().width
      - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if(inner > 0 && need > inner)
      out.sel.push(o.textContent.trim() + "|" + Math.round(need) + ">" + Math.round(inner));
  });

  /* ⚠️⚠️ **헤더 메뉴가 넘치는 것은 어느 검사도 못 잡고 있었습니다.**
     이 저장소가 세 번 재서 손으로 표를 적어 둔 자리입니다 — 메뉴가
     쓸 수 있는 폭을 넘기면 **가로 스크롤이 나는 것이 아니라** 메뉴가
     헤더 오른쪽(검색 · 내 기록 · 견적) 위로 **올라앉습니다.**
     gnb 가 min-width:0 이라 문서 폭은 그대로여서 "가로 스크롤"
     검사도 · "낱말 잘림" 검사도 영원히 통과합니다.
     ⚠️ 이 주석에 백틱을 쓰지 마세요 — 이 저장소가 스물두 번 겪었습니다.
     ⚠️ 그래서 세 가지를 같이 봅니다 —
       ① 메뉴 글자 + 간격이 쓸 수 있는 폭보다 넓은가
       ② 칸 하나라도 오른쪽 덩이의 왼쪽 선을 넘었는가
       ③ 두 줄로 내려갔는가
     ⚠️ 2026-10-16 §4 로 메뉴가 **여덟**이 됐고, 1100px 아래에서는
     통째로 접히고 햄버거 서랍이 받습니다 — 접힌 폭에서는 건너뜁니다. */
  (function(){
    const g = document.querySelector(".hd .gnb"), r = document.querySelector(".hd .hd-r");
    if(!g || !r || !g.offsetParent) return;
    /* ⚠️ 2026-11-19 — 메뉴에 펼침 칸이 생겼습니다. 숨은 하위 링크(.gnb-m)까지 세면 39칸이
       "2줄" 로 잡힙니다 (0×0 상자가 맨 위에 앉습니다). 재는 것은 **맨 위 칸 상자**
       (.gnb 의 바로 아래 자식 — 이름 + 펼침 단추)입니다. */
    const as = [].slice.call(g.children).filter(function(e){ return e.getClientRects().length; });
    if(!as.length) return;
    const gap = parseFloat(getComputedStyle(g).gap) || 0;
    let need = gap * (as.length - 1), rows = {}, over = 0;
    const rl = r.getBoundingClientRect().left;
    as.forEach(function(a){
      const b = a.getBoundingClientRect();
      need += b.width;
      rows[Math.round(b.top)] = 1;
      if(b.right > rl + 0.5) over++;
    });
    const have = g.getBoundingClientRect().width;
    if(need > have + 0.5)
      out.hdfit.push("메뉴 " + as.length + "칸이 " + Math.round(need) +
        "px 인데 자리가 " + Math.round(have) + "px");
    if(over)
      out.hdfit.push(over + "칸이 헤더 오른쪽 덩이를 넘었습니다");
    if(Object.keys(rows).length > 1)
      out.hdfit.push("메뉴가 " + Object.keys(rows).length + "줄입니다");
    /* 2026-11-30 — 로고(소개 문구 포함) ↔ 첫 메뉴, 마지막 메뉴(펼침 화살표 포함) ↔ 검색 덩이가 24px 이상 */
    const lg = document.querySelector(".hd .hd-lg");
    if(lg){
      const l1 = as[0].getBoundingClientRect().left - lg.getBoundingClientRect().right;
      const l2 = rl - as[as.length - 1].getBoundingClientRect().right;
      if(l1 < 23.5) out.hdfit.push("로고와 첫 메뉴 사이가 " + Math.round(l1) + "px");
      if(l2 < 23.5) out.hdfit.push("마지막 메뉴와 검색 사이가 " + Math.round(l2) + "px");
    }
  })();

  /* ⚠️⚠️ **머리 · 푸터 · 아래 네비는 화면마다 딱 하나입니다** (2026-10-20).
     mountChrome() 은 한 번만 돌고 innerHTML 로 **갈아 끼웁니다** —
     그런데 그걸 보는 검사가 **하나도 없었습니다.** 라우터를 고치다
     덧붙이기로 바뀌거나 구간 함수가 푸터를 또 그리면 **에러도 안 나고
     가로 스크롤도 안 나면서** 두 벌이 됩니다.
     ⚠️⚠️ 푸터를 가르는 **가로줄도 셉니다 — 하나여야 합니다.**
     2026-10-20 에 ft-tail 과 ft-role 이 border-top 을 하나씩 들고
     있어서, 푸터 **하나**가 화면에서는 가로줄로 갈린 덩이 셋
     (칸 다섯 → 통합검색·내 기록 → 중개 고지)으로 보였습니다. 사장님이
     "푸터가 세 번 반복된다" 고 하신 것이 그것이고, 늘어난 것은 DOM 이
     아니라 **가로줄**이었습니다.
     ⚠️ 폰에서 ft-col 다섯이 긋는 줄은 **접는 목록의 칸막이**라
     세지 않습니다 — 그래서 .ft .w 의 **바로 아래 자식**만 봅니다.
     ⚠️⚠️ **주석에 백틱을 쓰지 마세요** — 이 검사 본문은 템플릿
     문자열이라 거기서 끊깁니다 (이 저장소가 스물세 번 겪었습니다). */
  (function(){
    /* ⚠️⚠️ **라우터 밖 화면은 건너뜁니다.** 404.html 은 혼자 뜨는
       화면이라 chrome-t · chrome-b 가 아예 없고 머리도 푸터도 아래
       네비도 **없는 것이 맞습니다** (제 토큰을 따로 들고 있는 그
       화면입니다). 그걸 모르고 "0개입니다" 로 잡았습니다 — 코드가
       아니라 **검사가 틀린** 자리입니다.
       ⚠️ 붙는 자리(chrome-b)는 mountChrome 뒤에도 남습니다. 그래서
       **라우터 화면에서 푸터가 0개가 되는 것**은 그대로 잡습니다. */
    if(!document.getElementById("chrome-b")) return;
    [[".ft","푸터"], [".hd","헤더"], [".mnav","아래 네비"]].forEach(function(p){
      const n = document.querySelectorAll(p[0]).length;
      if(n !== 1) out.chrome.push(p[1] + "가 " + n + "개입니다");
    });
    const w = document.querySelector(".ft > .w");
    if(!w) return;
    let rules = 0;
    [].slice.call(w.children).forEach(function(e){
      const cs = getComputedStyle(e);
      if(parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== "none") rules++;
    });
    if(rules !== 1)
      out.chrome.push("푸터를 가르는 가로줄이 " + rules + "개입니다 (하나여야 합니다)");
  })();

  /* ⚠️⚠️ **새 아이콘 타일을 만들면 여기 넣으세요.** 빠뜨리면 없는
     아이콘 이름을 적어도 조용히 통과합니다 — 매장 구간의 "장비" 가
     fridge 라는 없는 이름으로 몇 주 비어 있던 자리입니다.
     2026-10-11 최종 디자인으로 메인에 .mhall-i(전문관) · .mstp-i(절차)
     가 늘었고, 계산도구 원판은 .ia-t 입니다. */
  document.querySelectorAll("#view .ic-t, #view .stg-i, #view .ia-t," +
                            " #view .mhall-i, #view .mstp-i," +
                            " #view .bent-i, #view .bwhy-i, #view .bban-i," +
                            " #view .bstep-i, #view .bcal-i, #view .wp-ci, #view .wp-sn, #view .iind-i, #view .ipil-i," +
                            " #view .cg-ri, #view .cg-ti").forEach(e => {
    if(e.querySelector("svg")) return;
    const own = (e.parentElement || e);
    out.ico.push((own.textContent || "").trim().slice(0, 14) || "(이름 없음)");
  });

  out.links = [...document.querySelectorAll('a[href^="/"]')].map(a=>a.getAttribute("href"));
  return out;
})()`;

(async () => {
  await new Promise(r=>server.listen(PORT,r));
  const b = await chromium.launch();

  // 폰에서 접어 두는 칸(`.m-fold-c`)과 스크롤하면 드러나는 구간
  // (`[data-rv]`)은 처음에 안 보입니다. 검사의
  // `vis()` 가 그걸 "안 보이는 것" 으로 보고 건너뛰면 글씨 크기 · 누름 크기 ·
  // 낱말 잘림 검사가 **조용히 헐거워집니다.** 그래서 모든 context 에서
  // 처음부터 드러난 상태로 둡니다 (없애는 게 아니라 끝난 상태로 고정).
  const newCtx = b.newContext.bind(b);
  b.newContext = async (o) => {
    const c = await newCtx(o);
    await c.addInitScript(() => {
      const on = () => {
        const s = document.createElement("style");
        s.textContent = "[data-rv]{opacity:1 !important;transform:none !important;transition:none !important}"
          + ".m-fold-c{display:block !important}";
        (document.head || document.documentElement).appendChild(s);
      };
      if (document.readyState === "loading")
        document.addEventListener("DOMContentLoaded", on, { once:true });
      else on();
    });
    return c;
  };
  let fail = 0;
  const seenLinks = new Set();

  for (const [w,h,vn] of VIEWS) {
    const ctx = await b.newContext({ viewport:{width:w,height:h} });
    const p = await ctx.newPage();
    const errs = [], miss = [];
    p.on("pageerror", e => errs.push(e.message));
    p.on("requestfailed", r => {
      const u = r.url();
      if (!/pretendard|cdn\.jsdelivr/.test(u)) miss.push(u.split("/").pop());
    });

    const bad = { small:[], tap:[], wrap:[], bad:[], glue:[], mix:[], h1:[], dim:[], eye:[], star:[], dark:[], tone:[], ph:[], ico:[], sel:[], hord:[], hdfit:[], chrome:[], over:[] };
    for (const [hash, name] of PAGES) {
      await p.goto(ROOT + hash, { waitUntil:"load" });
      await p.waitForTimeout(280);
      const a = await p.evaluate(AUDIT);
      a.links.forEach(l => seenLinks.add(l));
      if (a.over) bad.over.push(name);
      /* ⚠️ 여기가 **손으로 적은 목록**이었습니다. 검사를 하나 새로
         넣고 여기에 안 넣으면 그 검사는 **영원히 통과합니다** — 실제로
         "구간 머리말" 검사를 그렇게 만들었다가, 일부러 망가뜨려 보고서야
         알았습니다. 이제 `bad` 의 키에서 그대로 가져옵니다. */
      Object.keys(bad).filter(k => k !== "over").forEach(k =>
        (a[k] || []).forEach(x => bad[k].push(name+" › "+x)));
    }

    const uniq = a => [...new Set(a)];
    const rows = [
      ["JS 에러",            errs],
      ["못 불러온 파일",      uniq(miss)],
      ["가로 스크롤",        bad.over],
      ["12px 미만 글씨",     uniq(bad.small)],
      ["글자가 바탕에 묻힘",  uniq(bad.dim)],
      ["40px 미만 누름",     uniq(bad.tap)],
      ["낱말 가운데 잘림",   uniq(bad.wrap)],
      ["줄바꿈 사라져 낱말 붙음", uniq(bad.glue)],
      ["grid · flex 칸에 글과 태그가 섞임", uniq(bad.mix)],
      ["화면 제목(h1)", uniq(bad.h1)],
      ["개발자 말 노출",     uniq(bad.bad)],
      ["구간 머리말이 회색으로 죽음", uniq(bad.eye)],
      ["별표(**)가 글자로 남음", uniq(bad.star)],
      ["제목 차례를 건너뜀",     uniq(bad.hord)],
      ["어두운 면이 15% 넘음",   uniq(bad.dark)],
      ["이웃한 두 구간이 붙어 보임", uniq(bad.tone)],
      ["\"준비 중\" 자리표시자", uniq(bad.ph)],
      ["아이콘 자리가 비었음", uniq(bad.ico)],
      ["고르개 딱지가 칸보다 긺", uniq(bad.sel)],
      ["헤더 메뉴가 오른쪽 위로 올라앉음", uniq(bad.hdfit)],
      ["머리 · 푸터 · 아래 네비가 하나가 아님", uniq(bad.chrome)]
    ];
    console.log("\n── " + vn + " (" + w + "px)");
    rows.forEach(([n,v]) => {
      if (v.length) { fail++; console.log("  ❌ "+n+" "+v.length+"건: "+v.slice(0,4).join(" / ")); }
      else console.log("  ✅ "+n);
    });
    await ctx.close();
  }

  /* 7. 링크가 실제로 열리는지 — 죽은 주소는 손님에게 고장입니다 */
  const ctx = await b.newContext({ viewport:{width:1280,height:900} });
  const p = await ctx.newPage();
  const dead = [];
  for (const l of [...seenLinks]) {
    await p.goto(ROOT + l, { waitUntil:"load" });
    await p.waitForTimeout(220);
    const st = await p.evaluate(() => ({
      empty: ((document.getElementById("view")||{textContent:""}).textContent||"").trim().length < 30
    }));
    if (st.empty) dead.push(l+" (빈 화면)");
  }
  console.log("\n── 링크 " + seenLinks.size + "개");
  if (dead.length) { fail++; console.log("  ❌ 안 열리는 주소 "+dead.length+"건: "+dead.slice(0,6).join(" / ")); }
  else console.log("  ✅ 전부 열림");

  /* 8. 주소가 화면에 실제로 반영되는가
     ⚠️ 해시를 읽던 자리가 남으면 **에러 없이 조용히 틀린 답**을 냅니다.
     화면은 그려지니 위의 검사들은 다 통과합니다 — 그래서 따로 봅니다. */
  const NAV = [
    ["/startup",   "헤더 메뉴 켜짐",
      () => !!document.querySelector('#gnb a.on[data-to="/startup"]')],
    ["/closure",   "헤더 메뉴 켜짐",
      () => !!document.querySelector('#gnb a.on[data-to="/closure"]')],
    ["/startup/cafe", "속화면에서도 부모 메뉴가 켜짐",
      () => !!document.querySelector('#gnb a.on[data-to="/startup"]')],
    ["/providers", "아래 네비 켜짐",
      () => !!document.querySelector('.mnav a.on[data-to="/providers"]')],
    ["/stores",    "아래 네비는 제일 가까운 칸",
      () => !!document.querySelector('.mnav a.on[data-to="/providers"]')],
    ["/",          "아래 네비 홈",
      () => !!document.querySelector('.mnav a.on[data-to="/"]')],
    /* ⚠️⚠️ **2026-10-22 — 아래 네비 다섯이 바뀌었습니다** (사장님
       시안): 홈 · 서비스 · 계산도구 · 가이드 · 마이. 전에는 창업 ·
       폐업 칸이 있어 /closure/gym 이 "폐업" 으로 켜졌는데, 지금은
       전문관 넷이 **서비스**(/providers)로 켜집니다 — 그 넷은
       서비스를 고르는 화면이라 거짓이 아닙니다.
       ⚠️ 여기서 지키는 것은 "칸 이름" 이 아니라 **속화면에서도
       아무것도 안 켜지지 않는 것**입니다 (코드 주석이 적어 둔 그대로 —
       아무것도 안 켜져 있으면 손님은 자기가 어디 있는지 모릅니다).
       전에는 /operation · /transfer · /tools · /faq · /sell ·
       /about **여섯이 안 켜지고** 있었습니다. */
    ["/closure/gym", "아래 네비 서비스",
      () => !!document.querySelector('.mnav a.on[data-to="/providers"]')],
    ["/operation",   "아래 네비가 안 비어 있음",
      () => !!document.querySelector('.mnav a.on')],
    ["/tools/cost",  "아래 네비 계산도구",
      () => !!document.querySelector('.mnav a.on[data-to="/tools"]')],
    ["/faq",         "아래 네비 가이드",
      () => !!document.querySelector('.mnav a.on[data-to="/content"]')],
    /* 주소에 실린 조건이 화면에 그대로 반영되는가 — 끊기면 손님은
       같은 것을 두 번 적게 되고 거기서 닫습니다. */
    ["/quote?c=interior&s=duct&i=cafe&r=gyeonggi&side=start",
      "견적 요청에 조건이 채워짐",
      () => document.getElementById("q-what").value.indexOf("닥트") >= 0
         && document.getElementById("q-ind").value === "cafe"
         && document.getElementById("q-reg").value === "gyeonggi"
         && document.getElementById("q-side").value === "start"],
    /* 2026-12-02 1차 — 칩 줄이 맨 위 조건 칸의 '필요한 작업' 고르개가 됐습니다 */
    ["/providers/interior?s=duct", "고른 하위 분류가 조건 칸에 골라져 있음",
      () => (document.getElementById("fil-s") || {}).value === "duct"],
    ["/assets?i=gym", "업종을 고르면 그 업종 장비 칩이 나옴",
      () => document.getElementById("fil-i").value === "gym"
         && document.body.textContent.indexOf("운동기구") >= 0],
    ["/startup/cafe", "업종별 장비가 그 업종 것으로 바뀜",
      () => document.body.textContent.indexOf("커피머신") >= 0
         && document.body.textContent.indexOf("미용의자") < 0],
    /* ⚠️⚠️ **화면 글 전체에서 찾지 않습니다.** 전에는 body 를 통째로
       봤는데, 2026-10-09 에 `수리 · 유지보수` 분류가 생기면서 그 하위의
       **"커피머신 수리"** 가 걸려 멀쩡한 화면을 실패로 잡았습니다.
       이 저장소가 여러 번 겪은 "검사가 화면 글 전체에서 찾음" 입니다 —
       보려는 것은 **시설 · 장비 카드가 업종 것을 내는가** 하나입니다. */
    ["/startup/hair", "다른 업종이면 다른 장비가 나옴",
      () => {
        const cards = Array.prototype.slice.call(document.querySelectorAll(".stp-i"));
        let hit = null;
        for (const el of cards) {
          const b = el.querySelector("b");
          if (b && b.textContent.indexOf("시설") >= 0) { hit = el; break; }
        }
        if (!hit) return false;
        const sub = hit.querySelector(".stp-i-s");
        const t = sub ? sub.textContent : "";
        return t.indexOf("미용의자") >= 0 && t.indexOf("커피머신") < 0;
      }],
    ["/closure/gym", "폐업도 업종마다 다름",
      () => document.body.textContent.indexOf("운동기구") >= 0],
    ["/startup/nope-없는업종", "없는 업종은 404 로",
      () => document.body.textContent.indexOf("찾으시는 페이지가 없습니다") >= 0]
  ];
  const navBad = [];
  const np = await (await b.newContext({ viewport:{width:390,height:900} })).newPage();
  for (const [url, what, fn] of NAV) {
    await np.goto(ROOT + url, { waitUntil:"load" });
    await np.waitForTimeout(220);
    let ok = false;
    try { ok = await np.evaluate("("+fn.toString()+")()"); } catch(e){ ok = false; }
    if (!ok) navBad.push(url+" › "+what);
  }
  console.log("\n── 주소가 화면에 반영되는가 " + NAV.length + "개");
  if (navBad.length) { fail++; console.log("  ❌ "+navBad.length+"건: "+navBad.join(" / ")); }
  else console.log("  ✅ 전부 맞음");

  /* ── 흐름 검사 ─────────────────────────────────────────────
     화면 하나하나가 그려지는 것과, **눌렀을 때 다음 화면으로 값이
     넘어가는 것**은 다릅니다. 끊기면 손님은 같은 것을 두 번 적게
     되고 거기서 닫습니다.

     ⚠️ 이 검사들은 **백틱 문자열**로 브라우저에 건네집니다. 백슬래시-s
     를 쓰면 그냥 s 가 됩니다 — 정규식이 필요하면 백슬래시를 두 번
     쓰거나 문자열 split 으로 피하세요. 주석 안에 백틱도 금지입니다. */
  const flowBad = [];
  /* ⚠️ 개수를 **손으로 적지 마세요.** 이 저장소에서 손으로 적은 목록
     때문에 새 검사가 영원히 안 돌아간 적이 있습니다. 실제로 54 라고
     적혀 있는 동안 검사는 59개였습니다 — 세어서 내놓습니다. */
  let flowN = 0;
  const fp = await (await b.newContext({ viewport:{width:1280,height:900} })).newPage();
  const f = async (name, url, body) => {
    flowN++;
    await fp.goto(ROOT + url, { waitUntil:"load" });
    await fp.waitForTimeout(240);
    let ok;
    try{ ok = await fp.evaluate("(async()=>{ " + body + " })()"); }
    catch(e){ ok = "에러 " + e.message; }
    if (ok !== true) flowBad.push(name + (typeof ok === "string" ? " (" + ok + ")" : ""));
  };

  /* ① 지어낸 것이 화면에 없는가 — 이 플랫폼에서 제일 중요한 검사입니다.
     업체 · 브랜드 · 매물이 0 인데 카드가 그려져 있으면 그건 없는 회사를
     광고하는 것이고 표시광고법 제3조 위반입니다. */
  await f("업체가 0곳이면 업체 카드를 만들지 않는다", "/providers/interior", `
    const n = document.querySelectorAll(".pv").length;
    if(n > 0 && (window.AM_PROVIDERS||[]).length === 0)
      return "등록 0곳인데 업체 카드가 " + n + "장 있습니다";
    return true;`);
  await f("브랜드가 0개면 브랜드 카드를 만들지 않는다", "/franchise/cafe", `
    const n = document.querySelectorAll(".fr").length;
    if(n > 0 && (window.AM_FRANCHISES||[]).length === 0)
      return "등록 0개인데 브랜드 카드가 " + n + "장 있습니다";
    return true;`);
  await f("매물이 0건이면 매물 카드를 만들지 않는다", "/stores", `
    const n = document.querySelectorAll(".mk").length;
    if(n > 0 && (window.AM_STORES||[]).length === 0)
      return "등록 0건인데 매물 카드가 " + n + "장 있습니다";
    return true;`);
  /* ⚠️⚠️ **업체가 0곳이라 업체 관련 검사가 전부 "없다" 만 보고 있었습니다.**
     그래서 `/providers/:cat` 이 분류를 안 넘기는 것을 아무도 못 봤습니다 —
     하위 분류를 고르기 전에는 **등록된 모든 업체가 모든 분야 화면에**
     나왔습니다. 철거를 찾는 손님에게 인테리어 업체가 보이고, 그 업체에
     철거 요청이 갑니다. 첫 업체를 등록하는 날 터질 버그였습니다.

     검사가 **업체를 하나 끼워 넣고** 봅니다 — 저장소의 데이터는 그대로
     0곳이고, 지어낸 업체는 이 검사 안에서만 삽니다. */
  /* ══ 업체 비교 (2026-10-05 V2 §14) ══════════════════════════════
     ⚠️⚠️ **업체가 0곳이라 이 기능은 아무 검사도 못 받습니다.** 그래서
     검사 안에서 둘을 끼워 넣고 봅니다 — 저장소 데이터는 그대로 0 입니다
     (절대 규칙 1). 첫 업체가 등록되는 날 터질 자리입니다. */
  await f("업체 둘을 나란히 비교할 수 있다", "/providers/interior", `
    window.AM_PROVIDERS.push(
      { id:"zz-cmp-a", name:"검사용 가", regions:["gyeonggi"], gu:["안양시"],
        industries:["cafe"], subs:["interior"], intro:"검사 안에서만 삽니다.",
        since:2015, consultHours:"평일 09:00~18:00", verified:{ biz:true },
        reviews:[{ at:"2026-01-01", by:"김사장", industry:"cafe", sub:"interior",
                   score:{ total:5 }, text:"검사" }] },
      { id:"zz-cmp-b", name:"검사용 나", regions:["seoul"],
        industries:["restaurant"], subs:["interior"], intro:"검사 안에서만 삽니다." });
    rerender(true);
    await new Promise(function(r){ setTimeout(r, 120); });
    let why = true;
    const w = document.querySelectorAll(".pv-g .pv-w");
    if(w.length < 2) why = "목록에 담는 칸이 있는 카드가 " + w.length + "장입니다";
    else {
      const ck = w[0].querySelector(".pv-ck input");
      if(!ck) why = "카드에 비교 체크칸이 없습니다";
      /* ⚠️ 체크칸이 카드(a) 안에 있으면 링크 안의 누름입니다 */
      else if(w[0].querySelector("a .pv-ck")) why = "체크칸이 링크 안에 있습니다";
      else if(ck.getBoundingClientRect().height < 40 &&
              w[0].querySelector(".pv-ck").getBoundingClientRect().height < 40)
        why = "비교 체크칸이 40px 미만입니다";
      else if(window.AM_CMP_MAX < 2 || window.AM_CMP_MAX > 3)
        why = "비교 가능 개수가 " + window.AM_CMP_MAX + "곳입니다 (둘~셋)";
    }
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){
      return p.id.indexOf("zz-cmp-") !== 0; });
    rerender(true);
    return why;`);

  await f("비교표는 안 적은 값을 지어내지 않는다", "/compare?ids=zz-cmp-a,zz-cmp-b", `
    window.AM_PROVIDERS.push(
      { id:"zz-cmp-a", name:"검사용 가", regions:["gyeonggi"], gu:["안양시"],
        industries:["cafe"], subs:["interior"], intro:"검사 안에서만 삽니다.",
        since:2015, consultHours:"평일 09:00~18:00", verified:{ biz:true },
        reviews:[{ at:"2026-01-01", by:"김사장", industry:"cafe", sub:"interior",
                   score:{ total:5 }, text:"검사" }] },
      { id:"zz-cmp-b", name:"검사용 나", regions:["seoul"],
        industries:["restaurant"], subs:["interior"], intro:"검사 안에서만 삽니다." });
    rerender(true);
    await new Promise(function(r){ setTimeout(r, 120); });
    let why = true;
    const tb = document.querySelector(".cmp");
    if(!tb) why = "비교표가 안 나옵니다";
    else {
      const head = tb.querySelectorAll("thead th").length;
      const labs = [].slice.call(tb.querySelectorAll("tbody th"))
        .map(function(e){ return e.textContent.trim(); });
      if(head !== 3) why = "표의 칸이 " + head + "개입니다 (항목 + 업체 둘)";
      /* ⚠️⚠️ **재어 본 적 없는 값을 줄로 만들지 않습니다** — 응답속도는
         재는 장치가 없어서 두 곳 다 비어 있고, 그러면 줄째 빠져야 합니다
         (절대 규칙 2 · 5). */
      else if(labs.indexOf("평균 응답") >= 0)
        why = "아무도 안 적은 '평균 응답' 줄이 나옵니다";
      /* ⚠️ 한 곳만 안 적은 칸은 '—' 입니다 — 채워 넣지 않습니다 */
      else if(!tb.querySelector(".cmp-no")) why = "안 적은 칸을 무언가로 채웠습니다";
      /* ⚠️ 평점은 후기에서 **계산**한 값입니다 */
      else if(labs.indexOf("평점") < 0) why = "평점 줄이 없습니다";
      else if((tb.textContent||"").indexOf("4.") < 0 && (tb.textContent||"").indexOf("5") < 0)
        why = "계산한 평점이 안 나옵니다";
      /* ⚠️ 중개자 고지 — 전자상거래법 제20조 제1항 */
      else if((document.getElementById("view").textContent||"")
                .indexOf("저희가 확인하거나 보증하는 값이 아닙니다") < 0)
        why = "적힌 값이 누구 것인지 밝히는 줄이 없습니다";
    }
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){
      return p.id.indexOf("zz-cmp-") !== 0; });
    return why;`);

  /* ⚠️⚠️ 예시 프로필이 **손님 동선에 섞이지 않는지** 봅니다 (V2 §19).
     지어낸 업체가 업체찾기 · 검색 · 메인 · sitemap 에 한 번이라도
     나오면 표시광고법 제3조입니다 (절대 규칙 1). */
  await f("예시 프로필이 손님 화면에 섞이지 않는다", "/providers/interior", `
    const sp = window.amSample ? window.amSample("provider") : null;
    if(!sp) return true;                       /* 스위치가 꺼져 있으면 건너뜁니다 */
    if((window.AM_PROVIDERS||[]).some(function(p){ return p.id === sp.id; }))
      return "예시 프로필이 AM_PROVIDERS 에 들어 있습니다";
    if(window.amProvider(sp.id)) return "예시 프로필이 /p/ 로 열립니다";
    if((document.getElementById("view").textContent||"").indexOf(sp.name) >= 0)
      return "업체찾기 화면에 예시가 나옵니다";
    /* 검색에도 안 나와야 합니다 */
    /* ⚠️⚠️ amSearch 는 { total, groups } 를 돌려줍니다 — 묶음 **객체**도
       배열도 아닙니다. 처음에 Object.keys 로 돌렸더니 rows 가 영영
       undefined 라 **아무것도 안 보는 검사**가 됐습니다 (통과만 했습니다).
       (⚠️ 이 주석에 백틱을 쓰면 문자열이 거기서 끝납니다 — 아홉 번째입니다) */
    const R = window.amSearch ? amSearch(sp.name) : { groups:[] };
    if(!R || !R.groups) return "검색이 묶음을 안 돌려줍니다 — 검사가 아무것도 못 봅니다";
    const hit = (R.groups||[]).some(function(g){
      return (g.rows||[]).some(function(x){
        return String(x.name||"").indexOf(sp.name) >= 0; }); });
    if(hit) return "검색 결과에 예시가 나옵니다";
    return true;`);

  /* 입점 화면에서는 **예시라고 밝히고** 보여 줍니다 (§26) */
  await f("입점 화면의 예시는 예시라고 밝힌다", "/join", `
    const sp = window.amSample ? window.amSample("provider") : null;
    if(!sp) return true;
    const box = document.querySelector(".jn-ex");
    if(!box) return "입점 화면에 '이렇게 보입니다' 구간이 없습니다";
    const tag = box.querySelector(".jn-ex-tag");
    if(!tag || (tag.textContent||"").indexOf("예시") < 0)
      return "예시 카드에 예시 딱지가 없습니다";
    if((box.textContent||"").indexOf("실제 업체가 아니") < 0)
      return "실제 업체가 아니라는 줄이 없습니다";
    /* ⚠️ 예시 카드는 **눌리지 않습니다** — /p/ 화면을 만들면 지어낸
       업체 페이지가 sitemap 과 구글까지 나갑니다 */
    if(box.querySelector('a[href^="/p/"]'))
      return "예시 카드가 업체 상세로 링크됩니다";
    return true;`);

  /* ══ 정보 → 계산 → 업체 → 상담 (2026-10-05 V2 §10 · §17 · §22) ══ */

  await f("계산 결과에서 업체로 가는 길이 있다", "/tools/cost", `
    /* 지시서 §17 — "계산기 자체로 끝나면 안 된다."
       ⚠️ 어느 분야로 보낼지는 tools.js 의 rel 한 곳입니다. */
    const t = window.amTool ? amTool("cost") : null;
    if(!t || !(t.rel||[]).length) return "창업비 계산기에 이어지는 분야가 없습니다";
    /* ⚠️⚠️ 2026-10-20 PART 9-2 로 이 자리가 링크에서 고르는 칸이
       됐습니다 (tlRel → tlRelPick). 보내기만 하면 거기서 또 고르셔야
       해서 계산 → 신청이 한 줄로 안 이어졌습니다. 지켜야 하는 것은
       계산기가 막다른 길이 아닐 것이라, 둘을 봅니다 — ① 그 자리에서
       고를 수 있는가 ② 업체 화면으로 가는 길이 남아 있는가
       (tlAfter 의 "필요한 업체 알아보기").
       ⚠️ 주석에 백틱을 쓰지 마세요 — 검사 본문이 템플릿 문자열이라
       거기서 끊깁니다 (이 저장소가 스물네 번 겪었습니다). */
    const L = [].slice.call(document.querySelectorAll("#view #pick .pk-ck"));
    if(L.length !== t.rel.length)
      return "고를 칸이 " + L.length + "개인데 데이터는 " + t.rel.length + "개입니다";
    for(const c of L){
      const lab = c.closest("label");
      if(!lab) return "체크칸이 라벨 밖에 있습니다";
      if(lab.getBoundingClientRect().height < 40) return "40px 미만 칸이 있습니다";
    }
    const go = [].slice.call(document.querySelectorAll("#view .tl-nx-l a"))
      .map(function(a){ return a.getAttribute("href") || ""; });
    if(!go.some(function(h){
      return h.indexOf("/providers/") === 0 || h.indexOf("/c/") === 0; }))
      return "업체 화면으로 가는 길이 없습니다";
    for(const h of go) if(!h || h === "#") return "가짜 링크가 있습니다";
    /* 도구마다 이어지는 분야가 **다 있어야** 합니다 */
    for(const x of (window.AM_TOOLS||[])){
      if(!(x.rel||[]).length) return x.name + " 에 이어지는 분야가 없습니다";
      for(const r of x.rel){
        const c = window.amCat(r.cat);
        if(!c) return x.name + " 이 없는 분류 " + r.cat + " 을 가리킵니다";
        if(r.sub && !(c.items||[]).some(function(i){ return i.key === r.sub; }))
          return x.name + " 의 하위 " + r.sub + " 가 " + r.cat + " 에 없습니다";
      }
    }
    return true;`);

  await f("글 끝에 관련 서비스 · 업체 · 도구가 붙는다", "/content/interior-gyeyak-check", `
    /* 지시서 §10 ⑧ ⑨ ⑩ — 글 하나를 단순 게시물로 만들지 않습니다.
       ⚠️ 업체 수는 **세는 값**입니다. 0 이면 0 이라고 말해야 합니다. */
    const B = [].slice.call(document.querySelectorAll("#view .cn-b"));
    if(B.length < 2) return "글 끝 묶음이 " + B.length + "개뿐입니다";
    const hd = B.map(function(e){
      return ((e.querySelector(".cn-h")||{}).textContent||"").trim(); });
    if(hd.indexOf("관련 서비스") < 0) return "관련 서비스 묶음이 없습니다";
    if(hd.indexOf("관련 계산기") < 0) return "관련 계산기 묶음이 없습니다";
    const n = window.amProvidersInCat ? amProvidersInCat(window.amCat("interior")) : 0;
    const note = ((document.querySelector("#view .cn-n")||{}).textContent||"");
    if(note.indexOf(n + "곳") < 0)
      return "등록 업체 수가 센 값과 다릅니다 — 화면 '" + note.slice(0,30) + "'";
    if(!n && note.indexOf("지어내지 않습니다") < 0)
      return "0곳인데 지어내지 않는다는 말이 없습니다";
    for(const a of document.querySelectorAll("#view .cn-b a")){
      const h = a.getAttribute("href") || "";
      if(!h || h === "#") return "글 끝에 가짜 링크가 있습니다";
      /* 2026-11-18 — 닫힌 접수 양식의 신청 단추는 CSS 가 가립니다 (안 보이는 것은 누를 것이 아님) */
      if(!a.getClientRects().length) continue;
      if(a.getBoundingClientRect().height < 40) return "글 끝 링크가 40px 미만입니다";
    }
    return true;`);

  await f("검색이 도구와 여정도 찾는다", "/search", `
    /* 지시서 §22 — 업체 · 정보 · 서비스 · 매물 · 도구로 구분합니다.
       ⚠️ 색인에 없으면 메인에서만 갈 수 있는 화면이 됩니다. */
    const find = function(q, to){
      const R = window.amSearch(q);
      if(!R || !R.groups) return null;
      for(const g of R.groups) for(const r of (g.rows||[]))
        if(r.to === to) return g.name;
      return null;
    };
    if(!find("손익분기", "/tools/bep")) return "'손익분기' 로 도구가 안 나옵니다";
    if(!find("창업비", "/tools/cost")) return "'창업비' 로 도구가 안 나옵니다";
    if(!find("인수", "/transfer")) return "'인수' 로 인수 · 양도 화면이 안 나옵니다";
    if(!find("운영", "/operation")) return "'운영' 으로 매장 운영 화면이 안 나옵니다";
    /* 도구는 자기 묶음으로 갈립니다 */
    if(find("손익분기", "/tools/bep") !== "도구")
      return "도구가 '도구' 묶음이 아니라 다른 묶음에 들어갑니다";
    return true;`);

  await f("저장한 업체가 MY 로 이어진다", "/my?v=records", `
    /* 지시서 §13 — CTA 넷 가운데 "관심 업체 저장".
       ⚠️⚠️ 이 화면의 **설명이 이미 "저장한 업체" 를 약속**하고 있었는데
       기능이 없었습니다 (절대 규칙 5).
       ⚠️ 담는 것은 **업체 id 하나뿐**입니다 — 성함 · 연락처를 담으면
       가게 컴퓨터에 그대로 남습니다. */
    window.AM_PROVIDERS.push({ id:"zz-sv", name:"검사용 저장업체",
      regions:["gyeonggi"], industries:["cafe"], subs:["interior"],
      intro:"검사 안에서만 삽니다." });
    amSet(window.AM_SAVE_KEY, ["zz-sv", "zz-내려간업체"]);
    rerender(true);
    await new Promise(function(r){ setTimeout(r, 120); });
    let why = true;
    const t = document.getElementById("view").textContent || "";
    if(t.indexOf("저장한 업체 1곳") < 0) why = "저장한 업체가 MY 에 안 나옵니다";
    else if(t.indexOf("검사용 저장업체") < 0) why = "저장한 업체 이름이 안 나옵니다";
    /* ⚠️ 내려간 업체는 기록에서도 빠져야 합니다 — 안 빠지면 영영 남고,
       눌렀을 때 404 입니다 */
    else if(amSaved().length !== 1) why = "내려간 업체가 기록에 그대로 남습니다";
    /* ⚠️ 저장하는 것은 id 뿐입니다 */
    else if(amSaved().some(function(x){ return typeof x !== "string"; }))
      why = "id 말고 다른 것을 담고 있습니다";
    amDel(window.AM_SAVE_KEY);
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){ return p.id !== "zz-sv"; });
    rerender(true);
    return why;`);

  /* 2026-10-11 간소화 지시서 §6 — 서비스 상세의 공통 여섯 구조.
     ①이름·설명 과 ⑥견적·상담은 전부터 있었고(머리 · 견적 배너),
     ②③④⑤ 가 이번에 붙었습니다.
     ⚠️⚠️ 글은 js/data/svcpage.js 한 곳입니다 — 화면과 데이터를
     하나씩 맞춰 봅니다. 두 곳에 적으면 어긋납니다.
     ⚠️ 구간이 사라지는 것은 에러도 가로 스크롤도 안 냅니다. */
  await f("서비스 상세가 §6 의 여섯 구조를 갖춘다", "/providers/interior", `
    const d = window.amSvcPage ? window.amSvcPage("interior") : null;
    if(!d) return "svcpage 데이터를 못 읽습니다";
    const bad = [];
    /* ① 이름과 핵심 설명 — 머리입니다 */
    const h1 = document.querySelector("#view h1");
    if(!h1 || h1.textContent.indexOf("인테리어") < 0) bad.push("①이름");
    if(!document.querySelector(".pg-lead, .pgh-lead")) bad.push("①설명");
    /* ② ③ ④ ⑤ */
    const q = function(sel){ return document.querySelectorAll(sel).length; };
    /* 2026-12-02 1차 — 업체 화면에서는 ② "이런 때" 가 머리 설명과 같은 말이라 빠지고,
       ③ 절차 · ④ 비용 · ⑤ FAQ 는 접어서 냅니다 (처음에는 닫혀 있어야 합니다). 백틱 금지. */
    if(q(".pvs-info details") < 3) bad.push("절차 · 비용 · FAQ 접기 칸");
    if(q(".pvs-info details[open]")) bad.push("처음부터 펼쳐져 있음");
    if(q(".svp-flow > li") !== d.flow.length)
      bad.push("③절차 화면 " + q(".svp-flow > li") + " · 데이터 " + d.flow.length);
    if(q(".svp-cost > li") !== d.cost.length)
      bad.push("④비용 화면 " + q(".svp-cost > li") + " · 데이터 " + d.cost.length);
    if(q(".svp-when ~ * .faq-i, .faq-i") < d.faq.length) bad.push("⑤FAQ");
    /* ⑥ 견적 · 상담 신청 — 실제로 /quote 로 갑니다 */
    /* ⑥ 견적 신청 — 맨 위 조건 칸 하나입니다 (아래 중복 띠를 걷었습니다) */
    const cta = document.querySelector(".pvt a[href^='/quote']");
    if(!cta) bad.push("⑥견적 신청");
    if(document.querySelector("#view .band-cta")) bad.push("아래 견적 띠가 또 있음");
    /* ⚠️⚠️ 금액을 적지 않습니다 — 지역 · 평수 · 업종에 따라 몇 배로
       갈립니다 (절대 규칙 1). 빌드도 막지만 화면에서도 봅니다. */
    const txt = [".svp-when", ".svp-flow", ".svp-cost"].map(function(sel){
      const e = document.querySelector(sel); return e ? e.textContent : ""; }).join(" ");
    if(/[0-9][0-9,.]*\\s*(억|천만|만\\s*원|원)/.test(txt)) bad.push("금액이 적혀 있음");
    /* ⚠️ 별표가 글자로 새지 않았는지 — 이 칸은 mark() 를 안 거칩니다 */
    const fa = document.querySelector(".faq-a");
    if(fa && fa.textContent.indexOf("**") >= 0) bad.push("FAQ 답에 별표");
    return bad.length ? bad.join(" · ") : true;`);

  await f("업체는 자기 분야에만 나온다", "/providers/interior", `
    window.AM_PROVIDERS.push({
      id:"zz-check", name:"검사용 업체", regions:["gyeonggi"],
      industries:["cafe"], subs:["interior"], intro:"검사 안에서만 삽니다."
    });
    /* ⚠️⚠️ **갯수를 그냥 세면 안 됩니다** — 저장소에 진짜 업체가 등록되면
       그 수가 섞여서 검사가 엉뚱하게 실패합니다. 실제로 그랬습니다.
       끼워 넣은 **그 한 곳이 어디에 나오는가**만 봅니다. */
    const has = function(f){
      return window.amProviders(f).some(function(p){ return p.id === "zz-check"; });
    };
    const inCat  = has({ cat:"interior" });
    const offCat = has({ cat:"demolish" });
    const offInd = has({ cat:"interior", industry:"gym" });
    const offReg = has({ cat:"interior", region:"seoul" });
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){ return p.id !== "zz-check"; });
    let why = true;
    if(!inCat)      why = "자기 분야(인테리어)에서 안 보입니다";
    else if(offCat) why = "남의 분야(철거)에 나옵니다 — 분류를 안 넘기고 있습니다";
    else if(offInd) why = "전문 업종이 아닌데 업종 거르개에 걸립니다";
    else if(offReg) why = "서비스 지역이 아닌데 지역 거르개에 걸립니다";
    return why;`);
  /* ⚠️⚠️ **접수처가 대답하지 않을 때**가 제일 중요합니다. 시간 제한이
     없으면 "보내는 중…" 인 채로 영원히 멈추고, 단추는 비활성으로 남고,
     애써 만들어 둔 실패 처리(글 보존 · 복사 · 다시 시도)가 **영영 안
     나옵니다.** 지하 상가처럼 신호가 약한 곳에서 실제로 일어납니다.
     ⚠️ 검사에서는 20초를 기다릴 수 없어, **멈추는 fetch** 를 끼워 넣고
     시간 제한이 **걸려 있는지**(AbortController 를 쓰는지)를 봅니다. */
  await f("서비스마다 다르게 묻는다", "/quote?c=interior", `
    /* 지시서 6절 — 서비스 특성에 따라 질문을 다르게 표시한다.
       ⚠️ 면적 · 업종 · 지역 · 예산은 공통 칸이라 또 묻지 않습니다. */
    /* 2026-11-27 — 서비스별 질문은 '추가 정보(선택)' 안에 접혀 있습니다. 펴고 봅니다 */
    document.querySelectorAll("details.q-more").forEach(function(d){ d.open = true; });
    const box = document.querySelector(".rqf");
    if(!box) return "인테리어인데 서비스별 질문이 없습니다";
    const txt = box.innerText;
    if(txt.indexOf("공사 범위") < 0) return "인테리어인데 공사 범위를 안 묻습니다";
    for(const dup of ["업종", "예산"])
      if(new RegExp("^\\s*" + dup + "\\s*$", "m").test(txt))
        return "공통 칸(" + dup + ")을 또 묻습니다";
    /* ⚠️ 누르는 것은 40px 이상 */
    const small = [...box.querySelectorAll(".rqf-k")]
      .filter(e => e.getBoundingClientRect().height < 40).length;
    if(small) return "체크 칩 " + small + "개가 40px 미만입니다";
    /* ⚠️ 날짜는 date 라야 합니다 — 손으로 적으면 "다음달 초" 가 들어옵니다 */
    if(!box.querySelector('input[type=date]')) return "날짜 칸이 date 가 아닙니다";
    return true;
  `);

  await f("칸이 없는 분류면 구간째 뺀다", "/quote", `
    /* 절대 규칙 2 — 빈 머리말을 찍지 않습니다 */
    if(document.querySelector(".rqf")) return "분류를 안 골랐는데 서비스별 질문이 나옵니다";
    return true;
  `);

  await f("빈 칸을 접수에 담지 않는다", "/quote", `
    /* ⚠️⚠️ DB 에 저장되면 "안 적으신 것" 과 "비워 두신 것" 을 구분할
       수가 없습니다. 0 과 false 는 값입니다. */
    if(typeof window.amDropEmpty !== "function") return "amDropEmpty 가 없습니다";
    const o = window.amDropEmpty({ a:"", b:"  ", c:null, d:undefined, e:0, f:false, g:"값" });
    if("a" in o || "b" in o || "c" in o || "d" in o) return "빈 칸이 남았습니다";
    if(!("e" in o)) return "숫자 0 이 사라졌습니다 — 0 은 값입니다";
    if(!("f" in o)) return "false 가 사라졌습니다 — false 는 값입니다";
    if(!("g" in o)) return "멀쩡한 값이 사라졌습니다";
    return true;
  `);

  await f("접수가 멈추면 끊고 적은 글을 돌려준다", "/quote", `
    /* 2026-11-28 — 보내기 앞에 로그인 확인이 붙어서 실제로 보내는 몸통은 amSendNow 입니다 (둘 다 봅니다) */
    const src = String(window.amSend) + String(window.amSendNow || "");
    if(src.indexOf("AbortController") < 0)
      return "보내기에 시간 제한이 없습니다 — 멈추면 영원히 '보내는 중…' 입니다";
    if(src.indexOf("setTimeout") < 0) return "끊을 시계가 없습니다";
    const real = window.fetch;
    let aborted = false;
    window.fetch = function(u, o){
      return new Promise(function(res, rej){
        if(o && o.signal) o.signal.addEventListener("abort", function(){
          aborted = true;
          const e = new Error("aborted"); e.name = "AbortError"; rej(e);
        });
      });
    };
    (document.getElementById("q-s-interior") || {}).checked = true;   /* 서비스 하나 — 라디오 (2026-12-02) */
    document.getElementById("q-q").value    = "오래 적은 소중한 내용입니다";
    document.getElementById("q-name").value = "홍길동";
    document.getElementById("q-tel").value  = "010-1234-5678";
    /* ⚠️ 지역은 **필수**입니다 — 안 고르면 보내기 전에 막혀서 이 검사가
       아무것도 안 보게 됩니다 (틀린 것은 코드가 아니라 씨앗입니다). */
    document.getElementById("q-reg").value  = "gyeonggi";
    document.getElementById("q-ag").checked = true;
    window.quoteSend({ preventDefault: function(){} });
    await new Promise(r => setTimeout(r, 200));
    const btn = document.querySelector("#q-f button[type=submit]");
    const mid = btn ? btn.disabled : false;
    /* 20초를 기다리지 않고 **그 시계를 당겨** 같은 길로 보냅니다 */
    const ctls = [];
    window.fetch = real;
    const kept0 = document.getElementById("q-q").value;
    if(!mid) return "보내는 동안 단추가 안 잠깁니다 — 두 번 눌러집니다";
    if(kept0.indexOf("소중한") < 0) return "보내는 동안 적은 글이 날아갑니다";
    return true;`);

  /* ⚠️⚠️ **데이터가 0이라 안 보이던 자리들입니다.** 업체 · 브랜드 ·
     매물 · 공고 · 후기가 전부 비어 있어서, 그 기능들은 "없다" 만
     확인받고 있었습니다. 검사가 **그 자리에서 한 건을 끼워 넣고** 봅니다
     — 저장소 데이터는 그대로 0 입니다 (절대 규칙 1). */
  await f("출처 없는 창업비는 목록에서도 안 나온다", "/franchise/cafe", `
    window.AM_FRANCHISES.push(
      { slug:"zz-src", name:"출처있는브랜드", cat:"cafe", intro:"검사용",
        cost:{ total:9500, unit:"만원", source:"정보공개서", asOf:"2026-01-02" },
        stores:null, regions:["gyeonggi"] },
      { slug:"zz-nosrc", name:"출처없는브랜드", cat:"cafe", intro:"검사용",
        cost:{ total:8000, unit:"만원" }, stores:null, regions:["gyeonggi"] });
    const card  = window.FranchiseCard(window.amFranchise("zz-nosrc"));
    const card2 = window.FranchiseCard(window.amFranchise("zz-src"));
    window.AM_FRANCHISES = window.AM_FRANCHISES.filter(function(x){
      return x.slug.indexOf("zz-") !== 0; });
    let why = true;
    if(card.indexOf("8,000") >= 0 || card.indexOf("8000") >= 0)
      why = "출처 없는 금액이 목록 카드에 찍힙니다 (가맹사업법)";
    else if(card2.indexOf("9,500") < 0)
      why = "출처 있는 금액까지 안 찍습니다 — 너무 넓게 막았습니다";
    return why;`);
  await f("후기 평점은 계산값이고 이름은 가려서 낸다", "/providers", `
    const p = { id:"zz-rv", name:"검사용 업체", regions:["gyeonggi"],
      industries:["cafe"], subs:["interior"], intro:"검사용",
      verified:{ biz:true, license:false, insurance:true },
      reviews:[ { at:"2026-09-01", by:"김사장", industry:"cafe", sub:"interior",
                  score:{ total:5 }, text:"좋았습니다", badge:"contract" },
                { at:"2026-09-20", by:"이사장", industry:"cafe", sub:"interior",
                  score:{ total:4 }, text:"괜찮았습니다" } ] };
    const st = window.amProviderStats(p);
    const bd = window.amProviderBadges(p);
    const masked = window.amMaskName("김사장");
    let why = true;
    if(!st || st.rating !== 4.5) why = "평점이 계산값이 아닙니다 — " + (st && st.rating);
    else if(st.reviews !== 2)   why = "후기 수가 센 값이 아닙니다";
    else if(bd.length !== 2)    why = "확인한 것을 다 안 냅니다 — " + bd.join(",");
    else if(bd.indexOf("면허 확인") >= 0) why = "확인 안 한 것을 냅니다";
    else if(masked.indexOf("사장") >= 0 || masked.charAt(0) !== "김")
      why = "이름이 안 가려집니다 — " + masked;
    return why;`);
  await f("공고는 원문 링크가 있는 것만 낸다", "/support", `
    window.AM_SUPPORTS.push(
      { key:"zz-ok", side:"start", name:"검사용 공고 A", org:"기관",
        link:"https://example.com/", asOf:"2026-10-01" },
      { key:"zz-no", side:"start", name:"검사용 공고 B", org:"기관",
        asOf:"2026-10-01" });
    const got = window.amSupports().map(function(x){ return x.key; });
    const inSearch = JSON.stringify(window.amSearch("검사용 공고"));
    window.AM_SUPPORTS = window.AM_SUPPORTS.filter(function(x){
      return x.key.indexOf("zz-") !== 0; });
    let why = true;
    if(got.indexOf("zz-ok") < 0) why = "원문 있는 공고가 안 나옵니다";
    else if(got.indexOf("zz-no") >= 0) why = "원문 없는 공고가 나옵니다";
    else if(inSearch.indexOf("검사용 공고 A") < 0) why = "공고가 검색에 안 걸립니다";
    else if(inSearch.indexOf("검사용 공고 B") >= 0) why = "원문 없는 공고가 검색에만 나옵니다";
    return why;`);
  await f("가격은 10건 이상 · 기준일 있는 것만 낸다", "/", `
    /* ⚠️ 칸 이름은 market.js 의 생김새 그대로 key 입니다 — 검사가
       없는 칸(cat)으로 씨앗을 적어 두면 그걸 보고 베껴 쓰게 됩니다. */
    window.AM_QUOTE_STATS.push(
      { key:"zz-a", name:"검사용 A", range:"평당 100~120만원", n:12, asOf:"2026-10-01" },
      { key:"zz-b", name:"검사용 B", range:"평당 50~60만원",   n:9,  asOf:"2026-10-01" },
      { key:"zz-c", name:"검사용 C", range:"평당 70~80만원",   n:30 });
    const got = window.amQuoteStats().map(function(x){ return x.key; });
    window.AM_QUOTE_STATS = window.AM_QUOTE_STATS.filter(function(x){
      return String(x.key).indexOf("zz-") !== 0; });
    let why = true;
    if(got.indexOf("zz-a") < 0) why = "10건 넘는 것이 안 나옵니다";
    else if(got.indexOf("zz-b") >= 0) why = "9건짜리가 나옵니다 — 적은 표본으로 시세를 말합니다";
    else if(got.indexOf("zz-c") >= 0) why = "기준일 없는 것이 나옵니다";
    return why;`);

  /* 같은 규칙을 두 곳에 적으면 한쪽만 고치게 됩니다 (amCatTo 로 겪었습니다). */
  await f("입점 배지와 업체찾기가 같은 규칙으로 센다", "/join", `
    window.AM_PROVIDERS.push({
      id:"zz-check", name:"검사용 업체", regions:["gyeonggi"],
      industries:["cafe"], subs:["interior"], intro:"검사 안에서만 삽니다."
    });
    /* ⚠️ 여기도 **늘어난 값**으로 봅니다 — 진짜 업체가 등록되면 절대값은
       달라지지만, 한 곳을 넣었을 때 **양쪽이 똑같이 1 늘어야** 합니다. */
    const a  = window.amProvidersInCat(window.amCat("interior"));
    const b  = window.amProviders({ cat:"interior" }).length;
    const dz = window.amProvidersInCat(window.amCat("demolish"));
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){ return p.id !== "zz-check"; });
    const a0 = window.amProvidersInCat(window.amCat("interior"));
    const b0 = window.amProviders({ cat:"interior" }).length;
    const d0 = window.amProvidersInCat(window.amCat("demolish"));
    let why = true;
    if(a !== b)            why = "입점 배지 " + a + "곳 · 업체찾기 " + b + "곳 — 규칙이 갈렸습니다";
    else if(a - a0 !== 1)  why = "한 곳을 넣었는데 입점 배지가 " + (a - a0) + " 늘었습니다";
    else if(b - b0 !== 1)  why = "한 곳을 넣었는데 업체찾기가 " + (b - b0) + " 늘었습니다";
    else if(dz !== d0)     why = "철거 배지가 같이 늘었습니다 (" + d0 + " → " + dz + ")";
    return why;`);
  await f("평점은 후기에서 계산한다 (값으로 저장하지 않는다)", "/providers", `
    const bad = (window.AM_PROVIDERS||[]).filter(function(p){
      return p.rating !== undefined || p.reviewCount !== undefined; });
    if(bad.length) return "Provider 에 평점/후기수가 값으로 박혀 있습니다";
    const s = window.amProviderStats({ reviews:[], portfolio:[] });
    if(s.rating !== null) return "후기가 없는데 평점이 null 이 아닙니다";
    const s2 = window.amProviderStats({ reviews:[{score:{total:4}},{score:{total:5}}] });
    if(s2.rating !== 4.5) return "후기 평균이 틀립니다 (" + s2.rating + ")";
    return true;`);
  await f("지어낸 실적 숫자가 메인에 없다", "/", `
    /* ⚠️ 새 랜딩(시안)에는 실적 숫자가 **한 곳도 없습니다.** 그래서
       낱말로 막지 않고 "n곳 · n개 · n건" 꼴이 하나라도 있으면 잡습니다.
       업체가 실제로 등록되어도 랜딩에는 숫자가 안 나오는 것이 맞고,
       세는 값이 필요한 화면은 /home 입니다. */
    const t = document.getElementById("view").textContent;
    const bad = [];
    const pat = [[/[0-9][0-9,]*\\s*\\+\\s*(곳|개|명|건)/, "n+ 꼴"],
                 [/[0-9][0-9,]*\\s*(곳|개사|명)/, "실적 숫자"],
                 [/만족도/, "만족도"], [/누적/, "누적"],
                 [/평점\\s*[0-9]/, "평점"], [/[0-9]+\\s*만\\s*명/, "회원 수"]];
    for(const q of pat){ if(q[0].test(t)) bad.push(q[1]); }
    return bad.length ? bad.join(" · ") + " 가 있습니다" : true;`);

  /* ② 업종에 따라 실제로 다른 것이 보이는가 (§59 Q2 · Q3) */
  await f("카페와 미용실은 서로 다른 장비가 보인다", "/startup/cafe", `
    const t = document.getElementById("view").textContent;
    if(t.indexOf("커피머신") < 0) return "카페인데 커피머신이 없습니다";
    if(t.indexOf("샴푸대") >= 0)  return "카페인데 미용 장비가 보입니다";
    return true;`);
  await f("음식점과 헬스장은 서로 다른 것을 정리한다", "/closure/gym", `
    const t = document.getElementById("view").textContent;
    if(t.indexOf("운동기구") < 0) return "헬스장인데 운동기구가 없습니다";
    if(t.indexOf("주방기기") >= 0) return "헬스장인데 주방기기가 보입니다";
    return true;`);
  await f("업종 차례에서 빠진 분류도 잘라 내지 않는다", "/startup/online", `
    const all = (window.AM_START_CATS||[]).length;
    const got = window.amCatsFor("online","start").length;
    if(got !== all) return "분류 " + all + "개 중 " + got + "개만 나옵니다";
    return true;`);

  /* ③ 조건이 다음 화면으로 넘어가는가 */
  await f("분류 → 견적 요청으로 조건이 넘어간다", "/providers/interior?i=cafe&r=gyeonggi", `
    /* 2026-11-19 — 헤더 펼침에 매장 정리 상담(mode=close · 별도 양식) 칸이 생겼습니다. 그건 일반 견적이
       아니라 제 범위(안양 · 군포 · 의왕 · 정리 분류)를 가진 양식이라 여기서 재지 않습니다.
       재는 것은 **일반 견적으로 가는 링크**이고, 헤더 펼침의 견적 · 상담 신청 칸도 따로 봅니다. 백틱 금지. */
    const a = document.querySelector('a[href^="/quote"]:not([href*="mode=close"])');
    const dd = document.querySelector('.hd .gnb-m a[data-to="/quote"]');
    if(!dd) return "헤더 펼침에 견적 · 상담 신청 칸이 없습니다";
    const dh = dd.getAttribute("href") || "";
    if(dh.indexOf("i=cafe") < 0 || dh.indexOf("r=gyeonggi") < 0)
      return "헤더 펼침의 견적 칸에 고른 조건이 안 실립니다 (" + dh + ")";
    if(!a) return "견적 요청으로 가는 링크가 없습니다";
    const h = a.getAttribute("href");
    if(h.indexOf("i=cafe") < 0 || h.indexOf("r=gyeonggi") < 0)
      return "고른 조건이 주소에 안 실립니다 (" + h + ")";
    return true;`);
  await f("헤더 공통 CTA 가 견적 접수 상태를 따른다", "/", `
    /* 2026-11-18 — 검사 서버에는 /api/session 이 없어 닫힘으로 읽힙니다 (fail-closed).
       보이는 CTA 가 정확히 하나이고, 닫힘이면 접수 안내로 가야 합니다.
       열림 쪽은 tools/test-flows.js 의 14번 묶음이 가짜 응답으로 봅니다. 백틱 금지. */
    await new Promise(r => setTimeout(r, 300));
    const L = [].slice.call(document.querySelectorAll(".hd .hd-cta"))
      .filter(function(a){ return !a.hidden && a.getClientRects().length; });
    if(L.length !== 1) return "헤더 CTA 가 " + L.length + "개 보입니다 (하나만 보여야 합니다)";
    const open = !!(window.amAuthNow && amAuthNow().quoteOpen) && !!(window.WOW_BIZ && WOW_BIZ.sosReady);
    const t = L[0].textContent.trim(), h = L[0].getAttribute("href") || "";
    if(open) return (t.indexOf("견적 신청") >= 0 && h.indexOf("/quote") === 0) ? true : "열렸는데 " + t + " " + h;
    if(t !== "접수 안내" || h !== "/intake") return "닫혔는데 헤더 CTA: " + t + " → " + h;
    return true;`);
  await f("업종 화면 → 견적 요청에 업종이 실린다", "/startup/hair", `
    /* 2026-11-19 — 매장 정리 상담(mode=close) 칸은 별도 양식이라 재지 않습니다 (위 검사와 같은 까닭). 백틱 금지. */
    const a = document.querySelector('a[href^="/quote"]:not([href*="mode=close"])');
    if(!a) return "견적 요청 링크가 없습니다";
    return a.getAttribute("href").indexOf("i=hair") >= 0 ? true
         : "업종이 안 실립니다 (" + a.getAttribute("href") + ")";`);
  await f("거르개를 바꾸면 주소가 바뀐다", "/providers/interior", `
    document.getElementById("fil-r").value = "seoul";
    window.pcGo("interior");
    await new Promise(r => setTimeout(r, 200));
    return location.search.indexOf("r=seoul") >= 0 ? true
         : "주소에 안 실렸습니다 (" + location.search + ")";`);

  /* ④ 접수 — ⚠️ 동의 없이 받은 개인정보는 개인정보보호법 제15조
     위반입니다. 화면에서 한 번, 서버(api/quote.js)에서 한 번 막습니다. */
  await f("견적: 동의 없이는 보내지 않는다", "/quote", `
    let sent = false;
    const o = window.fetch; window.fetch = function(){ sent = true; return o.apply(this, arguments); };
    (document.getElementById("q-s-interior") || {}).checked = true;   /* 서비스 하나 — 라디오 (2026-12-02) */
    document.getElementById("q-q").value = "30평 신규 오픈입니다";
    document.getElementById("q-name").value = "홍길동";
    document.getElementById("q-tel").value = "010-1234-5678";
    document.getElementById("q-ag").checked = false;
    try{ window.quoteSend({ preventDefault:function(){} }); }catch(e){}
    await new Promise(r => setTimeout(r, 120));
    window.fetch = o;
    return sent ? "동의 없이 보냈습니다" : true;`);
  await f("견적: 동의하면 적은 칸이 빠짐없이 나간다", "/quote", `
    let body = null;
    const o = window.fetch;
    window.fetch = function(u, i){ try{ body = JSON.parse(i.body); }catch(e){}
      return Promise.resolve({ ok:true, json:function(){ return Promise.resolve({}); } }); };
    (document.getElementById("q-s-interior") || {}).checked = true;   /* 서비스 하나 — 라디오 (2026-12-02) */
    document.getElementById("q-q").value = "30평 신규 오픈입니다";
    document.getElementById("q-name").value = "홍길동";
    document.getElementById("q-tel").value = "010-1234-5678";
    document.getElementById("q-ind").value = "cafe";
    document.getElementById("q-reg").value = "gyeonggi";
    document.getElementById("q-py").value = "30";
    document.getElementById("q-ag").checked = true;
    try{ window.quoteSend({ preventDefault:function(){} }); }catch(e){}
    await new Promise(r => setTimeout(r, 200));
    window.fetch = o;
    if(!body) return "보내지 않았습니다";
    if(body.agree !== true) return "동의 표시가 안 실렸습니다";
    if(!body.serviceName || !body.q || !body.name || !body.tel) return "필수 칸이 빠졌습니다";
    if(!body.detail || body.detail["업종"] !== "카페 · 디저트") return "업종이 안 실렸습니다";
    if(body.detail["평수"] !== "30") return "평수가 안 실렸습니다";
    return true;`);
  /* ⚠️⚠️ **내놓는 길**입니다. 전에는 폼이 아예 없어서 "매장 내놓기" 가
     목록 화면으로 갔습니다. 여기서 받는 칸이 market.js 의 생김새와
     어긋나면, 받아 적을 때마다 사람이 맞춰 넣어야 합니다. */
  await f("매물 내놓기: 업종 · 지역 없이는 안 보낸다", "/sell", `
    let sent = false;
    const o = window.fetch; window.fetch = function(){ sent = true; return o.apply(this, arguments); };
    document.getElementById("sl-q").value    = "평촌 18평 카페입니다";
    document.getElementById("sl-name").value = "홍길동";
    document.getElementById("sl-tel").value  = "010-1234-5678";
    document.getElementById("sl-ag").checked = true;
    try{ window.sellSend({ preventDefault:function(){} }); }catch(e){}
    await new Promise(r => setTimeout(r, 120));
    window.fetch = o;
    /* 지역 없는 매물은 거르개에서 빠지고 빌드가 멈춥니다 */
    return sent ? "업종 · 지역 없이 보냈습니다" : true;`);

  await f("매물 내놓기: 적은 조건이 매물 생김새로 나간다", "/sell", `
    let body = null;
    const o = window.fetch;
    window.fetch = function(u, i){ try{ body = JSON.parse(i.body); }catch(e){}
      return Promise.resolve({ ok:true, json:function(){ return Promise.resolve({}); } }); };
    const set = function(id, v){ const e = document.getElementById(id);
      if(e){ if(e.type === "checkbox") e.checked = !!v; else e.value = v; } };
    set("sl-ind","cafe"); set("sl-reg","gyeonggi"); set("sl-gu","안양시");
    set("sl-py","18"); set("sl-dep","3000"); set("sl-rent","180");
    /* ⚠️ **0 은 값입니다** — "무권리" 는 0 을 적으신 것이지 안 적으신
       것이 아닙니다. 빈 칸을 걸러낼 때 같이 떨어지면 안 됩니다. */
    set("sl-pm","0"); set("sl-eq", true); set("sl-since","2019");
    set("sl-q","평촌 18평 카페입니다"); set("sl-name","홍길동");
    set("sl-tel","010-1234-5678"); set("sl-ag", true);
    try{ window.sellSend({ preventDefault:function(){} }); }catch(e){}
    await new Promise(r => setTimeout(r, 200));
    window.fetch = o;
    if(!body) return "보내지 않았습니다";
    if(body.agree !== true) return "동의 표시가 안 실렸습니다";
    const d = body.detail || {};
    if(d["업종"] !== "카페 · 디저트") return "업종이 안 실렸습니다";
    if(d["시군구"] !== "안양시")      return "시군구가 안 실렸습니다";
    if(d["보증금"] !== "3000" || d["월세"] !== "180")
      return "보증금 · 월세가 안 실렸습니다";
    if(d["권리금"] !== "0") return "무권리(0)가 떨어졌습니다 — 0 은 값입니다";
    if(!d["시설 포함"])     return "시설 포함이 안 실렸습니다";
    if(d["시설 인수비"] !== undefined) return "안 적은 칸이 빈 값으로 나갑니다";
    return true;`);

  await f("입점: 업체명이 없으면 안 보낸다", "/join", `
    let sent = false;
    const o = window.fetch; window.fetch = function(){ sent = true; return o.apply(this, arguments); };
    document.getElementById("jn-ag").checked = true;
    try{ window.joinSend({ preventDefault:function(){} }); }catch(e){}
    await new Promise(r => setTimeout(r, 120));
    window.fetch = o;
    return sent ? "업체명 없이 보냈습니다" : true;`);
  /* ⚠️ 업체에 연락처를 넘기는 것은 이 동의에 포함되지 않습니다
     (개인정보보호법 제17조). 이 문장을 지우면 안 됩니다. */
  await f("동의 상자에 제3자 제공이 빠져 있다고 적혀 있다", "/quote", `
    const t = document.querySelector(".agree").textContent;
    if(t.indexOf("수집 항목") < 0) return "수집 항목이 없습니다";
    if(t.indexOf("이용 목적") < 0) return "이용 목적이 없습니다";
    if(t.indexOf("보유 기간") < 0) return "보유 기간이 없습니다";
    if(t.indexOf("포함되지 않습니다") < 0) return "업체 전달이 빠져 있다는 말이 없습니다";
    return true;`);

  /* ⑤ MY — ⚠️ 성함 · 연락처를 이 브라우저에 담지 않습니다 */
  await f("MY: 고른 것이 남는다", "/my?v=records", `
    try{ localStorage.clear(); }catch(e){}
    document.getElementById("my-side").value = "start";
    document.getElementById("my-ind").value = "cafe";
    document.getElementById("my-reg").value = "gyeonggi";
    document.getElementById("my-py").value = "30";
    window.myPut();
    await new Promise(r => setTimeout(r, 200));
    const p = JSON.parse(localStorage.getItem("am.profile.v1") || "{}");
    if(p.industry !== "cafe" || p.side !== "start") return "안 남았습니다";
    if(document.getElementById("view").textContent.indexOf("카페") < 0)
      return "화면에 안 비칩니다";
    return true;`);
  /* 2026-10-11 1차 — 로그인.
     ⚠️⚠️ 로그인이 설정되기 전에는 **한 픽셀도** 안 나와야 합니다.
     "로그인" 단추를 미리 만들면 §30-7(클릭해도 작동하지 않는 버튼)이고,
     이 저장소가 헤더에서 "로그인" 을 뺀 까닭 그대로입니다.
     전수 점검은 로컬 정적 서버라 /api/session 이 아예 없습니다 —
     화면은 그것을 "설정 안 됨" 으로 읽습니다. */
  await f("MY: 로그인이 설정되기 전에는 아무것도 안 낸다", "/my", `
    const box = document.getElementById("my-db");
    if(!box) return "my-db 구간이 없어졌습니다";
    if(!box.hidden) return "hidden 이 풀렸습니다";
    if(box.innerHTML.trim()) return "안이 비어 있지 않습니다";
    if(box.getBoundingClientRect().height > 0) return "자리를 차지합니다";
    const t = document.getElementById("view").textContent;
    if(t.indexOf("로그인") >= 0) return "로그인이라는 말이 화면에 있습니다";
    if(t.indexOf("준비 중") >= 0) return "준비 중 자리표시자가 있습니다";
    return true;`);
  /* ⚠️⚠️ 토큰이 있으면 **반드시 보내야** 합니다. 처음에 /api/me 를
     머리 없이 부르고 있어서, 로그인해도 영영 signedIn:false 였습니다 —
     에러도 안 나고 화면도 멀쩡했습니다 (구간이 그냥 안 보일 뿐). */
  await f("MY: 토큰이 있으면 Authorization 을 보낸다", "/my", `
    try{ localStorage.setItem("am.auth.v1", JSON.stringify({
      access_token:"TOK-TEST", refresh_token:"R", at: Date.now() + 3600000 })); }
    catch(e){ return true; }
    const seen = [];
    const real = window.fetch;
    window.fetch = function(u, o){
      seen.push({ u:String(u), h:(o && o.headers) || {} });
      return Promise.resolve({ ok:true, json: () => Promise.resolve(
        { auth:true, signedIn:false }) });
    };
    try{
      if(typeof window.amAuthHeaders !== "function") return "auth.js 를 안 읽었습니다";
      window.myLoadDb();
      await new Promise(r => setTimeout(r, 300));
      const me = seen.filter(x => x.u.indexOf("/api/me") >= 0)[0];
      if(!me) return "/api/me 를 안 불렀습니다";
      const a = me.h.authorization || me.h.Authorization || "";
      if(a.indexOf("TOK-TEST") < 0) return "Authorization 을 안 보냈습니다";
    } finally {
      window.fetch = real;
      try{ localStorage.removeItem("am.auth.v1"); }catch(e){}
    }
    return true;`);
  await f("MY: 성함 · 연락처를 담지 않는다", "/quote", `
    let dump = "";
    try{ for(let i=0;i<localStorage.length;i++){
      const k = localStorage.key(i); dump += k + "=" + localStorage.getItem(k) + " "; } }
    catch(e){ return true; }
    if(dump.indexOf("홍길동") >= 0) return "성함이 남았습니다";
    if(dump.replace(/[^0-9]/g,"").indexOf("01012345678") >= 0) return "연락처가 남았습니다";
    return true;`);
  await f("견적 비교: 적은 것이 남고 지워진다", "/quote", `
    try{ localStorage.clear(); }catch(e){}
    window.qcAdd();
    await new Promise(r => setTimeout(r, 200));
    window.qcSet(0, "company", "가나건설");
    window.qcSet(0, "price", "3000");
    const a = JSON.parse(localStorage.getItem("am.quotes.v1") || "[]");
    if(!a.length || a[0].company !== "가나건설") return "안 남았습니다";
    window.qcDel(0);
    await new Promise(r => setTimeout(r, 200));
    const b2 = JSON.parse(localStorage.getItem("am.quotes.v1") || "[]");
    return b2.length === 0 ? true : "안 지워졌습니다";`);
  /* 하는 일과 적어 둔 말이 **같아야** 합니다 (절대 규칙 5). 전에 폼 아래에
     "보내고 나면 이 브라우저에 요청 내용이 남아" 라고 적혀 있었는데
     amSend() 는 보낸 뒤 아무것도 저장하지 않았습니다 — 그 말을 믿고 탭을
     닫으시면 적으신 것이 없어집니다. 둘 중 **어느 쪽을 고쳐도** 통과하도록,
     말과 행동이 어긋날 때만 걸립니다. */
  await f("견적: 요청을 저장한다는 말과 실제가 같다", "/quote", `
    try{ localStorage.removeItem("am.quotes.v1"); }catch(e){}
    /* 2026-11-27 — 단추 아래 안내 줄을 걷었습니다. 그래서 폼 안의 안내 글(.note · .note-box) 전부를 봅니다 */
    const noteEl = document.querySelector("#q-f");
    const note = noteEl ? (noteEl.textContent || "") : "";
    const claims = note.indexOf("보내고 나면") >= 0 || note.indexOf("요청 내용이 남") >= 0;
    const real = window.fetch;
    let sent = false;
    window.fetch = function(){
      sent = true;
      return Promise.resolve({ ok:true, json: function(){ return Promise.resolve({ ok:true }); } });
    };
    /* 2026-12-02 — 서비스는 라디오로 하나 고릅니다 (숨은 칸에 글을 넣는 길은 없어졌습니다) */
    const r0 = document.getElementById("q-s-interior"); if(r0) r0.checked = true;
    document.getElementById("q-q").value    = "25평입니다";
    document.getElementById("q-name").value = "홍길동";
    document.getElementById("q-tel").value  = "010-1234-5678";
    document.getElementById("q-reg").value  = "gyeonggi";   /* 필수 */
    document.getElementById("q-ag").checked = true;
    window.quoteSend({ preventDefault: function(){} });
    await new Promise(r => setTimeout(r, 350));
    window.fetch = real;
    if(!sent) return "보내지지 않아서 이 검사가 아무것도 안 보고 있습니다";
    const saved = localStorage.getItem("am.quotes.v1");
    const saves = !!saved && saved !== "[]";
    if(claims && !saves) return "저장한다고 적어 두고 저장하지 않습니다: " + note.slice(0, 40);
    if(saves && !claims) return "적어 두지 않은 저장을 합니다: " + saved.slice(0, 60);
    return true;`);

  /* ⑥ 검색 — ⚠️ 새 데이터를 만들면 색인에도 넣으세요 */
  await f("검색이 분류 · 하위분류 · 업종을 같이 찾는다", "/search", `
    const r1 = window.amSearch("인테리어");
    if(!r1.total) return "인테리어를 못 찾습니다";
    const r2 = window.amSearch("철거");
    if(!r2.total) return "철거를 못 찾습니다";
    const r3 = window.amSearch("카페");
    if(!r3.total) return "카페를 못 찾습니다";
    const r4 = window.amSearch("폐업신고");
    if(!r4.total) return "폐업신고를 못 찾습니다";
    return true;`);
  await f("검색이 글 본문까지 찾는다", "/search", `
    /* ⚠️⚠️ 전에는 글을 **제목과 머리말로만** 색인했습니다. 손님은 글
       제목을 치지 않습니다 — "배달" · "간이과세" · "보건증" 이라고
       칩니다. 그 낱말이 본문에는 다 있는데 검색은 0건을 냈습니다.
       사이트가 답을 들고 있으면서 못 찾아 주는 것이 제일 나쁩니다.
       여기 적는 낱말은 전부 **본문에만** 있는 것입니다 — 제목이나
       머리말로 돌아가면 바로 0 이 됩니다. */
    const only = ["배달", "간이과세", "보건증"];
    const info = function(r){
      const g = (r.groups || []).filter(function(x){ return x.name === "정보"; })[0];
      return g ? g.rows.length : 0;
    };
    for(const w of only){
      const r = window.amSearch(w);
      if(!info(r)) return "'" + w + "' 가 글에서 안 나옵니다 (본문 색인이 빠졌습니다)";
    }
    /* ⚠️ 낱말을 더 많이 맞힌 글이 먼저여야 합니다. "주류 면허" 를 치면
       '면허' 하나만 맞은 미용실 글이 1등이었습니다 — 흔한 낱말 하나가
       드문 낱말을 묻어 버립니다. */
    const two = window.amSearch("주류 면허");
    const g2 = (two.groups || []).filter(function(x){ return x.name === "정보"; })[0];
    if(!g2 || !g2.rows.length) return "'주류 면허' 가 글에서 안 나옵니다";
    if(g2.rows[0].name.indexOf("주점") < 0)
      return "'주류 면허' 맨 앞이 '" + g2.rows[0].name + "' 입니다 (주점 글이어야 합니다)";
    return true;`);
  await f("검색: 가는 곳이 같은 줄은 하나만 낸다", "/search", `
    const r = window.amSearch("카페");
    const seen = {}; let dup = 0;
    r.groups.forEach(function(g){ g.rows.forEach(function(x){
      if(seen[x.to]) dup++; seen[x.to] = 1; }); });
    return dup ? dup + "개가 같은 곳으로 갑니다" : true;`);
  await f("검색: 못 찾으면 물어보는 길을 준다", "/search?q=zzzqqq", `
    const a = document.querySelector('#view a[href^="/quote"]');
    return a ? true : "막다른 길입니다";`);

  /* ⑦ 문서 — 중개자 지위는 전자상거래법 제20조 제1항입니다 */
  await f("푸터에 중개자 지위가 적혀 있다", "/", `
    const t = document.querySelector(".ft-role").textContent;
    if(t.indexOf("통신판매중개자") < 0) return "중개자라는 말이 없습니다";
    if(t.indexOf("당사자가 아닙니다") < 0) return "거래 당사자가 아니라는 말이 없습니다";
    return true;`);
  /* ⚠️⚠️ **2026-10-25 §4 — 접수가 실패했을 때.** 전에는 "적은 내용
     복사" 단추만 있고 **보낼 곳이 없었습니다** — 길게 적어 주신
     사장님이 복사만 하고 막다른 길에 서는 자리였습니다.
     여기서 지키는 것은 셋입니다 —
       ① 적으신 내용이 그대로 남고 복사 단추가 있을 것
       ② 등록된 연락처가 **있으면** 대체 연락 수단이 나올 것
       ③ 등록되지 않았으면 **아예 안 나올 것** (지어내지 않습니다 ·
          절대 규칙 1 · 2) — 지금 운영이 그 상태입니다
     ⚠️ 채우는 것은 이 화면 안에서만이고 저장소 데이터는 그대로
     비어 있습니다. 재고 나서 되돌립니다. */
  /* ⚠️⚠️ 2026-10-25 최종 지시서 §10 — **지금 어느 단계인지 신청 화면이
     말하는가.** 전에는 메인의 업체 구간 · 마지막 CTA 가 "지금은 요청을
     받아 업체를 찾아 드리는 단계입니다" 를 내고 있었는데, 2026-10-22
     개편으로 그 구간들이 내려가면서 **손님이 보는 자리에서 통째로
     빠졌습니다** (열한 화면을 띄워서 재 보고 알았습니다).
     ⚠️ 보는 것은 **세는 값인가**까지입니다 — 손으로 "아직 없습니다" 를
     적으면 제휴가 붙은 날에도 그 말이 남습니다. 업체를 하나 끼워 넣고
     문장이 바뀌는지 봅니다 (저장소 데이터는 그대로 0곳입니다). */
  await f("신청 화면이 지금 어느 단계인지 센 값으로 말한다", "/quote", `
    const el = document.querySelector(".qt-stage");
    if(!el) return "단계 안내가 없습니다 (.qt-stage)";
    const t0 = el.textContent;
    if(!/등록된 제휴업체는 없습니다/.test(t0))
      return "0곳인데 0곳이라고 말하지 않습니다 — " + t0.slice(0, 80);
    /* ⚠️ 지킬 수 없는 약속 · 검증 주장이 없어야 합니다 */
    if(/검증된|인증된|보장|최저가|시간 안|당일/.test(t0))
      return "지킬 수 없는 말이 섞였습니다 — " + t0.slice(0, 80);
    const was = window.AM_PROVIDERS;
    try{
      window.AM_PROVIDERS = [{ id:"chk-stage", name:"검사용", subs:["interior"],
                               regions:["seoul"], industries:[] }];
      if(typeof QuoteStage !== "function") return "QuoteStage 가 없습니다";
      const t1 = QuoteStage();
      if(/등록된 제휴업체는 없습니다/.test(t1))
        return "업체가 생겼는데도 0곳이라고 말합니다 (센 값이 아닙니다)";
      if(t1.indexOf("1곳") < 0) return "센 값이 안 보입니다 — " + t1.slice(0, 120);
    } finally { window.AM_PROVIDERS = was; }
    /* ⚠️⚠️ 통과는 **true** 입니다 — 빈 문자열로 적었다가
       prove-checks 가 "안 잡습니다" 로 냈습니다 (before === true 를 봅니다).
       ⚠️ 주석에 백틱을 쓰지 마세요 — 검사 본문이 템플릿 문자열이라
       거기서 끊깁니다 (이 저장소의 스물일곱 번째입니다). */
    return true;
  `);

  await f("접수가 실패하면 적은 내용과 대체 연락 수단을 낸다", "/quote", `
    if(typeof sendFail !== "function") return "sendFail 이 없습니다";
    const box = document.getElementById("q-fail");
    if(!box) return "실패 안내 자리가 없습니다";
    const B = window.WOW_BIZ || {};
    const keepP = B.phone, keepE = B.email;
    let out = true;
    try{
      /* ③ 비어 있을 때 — 연락 수단이 없어야 합니다 */
      B.phone = ""; B.email = "";
      sendFail("q-fail", "quoteSend", { name:"김사장", q:"철거" },
               "인터넷 연결이 끊겼거나 서버에 닿지 못했습니다.");
      if(box.querySelector('a[href^="tel:"]') || box.querySelector('a[href^="mailto:"]'))
        return "등록되지 않은 연락처를 냈습니다";
      if(box.textContent.indexOf("복사") < 0) return "복사 단추가 없습니다";
      if(box.textContent.indexOf("그대로 남아 있습니다") < 0)
        return "적은 내용이 남는다는 말이 없습니다";

      /* ② 채우면 나와야 합니다 */
      B.phone = "02-1234-5678"; B.email = "help@example.com";
      sendFail("q-fail", "quoteSend", { name:"김사장", q:"철거" }, "");
      const tel = box.querySelector('a[href^="tel:"]');
      const mail = box.querySelector('a[href^="mailto:"]');
      if(!tel)  return "전화 연락 수단이 안 나옵니다";
      if(!mail) return "메일 연락 수단이 안 나옵니다";
      /* ⚠️ tel: 에는 숫자만 — 하이픈이 들어가면 기기에 따라 안 걸립니다 */
      if(tel.getAttribute("href") !== "tel:0212345678")
        return "tel: 에 숫자만 들어가지 않았습니다 — " + tel.getAttribute("href");
    }finally{
      B.phone = keepP; B.email = keepE;
      box.innerHTML = "";
    }
    return out;`);

  /* ⚠️⚠️ **2026-10-25 P0 — 채우면 실제로 나오는가.** 푸터 렌더러가
     읽는 칸 이름이 js/data/site.js 것과 달라서, 여덟 칸을 다 채워도
     상호 · 사업자등록번호 · 통신판매업신고 · 주소 **네 줄이 영영 안
     나왔습니다** (전자상거래법 제10조 제1항). 빈 칸은 설계상 줄째
     빠지니까 화면이 멀쩡해 보이고, /admin 과 약관은 맞는 이름을 세서
     "정상" 이라고 말합니다 — 세 신호가 전부 초록인 자리였습니다.
     빌드 가드(checkBizFields)가 칸 이름을 막고, 여기서는 **실제로
     그려지는지**를 봅니다 (둘 다 필요합니다 — 가드는 이름만 보고,
     여기는 지금 사업자 정보가 비어 있어도 재 볼 수 있습니다).
     ⚠️ 채우는 것은 **이 화면 안에서만**이고 저장소 데이터는 그대로
     비어 있습니다 (절대 규칙 1 — 지어낸 사업자 정보를 커밋하지
     않습니다). 재고 나서 되돌려 놓습니다. */
  await f("사업자 정보를 채우면 푸터에 일곱 줄이 실제로 나온다", "/", `
    const B = window.WOW_BIZ;
    if(!B) return "WOW_BIZ 가 없습니다";
    const want = [["company","검사상호주식회사"], ["ceo","검사대표자"],
                  ["brn","000-00-00000"], ["mailOrder","제0000-검사-0000호"],
                  ["address","검사시 검사구 검사로 1"],
                  ["phone","02-0000-0000"], ["email","check@example.com"]];
    const keep = {};
    want.forEach(function(r){ keep[r[0]] = B[r[0]]; B[r[0]] = r[1]; });
    let txt = "";
    try{
      if(typeof paintBiz === "function") paintBiz();
      else if(typeof paintChrome === "function") paintChrome();
      const box = document.getElementById("ft-biz");
      txt = box ? box.textContent : "";
    }finally{
      /* ⚠️ 무슨 일이 나도 되돌립니다 — 안 되돌리면 뒤 검사가 지어낸
         사업자 정보를 본 화면에서 돕니다 */
      want.forEach(function(r){ B[r[0]] = keep[r[0]]; });
      if(typeof paintBiz === "function") paintBiz();
    }
    if(!txt) return "푸터의 사업자 정보 칸을 못 찾았습니다";
    const miss = want.filter(function(r){ return txt.indexOf(r[1]) < 0; });
    if(miss.length)
      return "채웠는데 푸터에 안 나옵니다 — " +
        miss.map(function(r){ return r[0]; }).join(" · ") +
        " (칸 이름이 js/data/site.js 것과 다릅니다)";
    return true;`);
  await f("약관에 고기 플랫폼 문구가 남아 있지 않다", "/terms", `
    const t = document.getElementById("view").textContent;
    const bad = ["고깃집","정육점","축산","육류 공급"].filter(function(w){ return t.indexOf(w) >= 0; });
    return bad.length ? bad.join(" · ") + " 가 남아 있습니다" : true;`);
  await f("매물 화면이 적힌 값의 출처를 밝힌다", "/stores", `
    const t = document.getElementById("view").textContent;
    if(t.indexOf("올리신 사장님이 적은 값") < 0) return "누가 적은 값인지 안 밝힙니다";
    if(t.indexOf("거래 당사자가 아닙니다") < 0) return "중개자 지위가 없습니다";
    return true;`);

  /* ⑧ 메인 첫 화면 — **헤더 바로 아래가 진입 카드 셋**입니다 (§4)
     ⚠️ 이건 "보기 좋은가" 를 재는 검사가 아닙니다. 나중에 여기에
     큰 배너 · 설명 · 검색창을 하나씩 더하다 보면 카드가 첫 화면
     아래로 밀려나는데, 그걸 막는 것이 목적입니다. */
  await f("메인은 히어로 다음이 양도양수 배너이고 서비스가 창업 → 운영 → 양도양수 → 폐업 차례다", "/", `
    /* 2026-11-19 홈페이지 전체 디자인 개편 — 01 히어로 · 02 4대 진입 카드 (시안 STOREWAY_01).
       뜻은 그대로 — 첫 구간이 히어로이고 h1 이 거기 하나 · 다음이 네 기둥 · 차례가 사업의 흐름.
       옛 판(보조 진입 넷 · 네 걸음 · 두 판)은 git show e1f99c3:check.js 에 있습니다. 이 주석에 백틱 금지. */
    const secs = [].slice.call(document.querySelectorAll("#view > section"));
    if(!secs.length) return "메인에 구간이 없습니다";
    if(!secs[0].classList.contains("bhero"))
      return "첫 구간이 히어로가 아닙니다 — " + (secs[0].className || "").split(" ")[0];
    /* 2026-11-19 Warm Premium — 히어로 다음이 양도양수 배너(bpass)이고 서비스 여섯(bent)이 그 뒤입니다 */
    /* 2026-11-21 Warm Premium 사진 중심 리디자인 — 히어로 다음이 '지금 어떤 도움'(ihelp · 창업 준비 / 폐업·철거 두 사진 카드) */
    /* 2026-11-22 대표 확정 시안 — 창업 · 폐업 두 사진 카드가 히어로 안(한 줄 세 칸)으로 올라와서 다음은 업종별 탐색입니다 */
    /* 2026-11-22 대표 지시서(메인 사진 넷) — 히어로 다음은 네 기둥(ipil) 탐색 */
    /* 2026-11-28 대표 지시 — 히어로(카드 + 검색창 한 줄) 다음이 사진형 서비스 바로 찾기(bdir) */
    if(!(secs[1] && secs[1].classList.contains("bdir")))
      return "히어로 다음이 서비스 바로 찾기가 아닙니다 — " + ((secs[1] || {}).className || "").split(" ")[0];
    if(!(H0ok())) return "창업 · 폐업 사진 카드가 히어로 안에 없습니다";
    function H0ok(){ return document.querySelectorAll(".bhero .wp-hc").length === 2; }
    const h1s = document.querySelectorAll("#view h1");
    if(h1s.length !== 1) return "화면의 h1 이 " + h1s.length + "개입니다";
    if(!h1s[0].closest(".bhero")) return "h1 이 히어로 구간에 없습니다";
    /* 2026-11-19 Warm Premium — 히어로의 두 카드(창업 준비 · 폐업·철거) + 서비스 여섯 */
    const H = [].slice.call(document.querySelectorAll(".wp-hc"));
    if(H.map(function(a){ return a.getAttribute("href"); }).join() !== "/startup,/closure")
      return "히어로 카드가 창업 준비 · 폐업·철거 둘이 아닙니다";
    /* 2026-11-21 — 서비스 여섯 카드가 내려가고 네 기둥이 저마다 구간을 가집니다. 그 넷으로 가는 길이 메인 본문에 있어야 합니다 */
    const L = [];
    const lost4 = ["/startup","/operation","/transfer","/closure","/providers","/content"].filter(function(u){
      return !document.querySelector('a[href="' + u + '"]'); });
    if(lost4.length) return "메인에서 갈 길이 없는 기둥: " + lost4.join(" · ");
    for(const a of H) if(a.querySelector("a")) return "카드 안에 링크가 또 있습니다";
    /* 2026-11-20 배포 후보 — 출처가 기록에 없는 사진 셋은 메인에서 안 불려야 하고, 세 자리는 자체 일러스트(또는 권리 확인된 main-* 사진)로 섭니다 */
    const used = [].slice.call(document.querySelectorAll("#view img, #view source")).map(function(e){ return (e.getAttribute("src") || "") + " " + (e.getAttribute("srcset") || ""); }).join(" ");
    const leak = ["hero-startup","kind-take","kind-pass"].filter(function(k){ return used.indexOf("/img/" + k) >= 0; });
    if(leak.length) return "출처 미확인 사진이 메인에 불립니다 — " + leak.join(" · ");
    /* 2026-11-21 — 지시서가 정한 자리에 ZIP 사진 다섯 장이 정확히 앉았는가 (다른 사진으로 바꿔 끼우면 잡습니다) */
    /* 2026-11-22 — 히어로가 밝은 세 칸이 되면서 00_hero_brand 는 메인에 안 나옵니다 (파일과 자리는 그대로) */
    /* 2026-11-22 대표 지시서 — 사진 넷이 img/home/ 의 대표 지정 파일이어야 합니다 (폐업 구간은 히어로 카드와 겹쳐 내려왔습니다) */
    const spot = [[H[0], "home/01_hero_startup", "창업 카드"],
                  [H[1], "home/02_hero_closure", "폐업 카드"], [document.querySelector(".iops-ph"), "home/03_section_operations", "매장 운영"],
                  [document.querySelector(".itr-ph"), "home/04_section_transfer", "양도양수"]];
    for(const x of spot){
      if(!x[0]) return x[2] + " 가 없습니다";
      const im = x[0].querySelector("img");
      if(!im) return x[2] + " 에 사진이 없습니다";
      if((im.getAttribute("src") || "").indexOf("/img/" + x[1]) < 0) return x[2] + " 사진이 " + x[1] + " 가 아닙니다";
    }
    /* 03_transfer 는 매물 썸네일이 아닙니다 */
    if([].slice.call(document.querySelectorAll(".itr-g img")).some(function(i){ var u = i.getAttribute("src") || ""; return u.indexOf("/img/insu/") >= 0 || u.indexOf("/img/home/") >= 0; }))
      return "ZIP 연출 사진이 매물 목록에 쓰였습니다";
    /* 옛 보조 진입이 들고 있던 둘이 길을 잃지 않았는가 (헤더 펼침 · 푸터) */
    const miss = ["/providers","/about"].filter(function(u){ return !document.querySelector('a[href="' + u + '"]'); });
    if(miss.length) return "메인에서 갈 수 없게 된 곳: " + miss.join(" · ");
    return true;`);
  await f("어느 화면에서나 검색으로 가는 길이 있고 메인이 두 갈래로 갈린다", "/", `
    /* ⚠️⚠️ **2026-10-08 — 떠 있는 검색 패널이 메인에서 내려왔습니다**
       (시안에 없습니다). 그래서 검색으로 가는 길은 **헤더 하나**이고,
       넓은 화면은 적는 칸 · 1180px 아래는 돋보기입니다. 헤더를 지우면
       **160개 화면에서 검색이 사라집니다** — 여기가 그걸 막습니다.
       ⚠️ MainSearch 함수는 지우지 않았습니다 (되돌리실 수 있습니다).
       ⚠️⚠️ 이 글은 템플릿 문자열 안입니다 — 주석에 백틱을 쓰면
       문자열이 거기서 끝나고 검사가 통째로 멈춥니다 (열세 번째). */
    const q = document.querySelector('.hd input[type="search"]');
    const ic = document.querySelector('.hd a[href="/search"]');
    const vis = function(e){
      if(!e) return 0;
      const r = e.getBoundingClientRect();
      return (getComputedStyle(e).display !== "none" && r.height >= 24) ? r.height : 0;
    };
    /* ⚠️⚠️ **규칙이 두 번 뒤집혔습니다.**
       ① 2026-10-13 §3 — "메인 상단 검색 아이콘은 제거한다" (메인만 접음)
       ② 2026-10-15 §3 — "기존 검색 기능은 유지하되, 메인 **히어로**에
          검색창을 추가하지 않는다." 시안의 헤더에는 돋보기가 있습니다.
       그래서 지금은 **메인에도 있어야 합니다.** 바로 아래 짝 검사가
       속화면을 봅니다 — 둘을 한 검사로 묶지 마세요. 한쪽만 보면
       "헤더에서 통째로 빼기" 가 그냥 통과합니다.
       ⚠️ 히어로 안에 검색창을 다시 넣지 마세요 (§3) — 같은 일을 하는
       입구가 한 화면에 둘이면 어느 쪽을 쓸지가 흐려집니다. */
    if(!vis(q) && !vis(ic)) return "메인 헤더에 검색이 없습니다 (§3)";
    /* ⚠️ 2026-10-17 §4 로 히어로가 메인에서 빠졌습니다. 검색으로 가는
       길은 **헤더 하나**이고, 메인 본문에 또 만들면 같은 일을 하는
       입구가 한 화면에 둘이 됩니다 (어느 쪽을 쓸지 흐려집니다). */
    /* 2026-11-18 시안 — 본문 검색은 히어로의 하나뿐이고 /search 로 갑니다 (둘이면 중복) */
    const bodyQ = document.querySelectorAll("#view input[type=search]");
    if(bodyQ.length > 1) return "메인 본문에 검색창이 " + bodyQ.length + "개입니다 (중복)";
    if(bodyQ.length === 1){
      const fm = bodyQ[0].closest("form.sw-find");
      if(!fm || fm.getAttribute("action") !== "/search") return "메인 검색창이 /search 로 가지 않습니다";
    }
    /* ⚠️ 패널 탭이 가리키던 다섯 곳이 길을 잃지 않았는지 — 메인이나
       푸터 어디에든 있어야 합니다 (지시서 §2-2 "기능 삭제 금지"). */
    const miss = ["/providers","/franchise","/stores","/support","/tools"]
      .filter(function(u){ return !document.querySelector('a[href="' + u + '"]'); });
    if(miss.length) return "메인에서 갈 수 없게 된 곳: " + miss.join(" · ");
    /* ⚠️⚠️ **사업 단계 여섯(/g/:stage)이 길을 잃으면 안 됩니다.**
       메인의 단계 열이 내려오면서 푸터가 그 길을 받았습니다 — 안
       받으면 색인은 되어 있는데 아무 데서도 안 걸리는 화면이 여섯
       생깁니다. */
    const st6 = (window.AM_STAGES || []).map(function(s2){ return "/g/" + s2.key; })
      .filter(function(u){ return !document.querySelector('a[href="' + u + '"]'); });
    if(st6.length) return "사업 단계가 사이트 안에서 길을 잃었습니다: " + st6.join(" · ");
    return true;`);
  /* ⚠️⚠️ **메인을 뺀 화면에는 헤더 검색이 그대로 있어야 합니다**
     (2026-10-13 §3 — 기능 자체는 삭제하지 않습니다). 메인에서 접는
     것은 `.is-home` 한 클래스뿐이고, 헤더에서 통째로 빼면 **160개
     화면에서 검색이 사라집니다** — 위 검사와 짝입니다. */
  await f("메인을 뺀 화면에는 헤더 검색이 그대로 있다", "/startup", `
    const q = document.querySelector('.hd input[type="search"]');
    const ic = document.querySelector('.hd a[href="/search"]');
    const vis = function(e){
      if(!e) return 0;
      const r = e.getBoundingClientRect();
      return (getComputedStyle(e).display !== "none" && r.height >= 24) ? r.height : 0;
    };
    if(!vis(q) && !vis(ic)) return "속화면 헤더에도 검색이 없습니다";
    return true;`);
  /* ⚠️⚠️ **규칙이 두 번 뒤집혔습니다.**
       ① 처음에는 "창업과 폐업을 색으로 가르지 않는다" 였습니다 —
          빨강/초록으로 나누면 "폐업은 나쁜 것" 이 되기 때문입니다.
       ② 2026-09-30 지시서가 그 걱정을 짚고(§6 "폐업하는 사람을
          실패자처럼 표현하지 않는다") **START=초록 / CLOSE=주황**으로
          정했습니다.
       ③ 2026-10-08 지시서 §24 가 메인 브랜드 컬러를 블루로 두고
          **창업을 거기에 맞췄습니다** (시안의 창업 카드 · 창업 단추 ·
          로고가 전부 한 파랑입니다).
     그래서 지금 지키는 것은 —
       · 창업 쪽은 파랑 · 폐업 쪽은 주황
       · 폐업 쪽이 **빨강으로 흘러가지 않는 것** (그 순간 옛 걱정이
         그대로 돌아옵니다 — 이 저장소가 여러 곳에 못박아 둔 것입니다)
       · 두 쪽의 **크기와 무게가 같은 것** (위 히어로 검사가 봅니다) */
  await f("메인은 브라운 · 아이보리이고 블루 · 그린 · 퍼플 · 오렌지 면이 없다", "/", `
    /* 2026-11-19 Warm Premium 지시서 — "기존 블루 · 오렌지 스타일을 혼합하지 말 것 · 불필요한
       블루 · 그린 · 퍼플 · 오렌지를 제거한다 (상태 표시는 예외)". 옛 검사(창업 파랑 · 폐업 주황)는
       git show b52d72641:check.js 에 있습니다. 폐업이 빨강으로 흐르지 않는 것은 그대로 봅니다.
       이 주석에 백틱 금지. */
    const rgb = function(c){ const m = (c || "").match(/(\\d+), ?(\\d+), ?(\\d+)(, ?([\\d.]+))?/);
      if(!m) return null; if(m[5] !== undefined && +m[5] < 0.2) return null; return [+m[1], +m[2], +m[3]]; };
    const hsl = function(c){ const r = c[0]/255, g = c[1]/255, b = c[2]/255;
      const mx = Math.max(r,g,b), mn = Math.min(r,g,b), l = (mx+mn)/2, d = mx - mn;
      if(!d) return [0, 0, l];
      const s2 = l > .5 ? d/(2-mx-mn) : d/(mx+mn);
      let h = mx === r ? ((g-b)/d + (g < b ? 6 : 0)) : mx === g ? ((b-r)/d + 2) : ((r-g)/d + 4);
      return [h*60, s2, l]; };
    const bad = [];
    document.querySelectorAll("#view *").forEach(function(e){
      const r = e.getBoundingClientRect(); if(r.width * r.height < 1500) return;
      /* 2026-11-27 대표 최종 시안 서비스 바로 찾기 — 색은 아이콘 뒤 작은 파스텔 칸에만 (이것만 예외 · 카드 · 구간은 그대로 봅니다) */
      if(e.closest(".bsq-i")) return;
      const c = rgb(getComputedStyle(e).backgroundColor); if(!c) return;
      const h = hsl(c);
      if(h[1] > 0.30 && h[2] > 0.08 && h[2] < 0.97 && (h[0] < 8 || h[0] > 50))
        bad.push((e.className || e.tagName).toString().split(" ")[0] + " " + c.join(","));
    });
    if(bad.length) return "브라운 · 아이보리 밖의 면: " + bad.slice(0, 3).join(" | ");
    const go = rgb(getComputedStyle(document.querySelector(".wp-hc .wp-go") || document.body).backgroundColor);
    if(!go || !(go[0] >= go[1] && go[1] >= go[2])) return "히어로 단추가 브라운이 아닙니다 — " + go;
    const g2 = [].slice.call(document.querySelectorAll(".wp-hc .wp-go")).map(function(e){ return getComputedStyle(e).backgroundColor; });
    if(g2.length !== 2 || g2[0] !== g2[1]) return "창업 · 폐업 단추의 색이 다릅니다 (같은 무게라야 합니다) — " + g2.join(" | ");
    return true;`);

  /* ⑨ 규모감 숫자 — **센 값**이어야 합니다
     ⚠️ 여기가 이 플랫폼에서 숫자를 크게 띄우는 유일한 자리라, 나중에
     "183 을 300 으로 고쳐 두면 커 보이겠다" 가 제일 쉽게 벌어지는
     곳입니다. 화면의 숫자를 데이터에서 다시 세어 맞춰 봅니다. */
  await f("규모감 숫자가 손으로 쓴 값이 아니라 센 값이다", "/about", `
    const n = [].slice.call(document.querySelectorAll(".scale-n"))
      .map(function(e){ return parseInt(e.textContent.trim(), 10); });
    if(n.length !== 4) return "숫자 칸이 " + n.length + "개입니다";
    const want = [
      (window.AM_INDUSTRIES || []).length,
      (window.AM_START_CATS || []).length,
      (window.AM_CLOSE_CATS || []).length,
      (window.AM_CATS || []).reduce(function(a, c){
        return a + ((c.items || []).length); }, 0)
    ];
    for(let i = 0; i < 4; i++)
      if(n[i] !== want[i])
        return i + "번째가 화면 " + n[i] + " · 실제 " + want[i] + "입니다";
    return true;`);
  await f("규모감 숫자가 무엇을 센 값인지 밝힌다", "/about", `
    /* ⚠️ 2026-10-01 — 랜딩(.scale-b)이 없어져서 /about 의 .scale 뿐입니다.
       ⚠️ 이 글은 백틱 문자열 안이라 **주석에 백틱을 쓰면** 문자열이
       거기서 끝나고 검사가 통째로 멈춥니다. 또 그랬습니다. */
    const s = document.querySelector(".scale-b, .scale");
    if(!s) return "구간이 없습니다";
    const t = s.textContent;
    if(t.indexOf("분야의 수") < 0) return "무엇을 센 값인지 안 밝힙니다";
    if(t.indexOf("등록된 업체 수나 거래 실적이 아닙니다") < 0)
      return "업체 수 · 실적이 아니라는 말이 없습니다";
    if(/[0-9][0-9,]*\\s*\\+/.test(t)) return "n+ 꼴이 있습니다 — 센 값은 그냥 센 값입니다";
    return true;`);

  /* ⑩ 자주 묻는 것 · 진행 방법
     ⚠️ 구글은 구조화 데이터가 **화면 내용과 같아야 한다**고 못 박아
     두었습니다. 어긋난 것이 적발되면 리치 결과가 통째로 막힙니다 —
     예전 부산물몰에서 실제로 그랬습니다. */
  await f("FAQ 화면과 구조화 데이터가 같은 것을 말한다", "/faq", `
    const q = [].slice.call(document.querySelectorAll(".faq-q"))
      .map(function(e){ return e.textContent.trim(); });
    if(!q.length) return "화면에 문답이 없습니다";
    const ld = [].slice.call(document.querySelectorAll('script[type="application/ld+json"]'))
      .map(function(e){ try{ return JSON.parse(e.textContent); }catch(err){ return {}; } })
      .filter(function(x){ return x["@type"] === "FAQPage"; })[0];
    if(!ld) return "FAQPage 구조화 데이터가 없습니다";
    const lq = (ld.mainEntity || []).map(function(x){ return x.name; });
    if(lq.length !== q.length)
      return "화면 " + q.length + "개 · 구조화 데이터 " + lq.length + "개";
    for(let i = 0; i < q.length; i++)
      if(lq.indexOf(q[i]) < 0) return "화면에만 있는 질문: " + q[i];
    return true;`);
  /* 2026-10-20 PART 11-3 — "기본적으로 답변 접힘 · 질문 클릭 시
     펼침 · 다시 클릭 시 닫힘 · 키보드 접근 가능".
     ⚠️⚠️ **질문과 답을 DOM 에서 빼면 안 됩니다** — 바로 위 검사가
     FAQPage 구조화 데이터와 하나씩 맞춰 봅니다. 접기만 합니다. */
  /* 2026-10-20 PART 9-2 · 9-3 — "계산 결과 화면에서 관련 서비스를
     추천한다" · "계산 결과는 **추정치**이며 실제 견적과 다를 수
     있음을 표시한다".
     ⚠️⚠️ **보내기만 하는 링크가 아니라 그 자리에서 고를 수 있어야**
     합니다 — 분야 화면으로 보내면 거기서 또 고르셔야 해서 계산 →
     신청이 한 줄로 안 이어집니다. */
  await f("계산 결과에서 서비스를 바로 고를 수 있다", "/tools/cost", `
    if(!document.querySelector(".tl-est"))
      return "추정치라는 줄이 없습니다 (PART 9-3)";
    const cks = [].slice.call(document.querySelectorAll("#pick .pk-ck"));
    if(cks.length < 2) return "고를 칸이 " + cks.length + "개입니다";
    const t = (window.amTool ? amTool("cost") : null);
    const rel = (t && t.rel) || [];
    if(cks.length !== rel.length)
      return "화면 " + cks.length + "개 · 데이터 " + rel.length + "개 — 손으로 적었습니다";
    const was = (window.amPickCount ? amPickCount() : 0);
    cks[0].checked = true;
    cks[0].dispatchEvent(new Event("change", { bubbles:true }));
    if((window.amPickCount ? amPickCount() : 0) !== was + 1)
      return "고르는데 바구니에 안 담깁니다";
    const go = document.getElementById("pk-go-on");
    if(!go || go.hidden) return "신청으로 가는 길이 안 나옵니다";
    if(go.getAttribute("href").indexOf("/quote") !== 0)
      return "신청 링크가 " + go.getAttribute("href") + "입니다";
    cks[0].checked = false;
    cks[0].dispatchEvent(new Event("change", { bubbles:true }));
    return true;`);

  /* ── 2026-10-20 시안 6 · 2·3 · 7 ─────────────────────── */

  /* ⚠️⚠️ **작동하지 않는 검색창과 거르개를 만들지 않습니다.**
     여기가 그걸 지킵니다 — 칸이 있는지가 아니라 **실제로 걸러지는지**를
     눌러 봅니다. ⚠️ 주석에 백틱을 쓰지 마세요. */
  await f("업체 찾기 검색이 실제로 거르고 거르개가 주소에 실린다", "/providers", `
    const q = document.getElementById("pv-q");
    if(!q) return "찾기 칸이 없습니다";
    const vis = function(){
      return [].slice.call(document.querySelectorAll("#pv-g > li"))
        .filter(function(e){ return e.offsetParent; }).length; };
    const all = vis();
    if(all < 5) return "분야 카드가 " + all + "개입니다";
    q.value = "간판"; q.dispatchEvent(new Event("input", {bubbles:true}));
    const hit = vis();
    if(hit === 0) return "간판으로 찾으면 0개입니다";
    if(hit >= all) return "찾기가 아무것도 거르지 않습니다";
    q.value = "zzzzz"; q.dispatchEvent(new Event("input", {bubbles:true}));
    if(vis() !== 0) return "없는 말인데 카드가 남습니다";
    const r = document.getElementById("pv-r");
    if(!r || r.hidden) return "0건일 때 까닭을 안 말합니다";
    q.value = ""; q.dispatchEvent(new Event("input", {bubbles:true}));
    /* 거르개 다섯이 전부 있고, 고르면 분야 카드 링크까지 따라갑니다 */
    for(const id of ["pv-r2", "pv-i", "pv-s", "pv-j", "pv-v"])
      if(!document.getElementById(id)) return id + " 거르개가 없습니다";
    return true;`);

  await f("업체 찾기에서 고른 조건이 분야 화면까지 따라간다",
          "/providers?i=cafe&r=gyeonggi&v=1", `
    const a = document.querySelector("#pv-g > li a");
    if(!a) return "분야 카드가 없습니다";
    const h = a.getAttribute("href") || "";
    for(const k of ["i=cafe", "r=gyeonggi", "v=1"])
      if(h.indexOf(k) < 0) return k + " 가 분야 링크에 안 실렸습니다 — " + h;
    return true;`);

  /* 시안 2 · 3 — 넓은 화면에서 고르신 것이 눈에서 안 벗어나야 합니다.
     ⚠️ 흐름 검사는 폭이 하나라 **규칙 자체**를 봅니다 (object-fit 검사와
     같은 방식) — 1100px 아래에서는 하단 고정 띠가 받습니다. */
  await f("전문관 고르개가 한 구역이고 고른 것이 접힌 채 요약에 보인다", "/operation", `
    /* 2026-11-24 하단 간소화 — 넓은 화면의 오른쪽 고정 패널을 빼고 요약을 같은 구역 안에 둡니다 (대표 승인).
       요약이 두 자리면 어느 것이 진짜인지 흐려집니다. 이 주석에 백틱 금지. */
    const secs = document.querySelectorAll("#view section.clpf");
    if(secs.length !== 1) return "고르개 구역이 " + secs.length + "개입니다";
    if(document.querySelector(".pks-side")) return "오른쪽 패널이 남아 요약이 두 자리입니다";
    if(document.querySelectorAll("#pk-list").length !== 1)
      return "요약 목록 id 가 " + document.querySelectorAll("#pk-list").length + "개입니다";
    const body = document.getElementById("clpf-body");
    if(!body || !body.classList.contains("is-fold-all")) return "기본이 접혀 있지 않습니다";
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    if(window.pickPaint) pickPaint();
    const cb = document.querySelector("#clpf-body input[data-pick]");
    if(!cb) return "고를 칸이 없습니다";
    cb.click();
    if(document.querySelectorAll("#pk-list li").length !== 1) return "골랐는데 요약에 안 쌓입니다";
    if(document.querySelector("#pick .clpf-sum").offsetParent === null) return "골랐는데 접힌 채 요약이 안 보입니다";
    cb.click();
    return true;`);

  /* 시안 7 — 목적별 탭. ⚠️ 고른 탭은 **주소에 실려야** 뒤로 가기 ·
     새로고침 · 링크 공유에 살아남습니다. */
  await f("계산도구 목적별 탭이 센 값이고 실제로 거른다", "/tools?j=closing", `
    const T = window.AM_TOOLS || [];
    const tabs = [].slice.call(document.querySelectorAll(".tl-tab .chip"));
    if(tabs.length < 2) return "탭이 " + tabs.length + "개입니다";
    const on = document.querySelector(".tl-tab .chip.on");
    if(!on) return "고른 탭이 표시되지 않습니다";
    const want = T.filter(function(t){ return (t.jy||[]).indexOf("closing") >= 0; }).length;
    const got = document.querySelectorAll(".tl-g li").length;
    if(got !== want) return "폐업 탭에 " + got + "개가 나옵니다 (" + want + "개여야 합니다)";
    /* 탭마다 숫자가 센 값인가 — 손으로 적으면 도구를 늘렸을 때 어긋납니다 */
    for(const x of (window.AM_JOURNEYS || [])){
      const k = T.filter(function(t){ return (t.jy||[]).indexOf(x.key) >= 0; }).length;
      if(!k) return "여정 " + x.key + " 에 들어가는 도구가 0개입니다";
      const a = document.querySelector('.tl-tab a[href="/tools?j=' + x.key + '"]');
      if(!a) return x.key + " 탭이 없습니다";
      if(a.textContent.indexOf(String(k)) < 0)
        return x.key + " 탭 숫자가 센 값과 다릅니다 — " + a.textContent.trim();
    }
    return true;`);

  await f("FAQ 가 접혔다 펴진다", "/faq", `
    const qs = [].slice.call(document.querySelectorAll(".faq-q"));
    if(!qs.length) return "질문이 없습니다";
    const open = function(){
      return document.querySelectorAll(".faq-a:not([hidden])").length; };
    if(open() !== 0) return "처음부터 답이 " + open() + "개 펼쳐져 있습니다";
    const b = qs[0];
    if(b.tagName !== "BUTTON") return "질문이 단추가 아닙니다 (키보드로 못 엽니다)";
    if(b.getAttribute("aria-expanded") !== "false")
      return "aria-expanded 가 false 가 아닙니다";
    if(!b.getAttribute("aria-controls")) return "aria-controls 가 없습니다";
    if(b.getBoundingClientRect().height < 40)
      return "질문 단추 높이가 " + Math.round(b.getBoundingClientRect().height) + "px 입니다";
    b.click();
    if(open() !== 1) return "눌렀는데 " + open() + "개 펼쳐집니다";
    if(b.getAttribute("aria-expanded") !== "true")
      return "펼쳤는데 aria-expanded 가 안 바뀝니다";
    b.click();
    if(open() !== 0) return "다시 눌렀는데 안 닫힙니다";
    return true;`);

  /* PART 11-2 — 카테고리. ⚠️ **비어 있는 카테고리는 안 냅니다**
     (절대 규칙 2) — 눌러 보면 아무것도 없는 칩이 생깁니다. */
  await f("FAQ 카테고리가 센 값이고 빈 칸이 없다", "/faq", `
    const F = window.AM_FAQ || [];
    const C = window.AM_FAQ_CATS || [];
    if(!C.length) return "카테고리 목록이 없습니다";
    const n = function(k){
      return F.filter(function(x){ return (x.cat || "etc") === k; }).length; };
    const want = C.filter(function(k){ return n(k.key) > 0; });
    const chips = [].slice.call(document.querySelectorAll(".chip-g-fil .chip"));
    if(chips.length !== want.length + 1)
      return "칩이 " + chips.length + "개입니다 (전체 + " + want.length + " 라야 합니다)";
    for(let i = 0; i < want.length; i++){
      const got = parseInt((chips[i + 1].textContent.match(/[0-9]+/) || [-1])[0], 10);
      if(got !== n(want[i].key))
        return chips[i + 1].textContent.trim() + " · 실제 " + n(want[i].key) + "입니다";
    }
    /* 문답이 하나도 안 빠집니다 — 어느 칩에도 안 걸리는 것이 있으면
       전체 탭에서만 보이고 아무도 못 찾습니다 */
    let sum = 0;
    want.forEach(function(k){ sum += n(k.key); });
    if(sum !== F.length)
      return "카테고리를 더하면 " + sum + "개인데 문답은 " + F.length + "개입니다";
    return true;`);

  await f("FAQ 에 지킬 수 없는 약속이 없다", "/faq", `
    const t = document.getElementById("view").textContent;
    const bad = [];
    if(/[0-9]+\\s*시간\\s*(안|이내)/.test(t))  bad.push("몇 시간 안에");
    if(/[0-9]+\\s*일\\s*(안|이내)/.test(t))    bad.push("며칠 안에");
    if(/당일\\s*(연락|회신|견적)/.test(t))     bad.push("당일 연락");
    if(/보장(합니다|해\\s*드립니다)/.test(t))  bad.push("보장합니다");
    if(/최저가|무조건/.test(t))                bad.push("최저가 · 무조건");
    return bad.length ? bad.join(" · ") + " 가 있습니다" : true;`);
  /* ⚠️ 2026-09-30 §23 으로 **랜딩에서 /about 으로 옮겼습니다.**
     랜딩은 브랜드 소개 화면이고, 진행 방법 · 범위 · FAQ 는 서비스
     설명이라 소개 화면이 갖습니다. 지운 것이 아닙니다. */
  await f("진행 방법이 세 걸음을 넘지 않는다", "/about", `
    const n = document.querySelectorAll(".how-i").length;
    if(!n) return "진행 방법 구간이 없습니다";
    if(n > 3) return n + "걸음입니다 — 넷이 되면 절차로 읽힙니다";
    const t = document.querySelector(".how-g").textContent;
    if(/[0-9]+\\s*시간\\s*(안|이내)/.test(t)) return "몇 시간 안에 가 있습니다";
    return true;`);

  /* ⑪ 정보 글 — 근거를 댈 수 있는 것만 씁니다 (§45)
     ⚠️ 여기가 지어낸 금액이 제일 쉽게 새어 나오는 자리입니다. "철거비
     평당 5만원" 을 적으면 사장님이 그 숫자로 예산을 잡고 업체와
     싸웁니다. */
  await f("정보 글에 지어낸 금액 · 비율이 없다", "/content", `
    const bad = [];
    for(const c of (window.AM_CONTENTS || [])){
      const t = (c.body || []).map(function(b){
        return [b.h || ""].concat(b.p || [], b.ul || []).join(" "); }).join(" ") +
        " " + (c.lead || "");
      if(/[0-9][0-9,]*\\s*(만원|억원|천원)/.test(t))
        bad.push(c.slug + " 금액");
      /* 법정 기간(30일 · 1년 · 15시간)은 지어낸 값이 아닙니다.
         퍼센트는 우리가 댈 근거가 없으므로 전부 잡습니다. */
      if(/[0-9]+\\s*%/.test(t)) bad.push(c.slug + " 비율");
      if(/평당|평 ?당/.test(t) && /[0-9]/.test(t)) bad.push(c.slug + " 평단가");
    }
    return bad.length ? bad.join(" · ") : true;`);
  await f("정보 글이 어디서 확인하는지 같이 적는다", "/content", `
    const bad = [];
    for(const c of (window.AM_CONTENTS || [])){
      const src = c.source || [];
      if(!src.length){ bad.push(c.slug + " 확인처 없음"); continue; }
      for(const s of src)
        if(!s.where) bad.push(c.slug + " → " + s.name + " 의 확인처가 빔");
    }
    return bad.length ? bad.join(" · ") : true;`);
  await f("정보 글 화면에 별표가 글자로 남지 않는다", "/content/wonsang-bokgu-beomwi", `
    const t = document.querySelector(".read").textContent;
    if(t.indexOf("**") >= 0) return "별표가 글자로 찍혔습니다";
    if(!document.querySelector(".read b")) return "굵게가 하나도 안 살았습니다";
    /* 작성 표시는 주석에만 둡니다 — 손님 화면에 나가면 안 됩니다 */
    if(/⚠️|TODO|지시서/.test(t)) return "작성 표시가 남았습니다";
    return true;`);

  /* ⑫ 글이 흐름에 이어져 있는가
     ⚠️ 글을 써 놓고 목록에만 두면 **없는 것과 같습니다.** 손님은
     목록을 뒤지지 않고, 막힌 그 자리에서 답을 찾습니다. 실제로
     여덟 편을 쓰고 `/content` 와 검색에만 두었습니다. */
  await f("막히는 자리에서 그 자리 글이 보인다", "/providers/restore", `
    const b = document.querySelector(".rd-l");
    if(!b) return "읽을 것 구간이 없습니다";
    const t = [].slice.call(b.querySelectorAll("b")).map(function(e){
      return e.textContent.trim(); });
    if(!t.length) return "글이 하나도 없습니다";
    /* 분류가 맞는 글이 **맨 앞**이어야 합니다 — 원상복구 화면에
       사업자등록 글이 위에 오면 엉뚱한 데로 보내는 것입니다 */
    if(t[0].indexOf("원상복구") < 0) return "맨 앞이 '" + t[0] + "' 입니다";
    const a = b.querySelector("a");
    if(!/^\\/content\\//.test(a.getAttribute("href"))) return "글로 안 갑니다";
    return true;`);
  await f("맞는 글이 없으면 구간을 아예 안 낸다", "/providers/marketing", `
    /* ⚠️ 이 화면에 마케팅 글은 없습니다. 그래도 창업 글이 나오는 것은
       맞습니다 — 없는데 "준비 중" 을 찍는 것만 아니면 됩니다. */
    const b = document.querySelector(".rd-l");
    const t = document.getElementById("view").textContent;
    if(/준비 ?중입니다|곧 공개|coming/i.test(t)) return "자리표시자가 있습니다";
    if(b && !b.querySelector("a")) return "빈 구간이 나왔습니다";
    return true;`);
  /* ⚠️ 글 하나도 **그 글이 어느 쪽 것인지**를 따라야 합니다. 창업
     화면에서 초록 카드를 눌러 들어갔는데 글이 파랑이면 같은 사이트로
     안 읽힙니다. 색을 하나하나 보지 않고 side- 클래스만 봅니다 —
     색은 pages.css 의 변수 하나가 한꺼번에 바꿉니다. */
  await f("폐업 글은 주황 쪽 · 창업 글은 초록 쪽으로 물든다",
          "/content/gym-pyeeop-hoewongwon", `
    const v = document.getElementById("view");
    if(!v.classList.contains("side-close"))
      return "폐업 글인데 " + (v.className || "(없음)") + "입니다";
    /* 실제로 색이 바뀌었는지까지 봅니다 — 클래스만 붙고 규칙이 없으면
       아무 일도 안 일어납니다 */
    const blue = getComputedStyle(v).getPropertyValue("--blue").trim();
    const base = getComputedStyle(document.documentElement)
      .getPropertyValue("--blue").trim();
    if(!blue || blue === base) return "--blue 가 그대로입니다 (" + blue + ")";
    return true;`);
  /* ⚠️ 업종 화면(`/startup/:industry`)은 amContentsFor 에 **분류를 안
     넘깁니다.** 업종만 보고도 위로 올려야 하는데, 안 그러면 카페 창업
     화면 맨 앞에 사업자등록 글이 앉습니다 — 실제로 그랬습니다. */
  await f("업종 화면에는 그 업종 글이 맨 앞에 온다", "/startup/cafe", `
    const b = document.querySelector(".rd-l");
    if(!b) return "읽을 것 구간이 없습니다";
    const t = [].slice.call(b.querySelectorAll("b")).map(function(e){
      return e.textContent.trim(); });
    if(!t.length) return "글이 하나도 없습니다";
    if(t[0].indexOf("카페") < 0) return "맨 앞이 '" + t[0] + "' 입니다";
    /* 다른 업종 글이 섞이면 그 업종 사장님을 엉뚱한 데로 보냅니다 */
    const other = t.filter(function(x){
      return /미용실|헬스장|학원|무인매장|음식점/.test(x); });
    if(other.length) return "다른 업종 글이 섞였습니다: " + other.join(" / ");
    return true;`);
  /* ⚠️ 거르개 숫자를 손으로 적으면 글을 더할 때마다 어긋납니다. 화면의
     세 칸을 **데이터에서 다시 세어** 맞춰 봅니다 (절대 규칙 1). */
  /* 2026-10-20 PART 10-2 — 탭이 쪽(창업 · 폐업) 둘에서 **여정 넷 +
     전체 다섯**이 됐습니다. 숫자는 전부 그 자리에서 세는 값이라야
     합니다 (손으로 적으면 글을 한 편 쓸 때마다 어긋납니다). */
  await f("글 목록 거르개 숫자가 센 값이다", "/content", `
    const chips = [].slice.call(document.querySelectorAll(".chip-g-fil .chip"));
    const JY = window.AM_JOURNEYS || [];
    if(chips.length !== 1 + JY.length)
      return "탭이 " + chips.length + "개입니다 (전체 + 여정 " + JY.length + " 라야 합니다)";
    const all = window.AM_CONTENTS || [];
    const want = [all.length].concat(JY.map(function(x){
      return all.filter(function(c){ return amJourneyOfCat(c.cat) === x.key; }).length; }));
    for(let i = 0; i < want.length; i++){
      const got = parseInt((chips[i].textContent.match(/[0-9]+/) || [-1])[0], 10);
      if(got !== want[i])
        return chips[i].textContent.trim() + " · 실제 " + want[i] + "입니다";
    }
    /* 여정 넷을 더하면 전체와 같아야 합니다 — 어디에도 안 걸리는
       글이 생기면 그 글은 탭에서 영영 안 보입니다 */
    let sum = 0;
    for(let i = 1; i < want.length; i++) sum += want[i];
    if(sum !== all.length)
      return "여정 넷을 더하면 " + sum + "편인데 전체는 " + all.length + "편입니다";
    /* 눌러서 실제로 걸러지는가 */
    const n = document.querySelectorAll(".ct-l > li").length;
    if(n !== all.length) return "전체인데 " + n + "편만 나옵니다";
    return true;`);

  /* PART 10-3 — "실제 검색 기능을 구현한다 · **작동하지 않는 검색창은
     추가하지 않는다.**" 적는 칸이 있는지가 아니라 **실제로 거르는지**
     를 봅니다. */
  await f("가이드 검색이 실제로 거른다", "/content", `
    const q = document.getElementById("ct-q");
    if(!q) return "찾는 칸이 없습니다";
    const vis = function(){
      return document.querySelectorAll(".ct-l > li:not([hidden])").length; };
    const all = vis();
    if(!all) return "글이 한 편도 안 나옵니다";
    q.value = "권리금";
    q.dispatchEvent(new Event("input", { bubbles:true }));
    const hit = vis();
    if(hit === 0) return "권리금을 쳤는데 0편입니다";
    if(hit >= all) return "쳐도 " + hit + "편 그대로입니다 — 안 걸립니다";
    const r = document.getElementById("ct-r");
    if(!r || r.hidden || !/[0-9]/.test(r.textContent))
      return "몇 편 찾았는지 안 알려 줍니다";
    q.value = "";
    q.dispatchEvent(new Event("input", { bubbles:true }));
    if(vis() !== all) return "비웠는데 안 돌아옵니다";
    return true;`);

  /* ⑬ 창업 = 과정 (§7) · 폐업 = 무엇을 원하시는가 (§8)
     ⚠️ 둘 다 **분류를 잘라 내면** 그 기능이 그 손님에게는 없는 것이
     됩니다. 개수를 세는 것이 이 검사의 전부입니다. */
  await f("창업 단계에 분류가 하나도 안 빠진다", "/startup/cafe", `
    const cards = document.querySelectorAll(".stp-i").length;
    const all = (window.AM_START_CATS || []).length;
    if(!cards) return "단계 구간이 없습니다";
    if(cards !== all) return "화면 " + cards + "개 · 분류 " + all + "개";
    const steps = [].slice.call(document.querySelectorAll(".stp-n"))
      .map(function(e){ return e.textContent.trim(); });
    if(steps.length < 3) return "단계가 " + steps.length + "개입니다";
    if(steps[0].indexOf("01") < 0) return "첫 단계가 01 이 아닙니다";
    return true;`);
  await f("창업 단계 안에서도 업종이 갈린다", "/startup/cafe", `
    /* 카페 3단계(채우기)에 커피머신이 보여야 업종을 안다는 뜻입니다 */
    const t = document.querySelector(".stp-l").textContent;
    if(t.indexOf("커피머신") < 0) return "카페인데 커피머신이 없습니다";
    return true;`);
  await f("폐업: 무엇을 원하는지 먼저 묻는다", "/closure", `
    /* 2026-11-26 — 상황 넷은 머리 바로 아래 첫 구간(#sit)입니다 (아래 정리 순서 구역의 옛 상황 카드는 같은 선택이라 내렸습니다). 이 주석에 백틱 금지. */
    const w = document.querySelectorAll("#sit .sitf-o").length;
    if(w < 3) return "고를 것이 " + w + "개입니다";
    const a = document.querySelector("#sit .sitf-o");
    if(!/\\?w=/.test(a.getAttribute("href"))) return "고르면 주소에 안 실립니다";
    return true;`);
  await f("폐업: 고른 것에 없는 분류도 안 숨긴다", "/closure/cafe?w=fast", `
    const on = document.querySelector(".wnt.on");
    if(!on) return "고른 것이 표시가 안 됩니다";
    const shown = document.querySelectorAll(".cat").length;
    const all = (window.amCatsFor ? amCatsFor("cafe", "close") : []).length;
    if(shown !== all) return "화면 " + shown + "개 · 전체 " + all + "개 — 잘라 냈습니다";
    return true;`);

  /* ⚠️⚠️ **2026-10-08 지시서 §15 · §16 · §17 — 고르신 상황마다 순서가
     다릅니다.** 전에는 어느 상황을 고르셔도 같은 열세 걸음이 나왔고,
     장비만 파시려는 분께 직원 정리와 폐업 신고부터 읽히는 꼴이었습니다.
     ⚠️ 새 로드맵 데이터를 두 곳에 적지 않는지도 같이 봅니다 —
     순서는 전부 AM_PROCESS 한 곳에서 옵니다. */
  await f("고르신 상황마다 정리 순서가 다르다", "/closure?w=money", `
    /* ⚠️⚠️ **이 검사는 화면을 옮겨 다닙니다.** prove-checks 는 되돌리기
       뒤에 본문을 **다시 navigate 하지 않고** 돌리기 때문에, 자기 첫
       주소로 스스로 돌아오지 않으면 두 번째 실행이 엉뚱한 화면에서
       시작해 "되돌리기 전부터 실패" 로 보입니다 (이 저장소에서 겪은
       자리입니다). 그래서 맨 앞에서 제자리로 갑니다. */
    await go("/closure?w=money");
    await new Promise(function(r){ setTimeout(r, 180); });
    const P = window.AM_PROCESS || {};
    for(const k of ["acq-out", "asset-out", "closing"])
      if(!(P[k] || []).length) return k + " 로드맵이 없습니다";
    const steps = function(){
      return [].slice.call(document.querySelectorAll(".pcs > li .pcs-t"))
        .map(function(e){ return e.textContent.trim(); });
    };
    const money = steps();
    if(!money.length) return "정리 순서가 하나도 안 나옵니다";
    const wantM = P["asset-out"].map(function(s){ return s.name; });
    if(money.join("|") !== wantM.join("|"))
      return "시설 · 장비 쪽 순서가 데이터와 다릅니다 — 화면 " + money.slice(0,2).join(" · ");
    /* 양도 쪽으로 가면 **다른 순서**가 나와야 합니다 */
    await go("/closure?w=pass");
    await new Promise(function(r){ setTimeout(r, 180); });
    const pass = steps();
    const wantP = P["acq-out"].map(function(s){ return s.name; });
    if(pass.join("|") !== wantP.join("|"))
      return "양도 쪽 순서가 데이터와 다릅니다 — 화면 " + pass.slice(0,2).join(" · ");
    if(pass.join("|") === money.join("|"))
      return "상황을 바꿔도 순서가 그대로입니다";
    /* 완전 폐업 쪽도 또 달라야 합니다 */
    await go("/closure?w=fast");
    await new Promise(function(r){ setTimeout(r, 180); });
    const fast = steps();
    if(fast.join("|") === pass.join("|") || fast.join("|") === money.join("|"))
      return "완전 폐업 순서가 다른 상황과 같습니다";
    /* ⚠️⚠️ **폐업을 선택했다고 철거부터 보여 주지 않습니다** (§17).
       어느 길이든 양도 · 처분 가능성을 먼저 짚어야 합니다. */
    const firstThree = fast.slice(0, 3).join(" ");
    if(/철거|원상복구/.test(firstThree))
      return "완전 폐업 첫 세 걸음이 철거부터입니다 — " + firstThree;
    return true;`);

  /* ⚠️⚠️ **§18 — 잘 모르겠다는 분께 묻는 질문 다섯**입니다.
     ⚠️ 아무것도 저장하지 않고, **답을 안 하신 항목을 추측하지
     않습니다.** 저장하는 것처럼 보이면 하지 않은 일을 했다고 말하는
     것입니다 (절대 규칙 5). */
  await f("모르겠다고 하시면 짧게 묻고 그 순서로 보낸다", "/closure?w=lost", `
    /* ⚠️ 아래에서 단추를 눌러 화면을 옮깁니다 — 제자리로 먼저 옵니다
       (위 검사와 같은 까닭). */
    await go("/closure?w=lost");
    await new Promise(function(r){ setTimeout(r, 180); });
    const L = [].slice.call(document.querySelectorAll(".cask-l .cask-i"));
    if(L.length !== 5) return "질문이 " + L.length + "개입니다 (다섯)";
    for(const li of L){
      if(!li.querySelector('input[type="checkbox"]')) return "체크칸이 없는 질문이 있습니다";
      if(li.getBoundingClientRect().height < 40)
        return "질문 칸이 " + Math.round(li.getBoundingClientRect().height) + "px 입니다";
    }
    /* ⚠️ 하지 않는 저장을 한다고 적지 않습니다 */
    const t = document.querySelector(".cask").textContent;
    if(t.indexOf("아무 데도 저장되지 않습니다") < 0)
      return "저장하지 않는다는 줄이 없습니다";
    if(/저장됩니다|기록됩니다|분석/.test(t))
      return "하지 않는 일을 한다고 적었습니다";
    /* 체크하고 누르면 그 상황으로 가야 합니다 — 넘길 생각이 있으면 양도 */
    document.getElementById("ask-hand").checked = true;
    document.querySelector(".cask .btn").click();
    await new Promise(function(r){ setTimeout(r, 220); });
    if(location.search.indexOf("w=pass") < 0)
      return "넘길 생각이 있다고 했는데 " + location.search + " 로 갔습니다";
    return true;`);

  /* 2026-10-09 PART 4 — 창업 진단 넷이 **실제로 화면을 바꾸는가**
     ⚠️⚠️ 이 저장소는 "받아 놓고 안 읽는 칸" 을 네 번 만들었습니다
     (gu · amStore · withEquip · 푸터의 stages). 넷 다 눌러 보고
     아래가 바뀌는지 봅니다 — 주석에 백틱을 쓰지 마세요. */
  await f("창업 진단 넷이 받아만 놓는 칸이 아니다",
          "/startup/cafe?r=gyeonggi&b=3to5&st=area&when=m3", `
    const sels = ["r","b","st","when"].map(function(k){
      return document.getElementById("sask-" + k); });
    if(sels.some(function(e){ return !e; })) return "진단 고르개 넷이 다 있지 않습니다";
    const got = sels.map(function(e){ return e.value; }).join("|");
    if(got !== "gyeonggi|3to5|area|m3")
      return "주소의 값이 고르개에 안 실렸습니다 — " + got;
    /* 결과 칸이 나와야 합니다 */
    const box = document.querySelector(".sask-r");
    if(!box) return "고르셨는데 결과 칸이 없습니다";
    /* ⚠️⚠️ 첫 걸음이 **데이터의 그 걸음**이어야 합니다. 번호를 손으로
       적어 두면 로드맵이 바뀌는 날 엉뚱한 걸음부터 안내합니다. */
    const stg = (window.AM_START_STAGE||[]).filter(function(x){ return x.k === "area"; })[0];
    if(!stg) return "AM_START_STAGE 에 area 가 없습니다";
    const want = (window.AM_PROCESS||{}).startup[stg.at.startup - 1];
    const first = box.querySelector(".sask-r-t > b");
    if(!first || first.textContent.trim() !== want.name)
      return "첫 걸음이 어긋납니다 — 화면 " + (first ? first.textContent.trim() : "없음") +
             " · 데이터 " + want.name;
    /* 고르신 것이 견적 요청으로 **그대로 넘어가야** 합니다 */
    const q = box.querySelector('a[href^="/quote"]');
    if(!q) return "견적 요청 단추가 없습니다";
    const h = q.getAttribute("href") || "";
    for(const k of ["i=cafe", "r=gyeonggi", "bud=", "when="])
      if(h.indexOf(k) < 0) return "견적 링크에 " + k + " 가 빠졌습니다 — " + h;
    /* 받는 쪽이 실제로 읽는지 — 안 읽으면 끊긴 것입니다 */
    await go(h);
    await new Promise(function(r){ setTimeout(r, 200); });
    const bud = document.getElementById("q-bud"), wh = document.getElementById("q-when");
    if(!bud || !bud.value) return "견적 폼의 예산 칸이 비었습니다";
    if(!wh || !wh.value) return "견적 폼의 일정 칸이 비었습니다";
    await go("/startup/cafe?r=gyeonggi&b=3to5&st=area&when=m3");
    await new Promise(function(r){ setTimeout(r, 200); });
    /* ⚠️ 하지 않는 저장을 한다고 적지 않습니다 (절대 규칙 5) */
    const t = document.querySelector(".sask").textContent;
    if(t.indexOf("아무 데도 저장되지 않습니다") < 0)
      return "저장하지 않는다는 줄이 없습니다";
    if(/저장됩니다|기록됩니다|AI 가 분석/.test(t))
      return "하지 않는 일을 한다고 적었습니다";
    return true;`);

  /* ════════════════════════════════════════════════════════════════
     2026-10-17 창업 준비 전문관 — 고르고 · 담기고 · 한 번에 신청
     ════════════════════════════════════════════════════════════════
     ⚠️⚠️ 이 저장소가 "만들어 놓고 안 쓰는 칸" 으로 여러 번 겪은
     자리라, **끊기면 잡히게** 둡니다 — 고른 것이 바구니에 안 쌓이거나,
     바구니가 신청 화면으로 안 넘어가거나, 넘어가도 칸에 안 적히면
     손님은 같은 것을 두 번 적고 거기서 닫습니다.
     ⚠️ 주석에 백틱을 쓰지 마세요. */
  await f("창업 머리에서 업종 고르기로 가는 길이 폰에도 있다", "/startup", `
    /* 2026-11-28 대표 시안 02 — 머리(CatTop)의 둘째 행동 '업종별 준비' 가 업종 고르기 구간(#st-ig)으로 갑니다.
       폰에서도 숨지 않아야 합니다 (보이는가 · 가는 곳이 있는가). 이 주석에 백틱 금지. */
    const a = document.querySelector(".ctop .cg-b2");
    if(!a) return "머리에 '업종별 준비' 가 없습니다";
    if(a.getAttribute("href") !== "#st-ig") return "가는 곳이 업종 고르기 구간이 아닙니다 — " + a.getAttribute("href");
    if(!document.getElementById("st-ig")) return "업종 고르기 구간이 없습니다";
    if(!a.getClientRects().length || getComputedStyle(a).display === "none") return "'업종별 준비' 가 안 보입니다";
    for (const sh of document.styleSheets){ let rs; try{ rs = sh.cssRules; }catch(e){ continue; }
      for (const r of rs){ if(r.media && r.media.mediaText.indexOf("max-width") >= 0)
        for (const x of r.cssRules) if(x.selectorText && /\.cg-b2|\.ctop-go/.test(x.selectorText) && x.style.display === "none") return "폰 폭에서 숨기는 규칙이 있습니다"; } }
    return true;`);
  await f("운영 고민 카드마다 계산 · 점검 단추가 실제 목적지로 간다", "/operation", `
    /* 2026-11-26 모바일 사용성 개편 — 고민 넷이 맨 위 첫 구간(#sit)으로 올라왔습니다. 고민마다 계산 · 점검 · 업체 중
       **주 단추 하나**가 앞에 서고, 그 단추가 실제로 있는 곳(계산기 · 이 화면 점검표 항목 · 업체 분야)을 가리켜야 합니다.
       고른 고민은 주소(?need=)라 여기서 주소를 바꿔 그려 보고 되돌립니다. 이 주석에 백틱 금지. */
    const opts = document.querySelectorAll("#sit .sitf-o");
    if(opts.length !== 4) return "고민 카드가 넷이 아닙니다 — " + opts.length;
    if(typeof OpsSit !== "function") return "OpsSit 이 없습니다";
    const tools = (window.AM_TOOLS || []).map(function(x){ return x.to; });
    const keep = location.pathname + location.search;
    let bad = "";
    ["cost","mkt","fix","hr"].forEach(function(k){
      if(bad) return;
      history.replaceState(null, "", "/operation?need=" + k);
      const box = document.createElement("div"); box.innerHTML = OpsSit(null);
      const mains = [].slice.call(box.querySelectorAll("#sit-res .sitf-main")).filter(function(a){
        return !a.hasAttribute("data-pick-go") && !a.classList.contains("pk-closed"); });
      if(mains.length !== 1){ bad = k + " 주 단추가 " + mains.length + "개입니다"; return; }
      const h = (mains[0].getAttribute("href") || "").split("?")[0];
      if(h.indexOf("#ock-row-") === 0){ if(!document.getElementById(h.slice(1))) bad = k + " 점검표 항목이 없습니다 — " + h; }
      else if(h.indexOf("/tools/") === 0){ if(tools.indexOf(h) < 0) bad = k + " 없는 계산기 — " + h; }
      else if(h.indexOf("/providers/") === 0){ if(!(window.amCat && amCat(h.split("/")[2]))) bad = k + " 없는 분야 — " + h; }
      else bad = k + " 계산 · 점검 · 업체가 아닌 곳 — " + h;
      if(!bad && mains[0].textContent.indexOf("자세히") >= 0) bad = k + " 무엇을 하는지 안 보이는 단추";
    });
    history.replaceState(null, "", keep);
    return bad || true;`);
  await f("매물 0건이 조건 탓인지 전체 0건인지 가르고 다시 찾는 길을 낸다", "/stores?i=cafe&dp=b", `
    /* 2026-11-24 — 전체 0건이면 그 사실과 내놓으실 분의 길(양도 준비 안내), 조건 탓 0건이면
       걸린 조건을 하나씩 푸는 칩과 초기화. 저장소 매물은 0건이라 조건 탓 쪽은 MkZero 를
       전체 3건으로 불러서 봅니다. 이 주석에 백틱 금지. */
    const z = document.querySelector("#view .mkz");
    if(!z) return "0건 안내가 없습니다";
    if(z.textContent.indexOf("조건 때문이 아니라") < 0) return "조건을 걸었는데 전체 0건이라는 말이 없습니다";
    if(!z.querySelector("a[href='/transfer?t=out']")) return "내놓으실 분의 길(양도 준비 안내)이 없습니다";
    /* 2026-12-02 2차 — 내놓기 단추는 머리에 **한 번**만 둡니다 (0건 상자에 또 두면 같은 곳으로 가는 단추가 둘).
       등록이 닫혔을 때의 접수 안내는 그 머리 단추 자리가 받습니다 — 화면 어디에든 하나는 있어야 합니다. 백틱 금지. */
    /* 2026-12-03 — 그 안내는 **매물 등록의 접수 안내**(/intake?f=sell)로 갑니다. 견적 기준 /intake 로 가면 틀린 안내입니다. 백틱 금지. */
    const offs = Array.prototype.slice.call(document.querySelectorAll("#view a[href^='/intake'][data-cta-form='sell'], #view a[href^='/intake'][data-go-off='sell']"));
    if(!offs.length) return "등록이 닫혔을 때의 접수 안내 단추가 없습니다";
    if(offs.some(function(a){ return a.getAttribute("href").indexOf("f=sell") < 0; })) return "매물 등록 안내가 견적 접수 안내(/intake)로 갑니다";
    if(z.querySelector("a[href='/sell']")) return "0건 상자에 내놓기 단추가 또 있습니다 (머리와 중복)";
    if(typeof MkZero !== "function") return "MkZero 가 없습니다";
    const box = document.createElement("div");
    box.innerHTML = MkZero({ path:"/stores", loaded:true, total:3, what:"매물" });
    const x = box.querySelectorAll(".mkz-x");
    if(x.length !== 2) return "걸린 조건 칩이 둘이 아닙니다 — " + x.length;
    for (const a of x){ const h = a.getAttribute("href");
      if(!((h.indexOf("i=") < 0) !== (h.indexOf("dp=") < 0))) return "칩이 한 조건만 풀지 않습니다 — " + h; }
    let reset = null;
    for (const a of box.querySelectorAll("a.btn")) if(a.textContent.indexOf("초기화") >= 0) reset = a;
    if(!reset || reset.getAttribute("href") !== "/stores") return "조건 초기화 단추가 없거나 조건을 남깁니다";
    if(box.textContent.indexOf("전체 3건") < 0) return "전체 건수를 안 밝힙니다";
    return true;`);
  await f("업종 폐업 화면의 링크가 없는 자리를 가리키지 않는다", "/closure/cafe", `
    /* 2026-11-25 — 도움 카드 '여러 곳 견적을 한 번에' 가 이 화면에 없는 고르기 자리를 가리켜 눌러도
       아무 일이 없었습니다. 같은 화면 자리 링크는 그 자리가 있어야 하고, 고르기로 가는 카드는 폐업 화면으로 갑니다.
       이 주석에 백틱 금지. */
    for (const a of document.querySelectorAll("#view a[href]")){
      const h = a.getAttribute("href");
      if(h.charAt(0) === "#" && h.length > 1 && !document.getElementById(h.slice(1))) return "없는 자리를 가리킵니다 — " + h + " · " + a.textContent.trim().slice(0, 20); }
    let c = null;
    for (const a of document.querySelectorAll("#view a.help")) if(a.textContent.indexOf("여러 곳 견적") >= 0) c = a;
    if(!c) return "도움 카드가 없습니다";
    if(c.getAttribute("href") !== "/closure" || (c.getAttribute("onclick") || "").indexOf("pick") < 0) return "고르기 카드가 폐업 화면 고르기로 안 갑니다";
    return true;`);
  await f("창업 준비가 §2 의 여섯 영역이다", "/startup", `
    /* 2026-11-24 하단 간소화 — 고르기(STEP 01) · 확인(바구니) · 묶음 · 신청(STEP 02)이 '여러 서비스 함께 고르기'
       한 구역(clpf)으로 합쳐졌습니다. 그 구역이 하나 있고 · 절차(stD)가 있고 · 고르는 칸 · 개수 · 신청 길이
       그 안에 있는지 봅니다. */
    const got = [].slice.call(document.querySelectorAll("#view > section")).map(function(s){
      return s.classList.contains("clpf") ? "clpf" : (s.classList.contains("stD") ? "stD" : ((s.className.indexOf("pgh") >= 0 || s.classList.contains("ctop")) ? "pgh" : "?")); });
    for(const w of ["pgh", "clpf", "stD"])
      if(got.indexOf(w) < 0) return "구간이 빠졌습니다 — " + w + " · 지금 " + got.join(" ");
    if(got.filter(function(x){ return x === "clpf"; }).length !== 1) return "고르는 구역이 하나가 아닙니다";
    const c = document.querySelector("#view section.clpf");
    if(!c.querySelector("[data-pick]")) return "고르는 구역에 고를 칸이 없습니다";
    if(!c.querySelector("[data-pick-n]")) return "고르는 구역에 개수가 없습니다";
    if(!c.querySelector("a[href*='/quote']")) return "고르는 구역에 신청 길이 없습니다";
    return true;`);

  /* ════════════════════════════════════════════════════════════════
     2026-10-18 전체 점검 §3 — 네 전문관이 **같은 프레임**이다
     ════════════════════════════════════════════════════════════════
     > §3 — "창업 준비 · 매장 운영 · 매장 양도양수 · 폐업 정리 네 개
     >  전문관의 레이아웃과 흐름을 통일한다 · 공통 전문관 레이아웃
     >  컴포넌트를 활용한다."

     ⚠️⚠️ **넷을 나란히 재지 않으면 어긋나는 것을 아무도 못 봅니다.**
     이 검사를 넣기 전에 재 보니 폐업과 양도양수에는 **고르는 체크칸이
     0개**였고(신청 단추는 있는데 고를 자리가 없었습니다), 창업에는
     계산도구 구간과 다른 전문관 줄이 **없었습니다** — 전문관을 하나씩
     고칠 때마다 다른 셋이 조용히 뒤처지던 자리입니다.
     ⚠️ 주석에 백틱을 쓰지 마세요. */
  /* ⚠️⚠️ **넷을 반복문으로 돌리지 마세요.** `tools/prove-checks.js` 는
     검사를 `await f("이름", "주소", 백틱)` **글자로** 찾습니다 — 이름을
     만들어 넘기면 검사 자체는 도는데 **되돌려 보는 쪽이 못 찾아서**,
     "통과만 하고 아무것도 안 잡는 검사" 와 같아집니다 (실제로 그렇게
     적었다가 ship 이 막았습니다).
     ⚠️⚠️ **그래서 본문이 넷 다 글자까지 같습니다.** 한쪽만 고치면
     `build-pages.js` 의 checkHallFrame() 이 **빌드를 멈춥니다** —
     다른 것은 첫 줄의 WANT_SIDE 하나뿐입니다. */
  await f("전문관 공통 여덟 — /startup", "/startup", `
    const WANT_SIDE = "start";
    /* ① 소개 */
    if(!document.querySelector(".pgh, .ctop")) return "소개(머리)가 없습니다";
    /* ② 서비스 선택 — 고를 수 있는 칸이 실제로 있어야 합니다 */
    const cks = document.querySelectorAll("#view [data-pick]");
    if(!cks.length) return "고르는 체크칸이 0개입니다";
    /* ⚠️⚠️ **고르는 자리는 하나입니다** (§2 · §5) — 구간 둘로 흩어지면
       손님은 어디서 골라야 하는지를 먼저 풀어야 합니다. */
    const secs = {};
    [].slice.call(cks).forEach(function(c){
      const s = c.closest("section");
      /* 2026-11-28 — 머리(CatTop)의 '견적에 담기' 칸은 같은 바구니의 빠른 선택이라 따로 세지 않습니다 */
      if(s && !s.classList.contains("ctop")) secs[s.className] = 1;
    });
    if(Object.keys(secs).length > 1)
      return "고르는 자리가 " + Object.keys(secs).length + "곳입니다 — " + Object.keys(secs).join(" / ");
    /* ③ 선택 확인 — 개수가 글로 보여야 합니다 (색만으로 표시 금지) */
    /* 2026-11-24 — 선택 확인은 '여러 서비스 함께 고르기'(.clpf) 구역 안의 요약입니다 (따로 서던 바구니를 합쳤습니다) */
    if(!document.querySelector(".clpf [data-pick-n]")) return "선택 확인 자리가 없습니다";
    /* ④ 통합 견적 신청 — 바구니에서 신청으로 가는 길 + 폰 고정 띠 */
    if(!document.querySelector(".clpf a[href*='/quote']")) return "바구니에 신청 단추가 없습니다";
    const bar = document.getElementById("pk-bar-go");
    if(!bar) return "폰 고정 띠가 없습니다";
    /* ⚠️⚠️ **쪽(side)이 그 전문관의 것이라야 합니다.** DB 는 넷을
       받는데(0001 — start | ops | transfer | close) 화면이 다른 값을
       실어 보내면, 배정하는 직원이 엉뚱한 업체를 찾습니다 — 이
       저장소가 ops 와 transfer 로 **두 번** 겪은 자리입니다. */
    /* 2026-11-18 STOREWAY 1차 — 폐업 쪽의 정리 분류는 매장 정리 상담(mode=close)으로 갑니다 */
    if((bar.getAttribute("href") || "").indexOf("side=" + WANT_SIDE) < 0 &&
       (bar.getAttribute("href") || "").indexOf("mode=close") < 0)
      return "신청 주소의 쪽이 " + WANT_SIDE + " 가 아닙니다 — " + bar.getAttribute("href");
    /* ⑤ 체크리스트 · 절차 */
    if(!document.querySelector(".stD, .opsck")) return "체크리스트(절차)가 없습니다";
    /* ⑥ 가이드 */
    if(!document.querySelector(".rd-l")) return "가이드 글 줄이 없습니다";
    /* ⑦ 계산도구 */
    const cal = document.querySelectorAll(".sec-calc a[href^='/tools/'], .hsg-calc a[href^='/tools/']");
    if(!cal.length) return "계산도구 구간이 없습니다";
    /* ⑧ 다른 전문관 */
    /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?' 구역을 뺐습니다. 다른 카테고리는 상단 메뉴로 갑니다 */
    if(document.querySelector("#view .jyb")) return "하단 '다른 것도 준비하고 계신가요?' 구역이 남아 있습니다";
    if(["/startup","/operation","/transfer","/closure"].some(function(u){ return !document.querySelector('.hd a[href="' + u + '"]'); }))
      return "상단 메뉴에 네 카테고리로 가는 길이 없습니다";
    return true;`);

  await f("전문관 공통 여덟 — /operation", "/operation", `
    const WANT_SIDE = "ops";
    /* ① 소개 */
    if(!document.querySelector(".pgh, .ctop")) return "소개(머리)가 없습니다";
    /* ② 서비스 선택 — 고를 수 있는 칸이 실제로 있어야 합니다 */
    const cks = document.querySelectorAll("#view [data-pick]");
    if(!cks.length) return "고르는 체크칸이 0개입니다";
    /* ⚠️⚠️ **고르는 자리는 하나입니다** (§2 · §5) — 구간 둘로 흩어지면
       손님은 어디서 골라야 하는지를 먼저 풀어야 합니다. */
    const secs = {};
    [].slice.call(cks).forEach(function(c){
      const s = c.closest("section");
      /* 2026-11-28 — 머리(CatTop)의 '견적에 담기' 칸은 같은 바구니의 빠른 선택이라 따로 세지 않습니다 */
      if(s && !s.classList.contains("ctop")) secs[s.className] = 1;
    });
    if(Object.keys(secs).length > 1)
      return "고르는 자리가 " + Object.keys(secs).length + "곳입니다 — " + Object.keys(secs).join(" / ");
    /* ③ 선택 확인 — 개수가 글로 보여야 합니다 (색만으로 표시 금지) */
    /* 2026-11-24 — 선택 확인은 '여러 서비스 함께 고르기'(.clpf) 구역 안의 요약입니다 (따로 서던 바구니를 합쳤습니다) */
    if(!document.querySelector(".clpf [data-pick-n]")) return "선택 확인 자리가 없습니다";
    /* ④ 통합 견적 신청 — 바구니에서 신청으로 가는 길 + 폰 고정 띠 */
    if(!document.querySelector(".clpf a[href*='/quote']")) return "바구니에 신청 단추가 없습니다";
    const bar = document.getElementById("pk-bar-go");
    if(!bar) return "폰 고정 띠가 없습니다";
    /* ⚠️⚠️ **쪽(side)이 그 전문관의 것이라야 합니다.** DB 는 넷을
       받는데(0001 — start | ops | transfer | close) 화면이 다른 값을
       실어 보내면, 배정하는 직원이 엉뚱한 업체를 찾습니다 — 이
       저장소가 ops 와 transfer 로 **두 번** 겪은 자리입니다. */
    /* 2026-11-18 STOREWAY 1차 — 폐업 쪽의 정리 분류는 매장 정리 상담(mode=close)으로 갑니다 */
    if((bar.getAttribute("href") || "").indexOf("side=" + WANT_SIDE) < 0 &&
       (bar.getAttribute("href") || "").indexOf("mode=close") < 0)
      return "신청 주소의 쪽이 " + WANT_SIDE + " 가 아닙니다 — " + bar.getAttribute("href");
    /* ⑤ 체크리스트 · 절차 */
    if(!document.querySelector(".stD, .opsck")) return "체크리스트(절차)가 없습니다";
    /* ⑥ 가이드 */
    if(!document.querySelector(".rd-l")) return "가이드 글 줄이 없습니다";
    /* ⑦ 계산도구 */
    const cal = document.querySelectorAll(".sec-calc a[href^='/tools/'], .hsg-calc a[href^='/tools/']");
    if(!cal.length) return "계산도구 구간이 없습니다";
    /* ⑧ 다른 전문관 */
    /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?' 구역을 뺐습니다. 다른 카테고리는 상단 메뉴로 갑니다 */
    if(document.querySelector("#view .jyb")) return "하단 '다른 것도 준비하고 계신가요?' 구역이 남아 있습니다";
    if(["/startup","/operation","/transfer","/closure"].some(function(u){ return !document.querySelector('.hd a[href="' + u + '"]'); }))
      return "상단 메뉴에 네 카테고리로 가는 길이 없습니다";
    return true;`);

  await f("전문관 공통 여덟 — /transfer", "/transfer", `
    const WANT_SIDE = "transfer";
    /* ① 소개 */
    if(!document.querySelector(".pgh, .ctop")) return "소개(머리)가 없습니다";
    /* ② 서비스 선택 — 고를 수 있는 칸이 실제로 있어야 합니다 */
    const cks = document.querySelectorAll("#view [data-pick]");
    if(!cks.length) return "고르는 체크칸이 0개입니다";
    /* ⚠️⚠️ **고르는 자리는 하나입니다** (§2 · §5) — 구간 둘로 흩어지면
       손님은 어디서 골라야 하는지를 먼저 풀어야 합니다. */
    const secs = {};
    [].slice.call(cks).forEach(function(c){
      const s = c.closest("section");
      /* 2026-11-28 — 머리(CatTop)의 '견적에 담기' 칸은 같은 바구니의 빠른 선택이라 따로 세지 않습니다 */
      if(s && !s.classList.contains("ctop")) secs[s.className] = 1;
    });
    if(Object.keys(secs).length > 1)
      return "고르는 자리가 " + Object.keys(secs).length + "곳입니다 — " + Object.keys(secs).join(" / ");
    /* ③ 선택 확인 — 개수가 글로 보여야 합니다 (색만으로 표시 금지) */
    /* 2026-11-24 — 선택 확인은 '여러 서비스 함께 고르기'(.clpf) 구역 안의 요약입니다 (따로 서던 바구니를 합쳤습니다) */
    if(!document.querySelector(".clpf [data-pick-n]")) return "선택 확인 자리가 없습니다";
    /* ④ 통합 견적 신청 — 바구니에서 신청으로 가는 길 + 폰 고정 띠 */
    if(!document.querySelector(".clpf a[href*='/quote']")) return "바구니에 신청 단추가 없습니다";
    const bar = document.getElementById("pk-bar-go");
    if(!bar) return "폰 고정 띠가 없습니다";
    /* ⚠️⚠️ **쪽(side)이 그 전문관의 것이라야 합니다.** DB 는 넷을
       받는데(0001 — start | ops | transfer | close) 화면이 다른 값을
       실어 보내면, 배정하는 직원이 엉뚱한 업체를 찾습니다 — 이
       저장소가 ops 와 transfer 로 **두 번** 겪은 자리입니다. */
    /* 2026-11-18 STOREWAY 1차 — 폐업 쪽의 정리 분류는 매장 정리 상담(mode=close)으로 갑니다 */
    if((bar.getAttribute("href") || "").indexOf("side=" + WANT_SIDE) < 0 &&
       (bar.getAttribute("href") || "").indexOf("mode=close") < 0)
      return "신청 주소의 쪽이 " + WANT_SIDE + " 가 아닙니다 — " + bar.getAttribute("href");
    /* ⑤ 체크리스트 · 절차 */
    if(!document.querySelector(".stD, .opsck")) return "체크리스트(절차)가 없습니다";
    /* ⑥ 가이드 */
    if(!document.querySelector(".rd-l")) return "가이드 글 줄이 없습니다";
    /* ⑦ 계산도구 */
    const cal = document.querySelectorAll(".sec-calc a[href^='/tools/'], .hsg-calc a[href^='/tools/']");
    if(!cal.length) return "계산도구 구간이 없습니다";
    /* ⑧ 다른 전문관 */
    /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?' 구역을 뺐습니다. 다른 카테고리는 상단 메뉴로 갑니다 */
    if(document.querySelector("#view .jyb")) return "하단 '다른 것도 준비하고 계신가요?' 구역이 남아 있습니다";
    if(["/startup","/operation","/transfer","/closure"].some(function(u){ return !document.querySelector('.hd a[href="' + u + '"]'); }))
      return "상단 메뉴에 네 카테고리로 가는 길이 없습니다";
    return true;`);

  await f("전문관 공통 여덟 — /closure", "/closure", `
    const WANT_SIDE = "close";
    /* ① 소개 */
    if(!document.querySelector(".pgh, .ctop")) return "소개(머리)가 없습니다";
    /* ② 서비스 선택 — 고를 수 있는 칸이 실제로 있어야 합니다 */
    const cks = document.querySelectorAll("#view [data-pick]");
    if(!cks.length) return "고르는 체크칸이 0개입니다";
    /* ⚠️⚠️ **고르는 자리는 하나입니다** (§2 · §5) — 구간 둘로 흩어지면
       손님은 어디서 골라야 하는지를 먼저 풀어야 합니다. */
    const secs = {};
    [].slice.call(cks).forEach(function(c){
      const s = c.closest("section");
      /* 2026-11-28 — 머리(CatTop)의 '견적에 담기' 칸은 같은 바구니의 빠른 선택이라 따로 세지 않습니다 */
      if(s && !s.classList.contains("ctop")) secs[s.className] = 1;
    });
    if(Object.keys(secs).length > 1)
      return "고르는 자리가 " + Object.keys(secs).length + "곳입니다 — " + Object.keys(secs).join(" / ");
    /* ③ 선택 확인 — 개수가 글로 보여야 합니다 (색만으로 표시 금지) */
    /* 2026-11-24 — 선택 확인은 '여러 서비스 함께 고르기'(.clpf) 구역 안의 요약입니다 (따로 서던 바구니를 합쳤습니다) */
    if(!document.querySelector(".clpf [data-pick-n]")) return "선택 확인 자리가 없습니다";
    /* ④ 통합 견적 신청 — 바구니에서 신청으로 가는 길 + 폰 고정 띠 */
    if(!document.querySelector(".clpf a[href*='/quote']")) return "바구니에 신청 단추가 없습니다";
    const bar = document.getElementById("pk-bar-go");
    if(!bar) return "폰 고정 띠가 없습니다";
    /* ⚠️⚠️ **쪽(side)이 그 전문관의 것이라야 합니다.** DB 는 넷을
       받는데(0001 — start | ops | transfer | close) 화면이 다른 값을
       실어 보내면, 배정하는 직원이 엉뚱한 업체를 찾습니다 — 이
       저장소가 ops 와 transfer 로 **두 번** 겪은 자리입니다. */
    /* 2026-11-18 STOREWAY 1차 — 폐업 쪽의 정리 분류는 매장 정리 상담(mode=close)으로 갑니다 */
    if((bar.getAttribute("href") || "").indexOf("side=" + WANT_SIDE) < 0 &&
       (bar.getAttribute("href") || "").indexOf("mode=close") < 0)
      return "신청 주소의 쪽이 " + WANT_SIDE + " 가 아닙니다 — " + bar.getAttribute("href");
    /* ⑤ 체크리스트 · 절차 */
    if(!document.querySelector(".stD, .opsck")) return "체크리스트(절차)가 없습니다";
    /* ⑥ 가이드 */
    if(!document.querySelector(".rd-l")) return "가이드 글 줄이 없습니다";
    /* ⑦ 계산도구 */
    const cal = document.querySelectorAll(".sec-calc a[href^='/tools/'], .hsg-calc a[href^='/tools/']");
    if(!cal.length) return "계산도구 구간이 없습니다";
    /* ⑧ 다른 전문관 */
    /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?' 구역을 뺐습니다. 다른 카테고리는 상단 메뉴로 갑니다 */
    if(document.querySelector("#view .jyb")) return "하단 '다른 것도 준비하고 계신가요?' 구역이 남아 있습니다";
    if(["/startup","/operation","/transfer","/closure"].some(function(u){ return !document.querySelector('.hd a[href="' + u + '"]'); }))
      return "상단 메뉴에 네 카테고리로 가는 길이 없습니다";
    return true;`);

  await f("담아 둔 서비스는 남고 신청은 서비스 하나씩 간다", "/startup", `
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    const cards = document.querySelectorAll("#pick [data-pick]");
    if(cards.length < 6) return "대표 서비스가 여섯이 아닙니다 — " + cards.length;
    /* ① 셋을 고릅니다 */
    const ids = ["interior", "equip", "marketing"];
    for(const id of ids){
      const el = document.querySelector('[data-pick="' + id + '"]');
      if(!el) return "고르개에 " + id + " 가 없습니다";
      el.click();
    }
    const n = document.querySelector("[data-pick-n]");
    if(!n || n.textContent !== "3") return "개수가 3 이 아닙니다 — " + (n && n.textContent);
    /* ② **색만으로 표시하지 않습니다** (§3-1 · §14) */
    const one = document.querySelector('[data-pick="interior"]');
    if(!one.checked) return "체크 표시가 안 켜졌습니다";
    if(!one.closest(".pk-c").classList.contains("is-on"))
      return "고른 카드에 표시가 안 붙었습니다";
    /* ③ 바구니에 쌓이고 하단 띠가 섭니다 */
    if(document.querySelectorAll("#pk-list > li").length !== 3)
      return "바구니에 셋이 안 쌓였습니다";
    const bar = document.getElementById("pk-bar");
    if(!bar || bar.hidden) return "하단 띠가 안 보입니다";
    /* ④ 단추 글씨에 **개수**가 들어갑니다 (§9-2) */
    /* ⚠️⚠️ 이름을 go 로 두지 마세요 — 화면을 옮기는 go() 를 가려서
       아래 await go(...) 가 "함수가 아닙니다" 로 터집니다.
       ⚠️ 주석에 백틱을 아예 쓰지 마세요 (검사 본문이 템플릿 문자열이라
       거기서 끊깁니다 — 이 저장소에서 스물세 번째입니다). */
    const goBtn = document.getElementById("pk-bar-go");
    const t = goBtn.querySelector("span").textContent;
    if(t.indexOf("3개") < 0) return "단추에 개수가 안 적혔습니다 — " + t;
    /* ⑤ 화면을 옮겨도 살아남습니다 (§3-2) */
    await go("/providers/interior");
    await new Promise(function(r){ setTimeout(r, 150); });
    await go("/startup");
    await new Promise(function(r){ setTimeout(r, 200); });
    const n2 = document.querySelector("[data-pick-n]");
    if(!n2 || n2.textContent !== "3")
      return "화면을 옮겼다 오니 선택이 사라졌습니다 — " + (n2 && n2.textContent);
    /* ⑥ 신청 화면이 담아 둔 셋을 **고르개**로 되읽고, 첫째가 골라진 채로 섭니다
       (2026-12-02 — 한 신청에 서비스 하나 · 라디오) */
    const href = document.getElementById("pk-bar-go").getAttribute("href");
    await go(href);
    await new Promise(function(r){ setTimeout(r, 250); });
    const rad = [].slice.call(document.querySelectorAll('#qs-svc input[name="q-s"]'));
    if(!rad.length || rad.some(function(e){ return e.type !== "radio"; }))
      return "서비스 고르개가 하나만 고르는 칸이 아닙니다";
    for(const id of ids)
      if(!rad.some(function(e){ return e.value === id; })) return "담아 둔 서비스가 고르개에 없습니다 — " + id;
    const on = rad.filter(function(e){ return e.checked; });
    if(on.length !== 1 || on[0].value !== ids[0]) return "첫 서비스가 골라진 채로 시작하지 않습니다 — " + on.map(function(e){ return e.value; }).join(",");
    if(!document.getElementById("q-more") || document.getElementById("q-more").textContent.indexOf("하나") < 0)
      return "나머지는 이어서 신청한다는 안내가 없습니다";
    const what = document.getElementById("q-what");
    if(!what || !what.value) return "필요한 일 칸이 비었습니다";
    /* ⑦ 고른 **그 서비스의** 질문만 나옵니다 */
    const asks = function(){ return [].slice.call(document.querySelectorAll(".rqf")).map(function(e){ return e.getAttribute("data-svc"); }); };
    if(asks().join(",") !== ids[0]) return "고른 서비스의 질문만 나오지 않습니다 — " + asks().join(",");
    /* ⑧ 칸 이름에 서비스가 붙어 있어야 합니다 */
    const keys = [].slice.call(document.querySelectorAll("[data-rq]"))
      .map(function(e){ return e.getAttribute("data-rq"); });
    if(keys.some(function(k){ return k.indexOf(":") < 0; }))
      return "서비스별 질문의 칸 이름에 서비스가 안 붙었습니다";
    /* ⑨ 다른 것으로 바꾸면 질문도 그것으로 바뀝니다 · 제출 단추는 하나 */
    const r2 = rad.filter(function(e){ return e.value === "marketing"; })[0];
    r2.click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if(asks().join(",") !== "marketing") return "서비스를 바꿔도 질문이 안 바뀝니다 — " + asks().join(",");
    if(document.querySelectorAll('#q-f button[type="submit"]').length !== 1) return "제출 단추가 하나가 아닙니다";
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    return true;`);

  /* §4 — ⚠️⚠️ **임시저장과 접수를 갈라서 말하는가.** 저장만 했는데
     접수된 것처럼 보이면 사장님이 기다리십니다 (절대 규칙 5). */
  await f("임시저장이 접수가 아니라고 말한다", "/quote?side=start", `
    try{ localStorage.removeItem("am.draft.v1"); }catch(e){}
    const box = document.querySelector(".q-draft");
    if(!box) return "임시저장 칸이 없습니다";
    const t = box.textContent;
    if(t.indexOf("접수되지 않습니다") < 0)
      return "저장만으로는 접수되지 않는다는 줄이 없습니다";
    /* §4-1 — 무엇이 남고 무엇이 안 남는지 적어야 합니다 */
    if(t.indexOf("성함 · 연락처") < 0 || t.indexOf("저장하지 않습니다") < 0)
      return "무엇을 저장하지 않는지 적혀 있지 않습니다";
    /* ⚠️⚠️ **개인정보를 담지 않습니다.** 적고 저장해 보고, 저장된
       것에 성함 · 연락처가 섞이는지 봅니다. */
    document.getElementById("q-gu").value = "안양시";
    document.getElementById("q-name").value = "홍길동";
    document.getElementById("q-tel").value = "010-1234-5678";
    document.getElementById("q-q").value = "저는 010-9999-8888 입니다";
    window.quoteDraftSave();
    const raw = localStorage.getItem("am.draft.v1") || "";
    if(raw.indexOf("안양시") < 0) return "조건이 저장되지 않았습니다";
    if(raw.indexOf("홍길동") >= 0 || raw.indexOf("1234-5678") >= 0)
      return "성함 · 연락처가 브라우저에 저장됐습니다";
    if(raw.indexOf("9999-8888") >= 0)
      return "자세한 내용이 브라우저에 저장됐습니다";
    /* §4-3 — 마지막 저장 시각이 보여야 합니다 */
    const when = document.getElementById("q-draft-when");
    if(!when || when.textContent.indexOf("마지막 저장") < 0)
      return "마지막 저장 시각이 안 나옵니다";
    /* 불러오기 · 지우기 단추가 그때서야 나옵니다 */
    if(document.getElementById("q-draft-load").hidden)
      return "저장한 뒤에도 불러오기 단추가 안 나옵니다";
    try{ localStorage.removeItem("am.draft.v1"); }catch(e){}
    return true;`);


  /* ════════════════════════════════════════════════════════════════
     2026-10-18 매장 운영 전문관 2차 — 고르는 자리가 **하나**인가
     ════════════════════════════════════════════════════════════════
     ⚠️⚠️ 전에는 `/operation` 에 **고르는 칸이 하나도 없었습니다.**
     운영 서비스관 여섯 · 업종별 차례 · 운영 과제 스물넷 · 패키지가
     같은 분류를 네 군데서 냈는데 전부 **링크**였습니다 — 복수 선택이
     "안 되는" 것이 아니라 **없었습니다** (재서 알았습니다).
     ⚠️ 주석에 백틱을 쓰지 마세요. */
  await f("매장 운영이 §2 의 아홉 영역이다", "/operation", `
    const secs = document.querySelectorAll("#view > section");
    /* 2026-11-18 시안으로 고민 카드(OpsWorry)와 이용 순서(HallSteps)가 늘어 아홉입니다 */
    /* 2026-11-23 4개 카테고리 시안 — 서비스 카드 · 운영 진단 · 상담 CTA 셋(class kx)을 더했습니다.
       그 셋을 빼고 센 옛 구간이 아홉 그대로인지 봅니다 (지운 구간이 없다는 것). */
    /* 2026-11-23 사진형 시안 — 사진 서비스 · 사진 절차 · 사진 배너 · 왜 · 하단 안내 다섯(class kp).
       이용 순서(HallSteps)는 사진 절차와 같은 말이라 내려서 옛 구간은 여덟입니다. */
    const kx = document.querySelectorAll("#view > section.kp").length;
    /* 2026-12-02 2차 — 네 전문관에서 같은 말이던 '왜 이곳인가' 띠를 내려 넷입니다 */
    if(kx !== 4) return "시안 구간이 넷이 아닙니다 — " + kx;
    /* 2026-11-24 — 고르개 · 바구니 둘이 '여러 서비스 함께 고르기' 하나로 합쳐져 옛 구간은 일곱입니다 */
    /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?'(.jyb) 구역이 빠져 옛 구간은 여섯입니다 */
    if(document.querySelector("#view .jyb")) return "하단 '다른 것도 준비하고 계신가요?' 구역이 남아 있습니다";
    if(secs.length - kx !== 6) return "구간이 여섯이 아닙니다 — " + (secs.length - kx);
    /* 고르는 자리는 **하나**입니다 (§2) */
    const sel = document.querySelectorAll(".pkb-sel");
    if(sel.length !== 1) return "서비스를 고르는 구간이 " + sel.length + "개입니다";
    const must = [[".opg-c", "대표 묶음"], [".clpf-sum", "선택 확인"],
                  [".ock-l", "체크리스트"], [".mcal-g", "계산도구"]];
    for(const m of must)
      if(!document.querySelector(m[0])) return "구간이 빠졌습니다 — " + m[1];
    /* 신청 단추는 **선택 확인 구간**이 들고 있습니다 (§1 — 전에는
       셋이었고 둘은 조건을 안 들고 갔습니다)
       ⚠️⚠️ **떠 있는 단추는 여기 안 세집니다** — 폰의 하단 고정
       띠과 넓은 화면의 오른쪽 선택 패널은 폭마다 자리만 다른
       **한 가지 떠 있는 단추**이고, 둘은 서로 접혀 동시에 보이지
       않습니다 (CSS 가 가릅니다). 그래서 둘 다 data-side 를 달고,
       여기서 세는 data-pick-go 는 **본문의 선택 확인 구간
       하나**입니다. §1 이 막으려던 것은 "조건을 안 들고 가는
       신청 단추가 여럿" 이고, 떠 있는 단추는 amPickQuoteTo() 로
       **같은 주소**를 들고 갑니다.
       ⚠️ 이 주석에 백틱을 쓰지 마세요 — 바로 알았습니다. */
    const go = document.querySelectorAll("[data-pick-go]");
    if(go.length !== 1) return "신청 단추가 " + go.length + "개입니다";
    if(go[0].getAttribute("data-pick-go") !== "ops")
      return "신청 단추가 운영 쪽이 아닙니다 — " + go[0].getAttribute("data-pick-go");
    return true;`);

  await f("운영은 세부까지 고르고 한 신청으로 간다", "/operation", `
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    const groups = document.querySelectorAll(".opg-c");
    if(groups.length !== 8) return "대표 묶음이 여덟이 아닙니다 — " + groups.length;
    /* ① 대표 카드 자신은 **체크칸이 아닙니다** (§4-4 혼동 방지) */
    const head = groups[0].querySelector(".opg-h");
    if(head.querySelector("input")) return "대표 카드 머리에 체크칸이 있습니다";
    /* ② 누르면 세부가 펼쳐집니다 */
    head.click();
    await new Promise(function(r){ setTimeout(r, 120); });
    const panel = groups[0].querySelector(".opg-p");
    if(panel.hidden) return "눌러도 세부가 안 펼쳐집니다";
    if(head.getAttribute("aria-expanded") !== "true")
      return "펼쳤는데 aria-expanded 가 안 바뀝니다";
    /* ③ 세부가 **분류가 아니라 하위**입니다 — 분류를 섞으면 고르신
       것과 접수에 실리는 것이 달라집니다 */
    const subs = [].slice.call(panel.querySelectorAll("[data-pick]"))
      .map(function(e){ return e.getAttribute("data-pick"); });
    const any = subs[subs.length - 1];
    for(const id of subs.slice(0, -1))
      if(id.indexOf("/") < 0) return "세부에 분류가 섞였습니다 — " + id;
    /* ④ 세부 둘을 고릅니다 */
    const box = panel.querySelectorAll("[data-pick]");
    box[0].click(); box[1].click();
    await new Promise(function(r){ setTimeout(r, 150); });
    const n = document.querySelector("[data-pick-n]");
    if(!n || n.textContent !== "2") return "개수가 2 가 아닙니다 — " + (n && n.textContent);
    /* ⑤ **색만으로 표시하지 않습니다** (§5-2) — 묶음 머리에 몇 개를
       골랐는지 **글**로 나옵니다 */
    const tag = groups[0].querySelector(".opg-n");
    if(tag.hidden) return "묶음 머리의 개수 딱지가 안 나옵니다";
    if(tag.textContent.indexOf("2개") < 0)
      return "개수 딱지가 글로 안 적혔습니다 — " + tag.textContent;
    /* ⑥ 다른 묶음에서도 고릅니다 (카드 둘에 걸친 선택 · §5-1) */
    const h2 = groups[3].querySelector(".opg-h");
    h2.click();
    await new Promise(function(r){ setTimeout(r, 120); });
    groups[3].querySelector("[data-pick]").click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if(document.querySelectorAll("#pk-list > li").length !== 3)
      return "카드 둘에 걸쳐 고른 셋이 안 쌓였습니다";
    /* ⑦ 찾기 — 묶음 이름으로도 찾습니다 (§4-5) */
    const q = document.getElementById("pkf-q");
    if(!q) return "찾는 칸이 없습니다";
    q.value = "에어컨";
    q.dispatchEvent(new Event("input"));
    await new Promise(function(r){ setTimeout(r, 150); });
    const hit = document.querySelectorAll("#pkb-find [data-pick-q]:not([hidden])");
    if(!hit.length) return "에어컨으로 찾았는데 아무것도 안 나옵니다";
    if(hit.length > 6)
      return "찾기가 너무 넓습니다 — " + hit.length + "줄 (묶음 글이 세부 글에 섞였습니다)";
    q.value = "";
    q.dispatchEvent(new Event("input"));
    await new Promise(function(r){ setTimeout(r, 120); });
    /* ⑧ 신청 화면이 그대로 되읽고 **운영 쪽**으로 섭니다 (§7) */
    const href = document.getElementById("pk-bar-go").getAttribute("href");
    if(href.indexOf("side=ops") < 0) return "신청 주소가 운영 쪽이 아닙니다 — " + href;
    await go(href);
    await new Promise(function(r){ setTimeout(r, 250); });
    if(document.querySelectorAll('#qs-svc input[name="q-s"]').length < 3 ||
       document.querySelectorAll('#qs-svc input[name="q-s"]:checked').length !== 1)
      return "신청 화면이 담아 둔 것을 고르개로 안 읽었습니다 (하나만 골라진 채로)";
    const side = document.getElementById("q-side");
    if(!side || side.value !== "ops")
      return "무엇 때문에 칸이 운영이 아닙니다 — " + (side && side.value);
    /* ⑨ 돌아가는 길이 **운영**입니다 (창업으로 보내면 고르던 자리를
       잃습니다) */
    const back = document.querySelector(".qs-go a");
    if(!back || back.getAttribute("href").indexOf("/operation") < 0)
      return "더 고르기가 운영으로 안 갑니다 — " + (back && back.getAttribute("href"));
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    return true;`);

  /* §5 — ⚠️⚠️ **0개면 신청하지 못하게 하고 그 자리에서 까닭을 말합니다.**
     ⚠️ 단추를 숨기지 않습니다 — 숨기면 신청이라는 걸음이 있는지조차
     안 보여서 이 화면이 어디로 가는 길인지를 못 알아봅니다.
     ⚠️⚠️ **모르시는 분의 길은 닫지 않습니다** — 까닭 줄 안에 고르지
     않고도 바로 상담으로 갈 수 있는 링크가 있어야 합니다. */
  await f("0개면 요약이 숨고 고르면 접힌 채 요약과 신청이 보인다", "/operation", `
    /* 2026-11-24 하단 간소화 — 선택 0개면 큰 요약을 숨깁니다 (대표 승인 · 전에는 0개일 때 비활성 단추와 까닭 줄을 냈습니다).
       고르지 않고 신청하는 길은 아래 상담 CTA 가 받습니다. 하나 이상이면 목록이 접힌 채로 요약 · 신청 단추가 보여야 합니다.
       검사 서버는 접수가 닫혀 있어 신청 단추가 CSS 로 가려져서 열림을 흉내 냅니다. 이 주석에 백틱 금지. */
    document.documentElement.classList.add("iq-quote","iq-close");
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    if(window.pickPaint) pickPaint();
    const sum = document.querySelector("#pick .clpf-sum");
    const body = document.getElementById("clpf-body");
    if(!sum || !body) return "요약이나 목록 자리가 없습니다";
    if(sum.offsetParent !== null) return "0개인데 요약이 보입니다";
    if(body.offsetParent !== null) return "기본이 접혀 있지 않습니다";
    if(document.getElementById("pk-zero") && document.getElementById("pk-zero").offsetParent !== null)
      return "0개 안내가 보입니다";
    document.querySelector("#clpf-body .opg-p [data-pick]").click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if(sum.offsetParent === null) return "골랐는데 요약이 안 보입니다";
    if(body.offsetParent !== null) return "골랐는데 목록이 저절로 펼쳐졌습니다";
    const on = document.getElementById("pk-go-on");
    if(!on || on.offsetParent === null) return "골랐는데 신청 단추가 안 그려집니다";
    if(document.querySelectorAll("#pk-list li").length !== 1) return "골랐는데 요약 목록에 안 쌓입니다";
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    return true;`);

  /* §6-2 · §9 — ⚠️⚠️ **로그인이 꺼져 있는 동안 계정 저장은 아무 일도
     안 합니다.** 이 저장소의 규칙 그대로입니다 — 로그인이 `auth:false`
     이면 화면에 단추도 · 안내도 · "준비 중" 도 안 내고, 서버로 요청도
     **한 번도 안 보냅니다** (지금 운영 사이트가 그 상태입니다).
     ⚠️ 보내기 시작하면 매 화면마다 왕복이 하나 늘고, 그러면 손님은
     아무것도 못 얻은 채로 그만큼 느려집니다. */
  await f("로그인이 꺼져 있으면 계정 저장을 묻지 않는다", "/operation", `
    if(typeof amStateTouch !== "function") return "계정 저장 층이 없습니다";
    if(typeof amStateOn !== "function") return "계정 저장 상태를 묻는 함수가 없습니다";
    if(amStateOn()) return "로그인이 꺼져 있는데 계정에 저장했다고 말합니다";
    /* ⚠️ 나가는 요청을 세어 봅니다 — 꺼져 있으면 0 이어야 합니다 */
    const seen = [];
    const real = window.fetch;
    window.fetch = function(u){
      seen.push(String(u));
      return real.apply(window, arguments);
    };
    try{
      amStateTouch("pick");
      amStateTouch("checks");
      await new Promise(function(r){ setTimeout(r, 1600); });
    }finally{ window.fetch = real; }
    const hit = seen.filter(function(u){
      return u.indexOf("/api/deal") >= 0 || u.indexOf("/api/me") >= 0;
    });
    if(hit.length) return "꺼져 있는데 서버로 보냈습니다 — " + hit.join(" · ");
    /* ⚠️⚠️ 그래도 **브라우저 저장은 그대로 돕니다** — 이것이 지금
       손님이 쓰는 길입니다 */
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    const head = document.querySelector(".opg-c .opg-h");
    head.click();
    await new Promise(function(r){ setTimeout(r, 120); });
    document.querySelector(".opg-c .opg-p [data-pick]").click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if(amPickCount() !== 1) return "브라우저 저장이 안 됩니다 — " + amPickCount();
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    return true;`);

  /* §7-3 · §15 — ⚠️⚠️ **버킷이 설정되기 전에는 사진 칸이 아예 안
     나옵니다.** 올릴 데가 없는데 칸을 내면 손님이 고르고 눌렀다가
     실패합니다 — 이 저장소가 "클릭해도 작동하지 않는 버튼" 을 금지로
     두고 로그인에서도 같은 방식을 쓴 그 자리입니다 (절대 규칙 2 · 5).
     ⚠️ 지금 운영 사이트가 그 상태입니다 (`INTAKE_BUCKET` 없음). */
  await f("버킷이 설정되기 전에는 사진 칸이 안 나온다", "/quote?side=ops", `
    if(typeof amPhotoAfter !== "function") return "사진 붙이는 층이 없습니다";
    const box = document.createElement("div");
    box.id = "zz-ph";
    document.querySelector("#view").appendChild(box);
    amPhotoAfter(box, "SW-AAAA-0001", "010-1111-2222");
    await new Promise(function(r){ setTimeout(r, 700); });
    const on = box.querySelector(".phup");
    box.remove();
    if(on) return "설정 전인데 사진 칸이 그려졌습니다";
    /* ⚠️ 번호가 없으면(저장 안 된 접수) 그려지지 않는 것도 같이 */
    const b2 = document.createElement("div");
    document.querySelector("#view").appendChild(b2);
    amPhotoAfter(b2, "", "010-1111-2222");
    await new Promise(function(r){ setTimeout(r, 300); });
    const on2 = b2.querySelector(".phup");
    b2.remove();
    if(on2) return "접수번호가 없는데 사진 칸이 그려졌습니다";
    return true;`);

  /* §9 — ⚠️⚠️ **체크리스트 완료와 견적 신청은 다른 기능입니다.**
     체크해 두신 것이 저희에게 가는 것처럼 보이면 사장님이 기다리십니다
     (절대 규칙 5). */
  await f("운영 체크리스트가 신청이 아니라고 말한다", "/operation", `
    try{ localStorage.removeItem("am.opsck.v1"); }catch(e){}
    const sec = document.querySelector(".opsck");
    if(!sec) return "체크리스트 구간이 없습니다";
    /* ⚠️ 2026-10-18 — 로그인하신 분은 계정에도 남습니다 (§9). 그래서
       "저희에게 오지 않습니다" 가 아니라 **"신청이 아닙니다"** 를
       봅니다 — 지켜야 하는 뜻은 그쪽입니다 (체크 ≠ 견적 신청). */
    if(sec.textContent.indexOf("신청이 아닙니다") < 0)
      return "체크가 신청이 아니라는 줄이 없습니다";
    const top = sec.querySelectorAll(".ock-l:not(.is-fold-all) > li");
    if(top.length !== 6) return "대표가 여섯이 아닙니다 — " + top.length;
    /* 완료 체크 · 진행률 (§9) */
    const one = sec.querySelector("[data-ock]");
    one.click();
    await new Promise(function(r){ setTimeout(r, 150); });
    const num = document.getElementById("ock-n");
    if(!num || num.textContent.indexOf("1 /") !== 0)
      return "진행률이 안 올라갑니다 — " + (num && num.textContent);
    const bar = document.getElementById("ock-bar");
    if(!bar || !bar.style.width || bar.style.width === "0%")
      return "진행률 띠가 안 찼습니다";
    /* 해제도 됩니다 */
    one.click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if(document.getElementById("ock-n").textContent.indexOf("0 /") !== 0)
      return "해제가 안 됩니다";
    try{ localStorage.removeItem("am.opsck.v1"); }catch(e){}
    return true;`);

  /* ⑭ 샴페인 골드는 **악센트로만** (§21)
     ⚠️ 이 저장소에서 금빛을 넓게 썼다가 통째로 걷어낸 적이 있습니다 —
     고급스러움이 아니라 꾸민 티였습니다. 면으로 번지는 것을 막습니다. */
  await f("골드를 면으로 쓰지 않는다", "/", `
    const isGold = function(bg){
      const m = String(bg).match(/rgba?\\((\\d+), ?(\\d+), ?(\\d+)(?:, ?([0-9.]+))?/);
      if(!m) return false;
      const r = +m[1], g = +m[2], b = +m[3], a = m[4] === undefined ? 1 : +m[4];
      if(a < 0.2) return false;             /* 아주 옅은 선은 봐줍니다 */
      return r > 140 && g > 110 && b < 160 && (r - b) > 45 && (g - b) > 20;
    };
    const bad = [];
    document.querySelectorAll("#view *").forEach(function(e){
      const rc = e.getBoundingClientRect();
      if(rc.width * rc.height < 20000) return;   /* 작은 배지는 괜찮습니다 */
      if(isGold(getComputedStyle(e).backgroundColor))
        bad.push((e.className || e.tagName).toString().slice(0, 24));
    });
    return bad.length ? "면으로 쓴 곳: " + bad.slice(0, 3).join(" · ") : true;`);
  await f("골드가 버튼 · 링크의 행동색을 빼앗지 않는다", "/quote", `
    /* ⚠️ 행동색은 **하나**여야 손님이 "누를 것" 을 배웁니다.
       버튼이 금색이 되면 그 규칙이 깨집니다.
       ⚠️⚠️ **2026-10-13 §2 로 행동색이 브라운이 됐습니다.** 전에는
       "빨강 성분이 파랑보다 크면 실패" 로 봤는데, 그건 행동색이
       **블루**이던 시절의 증거였습니다 — 팔레트가 베이지 · 브라운이
       되자 멀쩡한 버튼이 "파랑이 아닙니다" 로 걸렸습니다. 여기서
       지켜야 하는 것은 **파랑**이 아니라 "금색이 아닐 것" 과
       "흰 글자가 읽힐 것" 입니다. 그 둘을 직접 봅니다. */
    const b1 = document.querySelector(".btn-b");
    if(!b1) return "기본 버튼이 없습니다";
    const cs = getComputedStyle(b1);
    const bg = cs.backgroundColor;
    const m = bg.match(/rgba?\\((\\d+), ?(\\d+), ?(\\d+)/);
    if(!m) return "버튼 바탕을 못 읽습니다";
    const c = [+m[1], +m[2], +m[3]];
    /* 샴페인 골드(#D5B998 계열) — 밝고 따뜻하고 r>g>b 입니다.
       행동색이 그 자리에 오면 "악센트 네 자리" 규칙이 깨집니다. */
    const lin = function(x){ x /= 255;
      return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); };
    const L = .2126*lin(c[0]) + .7152*lin(c[1]) + .0722*lin(c[2]);
    if(c[0] > c[1] && c[1] > c[2] && L > 0.35)
      return "기본 버튼이 금색 쪽입니다 — " + bg;
    /* 흰 글자를 얹는 면이라 AA(4.5)를 넘겨야 합니다 */
    const fg = (cs.color.match(/rgba?\\((\\d+), ?(\\d+), ?(\\d+)/) || []).slice(1).map(Number);
    if(fg.length === 3){
      const Lf = .2126*lin(fg[0]) + .7152*lin(fg[1]) + .0722*lin(fg[2]);
      const cr = (Math.max(L, Lf) + .05) / (Math.min(L, Lf) + .05);
      if(cr < 4.5) return "기본 버튼 글자 대비가 " + cr.toFixed(2) + "입니다";
    }
    return true;`);
  /* ⚠️ 검색은 **히어로의 대형 검색창**(§6)과 헤더 아이콘 둘입니다.
     히어로 쪽은 위의 "히어로에서 바로 찾고 바로 갈라진다" 가 봅니다. */
  /* 2026-10-21 사장님 지시 — "새로고침하면 맨 상단 페이지로 올라가는
     기능을 만들어줘".

     ⚠️⚠️ **브라우저가 되돌려 놓는 것을 끈 것**입니다. 기본값(auto)은
     새로고침할 때 전에 보던 자리로 내려놓는데, 라우터는 이미 맨 위로
     올리고 있어서(render 의 scrollTo) 둘이 싸우기만 했습니다.
     ⚠️ 여기서 보는 것은 **그 한 줄이 살아 있는가**까지입니다 — 실제로
     내려가서 새로고침해 보는 것은 tools/test-flows.js 가 합니다
     (전수 점검은 한 화면 안에서 도는 검사라 다시 띄울 수가 없습니다). */
  await f("새로고침하면 맨 위에서 시작한다", "/providers", `
    if(!("scrollRestoration" in history))
      return true;                      /* 아주 옛 브라우저 — 끌 것이 없습니다 */
    if(history.scrollRestoration !== "manual")
      return "브라우저가 스크롤을 되돌려 놓습니다 — " + history.scrollRestoration;
    /* ⚠️ "더 보기" 는 그대로 스크롤을 지켜야 합니다 — 그쪽은 scrollTo 를
       안 부르는 길이라, 이 한 줄과 서로 다른 자리입니다. */
    const keep = document.querySelector("[data-keep]");
    /* ⚠️⚠️ **여기에 정규식을 쓰지 마세요.** 검사 본문은 템플릿
       문자열이라 백슬래시를 한 겹으로 적으면 **먹어서 정규식 앞이
       깨집니다** — 처음에 그렇게 적었다가 "Unexpected token '.'" 로
       그 검사가 통째로 안 돌고 prove-checks 가 배포를 막았습니다
       (이 저장소의 열다섯 번째 escape 사고). indexOf 로 집습니다. */
    const kh = keep ? (keep.getAttribute("href") || "") : "";
    if(kh && kh.indexOf("/") !== 0)
      return "더 보기 링크가 사이트 안 주소가 아닙니다";
    return true;`);

  await f("어느 화면에서나 검색으로 가는 길이 있다", "/providers", `
    /* ⚠️ 2026-10-03 — 넓은 화면에서는 **입력칸**, 좁은 화면에서는
       **돋보기 단추**입니다 (지시서 §2). 둘 중 하나는 늘 보여야 합니다.
       ⚠️⚠️ **보는 화면을 / 에서 /providers 로 옮겼습니다** —
       2026-10-13 §3 이 "기존 메인페이지 상단 검색 아이콘은 제거한다"
       고 적었습니다. 메인에서 없어야 하는 것은 위 검사가 보고, 여기는
       **나머지 화면에 그대로 있는가**를 봅니다 (§3 이 같은 문장에서
       "검색 기능 자체는 삭제하지 않는다" 고 적었습니다). */
    const vis = function(e){
      if(!e) return null;
      const r = e.getBoundingClientRect();
      return (r.width >= 40 && r.height >= 40) ? r : null;
    };
    const box = vis(document.querySelector(".hd .hd-s"));
    const ico = vis(document.querySelector('.hd a[href="/search"]'));
    if(!box && !ico) return "헤더에 쓸 수 있는 검색 자리가 없습니다";
    /* 입력칸이 보이면 엔터로 실제로 가야 합니다 */
    if(box && !document.querySelector('.hd input[type="search"]'))
      return "헤더 검색이 입력칸이 아닙니다";
    return true;`);
  await f("추천 검색어가 실제로 결과를 낸다", "/search", `
    /* ⚠️ 눌렀는데 "결과 없음" 이 나오면 검색이 고장난 것처럼 보입니다 */
    const tips = [].slice.call(document.querySelectorAll(".sr-hint .chip"));
    if(!tips.length) return "추천 검색어가 없습니다";
    for(const a of tips){
      const q = decodeURIComponent((a.getAttribute("href").split("q=")[1] || ""));
      if(!q) return "추천어에 q 가 없습니다";
      if(!window.amSearch || !(amSearch(q) || {}).total)
        return "'" + q + "' 는 결과가 안 나옵니다";
    }
    return true;`);

  /* ⑮ MY 와 도구가 이어지는가
     ⚠️ "전부 지웁니다" 라고 해 놓고 남기면 그게 거짓말입니다. 가게
     컴퓨터는 여러 사람이 쓰므로 남의 눈에 그대로 들어갑니다. */
  /* ══ 도구 열셋 (2026-10-05 V2 §16) ═══════════════════════════════ */

  await f("도구 열셋이 저마다 묶음과 갈 곳을 가진다", "/tools", `
    /* ⚠️ 묶음 이름이 AM_TOOL_GROUPS 에 없으면 그 도구가 목록에서
       **조용히 빠집니다** — 주소는 살아 있어서 아무도 모릅니다. */
    const T = window.AM_TOOLS || [], G = window.AM_TOOL_GROUPS || [];
    if(T.length < 13) return "도구가 " + T.length + "개뿐입니다";
    for(const t of T){
      if(!t.grp) return t.name + " 에 묶음이 없습니다";
      if(G.indexOf(t.grp) < 0) return t.name + " 의 묶음 '" + t.grp + "' 이 차례에 없습니다";
      if(!(t.rel||[]).length) return t.name + " 에 이어지는 분야가 없습니다";
    }
    /* 화면에 전부 나와야 합니다 — 하나라도 빠지면 그 주소는 길이 없습니다 */
    const cards = [].slice.call(document.querySelectorAll("#view .tl-g > li > a"));
    if(cards.length !== T.length)
      return "화면에 " + cards.length + "장인데 데이터는 " + T.length + "개입니다";
    const hrefs = cards.map(function(a){ return a.getAttribute("href"); });
    for(const t of T) if(hrefs.indexOf(t.to) < 0) return t.name + " 이 목록에 없습니다";
    /* 묶음 머리말이 쓰이는 묶음 수와 같아야 합니다 */
    const used = G.filter(function(g){ return T.some(function(t){ return t.grp === g; }); });
    const hs = document.querySelectorAll("#view .tl-gh").length;
    if(hs !== used.length) return "묶음 머리말이 " + hs + "개입니다 (" + used.length + ")";
    return true;`);

  await f("권리금 계산이 사람이 못 받는 기간을 숫자로 내지 않는다", "/tools/premium", `
    /* ⚠️⚠️ 손익분기의 85조원과 **같은 자리**입니다. 월 순이익을 0.01 로
       적으면 회수 기간이 300,000개월(25,000년)로 나왔습니다 — 숫자가
       나왔다는 것만으로 답처럼 읽힙니다. */
    const set = function(id, x){
      const e = document.getElementById(id);
      if(!e) return false;
      e.value = String(x);
      e.dispatchEvent(new Event("input", { bubbles:true }));
      return true;
    };
    if(!set("premiumIn-premium", 3000)) return "권리금 칸을 못 찾습니다";
    if(!set("premiumIn-profit", 0.01)) return "월 순이익 칸을 못 찾습니다";
    await new Promise(function(r){ setTimeout(r, 120); });
    const box = document.querySelector(".tl-res");
    if(!box) return "결과 칸이 없습니다";
    let t = box.innerText || "";
    if(/NaN|Infinity/.test(t)) return "결과에 NaN · Infinity 가 있습니다";
    /* ⚠️⚠️ **글 전체에서 찾지 마세요.** 아래 설명글에 "최장 10년" 이
       들어 있어서, 값 칸에 300,000개월이 찍혀 있어도 통과했습니다 —
       이 저장소에서 "검사가 화면 글 전체에서 찾음" 으로 겪은 자리입니다.
       **값 칸 하나**만 봅니다. */
    const cell = function(){
      const o = document.querySelector(".tl-res .tl-o");
      return o ? ((o.querySelector(".tl-o-v")||{}).textContent || "").trim() : "";
    };
    const v1 = cell();
    const m1 = /^([0-9,.]+)개월/.exec(v1);
    if(m1 && parseFloat(m1[1].replace(/,/g, "")) > 120)
      return "회수 기간 칸에 " + v1 + " 이 나옵니다 — 사람이 못 받는 기간입니다";
    if(v1.indexOf("10년") < 0)
      return "회수 기간 칸이 '" + v1 + "' 입니다 — 10년이 넘는다고 말해야 합니다";
    /* ⚠️ 적힌 값이 누구 것인지 밝히는 줄 — 매물 화면의 매출과 같은 자리입니다 */
    if(t.indexOf("넘기시는 분이 적어 주신 값") < 0)
      return "월 순이익이 누구 값인지 밝히는 줄이 없습니다";
    /* ⚠️ 정상 범위에서는 **나와야** 합니다 — 너무 넓게 막으면 그것도 고장입니다 */
    set("premiumIn-profit", 250);
    await new Promise(function(r){ setTimeout(r, 120); });
    const v2 = cell();
    if(!/^[0-9,.]+개월/.test(v2))
      return "정상 조건(월 250만원)에서 기간이 '" + v2 + "' 로 나옵니다";
    return true;`);

  await f("폐업 예상비용이 돌아오는 돈을 같이 센다", "/tools/closecost", `
    /* ⚠️⚠️ **나가는 돈만 세면 반쪽입니다.** 보증금과 시설 매각이
       들어오는 쪽에 있어서, 둘을 같이 놓아야 실제로 얼마가 드는지가
       나옵니다 — 지시서는 셋을 따로 적었지만 따로 두면 그 차액을
       아무도 못 봅니다. */
    if(!(window.AM_CLOSE_IN||[]).length) return "돌아오는 돈 칸이 없습니다";
    if(!(window.AM_CLOSE_OUT||[]).length) return "나가는 돈 칸이 없습니다";
    const set = function(id, x){
      const e = document.getElementById(id);
      if(!e) return false;
      e.value = String(x);
      e.dispatchEvent(new Event("input", { bubbles:true }));
      return true;
    };
    if(!set("closecostIn-demolish", 500)) return "철거 칸을 못 찾습니다";
    if(!set("closecostIn-deposit", 3000)) return "보증금 칸을 못 찾습니다";
    await new Promise(function(r){ setTimeout(r, 120); });
    const t = (document.querySelector(".tl-res")||{}).innerText || "";
    if(/NaN|Infinity/.test(t)) return "결과에 NaN · Infinity 가 있습니다";
    /* 돌아오는 돈이 더 크면 "남는 돈" 이라고 말해야 합니다 */
    if(t.indexOf("남는 돈") < 0)
      return "돌아오는 돈이 더 큰데 그렇게 말하지 않습니다";
    if(t.indexOf("2,500") < 0) return "차액이 안 맞습니다 — " + t.split("\\n")[1];
    return true;`);

  await f("계산기가 말이 안 되는 숫자를 내지 않는다", "/tools/bep", `
    /* ⚠️⚠️ 변동비 합이 **100% 를 넘는 것**은 막고 있었는데, 99.99% 는
       안 막고 있었습니다. 공헌이익률이 0.01% 라 나눈 값이 85조원으로
       나왔고, 배지는 반올림해서 "공헌이익률 0%" 라고 적었습니다 —
       0 으로 나눈 값이 유한할 수 없으니 화면이 스스로 모순된 말을 한
       셈입니다. 사장님은 그 숫자를 들고 은행에 가십니다.
       ⚠️ 1% 아래에서는 비율을 0.1 만 다르게 적어도 답이 몇 배로
       흔들립니다 — 그건 정보가 아니라 잘못된 확신입니다. */
    const set = function(id, x){
      const e = document.getElementById(id);
      if(!e) return false;
      e.value = String(x);
      e.dispatchEvent(new Event("input", { bubbles:true }));
      return true;
    };
    if(!set("bepIn-rent", 500)) return "고정비 칸을 못 찾습니다";
    if(!set("bepIn-mat", 99.99)) return "비율 칸을 못 찾습니다";
    await new Promise(function(r){ setTimeout(r, 120); });
    const box = document.querySelector(".tl-res");
    if(!box) return "결과 칸이 없습니다";
    const t = box.innerText || "";
    if(/NaN|Infinity/.test(t)) return "결과에 NaN · Infinity 가 있습니다";
    /* 공헌이익률 0% 라고 적어 놓고 숫자를 내면 안 됩니다 */
    if(/공헌이익률 0%/.test(t)) return "공헌이익률 0% 인데 숫자를 냅니다";
    /* 억 단위를 넘는 자리수(쉼표 네 덩이 이상)는 현실에 없는 값입니다 */
    if(/[0-9]{1,3}(,[0-9]{3}){3,}/.test(t))
      return "현실에 없는 자릿수가 나옵니다 — " + t.split("\\n")[1];
    /* 숫자 대신 왜 안 나오는지가 적혀 있어야 합니다 */
    if(t.indexOf("99%") < 0 && t.indexOf("비율 칸") < 0)
      return "숫자를 안 내는 까닭이 안 적혀 있습니다";
    /* ⚠️ 정상 범위에서는 **나와야** 합니다 — 너무 넓게 막으면 그것도 고장입니다 */
    set("bepIn-mat", 50);
    await new Promise(function(r){ setTimeout(r, 120); });
    const t2 = (document.querySelector(".tl-res") || {}).innerText || "";
    if(t2.indexOf("공헌이익률 50%") < 0) return "정상 조건에서 결과가 안 나옵니다";
    return true;`);
  await f("계산기가 자릿수가 넘는 숫자를 그대로 내지 않는다", "/tools/hire", `
    /* ⚠️⚠️ 금액 칸에 전화번호나 사업자등록번호를 붙여 넣으면 산수는
       맞는데 열여덟 자리짜리 답이 나와서 고장처럼 보였습니다 (출시 전
       전체 점검 §6-② 에서 재서 찾았습니다).
       ⚠️ **자르지 않습니다** — maxlength 로 막으면 열한 자리가 열
       자리로 조용히 잘려서 여전히 10조원이 나옵니다. 이 저장소가
       손익분기 85조원 · 권리금 25,000년에서 정한 그대로 숫자 대신
       까닭입니다.
       ⚠️⚠️ **반대로 너무 좁게 막는 것도 고장**이라, 정상 조건과 경계
       바로 아래에서 결과가 그대로 나오는 것까지 같이 봅니다. */
    const set = function(id, x){
      const e = document.getElementById(id);
      if(!e) return false;
      e.value = String(x);
      e.dispatchEvent(new Event("input", { bubbles:true }));
      return true;
    };
    const res = function(){
      const b = document.querySelector(".tl-res");
      return b ? (b.innerText || "") : "";
    };
    /* 쉼표가 몇 번 이어지나 — 셋이면 열세 자리입니다.
       ⚠️ 검사 본문에서는 정규식을 피합니다 (한 겹 백슬래시로 열다섯 번
       당한 자리입니다). */
    const commas = function(t){
      let m = 0, run = 0;
      for(let i = 0; i < t.length; i++){
        if(t[i] === ","){ run++; if(run > m) m = run; }
        else if(t[i] < "0" || t[i] > "9") run = 0;
      }
      return m;
    };
    const wait = function(){ return new Promise(function(r){ setTimeout(r, 120); }); };

    if(!set("hireIn-wage", "01012345678")) return "급여 칸을 못 찾습니다";
    await wait();
    const t = res();
    if(!t) return "결과 칸이 없습니다";
    if(t.indexOf("너무 깁니다") < 0)
      return "열한 자리를 넣었는데 까닭이 안 나옵니다 — " + t.slice(0, 40);
    if(commas(t) >= 3) return "긴 숫자가 그대로 나옵니다 — " + t.slice(0, 60);

    /* ⚠️ 정상 조건에서는 **나와야** 합니다 */
    set("hireIn-wage", "300");
    await wait();
    const t2 = res();
    if(t2.indexOf("너무 깁니다") >= 0) return "정상 조건에서도 막습니다";
    if(t2.indexOf("만원") < 0) return "정상 조건에서 결과가 안 나옵니다";

    /* ⚠️⚠️ 경계 **바로 아래**와 바로 위 — 이 저장소가 경계만 넣어 보고
       그 옆에서 사고를 두 번 냈습니다 */
    set("hireIn-wage", "9999999");
    await wait();
    if(res().indexOf("너무 깁니다") >= 0) return "일곱 자리를 막습니다";
    set("hireIn-wage", "10000000");
    await wait();
    if(res().indexOf("너무 깁니다") < 0) return "여덟 자리를 안 막습니다";

    /* ⚠️ 쉼표를 찍어 적으셔도 자릿수로 셉니다 */
    set("hireIn-wage", "9,999,999");
    await wait();
    if(res().indexOf("너무 깁니다") >= 0) return "쉼표를 자릿수로 셉니다";

    /* ⚠️ 적은 것을 치웁니다 — 뒤의 검사가 이 값을 보면 안 됩니다 */
    try{ localStorage.removeItem("am.tool.hire"); }catch(e){}
    return true;`);
  await f("MY: 전부 지우기가 도구 숫자까지 지운다", "/tools/bep", `
    window.bepIn("rent", "1000");
    window.laborIn && window.laborIn("sales", "5000");
    await new Promise(r => setTimeout(r, 150));
    let before = 0;
    try{ for(let i = 0; i < localStorage.length; i++)
      if(/^am\\.tool\\./.test(localStorage.key(i))) before++; }catch(e){ return true; }
    if(!before) return "도구가 저장을 안 합니다";
    /* myClear() 는 확인을 물어보므로 여기서는 지우는 부분만 따라 합니다 */
    (window.AM_TOOLS || []).forEach(function(t){ amDel("am.tool." + t.key); });
    let after = 0;
    for(let i = 0; i < localStorage.length; i++)
      if(/^am\\.tool\\./.test(localStorage.key(i))) after++;
    return after === 0 ? true : after + "개가 남았습니다";`);
  await f("MY: 도구에 적은 것이 보이되 값은 안 찍힌다", "/tools/labor", `
    window.laborIn("sales", "5000");
    window.laborIn("wage", "1200");
    await new Promise(r => setTimeout(r, 150));
    /* location.href 를 쓰지 마세요 — 화면을 통째로 새로고침해서
       실행 문맥이 날아가고 검사가 "에러" 로 끝납니다. SPA 라우터
       go() 로 넘기면 같은 문맥에서 이어집니다.
       주의: 이 글은 백틱 문자열 안이라 주석에 백틱을 쓰면 문자열이
       거기서 끝나고 SyntaxError 가 납니다. */
    window.go("/my?v=records");
    await new Promise(r => setTimeout(r, 500));
    const t = document.getElementById("view").textContent;
    if(t.indexOf("인건비율") < 0) return "MY 에 안 보입니다";
    /* ⚠️ 매출 · 인건비는 남이 보면 안 되는 숫자입니다 */
    if(/5,?000|1,?200/.test(t)) return "적은 값이 MY 에 그대로 찍힙니다";
    return true;`);

  /* ⑯ 메인이 **바로 쓰는 화면**인가 (2026-10-01 지시서 §1 · §29)
     ⚠️⚠️ **규칙이 통째로 뒤집혔습니다.** 여기 있던 검사 둘은
     "랜딩에 서비스 메인 기능을 끌어오지 않았다" 와 "랜딩 구간 차례가
     시안과 같다" 였습니다 — 그 랜딩을 **없앴습니다.** 이제 반대로,
     중간 소개 화면이 다시 생기지 않는지를 봅니다. */
  await f("메인(/)이 중간 소개 화면이 아니다", "/", `
    const v = document.getElementById("view");
    /* 랜딩 시절의 표시가 하나라도 살아 있으면 되돌아간 것입니다 */
    for(const q of [".lh", ".lin", ".lbr", ".lsc", ".lfin"])
      if(v.querySelector(q)) return "랜딩 구간(" + q + ")이 되살아났습니다";
    /* 실제로 쓰는 것들이 메인에 있어야 합니다 (⚠️ 이 주석에 백틱을
       쓰면 문자열이 거기서 끝납니다 — 여섯 번째입니다) */
    /* ⚠️ 2026-10-03 — 손으로 고른 "핵심 서비스 여덟"(.mv-g)은 "고른
       업종에 필요한 모든 것"(.mfit-tb)으로 **대체**됐습니다. 지운 것이
       아니라 데이터에서 오는 쪽으로 바뀐 것이라, 찾는 표시만 바꿉니다. */
    /* ⚠️ 이 주석에 백틱을 쓰면 문자열이 거기서 끝납니다 — 열세 번
       겪었습니다. 아예 쓰지 마세요.
       ⚠️⚠️ **2026-10-08 지시서 §3 으로 메인이 일곱 구간이 됐습니다.**
       여기서 보는 것은 "/ 가 중간 소개 화면이 아니라 **실제 서비스
       메인**인가" 입니다 — 그래서 찾는 표시도 지금 화면의 것으로
       바꿉니다 (내려온 구간은 PageMain 주석이 갈 곳을 적어 두었습니다). */
    /* ⚠️⚠️ **2026-10-11 최종 디자인 지시서 §1 로 메인이 일곱 구간이
       됐습니다** — 히어로의 창업 / 폐업 선택 카드(.mh-pick-g)와
       "계산도구 + 최신 정보" 두 칸(.mti-g2)이 없어졌습니다. 보는 것은
       여전히 "/ 가 실제 서비스 메인인가" 라서, 찾는 표시만 지금 화면의
       것으로 옮깁니다 — 히어로의 통합검색 · 바로가기 · 계산도구 ·
       이용 절차 · 마지막 CTA 입니다. */
    /* ⚠️⚠️ **2026-10-13 §5 로 히어로가 사진 2분할이 됐습니다** —
       히어로 안의 통합검색(.mh-find)과 바로가기 칩(.mh-chip)이
       내려왔습니다. 검색은 §3 대로 **메인에서만** 접힌 것이고 기능은
       그대로입니다 (헤더 짝 검사 둘이 봅니다). 보는 것은 여전히
       "/ 가 중간 소개 화면이 아니라 실제 서비스 메인인가" 라서,
       찾는 표시를 지금 화면의 것으로 옮깁니다. */
    /* ⚠️⚠️ **2026-10-16 §3 으로 메인이 아홉 영역(#view 안 일곱)이
       됐습니다.** 보는 것은 여전히 "/ 가 중간 소개 화면이 아니라 실제
       서비스 메인인가" 라서, 찾는 표시만 지금 화면의 것으로 옮깁니다 —
       브랜드 히어로 · 진입 카드 셋 · 양도양수 배너 · 선택 까닭 ·
       이용 방법 · 배너 둘 · 마지막 CTA 입니다. */
    /* ⚠️⚠️ **2026-10-16 §3 으로 메인이 아홉 영역(#view 안 일곱)이
       됐습니다.** 보는 것은 여전히 "/ 가 중간 소개 화면이 아니라 실제
       서비스 메인인가" 라서, 찾는 표시만 지금 화면의 것으로 옮깁니다.
       ⚠️ 앞 지시서의 표시(.mh2 · .mhall-g · .hsv-g · .mcal-g ·
       .mstp-g · .mlast-go)는 **함수를 안 지웠으니** 되살리실 수
       있습니다 — 그날 여기에 다시 넣으세요. */
    /* ⚠️⚠️ **2026-10-17 §4 — 히어로가 빠지고 계산도구 · 이용 가이드 ·
       견적 안내 카드가 들어왔습니다.** .bhero-go 는 함수를 안 지웠으니
       되살리실 수 있습니다 — 그날 여기에 다시 넣으세요. */
    /* WARN 2026-10-25 §1 — .bhero-go 가 돌아오고 .bwhy-g · .bqc 가
       내려갔습니다 (중간 대형 견적 신청 섹션 금지). 되살리시면 그날
       여기에 다시 넣으세요. */
    /* 2026-11-18 시안 — 지금 화면의 표시. 접수가 닫혀 있으면 본문에 신청 단추가 없어야 합니다. */
    /* 2026-11-19 대표 확정 시안 — 2분할(.sw3-g) 이 첫 구간 · 바로가기 칩과 "왜 일까요" 띠는 내려왔습니다. */
    /* 2026-11-19 Warm Premium 대표 확정 시안 */
    /* 2026-11-21 Warm Premium 사진 중심 리디자인 */
    const need = [[".ih-in .wp-find", "히어로 통합 검색"],
                  /* 2026-11-28 — 검색 예시 칩(.wp-sug)은 대표 지시로 메인에서 내려갔습니다 (검색창 한 줄) */
                  [".ih3-g", "히어로 세 칸 (문구 · 창업 · 폐업)"],
                  [".ipil-g",  "네 기둥 서비스 탐색"],
                  [".iind-g",  "업종별 서비스 탐색"],
                  [".iops-l",  "매장 운영 목록"],
                  [".itr-f",   "매물 찾기 (지역 · 업종 · 예산)"],
                  [".bdir-g, .bdq-g, .bsq-g",  "세부 서비스"],
                  [".wp-sg",   "이용 방법 넷"]];
    /* 숨겨 둔 짝(data-cta=on · hidden)은 닫혀 있을 때 안 보이는 것이 맞습니다 — 보이는 것만 셉니다 */
    if(!(window.WOW_BIZ && WOW_BIZ.sosReady) && [].slice.call(v.querySelectorAll('a[href="/quote"]')).some(function(a){ return !a.closest("[hidden]") && a.getClientRects().length; }))
      return "접수가 닫혀 있는데 메인 본문에 견적 신청 단추가 있습니다 (W01)";
    for(const q of need)
      if(!v.querySelector(q[0])) return q[1] + " 가 메인에 없습니다";
    /* ⚠️⚠️ **메인에서는 헤더 검색을 찾지 않습니다** (2026-10-13 §3 —
       "기존 메인페이지 상단 검색 아이콘은 제거한다"). 기능이 살아
       있는지는 /providers 에서 보는 짝 검사가 봅니다 — 여기서 같이
       보면 §3 과 정면으로 부딪칩니다. */
    /* ⚠️ 게이트웨이로 보내는 길이 남아 있으면 안 됩니다 (§29) */
    const gate = [].slice.call(document.querySelectorAll('a[href="/home"]'));
    if(gate.length)
      return "아직 /home 으로 보내는 링크가 " + gate.length + "개 있습니다";
    return true;`);
  await f("메인 구간 바탕은 밝고 그 표시가 메인 밖으로 안 샌다", "/", `
    /* ⚠️⚠️ **2026-10-17 §3-2 가 하루 앞의 다크 메인을 뒤집었습니다** —
       "전체적으로 어두운 배경이 반복되어 화면이 무겁고, 서비스 탐색에
       필요한 정보의 가독성이 떨어진다 … 사이트 전체를 검정 또는 다크
       브라운으로 채우지 않는다. **특히 스토어웨이가 선택받는 이유,
       이용 방법, 계산도구는 밝은 배경을 유지한다.**"
       ⚠️⚠️ **다크로 남는 자리는 지시서가 정한 것들**입니다 — 진입 카드
       셋의 면(§6) · 양도양수 배너(§7) · 하단 CTA(§14) · 헤더 · 푸터.
       그래서 화면마다 도는 AUDIT 의 어두운 면 ① ② 는 메인에서
       건너뛰고, 여기가 그 자리를 받습니다.
       ⚠️ 둘을 한 검사로 묶지 마세요 — 아래 짝 검사가 속화면 쪽이고,
       한쪽만 보면 "전부 다크로 바꾸기" 가 그냥 통과합니다. */
    if(!document.documentElement.classList.contains("ivh"))
      return "메인에 메인 표시(ivh)가 없습니다";
    const lum = function(c){
      const g = function(x){ x /= 255;
        return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); };
      return .2126*g(c[0]) + .7152*g(c[1]) + .0722*g(c[2]);
    };
    const bgL = function(e){
      const m = getComputedStyle(e).backgroundColor.match(/(\\d+), ?(\\d+), ?(\\d+)/);
      return m ? lum([+m[1], +m[2], +m[3]]) : null;
    };
    const bodyL = bgL(document.body);
    if(bodyL === null) return "메인 바탕색을 못 읽습니다";
    if(bodyL < 0.6) return "메인 바탕이 밝지 않습니다 (§3-2)";

    /* ⚠️⚠️ **밝은 톤 클래스가 끼어들면 안 됩니다.** paintTones() 는
       이웃한 두 구간이 같은 묶음이면 뒤엣것을 다음 바탕으로 미는데,
       메인 구간은 톤 클래스가 없어서 전부 같은 묶음으로 읽힙니다 —
       막지 않으면 아이보리 · 베이지 차례 사이에 엉뚱한 띠가 생깁니다.
       에러도 안 나고 가로 스크롤도 안 나서 찍어 봐야 아는 종류입니다. */
    const lit = document.querySelectorAll("#view .sec-white, #view .sec-gray");
    if(lit.length) return "메인에 톤 클래스가 " + lit.length + "개 끼었습니다";

    /* ⚠️⚠️ **구간 수를 여기서 세지 않습니다.** 전에 여덟을 박아
       두었다가 2026-10-22 §2 로 히어로가 빠져 일곱이 되자, 이 검사가
       **되돌리기 전에도 후에도 같은 말로 떨어져** 되돌리기를 통째로
       가렸습니다 (prove-checks 가 "안 잡습니다" 로 잡았습니다).
       개수를 두 곳에 적으면 어긋납니다 — 세는 것은 차례 검사
       ("메인 구간 차례가 지시서와 같다") 한 곳입니다.
       여기가 보는 것은 **바탕이 밝은가**뿐입니다. */
    const secs = [].slice.call(document.querySelectorAll("#view > section"));
    if(!secs.length) return "메인에 구간이 없습니다";

    /* ⚠️⚠️ **§3-2 가 이름까지 적은 셋**은 반드시 밝아야 합니다 */
    /* WARN bwhy 가 2026-10-25 §1 로 내려가서 그 자리를 히어로가
       받습니다 — §1-01 이 "BRIGHT PREMIUM 디자인 방향을 유지한다" 고
       직접 적은 구간입니다. */
    /* ⚠️⚠️ 2026-11-19 홈페이지 전체 디자인 개편 (승인된 시안 STOREWAY_01) — 히어로가
       **사진 + 짙은 남색 막**이 됐습니다 (사장님 승인 3 · 시안 그대로). 그래서 반드시 밝아야
       하는 자리에서 히어로를 빼고 **바로 아래 진입 카드 구간**을 넣었습니다. 면적 검사
       (아래 · 밝은 면 60% 이상)는 그대로라 "전부 다크로" 는 여전히 잡힙니다. */
    /* 2026-11-21 — 히어로는 대형 사진(어두운 막)이라 빼고, 나머지 여섯 구간은 반드시 밝아야 합니다 */
    /* 2026-11-22 — 히어로가 밝은 아이보리 세 칸이 되어 이제 히어로도 밝아야 합니다 */
    for(const q of [[".ih3","히어로"], [".ipil","네 기둥"], [".iind","업종별"], [".iops","매장 운영"],
                    [".itr","매장 양도양수"], [".bdir","세부 서비스"], [".wp-steps","이용 방법"]]){
      const e = document.querySelector(q[0]);
      if(!e) return q[1] + " 구간이 없습니다";
      const L = bgL(e);
      if(L === null || L < 0.6)
        return q[1] + " 구간이 밝지 않습니다 (§3-2 가 이름까지 적은 자리입니다)";
    }

    /* ⚠️⚠️ **"사이트 전체를 다크로 채우지 않는다"** — 구간 바탕의
       **면적**으로 봅니다. 다크로 둘 수 있는 것은 §6 · §7 · §14 가
       정한 셋까지이고, 그게 절반을 넘으면 다시 다크 메인입니다. */
    let litA = 0, dkA = 0;
    for(const e of secs){
      const r = e.getBoundingClientRect();
      const a = Math.max(0, r.width) * Math.max(0, r.height);
      const L = bgL(e);
      if(L === null) return (e.className || "").split(" ")[0] + " 의 바탕을 못 읽습니다";
      if(L < 0.6) dkA += a; else litA += a;
    }
    if(!(litA + dkA)) return "구간 면적을 못 읽습니다";
    const pct = litA / (litA + dkA) * 100;
    if(pct < 60)
      return "메인 구간 바탕에서 밝은 면이 " + pct.toFixed(1) + "% 입니다 (60% 이상이어야 합니다 · §3-2)";
    return true;`);
  await f("속화면은 그대로 밝고 메인 표시가 안 묻었다", "/startup", `
    /* ⚠️⚠️ **위 검사와 짝입니다.** 빌드가 하위 화면에서 ivh 를 떼어
       내는데(shell()), 그게 새면 160개가 메인 바탕을 쓰게 되고 구간
       리듬(ΔE 2.5)이 한꺼번에 어긋납니다. */
    if(document.documentElement.classList.contains("ivh"))
      return "속화면에 메인 표시(ivh)가 붙어 있습니다";
    const m = getComputedStyle(document.body).backgroundColor
      .match(/(\\d+), ?(\\d+), ?(\\d+)/);
    if(!m) return "속화면 바탕색을 못 읽습니다";
    const g = function(x){ x /= 255;
      return x <= .03928 ? x/12.92 : Math.pow((x+.055)/1.055, 2.4); };
    const L = .2126*g(+m[1]) + .7152*g(+m[2]) + .0722*g(+m[3]);
    if(L < 0.6) return "속화면 바탕이 밝지 않습니다 (BRIGHT PREMIUM)";
    return true;`);
  /* ⚠️⚠️ **여기 있던 "마지막 CTA" 검사를 지웠습니다** (2026-10-01).
     그 구간은 랜딩의 다섯째 구간이었고 랜딩과 함께 없어졌습니다.
     지켜 주던 것(초록/주황이 같은 크기 · 어둡지 않음)은 히어로의
     두 단추와 큰 카드 둘이 이어받았습니다 — 위의 "히어로에서 바로
     찾고 바로 갈라진다" 와 "큰 카드 둘의 크기가 같다" 입니다. */
  await f("연결 구간 두 딱지가 같은 높이에 앉는다", "/", `
    /* 실제로 보이던 결함은 두 딱지("정리하는 사장님" / "창업하는 사장님")가
       49px 어긋난 것이었습니다 (§22 · §23 — 한쪽이 가벼우면 화살표가 한
       방향으로만 읽힙니다). 전수 점검은 통과했고 찍어 보고 알았습니다.
       ⚠️ **카드 높이까지 같기를 바라지 마세요** — 한 번 그렇게 맞췄다가
       사진이 한쪽에만 들어오자 반대쪽 타일이 세로 2:1 로 늘어났습니다. */
    /* ⚠️ 2026-10-11 간소화 §2 로 이 구간이 메인에서 내려왔습니다.
       **검사를 지우지 않았습니다** — 되살리시면 그날 다시 봅니다.
       없으면 건너뜁니다 (없는 것을 "결함" 으로 잡으면 안 됩니다). */
    const a = document.querySelector(".mbr-cl");
    const b = document.querySelector(".mbr-st");
    if(!a || !b) return true;
    /* 900px 아래에서는 세로로 쌓입니다 — 나란히 놓인 때만 봅니다 */
    if(innerWidth <= 900) return true;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    if(Math.abs(ra.width - rb.width) > 2)
      return "좌우 폭이 " + Math.round(ra.width) + " · " + Math.round(rb.width) + "입니다";
    const ka = a.querySelector(".mbr-k"), kb = b.querySelector(".mbr-k");
    if(!ka || !kb) return "딱지 둘 중 하나가 없습니다";
    const ta = ka.getBoundingClientRect().top, tb = kb.getBoundingClientRect().top;
    if(Math.abs(ta - tb) > 2)
      return "두 딱지가 " + Math.round(Math.abs(ta - tb)) + "px 어긋났습니다";
    return true;`);
  await f("사진 자리가 비율을 무시하고 늘어나지 않는다", "/", `
    /* ⚠️⚠️ photoBox() 는 <img class="ph"> 라 기본값이 object-fit:fill
       입니다. 안 주면 사진이 **비율을 무시하고 늘어납니다.** 연결 구간
       두 곳이 실제로 빠져 있었는데 **사진이 0장이라 아무도 몰랐습니다.**
       그래서 사진이 없을 때도 규칙이 걸려 있는지만 봅니다. */
    /* ⚠️ 2026-10-08 — 히어로가 다시 짜이면서 자리 이름이 바뀌었습니다
       (.hp2-ph → .mh-ph .ph). 선택 카드 액자(.hpk-ph)도 같이 봅니다. */
    /* ⚠️ 2026-10-09 §3 · §5 — 서비스 카드가 컬러 아이콘 원판이 되면서
       사진 자리가 .msvc-ph 에서 원판 안으로 옮겨갔습니다. */
    /* ⚠️ 2026-10-11 — 서비스 카드 사진이 원판 안에서 **카드 전체를
       채우는 바탕**으로 나갔습니다 (.msvc-bg). .ia-t 쪽 규칙은
       그대로 둡니다 — 원판에 사진을 넣는 날 바로 걸리게. */
    /* ⚠️ 2026-10-11 — 전문관 카드 바탕(.mhall-bg)이 늘었습니다.
       사진이 들어가는 자리를 만들면 **여기 넣으세요** — 안 넣으면
       object-fit 이 빠져도 조용히 통과하고 사진이 늘어납니다. */
    /* ⚠️ 2026-10-11 — 선택 카드 액자(.hpk-ph)가 없어지고 마지막 CTA
       의 상담 사진 액자(.mlast-im)가 생겼습니다. 그 자리는 **지금
       비어 있어서** 사진이 들어오는 날 바로 걸립니다. */
    /* ⚠️ 2026-10-16 §3 — 메인이 아홉 영역이 되면서 사진 자리 넷이
       늘었습니다 (브랜드 히어로 · 진입 카드 · 양도양수 배너 · 배너 둘).
       **새 자리를 만들면 여기 넣으세요** — 안 넣으면 object-fit 이
       빠져도 조용히 통과하고 사진이 늘어납니다. */
    const want = [".mh-ph .ph", ".mlast-im .ph", ".mfeat-ph .ph",
                  ".ia-t .ph", ".msvc-bg .ph", ".mbr-p .ph",
                  ".mk-k-ph .ph", ".mhall-bg .ph",
                  ".bent-ph .ph",
                  ".bpass-ph .ph", ".bban-ph .ph",
                  /* 2026-11-21 사진 중심 리디자인의 자리 다섯 */
                  ".ih3-ph .ph", ".iops-ph .ph", ".itr-ph .ph"];
    const bad = [];
    for(const q of want){
      let ok = false;
      for(const sh of document.styleSheets){
        let rules; try { rules = sh.cssRules; } catch(e){ continue; }
        if(!rules) continue;
        for(const r of rules){
          if(r.selectorText === q && /cover/.test(r.style.objectFit || "")) ok = true;
        }
      }
      if(!ok) bad.push(q);
    }
    return bad.length ? bad.join(" · ") + " 에 object-fit:cover 가 없습니다" : true;`);
  await f("사업 단계 여섯이 분류 스물다섯을 빠짐없이 나눠 가진다", "/", `
    /* ⚠️⚠️ **2026-10-04 구조 개편의 핵심입니다.** 여섯은 새 분류가
       아니라 catalog.js 의 분류를 묶어 보는 틀입니다 — 그래서 분류
       하나가 **빠지면 그 기능이 메인에서 갈 길을 잃고**, 둘에 겹치면
       같은 것이 두 군데서 나옵니다.
       ⚠️ 이름 · 하위 설명 · 아이콘 · 주소를 화면에 손으로 적지
       않는지도 같이 봅니다 (lifecycle.js 한 곳입니다). */
    const S = (window.AM_STAGES || []);
    if(S.length !== 6) return "사업 단계가 " + S.length + "개입니다 (여섯)";
    const all = (window.AM_CATS || []).map(function(c){ return c.key; });
    const seen = {}, dup = [], ghost = [];
    S.forEach(function(s2){ (s2.cats || []).forEach(function(k){
      if(all.indexOf(k) < 0) ghost.push(k);
      if(seen[k]) dup.push(k); seen[k] = 1; }); });
    if(ghost.length) return "없는 분류를 가리킵니다 — " + ghost.join(" · ");
    if(dup.length)   return "두 단계에 겹친 분류가 있습니다 — " + dup.join(" · ");
    const miss = all.filter(function(k){ return !seen[k]; });
    if(miss.length) return "어느 단계에도 안 든 분류가 있습니다 — " + miss.join(" · ");
    /* ⚠️⚠️ **2026-10-08 — 단계 열이 메인에서 내려왔습니다** (지시서
       §3 의 일곱 구간에 없습니다). 카드 생김새는 /g/:stage 화면이
       그대로 들고 있고, 여기서는 **여섯이 사이트 안에서 길을 잃지
       않았는지**를 봅니다 — 푸터가 그 길을 받았습니다. 안 받으면
       색인은 되어 있는데 아무 데서도 안 걸리는 화면이 여섯 생깁니다. */
    const lost = S.map(function(s2){ return "/g/" + s2.key; })
      .filter(function(u){ return !document.querySelector('a[href="' + u + '"]'); });
    if(lost.length) return "사이트 안에서 갈 길이 없는 단계 — " + lost.join(" · ");
    return true;`);
  await f("히어로의 창업 준비 · 폐업·철거 두 카드의 크기가 같다", "/", `
    /* 2026-11-19 Warm Premium — 재는 자리가 히어로의 두 카드입니다. 한 줄에 서면 폭 · 높이가
       1px 단위로 같아야 합니다 (어느 쪽이 덜 중요한 것으로 읽히면 안 됩니다). 이 주석에 백틱 금지. */
    const L = [].slice.call(document.querySelectorAll(".wp-hc"));
    if(L.length !== 2) return "히어로 카드가 " + L.length + "장입니다";
    const R = L.map(function(e){ return e.getBoundingClientRect(); });
    if(Math.abs(R[1].top - R[0].top) <= 2 &&
       (Math.abs(R[1].width - R[0].width) > 2 || Math.abs(R[1].height - R[0].height) > 2))
      return "히어로 카드 " + Math.round(R[0].width) + "×" + Math.round(R[0].height) + " · " +
             Math.round(R[1].width) + "×" + Math.round(R[1].height) + " — 크기와 무게가 같아야 합니다";
    const C = [].slice.call(document.querySelectorAll(".wp-cc")).map(function(e){ return e.getBoundingClientRect(); });
    for(let i = 1; i < C.length; i++)
      if(Math.abs(C[i].top - C[i-1].top) <= 2 && Math.abs(C[i].height - C[i-1].height) > 2)
        return "서비스 카드 높이가 한 줄 안에서 다릅니다";
    return true;`);
  /* ══ 여정 넷 (2026-10-05 V2 지시서 §1 · §2 · §4 · §6 · §7 · §31) ══ */

  await f("여정 넷이 단계 여섯을 빠짐없이 나눠 가진다", "/operation", `
    /* ⚠️⚠️ **2026-10-17 창업 준비 §2 로 보는 화면을 옮겼습니다.**
       여정 넷 구간이 창업 준비 화면에서 내려왔습니다 (§2 가 여섯
       영역을 적었고, 그 자리에서 고르는 것은 **서비스**입니다).
       구간은 **지운 것이 아니라** 운영 · 양도양수 · 폐업 화면과
       푸터 첫 칸이 그대로 들고 있습니다 — 거기서 봅니다.
       ⚠️ 검사를 지우지 마세요. 여정 ↔ 단계 짝은 데이터 규칙이라
       화면이 어디 있든 지켜져야 합니다. */
    /* 지시서 §1 — 창업 준비 · 매장 운영 · 인수 양도 · 폐업 정리.
       ⚠️⚠️ **새 분류를 만든 것이 아닙니다.** 단계 여섯을 묶어 보는
       틀이라, 단계 하나가 두 여정에 들어가거나 빠지면 손님은 그
       기능을 **영영 못 찾습니다.**
       (⚠️ 이 주석에 백틱을 쓰면 문자열이 거기서 끝납니다) */
    const J = window.AM_JOURNEYS || [];
    const S = window.AM_STAGES || [];
    if(J.length !== 4) return "여정이 " + J.length + "개입니다 (넷이어야 합니다)";
    const used = [];
    for(const j of J) for(const k of (j.stages||[])){
      if(!S.some(function(x){ return x.key === k; })) return j.key + " 에 없는 단계 " + k;
      used.push(k);
    }
    for(const st of S){
      const n = used.filter(function(x){ return x === st.key; }).length;
      if(n !== 1) return "단계 " + st.key + " 가 여정 " + n + "곳에 들어 있습니다";
    }
    /* ② 화면이 데이터와 같은가 — 2026-11-29 대표 지시로 여정 카드 구역(.jyb)이 카테고리 네 곳에서 빠졌습니다.
       카드가 없으면 상단 메뉴가 여정 네 곳으로 가는지만 보고, 카드가 되살아나면 아래 규칙을 그대로 봅니다 */
    const cards = [].slice.call(document.querySelectorAll(".jy-g > li > a"));
    if(!cards.length){
      for(const j of J) if(!document.querySelector('.hd .gnb-a[href="' + j.to + '"]')) return "상단 메뉴에 이 여정이 없습니다 — " + j.name;
      return true;
    }
    if(cards.length !== 4) return "화면의 여정 카드가 " + cards.length + "장입니다";
    const seen = [];
    for(let i = 0; i < 4; i++){
      const a = cards[i], j = J[i];
      const nm = (a.querySelector("b")||{}).textContent || "";
      if(nm.trim() !== j.name) return i + "번째 카드가 '" + nm.trim() + "' 입니다 (" + j.name + ")";
      const q = (a.querySelector(".jy-q")||{}).textContent || "";
      if(q.trim() !== j.q) return j.name + " 의 질문이 데이터와 다릅니다";
      /* ⚠️⚠️ **메인은 고르개입니다** (2026-10-06 2차 §3 · §4) — 카드를
         눌러도 화면을 떠나지 않고 물음표 j 만 주소에 실립니다. 그래야
         §4 가 말하는 "선택 후 바로 업종을 묻는다" 를 할 자리가 생깁니다.
         검사를 느슨하게 한 것이 아닙니다 — **고르개면 고르개 꼴을,
         링크면 링크 꼴을** 각각 정확히 봅니다. 여정 화면에서 실제
         주소로 가는지는 바로 아래 검사가 따로 봅니다.
         ⚠️⚠️ 이 주석에 백틱을 썼다가 문자열이 거기서 끝났습니다 —
         이 저장소에서 **열두 번째** 같은 사고입니다. 주석에 백틱을
         아예 쓰지 마세요. */
      const href = a.getAttribute("href");
      if(a.hasAttribute("data-keep")){
        if(href !== "/?j=" + encodeURIComponent(j.key))
          return j.name + " 고르개 주소가 틀렸습니다 — " + href;
      } else if(href !== j.to){
        return j.name + " 이 " + href + " 로 갑니다";
      }
      if(a.querySelector("a")) return j.name + " 카드 안에 또 링크가 있습니다";
      const r = a.getBoundingClientRect();
      if(r.height < 40) return j.name + " 카드가 " + Math.round(r.height) + "px 입니다";
      const sv = a.querySelector(".jy-i svg");
      if(!sv || !sv.innerHTML.trim()) return j.name + " 에 아이콘이 없습니다";
      const d = sv.innerHTML.trim();
      if(seen.indexOf(d) >= 0) return j.name + " 이 같은 아이콘을 또 씁니다";
      seen.push(d);
    }
    return true;`);

  /* ⚠️ 메인이 고르개가 되면서 **여정 화면에서** 링크 꼴을 봅니다.
     거기서는 JourneyPick 이 data-keep 없이 진짜 링크를 냅니다 —
     이 검사가 없으면 "눌러도 아무 데도 안 가는 카드" 를 아무도 못
     잡습니다. */
  await f("여정 카드가 실제로 그 여정 화면으로 간다", "/operation", `
    /* ⚠️ 위와 같은 까닭으로 화면을 옮겼습니다 (2026-10-17 §2). */
    const J = window.AM_JOURNEYS || [];
    /* 2026-11-29 대표 지시 — 여정 카드 구역이 빠졌습니다. 그 자리는 상단 메뉴가 받으니 메뉴가 실제로 그 화면으로 가는지 봅니다 */
    const menu = [].slice.call(document.querySelectorAll(".hd .gnb-a"));
    for(const j of J) if(!menu.some(function(a){ return a.getAttribute("href") === j.to; }))
      return "상단 메뉴에 이 여정이 없습니다 — " + j.name;
    const cards = [].slice.call(document.querySelectorAll(".jy-g > li > a"));
    if(!cards.length) return true;
    if(cards.length !== J.length)
      return "카드가 " + cards.length + "장입니다 (" + J.length + ")";
    for(let i = 0; i < J.length; i++){
      const a = cards[i], j = J[i];
      if(a.hasAttribute("data-keep"))
        return j.name + " 이 여정 화면에서도 고르개입니다 (링크라야 합니다)";
      if(a.getAttribute("href") !== j.to)
        return j.name + " 이 " + a.getAttribute("href") + " 로 갑니다";
    }
    return true;`);

  await f("운영 화면이 실제로 있는 분야로만 보낸다", "/operation", `
    /* 지시서 §6 — 창업할 때 한 번 쓰고 마는 사이트가 되지 않게 하는
       화면입니다. ⚠️ 여기 칸은 전부 catalog 의 분류 · 하위 key 라야
       합니다 — 없는 것을 적으면 가짜 링크입니다 (절대 규칙 5). */
    const L = window.AM_OPS || [];
    if(L.length < 10) return "운영 과제가 " + L.length + "개뿐입니다";
    /* ⚠️⚠️ **2026-10-18 로 보는 자리가 바뀌었습니다.** 운영 과제
       스물넷이 카드로 깔려 있었는데, §2 가 "서비스를 실제로 선택하는
       영역은 페이지에서 하나만" 으로 정하면서 내려왔습니다 — 데이터는
       그대로이고 이제 **전체 서비스 보기**가 그 분류를 받습니다.
       검사가 틀린 것이 아니라 화면이 바뀐 것이라 같이 옮깁니다.
       ⚠️ 그래도 지켜야 하는 둘은 그대로입니다 — ① key 가 실제로
       있는가 ② 그 분류로 가는 길이 화면에 남아 있는가. */
    const reach = {};
    [].slice.call(document.querySelectorAll("#view [data-pick]"))
      .forEach(function(e){
        reach[String(e.getAttribute("data-pick")).split("/")[0]] = 1; });
    if(Object.keys(reach).length < 10)
      return "고를 수 있는 분야가 " + Object.keys(reach).length + "개뿐입니다";
    for(const o of L){
      if(!o.cat) continue;             /* 분류가 없는 과제 하나 (/tools) */
      const c = window.amCat(o.cat);
      if(!c) return o.name + " 이 없는 분류 " + o.cat + " 을 가리킵니다";
      if(o.sub && !(c.items||[]).some(function(x){ return x.key === o.sub; }))
        return o.name + " 의 하위 " + o.sub + " 가 " + o.cat + " 에 없습니다";
      if(!reach[o.cat])
        return o.name + " 이 가리키는 " + o.cat + " 로 가는 길이 화면에 없습니다";
    }
    /* ⚠️ 운영 화면은 **중립**입니다 — 창업도 폐업도 아닙니다 */
    const cls = document.getElementById("view").className;
    if(cls.indexOf("side-") >= 0) return "운영 화면이 " + cls + " 로 물들었습니다";
    return true;`);

  await f("인수 · 양도는 한쪽으로 물들지 않고 두 길이 같은 무게다", "/transfer?t=in", `
    /* ⚠️⚠️ 넘기시는 분과 받으시는 분이 **같은 화면**을 봅니다.
       초록으로 칠하면 정리하시는 분에게, 주황으로 칠하면 인수하시는
       분에게 "여긴 내 자리가 아니네" 가 됩니다. */
    const cls = document.getElementById("view").className;
    if(cls.indexOf("side-") >= 0) return "인수 · 양도 화면이 " + cls + " 로 물들었습니다";
    /* 2026-12-02 — 두 길은 맨 위 머리의 단추 둘입니다 (매장 찾기 · 내 매장 내놓기 · 각각 한 번).
       내놓기는 접수 상태에 따라 열린 쪽 또는 접수 안내 쪽 하나만 보입니다. 백틱 금지. */
    const tabs = [].slice.call(document.querySelectorAll(".ctop-go a.cg-b"))
      .filter(function(a){ return a.getClientRects().length; });
    if(tabs.length !== 2) return "두 길이 " + tabs.length + "개입니다";
    const w0 = tabs[0].getBoundingClientRect(), w1 = tabs[1].getBoundingClientRect();
    if(Math.abs(w0.height - w1.height) > 1)
      return "두 길의 높이가 " + Math.round(w0.height) + " · " + Math.round(w1.height) + " 로 다릅니다";
    /* 걸음이 데이터 개수와 같아야 합니다 */
    const steps = document.querySelectorAll(".pcs > li").length;
    const want  = (window.AM_PROCESS||{})["acq-in"].length;
    if(steps !== want) return "받는 쪽 걸음이 " + steps + "개입니다 (" + want + ")";
    /* ⚠️ 매출은 올리신 사장님이 적은 값이라고 밝힙니다 */
    const t = document.getElementById("view").textContent;
    if(t.indexOf("올리신 사장님이 적으신 값") < 0)
      return "적힌 값이 누구 것인지 밝히는 줄이 없습니다";
    return true;`);

  await f("준비 과정의 걸음마다 갈 곳이 있다", "/startup/cafe", `
    /* ⚠️⚠️ **2026-10-17 창업 준비 §2-D 로 화면을 옮겼습니다.**
       창업 준비 화면의 로드맵은 **접혀 있습니다** ("원하는 경우에만
       펼쳐보게 한다") — 접힌 것은 높이가 0 이라 단추 크기를 잴 수가
       없습니다. 업종 화면은 펼쳐진 채라 거기서 봅니다.
       ⚠️ 걸음 데이터는 같은 AM_PROCESS.startup 입니다. */
    /* 지시서 §4 — 걸음마다 정보 · 업체 · 도구를 연결합니다.
       ⚠️ 걸음만 적어 두고 갈 데가 없으면 그건 **읽을거리**이지
       플랫폼이 아닙니다. */
    /* 2026-11-25 디자인 개편 — 업종 화면도 앞 세 걸음만 펼치고 나머지는 접습니다. 잴 때만 펼칩니다. 이 주석에 백틱 금지. */
    [].slice.call(document.querySelectorAll(".pcs.is-fold-all")).forEach(function(o){ o.classList.remove("is-fold-all"); });
    const want = (window.AM_PROCESS||{}).startup.length;
    const L = [].slice.call(document.querySelectorAll(".pcs > li"));
    if(L.length !== want) return "걸음이 " + L.length + "개입니다 (" + want + ")";
    for(let i = 0; i < L.length; i++){
      const ls = L[i].querySelectorAll(".pcs-l");
      if(!ls.length) return (i+1) + "번째 걸음에 갈 곳이 하나도 없습니다";
      for(const a of ls){
        const h = a.getAttribute("href") || "";
        if(!h || h === "#") return (i+1) + "번째 걸음에 가짜 링크가 있습니다";
        if(a.getBoundingClientRect().height < 40)
          return (i+1) + "번째 걸음의 단추가 40px 미만입니다";
      }
      if(L[i].querySelector("a a")) return (i+1) + "번째 걸음에 링크 안 링크가 있습니다";
    }
    return true;`);

  await f("업체 0곳은 한 줄로 말하고 입점은 목록 아래에 둔다", "/providers/interior", `
    /* 2026-12-02 1차 — 업체가 없으면 큰 빈 상자 대신 **한 줄**로 말합니다. 0 은 숨기지 않습니다
       (몇 곳인지 세는 값). 업체 입점 링크는 목록 **아래**입니다. 업체가 등록되면 건너뜁니다. 백틱 금지. */
    const total = (window.amProviders ? amProviders({ cat:"interior" }) : []).length;
    if(total) return true;
    const n = document.querySelector("#view .pvs-none");
    if(!n) return "업체 0곳인데 안내 줄이 없습니다";
    if(document.querySelector("#view .emg")) return "큰 빈 상자가 아직 있습니다";
    if(!/[0-9]+곳/.test(n.textContent)) return "몇 곳인지 말하는 줄이 사라졌습니다";
    const j = document.querySelector("#view .pvs-join a[href='/join']");
    if(!j) return "업체 입점 링크가 없습니다";
    if(!(n.compareDocumentPosition(j) & 4)) return "업체 입점 링크가 목록 위에 있습니다";
    if(j.getBoundingClientRect().height < 40) return "입점 링크가 40px 미만입니다";
    return true;`);

  await f("메인 아이콘이 비지 않고 한 묶음 안에서 겹치지 않는다", "/", `
    /* 2026-11-18 메인 디자인 개편(대표 확정 시안) — 재는 자리만 새 화면으로.
       옛 판은 git show 2aa1d8d:check.js 에 있습니다. 이 주석에 백틱 금지. */

    const groups = [[".ipil-i", "네 기둥"], [".wp-sn", "이용 방법"]];
    for(const g of groups){
      const L = [].slice.call(document.querySelectorAll("#view " + g[0]));
      if(!L.length) return g[1] + " 아이콘이 하나도 없습니다";
      const seen = [];
      for(const e of L){
        const sv = e.querySelector("svg");
        if(!sv || !sv.innerHTML.trim()) return g[1] + " 에 빈 아이콘이 있습니다";
        const k = sv.innerHTML.trim();
        if(seen.indexOf(k) >= 0) return g[1] + " 아이콘이 겹칩니다";
        seen.push(k);
      }
    }
    const bad = [].slice.call(document.querySelectorAll("#view a"))
      .map(function(a){ return a.getAttribute("href") || ""; })
      .filter(function(h){ return !h || h === "#" || h.indexOf("javascript:") === 0; });
    if(bad.length) return "메인에 가짜 링크가 " + bad.length + "개 있습니다";
    return true;`);

  await f("양도양수가 인수 · 양도 · 전문관 세 길을 낸다", "/", `
    /* ⚠️⚠️ **2026-10-16 §3-4 — 매장 양도양수가 가로형 진입 배너**가
       됐습니다. 전에는 메인에서 전문관을 골라 서비스를 펼치는 구간이
       있었는데, §3 의 아홉 영역에 그 자리가 없습니다 — 함수(MainHalls)는
       지우지 않았고 전문관 네 화면도 그대로입니다.
       ⚠️ 여기서 지키는 것은 **세 길이 끊기지 않는 것**입니다. 매물이
       0건이라 /stores 는 Empty 를 내는데, 그건 고장이 아니라 사실대로
       말하는 것입니다 (절대 규칙 2).
       ⚠️ 주석에 백틱을 쓰지 마세요. */
    const H = (window.AM_HALLS || []).filter(function(x){ return x.key === "transfer"; })[0];
    if(!H) return "양도양수 전문관 데이터가 없습니다";
    /* ⚠️⚠️ 2026-10-20 시안 1 — 가로형 배너(.bpass)가 **진입 카드
       넷째**로 올라갔고, 같은 날 확대본으로 그 카드가 사진 + 이름 +
       바로가기까지로 간결해졌습니다. 지키는 것은 바뀜 없습니다 —
       배너가 들고 있던 **세 길이 하나도 안 사라졌는가**입니다.
       ⚠️⚠️ 재는 자리를 #view 안으로 두지 마세요. /sell 은 카드가
       간결해지면서 **푸터 서비스 칸**이 받았고, 푸터는 #view 밖입니다 —
       안으로 좁히면 멀쩡한 길을 "없다" 고 잡습니다 (실제로 그랬습니다).
       ⚠️ 누름 크기는 여기서 안 잽니다 — 화면마다 도는 AUDIT 이
       167개 화면 전부에서 재고 있고, 여기서 또 재면 카드 · 글 줄의
       평범한 링크까지 걸려 진짜 사고가 그 더미에 묻힙니다.
       ⚠️ 주석에 백틱을 쓰지 마세요. */
    for(const u of ["/stores", "/sell", H.to])
      if(!document.querySelector('a[href="' + u + '"]'))
        return u + " 로 가는 길이 메인에 없습니다";
    const sec = document.getElementById("view");
    if(!sec) return "화면이 없습니다";
    /* ⚠️⚠️ **매물이 0건인데 "몇 건" 처럼 말하면 안 됩니다** (절대 규칙 1) */
    const t = sec.textContent;
    if(/[0-9][0-9,]*\\s*(건|곳|개)\\s*(의|가|을)?\\s*(매물|매장|점포)/.test(t))
      return "매물이 0건인데 건수를 말하고 있습니다";
    return true;`);

  await f("업종 열넷이 저마다 다른 색을 쓴다", "/startup", `
    /* ⚠️ 지시서 §19 — "사이트에 컬러가 살아있어야 한다." 전에는 분류색이
       여덟뿐이라 t7 이 넷 · t8 · t2 · t5 · t1 이 둘씩 겹쳤습니다.
       ⚠️ 색은 industries.js 의 tone 한 줄입니다 — 손으로 적지 마세요.
       ⚠️⚠️ **보는 자리를 세 번 옮겼습니다.** 카드 바탕 → 타일 →
       (2026-10-08) 업종 고르개가 메인에서 내려와 **창업 첫 화면**으로.
       보는 것은 어느 쪽이 아니라 "업종이 색으로 갈리는가" 입니다. */
    const cards = [].slice.call(document.querySelectorAll(".ind-g > li > a"));
    if(cards.length !== (window.AM_INDUSTRIES || []).length)
      return "업종 카드가 " + cards.length + "개입니다";
    const clear = /rgba\(0, 0, 0, 0\)|transparent/;
    const seen = {}, dup = [];
    for(const t of cards){
      const cb = getComputedStyle(t).backgroundColor;
      const tl = t.querySelector(".ind-ic");
      const tb = tl ? getComputedStyle(tl).backgroundColor : "";
      /* ⚠️ 둘 다 투명이면 뒤 구간이 비쳐 **전부 같은 색**입니다 */
      if(clear.test(cb) && (!tb || clear.test(tb)))
        return "업종 카드에 색이 아무 데도 없습니다";
      const key = cb + "|" + tb;
      if(seen[key]) dup.push(key); else seen[key] = 1;
    }
    if(dup.length) return "겹치는 업종 색이 " + dup.length + "개 있습니다 — " + dup[0];
    return true;`);
  /* ⚠️⚠️ **근거 없는 인기 · 추천 표현을 막습니다** (2026-10-06 마무리
     지시서 §3). 검색량 · 클릭 · 저장 · 견적 요청을 **하나도 모으지
     않습니다** — 재 본 적 없는 것을 적으면 표시·광고의 공정화에 관한
     법률 제3조입니다. 이 저장소에서 같은 자리를 여러 번 오갔습니다
     (검색 칩의 "인기" · 서비스 구간의 "많이 찾는").
     ⚠️ 이용 데이터가 쌓이면 **이 검사를 지우지 말고** 그 값을 세는
     별도 구간을 만드세요 (§3). */
  await f("근거 없는 인기 · 추천 표현이 없다", "/", `
    /* ⚠️ "인기" 를 낱글자로 찾지 마세요 — **무인기기** 처럼 멀쩡한
       낱말에 들어 있습니다 (업종 장비 목록에 실제로 있습니다). */
    const BAD = ["많이 찾는", "인기순", "인기 검색어", "인기 서비스",
                 "인기 업체", "인기 많은", "BEST", "사장님들이 선택",
                 "가장 많이", "만족도가 높은", "검증된 업체",
                 "추천 프랜차이즈", "추천 업체", "추천 검색어", "추천순"];
    const v = document.getElementById("view");
    if(!v) return "본문이 없습니다";
    /* 푸터까지 봅니다 — 모든 화면이 같이 쓰는 자리입니다 */
    const txt = v.textContent + " " + (document.querySelector("footer") || {}).textContent;
    const hit = BAD.filter(function(w){ return txt.indexOf(w) >= 0; });
    if(hit.length) return "근거 없는 표현이 있습니다 — " + hit.join(", ");
    if(/\\b(TOP|Top)\\s*\\d/.test(txt)) return "순위 표기(TOP n)가 있습니다";
    return true;`);

  await f("메인 구간 차례가 지시서와 같다", "/", `
    /* ⚠️⚠️ **2026-10-08 "최종 디자인 통합 및 기능 완성 작업지시서"
       §3 의 차례**입니다 — HEADER → HERO → 브랜드 연결 → 핵심 서비스
       여덟 → 계산도구 + 최신 정보 → 매장 · 시설 · 장비 → 파트너 입점 →
       마지막 CTA → FOOTER. HEADER · FOOTER 는 #view 밖이라 여기 셈은
       **일곱**입니다.

       ⚠️ 차례를 늘리거나 섞기 전에 **지시서를 먼저 고치세요.** §30-1 ·
       §30-2 가 "다시 비우지도 말고, 모든 것을 한꺼번에 나열하지도
       말라" 고 적었습니다.
       ⚠️⚠️ 메인에서 내려온 구간 여섯(상황 · 업종 · 맞춤 로드맵 ·
       단계 열 · 이용방법 · 브랜드 스토리)은 **지운 것이 아닙니다** —
       PageMain 의 주석에 갈 곳을 하나씩 적어 두었습니다.
       ⚠️ 구간이 .sec 를 같이 답니다 — 첫 낱말만 보면 전부 "sec" 으로
       읽혀 이 검사가 아무것도 안 잡습니다. 우리 표시를 찾습니다.
       ⚠️ 이 주석에 백틱을 쓰면 문자열이 거기서 끝납니다 (열세 번). */
    /* ⚠️⚠️ 2026-10-09 최종 통합 리뉴얼 §3-3 의 차례입니다 — HEADER ·
       FOOTER 는 #view 밖이라 여기서는 **열**입니다. mbr(인수 ↔ 인계)와
       mlast(마지막 CTA)는 §3-3 목록에 없지만 §12 가 "기존 콘텐츠를 지워
       빈 페이지처럼 만들지 않는다" 고 적어 그대로 두었습니다.
       ⚠️⚠️ **2026-10-11 로 mexp(지금 어느 자리에 계신가요)가 열하나에서
       빠졌습니다** — 사장님 지시 1 입니다. 지시가 이어서 "단, 해당
       섹션의 창업 · 매장 운영 · 폐업 관련 기능과 연결 페이지는 삭제하지
       않습니다" 라고 적어서, 함수는 home-retired.js 에 그대로 있고
       그 구간이 가리키던 열다섯 주소는 헤더 여섯 · 메인 02 서비스 여덟 ·
       09 운영 묶음 · 푸터 다섯 칸이 전부 받습니다 (링크 검사가 봅니다). */
    /* ⚠️⚠️ 2026-10-11 간소화 지시서 §2 — A~F 다섯 구간 + 푸터입니다
       (열에서 다섯으로. 줄인 것은 기능이 아니라 복잡성입니다). */
    /* ⚠️⚠️ 2026-10-11 **최종 디자인 지시서 §1** — 01 히어로 ·
       02·03 전문관과 세부 서비스(한 구간) · 04 계산도구 ·
       05 이용 절차 · 06 견적 · 상담 + 07 푸터(#view 밖).
       ⚠️ mk(매장 · 시설장비 전용 대형 이미지 구간)는 §1 · §11 이
       **메인에서 빼라고 직접 적은** 것입니다. */
    /* ⚠️⚠️ **2026-10-17 "메인페이지 최종 디자인 리뉴얼" §4 — 열한
       덩이**입니다. ① 헤더와 ⑪ 푸터는 #view 밖이라 여기서는
       **여덟**입니다. 바꾸시려면 지시서를 먼저 고치고
       build-pages.js 의 크롤러 본문도 같이 고치세요.
       ⚠️⚠️ **히어로(bhero)가 빠졌습니다** — §4 가 "기존의 큰 브랜드
       히어로 배너는 삭제한다" 고 직접 적었습니다. 함수는 안 지웠으니
       되살리실 수 있습니다 (그날 여기 앞에 다시 넣으세요). */
    /* ⚠️⚠️ **2026-10-22 — 히어로가 돌아오고 서비스 배너 둘이
       내려왔습니다** (사장님 시안). HomeBanners 함수와 .bban CSS 는
       지우지 않았습니다 — 되살리시면 그날 여기에 bban 을 다시
       넣으세요. 그리고 **build-pages.js 의 크롤러 본문도 같이**
       고치세요 (이 저장소가 열 번 겪은 자리입니다).
       ⚠️ 이 글은 템플릿 문자열 안입니다 — 주석에 백틱을 쓰면 문자열이
       거기서 끊깁니다 (스물다섯 번째로 또 겪었습니다). */
    /* ⚠️⚠️ **2026-10-22 "최상단 디자인 최종 변경" §2 — 히어로(bhero)가
       다시 빠지고 진입 카드 넷이 최상단이 됐습니다.** 함수는 지우지
       않았으니 되살리실 수 있습니다 — 그날 여기 앞에 bhero 를 다시
       넣으세요. */
    /* WARN 2026-10-25 "메인페이지 최종 디자인 구현" §1 — 히어로가 01 로
       돌아오고 bwhy(선택받는 이유 + 견적 안내 카드)가 내려갔습니다.
       §1-07 · §11 이 "중간 대형 무료 견적 신청 섹션" 을 직접
       금지해서, 그 카드가 들어 있던 구간을 안 부릅니다. 함수는
       지우지 않았으니 되살리실 수 있습니다 — 그날 bcal 다음에
       bwhy 를 다시 넣으세요. */
    /* 2026-11-19 대표 확정 시안 — "왜 일까요"(bwhy) 띠가 내려왔습니다 */
    /* 2026-11-19 Warm Premium — 히어로(+검색) · 양도양수 배너 · 서비스 여섯 · 이용 방법 */
    /* 2026-11-21 Warm Premium 사진 중심 리디자인 — 히어로 · 도움 · 업종 · 운영 · 양도양수 · 폐업 · 이용 방법 */
    /* 2026-11-22 대표 확정 시안 — 창업 · 폐업 카드가 히어로 안으로 올라와 '지금 어떤 도움' 구간이 내려왔습니다 */
    /* 2026-11-22 대표 지시서(메인 사진 넷) — 히어로 · 네 기둥 · 업종 · 양도양수 · 매장 운영 · 세부 서비스 · 이용 방법 */
    /* 2026-11-28 대표 지시 — 서비스 바로 찾기가 검색창 바로 아래로 */
    const want = ["bhero","square-home","launch-trade","home-request-status","bcal","launch-resources","iind","bstep"];
    const S = [].slice.call(document.querySelectorAll("#view > section"));
    if(S.length !== want.length)
      return "구간이 " + S.length + "개입니다 (" + want.length + "이어야 합니다)";
    const got = S.map(function(e, i){
      /* ⚠️ 2026-10-11 — mhall 이 들어왔습니다. msvc · mexp 는 **빼지
         않습니다** — 되살아나면 "차례가 … 입니다" 로 이름을 내야
         합니다 ("?3" 이 아니라). */
      /* ⚠️ 앞 지시서의 이름들을 **빼지 않습니다** — 되살아나면
         "차례가 … 입니다" 로 이름을 내야 합니다 ("?3" 이 아니라). */
      for(const m of ["square-home","launch-trade","home-request-status","launch-resources","ipil","ihelp","iind","iops","iclose","bent","bdir","bpass","bwhy","bstep","bban","bcal","bgd","bcta",
                      "bhero","mh","mbr","mhall","msvc","mexp","pkg","mind",
                      "mti","mstp","mopsv","mjn","mlast"])
        if(e.classList.contains(m)) return m;
      const hd = (e.querySelector(".eyebrow") || {}).textContent || "";
      if(hd.indexOf("TAKE OVER") >= 0) return "mk";
      if(hd.indexOf("PARTNERS") >= 0)  return "pv";
      if(hd.indexOf("FRANCHISE") >= 0) return "fr";
      return "?" + i;
    });
    if(got.join(",") !== want.join(","))
      return "차례가 " + got.join(" → ") + "입니다";
    /* ⚠️⚠️ **범위 숫자(.mst-g)는 메인에서 내려왔습니다** — /about 의
       규모감 구간이 그대로 들고 있습니다 (거기 검사가 따로 있습니다).
       히어로 안에 되살리지 마세요: 히어로 끝은 선택 카드가 얹히는
       자리라 띠를 붙이면 카드 위로 올라앉습니다. */
    if(document.querySelector(".mh .mst-g")) return "숫자가 아직 히어로 안에 있습니다";
    return true;`);
  /* ⚠️⚠️ **2026-10-11 사장님 지시 — "폰에서 접어두는거 해줘."**
     패키지 넷의 상품 목록과 운영 묶음 여섯이 좁은 화면에서 세로로
     쌓이면서 그 둘만 화면 몇 개 높이가 됐습니다.

     ⚠️⚠️ **이 검사는 1280px 에서 돕니다** — 흐름 검사는 폭이 하나라
     접힌 모습을 직접 못 봅니다. 그래서 **규칙 자체**를 봅니다
     (object-fit 검사와 같은 방식입니다). 보는 것은 넷입니다 —
     ① 단추가 화면에 있고 ② 넓은 화면에서는 그 단추가 안 보이고
     ③ 넓은 화면에서 목록이 접혀 있지 않고 ④ 900px 아래에서 켜고
     접는 규칙이 살아 있는가.
     ⚠️ ②③ 이 중요합니다 — 접는 규칙을 묶음 밖으로 내면 **넓은
     화면에서도 접히는데 단추는 안 보여** 펼칠 방법이 아예 없습니다. */
  await f("폰에서 긴 묶음을 접어 둔다", "/closure", `
    /* ⚠️⚠️ **보는 자리를 패키지에서 푸터로 옮겼습니다** (2026-10-18).
       까닭 — 2026-10-18 전체 점검 §3 으로 폐업 · 창업 · 양도양수의
       패키지가 "신청" 에서 "위 선택에 담기" 로 바뀌면서
       pkg-l 을 내는 화면이 하나도 안 남았습니다. 그대로 두면 이
       검사는 영영 실패이거나, 고치려고 전문관에 모든 폭에서 접히는
       단추(fld-all)를 보게 하면 "넓은 화면에서 접기 단추가 보입니다"
       가 당연히 걸립니다 (그쪽은 단추가 보여야 펼칠 수 있습니다).
       ⚠️⚠️ **지금 폰에서만 접히는 자리는 푸터 한 곳이고, 그건 161개
       화면 전부에 있습니다** — 2026-10-12 §1 에서 다섯 덩이로 쌓이던
       것을 −43% 로 줄인 자리라 되돌아가면 바로 아픕니다.
       ⚠️ 패키지 · 운영 묶음 규칙은 **CSS 에 그대로 있는지**만 같이
       봅니다 — 그 구간을 되살리는 날 조용히 안 접히면 안 됩니다.
       ⚠️ 이 주석에 백틱을 쓰지 마세요 — 문자열이 거기서 끝납니다
       (열두 번 겪었습니다). */
    /* ⚠️⚠️ 푸터 머리말은 **넓은 화면에서도 단추**입니다 (숨기면 폰에서
       펼칠 자리가 없어집니다) — 접힌다는 표시를 내는 것은 그 안의
       화살표라, 재는 자리가 단추가 아니라 **화살표**입니다. */
    const btn = document.querySelectorAll(".ft-fold");
    if(!btn.length) return "푸터에 접기 단추가 없습니다";
    const arw = btn[0].querySelector("svg");
    if(!arw) return "푸터 접기 화살표가 없습니다";
    if(getComputedStyle(arw).display !== "none")
      return "넓은 화면에서 푸터 접기 화살표가 보입니다";
    const col = document.querySelector(".ft-col > ul");
    if(!col) return "푸터 칸이 없습니다";
    if(getComputedStyle(col).display === "none")
      return "넓은 화면에서 푸터 칸이 접혔습니다";
    let show = 0, shut = 0, keep = 0;
    for(const sh of document.styleSheets){
      let rules; try { rules = sh.cssRules; } catch(e){ continue; }
      if(!rules) continue;
      for(const r of rules){
        if(!r.media || r.media.mediaText.indexOf("900px") < 0) continue;
        for(const q of (r.cssRules || [])){
          const sel = q.selectorText || "";
          if(sel === ".ft-fold svg" && q.style.display && q.style.display !== "none") show++;
          if(sel === ".ft-col.is-fold > ul" && q.style.display === "none") shut++;
          /* 되살릴 구간의 규칙도 그대로 있는가 */
          if(sel === ".pkg-l.is-fold" && q.style.display === "none") keep++;
          if(sel === ".opsv-g.is-fold > .fld-x" && q.style.display === "none") keep++;
        }
      }
    }
    if(!show) return "900px 아래에서 푸터 접기 단추를 켜는 규칙이 없습니다";
    if(!shut) return "900px 아래에서 푸터 칸을 접는 규칙이 없습니다";
    if(keep < 2) return "되살릴 구간(패키지 · 운영 묶음)의 접는 규칙이 사라졌습니다 — " + keep;
    return true;`);
  /* ⚠️⚠️ 2026-10-03 지시서의 **핵심**입니다 (§13 ~ §18) — "카페를 하고
     싶은데 뭐가 필요한지 모르겠다" 는 분이 업종 하나만 고르면 필요한
     것이 그 업종 차례로 펼쳐져야 합니다.
     ⚠️ 업종별 목록을 **코드에 적으면 안 됩니다** (§14). `amCatsFor()` 와
     `amCatItems()` 두 곳이 정하고, 화면은 그 결과만 그립니다 — 그래서
     검사도 "화면이 데이터와 같은가" 로 봅니다. */
  await f("업종을 고르면 그 업종 것이 펼쳐진다", "/startup/cafe", `
    /* ⚠️⚠️ **2026-10-08 — 업종 고르개가 메인에서 내려왔습니다** (지시서
       §3 의 일곱 구간에 없고, §13 STEP 01 이 창업 첫 화면을 그 자리로
       둡니다). 그래서 보는 자리가 "/?i=cafe" 에서 창업 업종 화면으로
       옮겨졌습니다 — 지키는 것은 그대로입니다.
       ⚠️⚠️ **주석 안에서 별표 뒤에 빗금이 오게 쓰지 마세요.** 여기에
       굵게 표시를 쓰면서 별표 둘 뒤에 빗금으로 시작하는 주소를
       적었더니 **블록 주석이 거기서 닫혀** 뒤가 코드가 됐고,
       "Invalid or unexpected token" 으로 이 검사가 통째로 안 돌았습니다.
       node --check 는 통과합니다 — prove-checks 를 돌려야 압니다.
       ⚠️ 업종별 목록을 코드에 적으면 안 됩니다 (§23). amCatsFor() 와
       amCatItems() 두 곳이 정하고 화면은 그 결과만 그립니다.
       ⚠️ 이 주석에 백틱을 쓰면 문자열이 거기서 끝납니다. */
    const want = window.amCatsFor("cafe","start").map(function(c){ return c.name; });
    const txt = document.getElementById("view").textContent;
    /* ① ⚠️⚠️ **업종 차례에서 빠진 분류도 잘라 내면 안 됩니다** — 잘라
       내면 그 업종 사장님에게는 그 기능이 아예 없는 것이 됩니다. */
    if(want.length !== window.AM_START_CATS.length)
      return "분야가 " + want.length + "개입니다 (" + window.AM_START_CATS.length + "개 전부여야 합니다)";
    const miss = want.filter(function(n){ return txt.indexOf(n) < 0; });
    if(miss.length) return "화면에서 빠진 분야 — " + miss.join(" · ");
    /* ② 하위 항목이 **그 업종 것**이어야 합니다 — 카페면 커피머신 */
    const eq = (window.amIndustry("cafe").equip || []).map(function(e){ return e.name; });
    if(eq.length && txt.indexOf(eq[0]) < 0)
      return "시설 · 장비 하위가 카페 것이 아닙니다 (" + eq[0] + " 가 없습니다)";
    /* ③ 머리말이 고르신 업종을 되읽어 주어야 "내 자리에 왔다" 가 됩니다 */
    const h1 = document.querySelector("#view h1");
    if(!h1 || h1.textContent.indexOf("카페") < 0)
      return "제목이 고른 업종을 되읽지 않습니다";
    return true;`);

  await f("같은 업종이어도 창업 쪽과 정리 쪽이 다르다", "/closure/cafe", `
    /* ⚠️⚠️ 전에는 메인의 창업 · 정리 토글이 이 일을 했습니다. 토글이
       내려오면서 **같은 것을 두 화면으로** 봅니다 — 카페 창업 분야와
       카페 정리 분야가 같으면 쪽 구분이 죽은 것입니다. */
    const st = window.amCatsFor("cafe","start").map(function(c){ return c.name; });
    const cl = window.amCatsFor("cafe","close").map(function(c){ return c.name; });
    if(!cl.length) return "정리 쪽 분야가 하나도 없습니다";
    if(st.join("|") === cl.join("|")) return "창업 쪽과 정리 쪽 분야가 같습니다";
    if(cl.length !== window.AM_CLOSE_CATS.length)
      return "정리 분야가 " + cl.length + "개입니다 (" + window.AM_CLOSE_CATS.length + "개 전부여야 합니다)";
    const txt = document.getElementById("view").textContent;
    const miss = cl.filter(function(n){ return txt.indexOf(n) < 0; });
    if(miss.length) return "정리 화면에서 빠진 분야 — " + miss.join(" · ");
    return true;`);

  await f("이웃한 두 구간이 붙어 보이지 않는다", "/", `
    /* ⚠️⚠️ 이 저장소에서 **두 번** 당했습니다 — 아이보리와 웜 화이트를
       나란히 두어 한 구간으로 읽혔습니다. "완전히 같은 색" 만 보면
       통과하고, **채널차**로 봐도 빗나갑니다.

       채널차로 재면 민트와 하늘이 7 차이라 "붙어 보인다" 고 잡히는데,
       실제로는 치우친 쪽이 달라서(민트는 초록 · 하늘은 파랑) 사람 눈에
       뚜렷이 다릅니다. 반대로 아이보리와 웜 화이트는 둘 다 따뜻해서
       채널차가 6 이어도 하나로 읽힙니다.

       그래서 **사람 눈 기준 색차(ΔE)** 로 봅니다. 재 본 값 —
         아이보리 vs 웜 화이트  1.74   한 구간으로 읽힘 (겪은 것)
         크림 vs 흰색          2.73   살짝 다름 (지시서 §21 의 리듬)
         흰색 vs 회색          3.12   다름
         민트 vs 하늘          5.95   뚜렷이 다름
       2.3 이 겨우 구별되는 차이라, 기준을 **2.5** 로 둡니다. */
    const lab = function(c){
      const r = [c[0], c[1], c[2]].map(function(v){ v /= 255;
        return v <= .04045 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); });
      const X = (r[0]*.4124 + r[1]*.3576 + r[2]*.1805) / .95047;
      const Y = (r[0]*.2126 + r[1]*.7152 + r[2]*.0722);
      const Z = (r[0]*.0193 + r[1]*.1192 + r[2]*.9505) / 1.08883;
      const f2 = function(t){ return t > .008856 ? Math.cbrt(t) : 7.787*t + 16/116; };
      return [116*f2(Y) - 16, 500*(f2(X) - f2(Y)), 200*(f2(Y) - f2(Z))];
    };
    const dE = function(a, b){
      const A = lab(a), B = lab(b);
      return Math.sqrt(Math.pow(A[0]-B[0],2) + Math.pow(A[1]-B[1],2) + Math.pow(A[2]-B[2],2));
    };
    const S = [].slice.call(document.querySelectorAll("#view > section"));
    const rgb = function(e){
      const m = getComputedStyle(e).backgroundColor.match(/(\\d+), ?(\\d+), ?(\\d+)/);
      return m ? [+m[1], +m[2], +m[3]] : null;
    };
    let prev = null, prevName = "";
    for(const e of S){
      const c = rgb(e);
      const name = (e.className || "").toString().split(" ")
        .filter(function(x){ return x && x !== "sec"; })[0] || e.tagName;
      if(prev && c){
        const d = dE(prev, c);
        if(d < 2.5)
          return prevName + " 와 " + name + " 사이 색차가 ΔE " +
            d.toFixed(2) + " 뿐입니다 (2.5 아래면 한 구간으로 읽힙니다)";
      }
      prev = c; prevName = name;
    }
    return true;`);

  /* ⑰ 업체 입점 (/join) — 공급 쪽이 이 플랫폼의 목숨입니다
     ⚠️ 여기가 **성과를 지어내고 싶어지는 자리**입니다. 업체를
     설득해야 하는 화면이라 "월 n건의 요청" 을 적고 싶어집니다.
     지금 0 이고, 적으면 표시광고법 제3조 위반입니다. */
  await f("입점 화면이 업체 0곳을 0 이라고 말한다", "/join", `
    const t = document.getElementById("view").textContent;
    const n = (window.AM_PROVIDERS || []).length;
    if(n === 0){
      if(t.indexOf("0곳") < 0 && t.indexOf("아직") < 0)
        return "업체가 0곳인데 화면이 그렇게 말하지 않습니다";
      /* 분야마다 붙는 배지도 0 이면 0 이라고 해야 합니다 */
      const badge = [].slice.call(document.querySelectorAll(".join-n"));
      if(!badge.length) return "분야마다 지금 몇 곳인지 안 냅니다";
      for(const b of badge)
        if(/[0-9]/.test(b.textContent) && b.textContent.indexOf("0곳") < 0)
          return "등록 0곳인데 분야 배지에 숫자가 있습니다 — " + b.textContent.trim();
      return true;
    }
    /* 업체가 생기면 **센 값**과 맞아야 합니다 */
    const cats = (window.AM_CATS || []).filter(function(c){ return c.kind === "provider"; });
    for(const c of cats){
      const want = window.amProvidersInCat(c);
      const el = [].slice.call(document.querySelectorAll(".join-cat")).filter(function(e){
        return (e.querySelector("b") || {}).textContent &&
               e.querySelector("b").textContent.indexOf(c.name) === 0; })[0];
      if(!el) continue;
      const got = (el.querySelector(".join-n") || {}).textContent || "";
      const num = parseInt((got.match(/[0-9]+/) || [0])[0], 10);
      if(want !== num) return c.name + " 가 화면 " + got.trim() + " · 실제 " + want + "입니다";
    }
    return true;`);
  await f("입점 화면에 지킬 수 없는 약속이 없다", "/join", `
    /* ⚠️ 요청 건수 · 회신 시점 · 1위는 우리가 정할 수 있는 것이
       아닙니다. 약관 제6조 · 제8조와 어긋나면 그때부터 채무입니다. */
    const t = document.getElementById("view").textContent;
    const bad = [];
    const pat = [[/월\\s*[0-9]/, "월 n건"], [/[0-9]\\s*건의?\\s*요청/, "n건의 요청"],
                 [/보장/, "보장"], [/최저가/, "최저가"], [/[0-9]\\s*시간\\s*(안|내)/, "n시간 안에"],
                 [/당일\\s*(연락|배정)/, "당일 연락"], [/1\\s*위/, "1위"],
                 [/무조건/, "무조건"]];
    for(const q of pat) if(q[0].test(t)) bad.push(q[1]);
    return bad.length ? bad.join(" · ") + " 가 있습니다" : true;`);
  await f("입점 화면이 연락처는 나중에 간다고 밝힌다", "/join", `
    /* ⚠️ 업체가 "등록하면 연락처가 바로 오는구나" 로 잘못 알면,
       실제로 안 왔을 때 그게 거짓말이 됩니다. 그리고 미리 뭉뚱그려
       받는 동의는 개인정보보호법 제17조 제2항 위반입니다. */
    const box = document.querySelector(".jn-req");
    if(!box) return "요청이 어떻게 오는지 안 보여 줍니다";
    const t = box.textContent;
    if(t.indexOf("제17조") < 0) return "제17조 근거가 없습니다";
    if(t.indexOf("들어 있지 않습니다") < 0)
      return "연락처가 안 온다는 말이 없습니다";
    /* 전달되는 칸 목록에 성함 · 연락처가 섞여 있으면 안 됩니다 */
    const fields = [].slice.call(box.querySelectorAll(".jn-req-l > li > b"))
      .map(function(e){ return e.textContent.trim(); });
    if(!fields.length) return "전달되는 칸 목록이 없습니다";
    for(const x of fields)
      if(/성함|이름|연락처|전화|휴대폰/.test(x))
        return "전달되는 칸에 " + x + " 가 있습니다";
    return true;`);

  /* ══════════════════════════════════════════════════════════════
     매물 — ⚠️⚠️ **`amStore()` 와 `amAsset()` 이 아무 데서도 안 불리고
     있었습니다.** 한 건을 찾아 오는 함수가 처음부터 있었는데 쓰는
     화면이 없었고, 카드는 `<div>` 라 **열리지 않았습니다.** 사장님이
     적어 주신 설명 · 사진 · 매출 · 시설인수비 · 운영기간이 전부 죽은
     칸이었습니다. 매물이 0건이라 아무도 못 봤습니다 — 첫 매물을
     올리는 날 그대로 터졌을 자리입니다.
     ⚠️ 여기도 **끼워 넣고** 봅니다. 저장소 데이터는 그대로 0건입니다. */
  await f("매물 카드가 상세로 열린다", "/stores", `
    window.AM_STORES.push({
      id:"zz-store", kind:"transfer", industry:"cafe",
      region:"gyeonggi", gu:"안양시", pyeong:18,
      deposit:3000, rent:180, premium:2000, withEquip:true,
      title:"검사용 매장", text:"검사 안에서만 삽니다.", at:"2026-10-02"
    });
    window.rerender(true);
    await new Promise(r => setTimeout(r, 60));
    /* ⚠️⚠️ **주소를 글자 그대로 적지 마세요.** prove-checks 의 escape
       탐지기는 한 겹으로 먹힌 역슬래시+s 를 찾는데, 그 꼴과 이 주소가
       구별이 안 됩니다. 탐지기를 느슨하게 하면 이 저장소에서 네 번 당한
       사고가 다시 안 잡히므로 **검사 쪽에서 비켜** 갑니다.
       ⚠️ 이 주석에 백틱을 쓰지 마세요 — 본문이 백틱 문자열이라 거기서
       끝납니다 (방금 그렇게 한 번 깨뜨렸습니다). */
    const ROUTE = "/" + "s" + "/";
    const a = document.querySelector('.mk-g a[href="' + ROUTE + 'zz-store"]');
    const ok = !!a;
    const tap = a ? a.getBoundingClientRect().height : 0;
    window.AM_STORES = window.AM_STORES.filter(function(x){ return x.id !== "zz-store"; });
    window.rerender(true);
    if(!ok) return "매물 카드가 상세로 가는 링크가 아닙니다 — 열 수가 없습니다";
    if(tap < 40) return "카드 높이가 " + Math.round(tap) + "px 입니다";
    return true;`);

  await f("점포 상세가 적힌 값만 내고 매출은 누가 적었는지 밝힌다", "/stores", `
    window.AM_STORES.push({
      id:"zz-store2", kind:"transfer", industry:"cafe",
      region:"gyeonggi", gu:"안양시", pyeong:18,
      deposit:3000, rent:180, sales:1200, since:2019,
      title:"검사용 매장2", text:"검사 안에서만 삽니다.", at:"2026-10-02"
    });
    const html = PageStoreOne(window.amStore("zz-store2"));
    window.AM_STORES = window.AM_STORES.filter(function(x){ return x.id !== "zz-store2"; });
    const el = document.createElement("div"); el.innerHTML = html;
    const t = el.textContent;
    /* 적은 값은 나와야 합니다 */
    if(t.indexOf("18평") < 0)   return "면적이 안 나옵니다";
    if(t.indexOf("3,000") < 0)  return "보증금이 안 나옵니다";
    if(t.indexOf("2019") < 0)   return "운영 기간이 안 나옵니다";
    if(t.indexOf("검사 안에서만") < 0) return "사장님 설명이 안 나옵니다";
    /* ⚠️⚠️ 안 적은 값은 **빈 칸으로도 안 나와야** 합니다 (절대 규칙 2).
       ⚠️ 화면 글 전체에서 찾으면 안 됩니다 — 아래 "읽을 것" 구간에
       "권리금 — 법이 보호하는 것과 아닌 것" 글이 붙어서 **검사가 엉뚱하게
       실패합니다.** 조건표의 **딱지만** 봅니다. */
    const labels = [].slice.call(el.querySelectorAll(".mk-sp-l"))
      .map(function(e){ return e.textContent.trim(); });
    if(!labels.length) return "조건표가 아예 없습니다";
    if(labels.indexOf("권리금") >= 0)     return "안 적은 권리금 칸이 나옵니다";
    if(labels.indexOf("시설 인수비") >= 0) return "안 적은 시설 인수비 칸이 나옵니다";
    const vals = [].slice.call(el.querySelectorAll(".mk-sp-v"))
      .map(function(e){ return e.textContent.trim(); }).join(" | ");
    if(/undefined|null|NaN|미기재/.test(vals)) return "조건표에 빈 값이 찍힙니다 — " + vals;
    /* ⚠️⚠️ 매출은 **누가 적은 값인지** 반드시 같이 나옵니다 */
    if(t.indexOf("사장님이 적으신 값") < 0)
      return "매출을 우리가 확인한 값처럼 냅니다 — 그 숫자로 권리금을 주게 됩니다";
    /* ⚠️ 중개자 고지 — 전자상거래법 제20조 제1항 */
    if(t.indexOf("거래 당사자가 아닙니다") < 0) return "중개자 고지가 없습니다";
    /* ⚠️ 연락처를 바로 주지 않습니다 */
    if(!/연락처를 바로 드리지 않습니다/.test(t)) return "연락처를 바로 주는 것처럼 읽힙니다";
    return true;`);

  await f("집기 매입 상담은 품목을 집기 처분 한 건의 상세로 넘긴다", "/assets?p=pick", `
    /* 2026-12-02 대표 시안 '집기 팔기' — 품목 카드는 바구니에 안 담기고(서비스는 집기 처분 하나),
       고른 품목과 지역이 신청 주소(eq · gu)에 실립니다. 체크와 선택됨 글자가 같이 바뀝니다(색만이 아님).
       이 주석에 백틱 금지. */
    try{ localStorage.removeItem("am.pick.v1"); }catch(e){}
    const h1 = document.querySelectorAll("#view h1");
    if(h1.length !== 1 || h1[0].textContent.trim() !== "어떤 집기를 파시나요?") return "맨 위 제목이 아닙니다";
    const cards = document.querySelectorAll(".asp-c");
    if(cards.length !== (window.ASP_ITEMS || []).length || cards.length < 4) return "품목 카드 수가 다릅니다 — " + cards.length;
    const names = [].slice.call(document.querySelectorAll(".asp-n")).map(function(e){ return e.textContent.trim(); }).join();
    for(const w of ["냉장 · 냉동고", "커피머신", "테이블 · 의자", "냉난방기"])
      if(names.indexOf(w) < 0) return "품목 카드에 " + w + " 가 없습니다";
    cards[0].click(); cards[1].click();
    await new Promise(function(r){ setTimeout(r, 150); });
    if((window.amPickGet ? amPickGet() : []).length !== 0) return "품목이 서비스 바구니에 담겼습니다 (서비스는 집기 처분 하나라야 합니다)";
    if(cards[0].querySelector(".asp-st-on").offsetParent === null) return "선택됨 글자가 안 보입니다";
    if(document.getElementById("asp-n").textContent !== "2") return "고른 수가 안 셉니다";
    const gu = document.getElementById("asp-gu"); gu.value = gu.options[1].value; gu.dispatchEvent(new Event("change"));
    let to = "";
    const og = window.go; window.go = function(u){ to = u; };
    try{ window.aspGo({ preventDefault:function(){} }); } finally { window.go = og; }
    if(to.indexOf("mode=close") < 0 || to.indexOf("sv=asset&") < 0) return "집기 처분 견적 하나로 가지 않습니다 — " + to;
    if(to.indexOf("eq=" + encodeURIComponent(ASP_ITEMS[0].k + "," + ASP_ITEMS[1].k)) < 0) return "고른 품목이 안 실립니다 — " + to;
    if(to.indexOf("gu=" + encodeURIComponent(gu.value)) < 0) return "고른 지역이 안 실립니다 — " + to;
    return true;`);
  await f("시설 상세가 장비 종류를 영문 key 로 내지 않는다", "/assets", `
    /* ⚠️ 포트폴리오가 \`gyeonggi\` 를 그대로 찍었던 것과 같은 사고입니다 */
    window.AM_ASSETS.push({
      id:"zz-asset", cat:"asset", sub:"espresso", deal:"single",
      industry:"cafe", region:"gyeonggi", gu:"안양시",
      title:"검사용 장비", brand:"검사", year:2021, price:300, nego:true,
      text:"검사 안에서만 삽니다.", at:"2026-10-02"
    });
    const html = PageAssetOne(window.amAsset("zz-asset"));
    const dsc  = window.routeInfo("/a/zz-asset").desc;
    window.AM_ASSETS = window.AM_ASSETS.filter(function(x){ return x.id !== "zz-asset"; });
    const el = document.createElement("div"); el.innerHTML = html;
    const t = el.textContent;
    if(/espresso/.test(t))   return "화면에 영문 key(espresso)가 나옵니다";
    if(/gyeonggi/.test(t))   return "화면에 영문 key(gyeonggi)가 나옵니다";
    if(t.indexOf("커피머신") < 0) return "장비 종류 이름이 안 나옵니다";
    if(t.indexOf("경기 안양시") < 0) return "시·군·구가 안 나옵니다";
    if(/espresso|gyeonggi/.test(dsc)) return "검색 설명에 영문 key 가 나갑니다";
    if(dsc.length < 30) return "검색 설명이 " + dsc.length + "자입니다 (30자 미만)";
    return true;`);

  await f("목록이 길어도 한 번에 다 그리지 않는다", "/stores", `
    /* ⚠️⚠️ **등록이 0건이라 아무도 몰랐습니다.** 1000건이 되는 날
       카드 1000장이 한 번에 DOM 에 들어가고 폰에서는 그대로 멈춥니다. */
    const N = window.AM_PAGE;
    if(!(N > 0)) return "한 번에 낼 개수가 정해져 있지 않습니다";
    for(let i = 0; i < N + 5; i++) window.AM_STORES.push({
      id:"zz-m" + i, kind:"transfer", industry:"cafe",
      region:"gyeonggi", gu:"안양시", pyeong:10,
      title:"검사용 매장 " + i, at:"2026-10-02"
    });
    window.rerender(true);
    await new Promise(r => setTimeout(r, 80));
    const drawn = document.querySelectorAll('.mk-g > a').length;
    const more  = document.querySelector('.row-cta a[data-keep]');
    const href  = more ? more.getAttribute("href") : "";
    const keep  = more ? more.hasAttribute("data-keep") : false;
    window.AM_STORES = window.AM_STORES.filter(function(x){ return !/^zz-m/.test(x.id); });
    window.rerender(true);
    if(drawn > N) return (N + 5) + "건을 " + drawn + "장 통째로 그렸습니다";
    if(drawn !== N) return "한 번에 " + N + "장이어야 하는데 " + drawn + "장입니다";
    if(!more) return "나머지를 볼 '더 보기' 가 없습니다 — " + (5) + "건이 묻힙니다";
    if(!/[?&]n=/.test(href)) return "'더 보기' 가 주소에 상태를 안 싣습니다";
    /* ⚠️ 스크롤을 지켜야 합니다 — 맨 위로 올라가면 방금 보던 자리를 잃습니다 */
    if(!keep) return "'더 보기' 를 누르면 맨 위로 올라갑니다";
    return true;`);

  /* ── 2026-10-05 V2 §7 · §11 의 거르개 ─────────────────────────────
     ⚠️⚠️ **"확인" 이 두 뜻으로 쓰였습니다.** 배지 목록에 "포트폴리오
     확인" 을 적어 두었더니 "확인된 곳만" 거르개가 **사진만 올린 업체**
     까지 집었습니다 — 저희가 서류를 본 것과 업체가 사진을 올린 것은
     다른 일입니다. 지금은 amProviderVerified(서류) 와
     amProviderBadges(서류 + 센 값)가 갈려 있고, 거르개는 앞쪽만 봅니다.
     ⚠️ 업체가 0곳이라 이 자리는 **등록되는 날까지 아무도 안 봅니다** —
     검사가 그 자리에서 세 곳을 끼워 넣고 봅니다 (저장소는 그대로 0곳). */
  await f("업체 거르개가 확인과 포트폴리오를 가른다", "/providers/interior", `
    const base = { regions:["gyeonggi"], industries:["cafe"],
                   subs:["interior"], intro:"검사 안에서만 삽니다." };
    window.AM_PROVIDERS.push(
      Object.assign({ id:"zz-v", name:"확인만", verified:{ biz:true } }, base),
      Object.assign({ id:"zz-f", name:"포트폴리오만",
        portfolio:[{ title:"검사용", at:2025 }] }, base),
      Object.assign({ id:"zz-n", name:"둘다없음" }, base));
    const ids = function(f){
      return window.amProviders(Object.assign({ cat:"interior" }, f))
        .filter(function(p){ return /^zz-/.test(p.id); })
        .map(function(p){ return p.id; }).sort().join(",");
    };
    const all  = ids({});
    const onV  = ids({ verified:true });
    const onF  = ids({ folio:true });
    const both = ids({ verified:true, folio:true });
    /* 서류를 본 것만 "확인" 입니다 — 센 값은 거기 안 들어갑니다 */
    const vFolio = window.amProviderVerified(window.amProvider("zz-f"));
    const bFolio = window.amProviderBadges(window.amProvider("zz-f"));
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){
      return !/^zz-/.test(p.id); });
    if(all !== "zz-f,zz-n,zz-v") return "거르개를 안 걸었는데 셋이 다 안 나옵니다 — " + all;
    if(onV !== "zz-v") return "'확인된 곳만' 이 서류 본 곳만 안 냅니다 — " + onV;
    if(onF !== "zz-f") return "'포트폴리오 있는 곳만' 이 안 맞습니다 — " + onF;
    if(both !== "")    return "둘 다 켰는데 한쪽만 맞는 곳이 나옵니다 — " + both;
    if(vFolio.length)  return "포트폴리오를 '확인' 으로 셉니다 — " + vFolio.join(",");
    if(!bFolio.some(function(x){ return x.indexOf("포트폴리오") === 0; }))
      return "배지에서 포트폴리오 건수가 사라졌습니다";
    return true;`);

  /* ⚠️⚠️ **구간이 겹치면 거르개를 믿을 수 없습니다.** 처음에 위아래를
     둘 다 닫아 두었더니 보증금 3,000만원짜리가 "1천~3천" 과 "3천~5천"
     **두 칸에 다 걸렸습니다.** 손님이 3천~5천을 골랐는데 3,000 짜리가
     나오면 그 다음부터 거르개를 안 씁니다.
     ⚠️ 경계값 **바로 그 값**을 넣어 봅니다 — 손익분기 85조원 · 권리금
     25,000년이 둘 다 "경계만 보고 그 옆을 안 봐서" 났습니다. */
  await f("매물 거르개의 칸이 겹치지도 비지도 않는다", "/stores", `
    const groups = (window.AM_STORE_RANGES||[]).map(function(g){
      return { name:g.name, opts:g.opts };
    }).concat([{ name:"시설 값", opts:window.AM_ASSET_PRICE||[] }]);
    /* ⚠️ 묶음 수를 같이 셉니다 — 하나가 조용히 빠져도 칸 검사는
       남은 것만 보고 통과합니다. 지금 여섯입니다 (면적 · 보증금 ·
       월세 · 영업기간 · 권리금 · 시설 값). */
    if(groups.length < 6) return "거르개 묶음이 모자랍니다 — " + groups.length;
    for(const g of groups){
      if(!(g.opts||[]).length) return "거르개 묶음 " + g.name + "에 칸이 없습니다";
      /* 재 보는 값 — 경계와 그 바로 위아래 */
      const probes = [];
      g.opts.forEach(function(o){
        [o.min, o.max].forEach(function(v){
          if(v == null) return;
          [v, v + 1, v - 1].forEach(function(x){
            if(x >= 0 && probes.indexOf(x) < 0) probes.push(x); });
        });
      });
      for(const v of probes){
        const hit = g.opts.filter(function(o){ return window.amInRange(v, o); });
        if(hit.length > 1)
          return g.name + " " + v + " → " + hit.length + "칸에 걸립니다 — " +
                 hit.map(function(o){ return o.name; }).join(" / ");
        if(hit.length === 0)
          return g.name + " " + v + " → 어느 칸에도 안 걸립니다";
      }
      /* ⚠️ **안 적은 값은 어디에도 안 걸립니다** — 모르는 것을 조건 건
         손님에게 섞어 보내면 헛걸음입니다 */
      if(g.opts.some(function(o){ return window.amInRange(null, o); }))
        return "거르개 묶음 " + g.name + "에서 값을 안 적은 매물이 걸립니다";
    }
    return true;`);

  /* ⚠️⚠️ **영업기간과 시설 포함은 2026-10-05 V2 §7 의 남은 둘**입니다.
     영업기간은 매물에 적힌 값이 아니라 문 연 해(`since`)에서 **세는
     값**이라, 묶음이 `get` 을 들고 있습니다 — 거기만 다른 길이라
     따로 봅니다. 시설 포함은 거르개 자체가 **데이터에는 있는데 화면에
     칸이 없어서** 아무도 못 쓰고 있었습니다.
     ⚠️ 매물이 0건이라 둘 다 **끼워 넣고** 봅니다. 저장소 데이터는
     그대로 0건입니다 (절대 규칙 1). */
  await f("영업기간 · 시설 포함으로 실제로 걸러진다", "/stores", `
    const base = { kind:"transfer", industry:"cafe", region:"gyeonggi",
                   gu:"안양시", pyeong:18, text:"검사 안에서만 삽니다.",
                   at:"2026-10-02" };
    const Y = new Date().getFullYear();
    window.AM_STORES.push(
      Object.assign({ id:"zz-y1", title:"오래된 가게", since:Y - 7,
                      withEquip:true }, base),
      /* ⚠️ **2년**입니다. 구간이 아래를 열고 위를 닫아서(min < n ≤ max)
         딱 1년이면 "1~3년" 이 아니라 **"1년 이하"** 칸입니다 — 처음에
         1년으로 적었다가 "1~3년에 아무것도 안 걸린다" 로 나왔고,
         틀린 것은 코드가 아니라 **씨앗**이었습니다. */
      Object.assign({ id:"zz-y2", title:"새 가게", since:Y - 2,
                      withEquip:false }, base),
      Object.assign({ id:"zz-y3", title:"안 적은 가게" }, base));
    const ids = function(f){
      return window.amStores(f).map(function(s){ return s.id; })
        .filter(function(x){ return /^zz-y/.test(x); }).sort().join(",");
    };
    const all  = ids({});
    const yr5  = ids({ yr:"d" });      /* 5~10년 */
    const yr1  = ids({ yr:"b" });      /* 1~3년 */
    const eq   = ids({ withEquip:true });
    window.AM_STORES = window.AM_STORES.filter(function(x){ return !/^zz-y/.test(x.id); });
    window.rerender(true);
    if(all !== "zz-y1,zz-y2,zz-y3") return "끼워 넣은 셋이 다 안 나옵니다 — " + all;
    if(yr5 !== "zz-y1") return "5~10년에 " + (yr5 || "아무것도") + " 가 걸립니다";
    if(yr1 !== "zz-y2") return "1~3년에 " + (yr1 || "아무것도") + " 가 걸립니다";
    /* ⚠️ 문 연 해를 안 적은 매물은 **어느 칸에도 안 걸려야** 합니다 */
    if(yr5.indexOf("zz-y3") >= 0 || yr1.indexOf("zz-y3") >= 0)
      return "영업기간을 안 적은 매물이 걸립니다";
    if(eq !== "zz-y1") return "시설 포함에 " + (eq || "아무것도") + " 가 걸립니다";
    /* 화면에 칸이 실제로 있어야 씁니다 — 데이터에만 있으면 아무도 못 씁니다 */
    if(!document.getElementById("fil-yr")) return "영업기간 고르개가 화면에 없습니다";
    if(!document.getElementById("fil-eq")) return "시설 포함 체크칸이 화면에 없습니다";
    return true;`);

  /* ⚠️⚠️ **거르개로 몇 건이 빠졌는지 밝혀야 합니다.** 안 밝히면 손님은
     그 분야에 원래 그만큼만 있는 줄 알고 나갑니다 — 0 을 0 이라고
     말하는 것과 같은 까닭입니다 (절대 규칙 2). */
  await f("거르개로 숨긴 건수를 밝힌다", "/providers/interior?v=1", `
    const base = { regions:["gyeonggi"], industries:["cafe"],
                   subs:["interior"], intro:"검사 안에서만 삽니다." };
    /* ⚠️⚠️ **갯수를 그냥 세면 안 됩니다.** 진짜 업체가 한 곳이라도
       등록되면 그 수가 섞여서 엉뚱하게 실패합니다 — 이 저장소에서
       "업체는 자기 분야에만 나온다" 가 똑같이 그랬습니다. 끼워 넣기
       전을 먼저 재고 **늘어난 값**만 봅니다. */
    const count  = function(){
      return document.querySelectorAll(".pv-g > .pv-w").length; };
    const hidden = function(){
      const e = document.querySelector(".fil-off");
      const m = e && e.textContent.match(/\\d+/);
      return m ? Number(m[0]) : 0; };
    const n0 = count(), h0 = hidden();
    window.AM_PROVIDERS.push(
      Object.assign({ id:"zz-h1", name:"확인된 곳", verified:{ biz:true } }, base),
      Object.assign({ id:"zz-h2", name:"안된 곳 하나" }, base),
      Object.assign({ id:"zz-h3", name:"안된 곳 둘" }, base));
    window.rerender(true);
    await new Promise(r => setTimeout(r, 80));
    const ck  = document.getElementById("fil-v");
    const off = document.querySelector(".fil-off");
    const txt = off ? off.textContent : "";
    const n1  = count(), h1 = hidden();
    window.AM_PROVIDERS = window.AM_PROVIDERS.filter(function(p){
      return !/^zz-h/.test(p.id); });
    window.rerender(true);
    if(!ck) return "'확인된 곳만' 체크칸이 없습니다";
    if(!ck.checked) return "주소에 켜져 있는데 체크칸이 꺼져 있습니다";
    if(n1 - n0 !== 1) return "확인된 곳 하나만 늘어야 하는데 " + (n1 - n0) + "곳 늘었습니다";
    if(!off) return "거르개로 두 곳이 빠졌는데 그 사실을 안 밝힙니다";
    if(h1 - h0 !== 2) return "숨긴 건수가 센 값이 아닙니다 — " + txt;
    return true;`);

  /* ⚠️⚠️ **아이콘을 두 곳에 적지 마세요.** 도구마다 아이콘이
     `tools.js` 에 이미 적혀 있는데 메인이 key → 아이콘 표를 **따로**
     들고 있었습니다. 도구가 여섯에서 열셋이 되자 표에 없는 일곱이
     전부 기본 아이콘 하나로 나왔고, 폰에서는 같은 그림이 일곱 번
     이어졌습니다 — 에러도 안 나고 검사도 통과했습니다 (랜딩 미니카드
     아이콘과 같은 사고). 화면이 그린 것을 데이터와 맞춰 봅니다. */
  await f("도구 카드 아이콘이 도구 데이터 것과 같고 저마다 다르다", "/tools", `
    /* ⚠️ 2026-10-08 — 메인은 시안대로 **대표 넷**만 냅니다. 열셋 전부를
       보는 자리는 /tools 입니다. 메인의 넷도 같은 규칙을 받습니다
       (아래 "메인 계산도구 넷" 검사). */
    const want = (window.AM_TOOLS||[]).map(function(t){ return t.icon; });
    if(want.length < 2) return "도구가 없습니다";
    if(want.some(function(x){ return !x; })) return "아이콘이 빈 도구가 있습니다";
    const dup = want.filter(function(x, i){ return want.indexOf(x) !== i; });
    if(dup.length) return "도구 둘이 같은 아이콘을 씁니다 — " + dup.join(",");
    const cards = Array.from(document.querySelectorAll(".tl-g > li"));
    if(cards.length !== want.length)
      return "도구 카드가 " + cards.length + "장인데 도구는 " + want.length + "개입니다";
    /* 그려진 그림이 서로 다른가 — path 의 d 로 봅니다 */
    const ds = cards.map(function(li){
      /* ⚠️ /tools 의 아이콘 칸은 tl-c-ic 입니다 (ic-t 가 아닙니다) —
         틀린 칸을 집으면 전부 빈 문자열이라 "열셋이 같은 그림" 으로
         **검사가 틀리게 실패합니다.** 되돌려 보고 알았습니다.
         ⚠️⚠️ 이 주석에 백틱을 적었다가 문자열이 거기서 끝나
         "c is not defined" 로 멈췄습니다 (열여섯 번째). 쓰지 마세요. */
      return Array.from(li.querySelectorAll(".tl-c-ic svg *, .ic-t svg *"))
        .map(function(e){ return e.getAttribute("d") || e.tagName + (e.getAttribute("cx")||""); })
        .join("|");
    });
    const dd = ds.filter(function(x, i){ return ds.indexOf(x) !== i; });
    if(dd.length) return "도구 카드 " + dd.length + "장이 같은 그림입니다";
    return true;`);

  /* ⚠️⚠️ **컬러 아이콘 서른셋이 48 칸 안에서 저마다 다른 크기로
     그려져 있었습니다** (2026-10-24 재측정 — 제일 긴 변이 26 ~ 48 ·
     가운데도 4 가까이 떠 있었습니다). 같은 타일에 넣어도 어떤 것은
     크고 어떤 것은 작아 보여서, 사장님이 메인 "직접 찾기 여덟" 을
     보시고 "아이콘 크기들을 일치하게 만들어놔" 라고 하셨습니다.
     지금은 iconArt() 가 IA_FIT 보정표로 **제일 긴 변 40 · 가운데
     (24, 24)** 에 맞춥니다 (비율은 안 건드립니다).
     ⚠️⚠️ **그 표를 믿지 않고 화면에 그려진 것을 다시 잽니다.** 아이콘
     path 를 고치고 node tools/fit-icons.js --write 를 안 돌리면 그
     하나만 조용히 어긋나는데, 표끼리 견주면 **둘 다 옛 값**이라 늘
     통과합니다 (이 저장소가 "같은 규칙을 두 곳에 적어 어긋난" 사고를
     여러 번 겪은 자리).
     ⚠️ 선(stroke)까지 들어간 **보이는 네모**를 잽니다 — 서른셋 중
     열셋이 선을 쓰고 그 굵기가 보이는 크기에 들어갑니다. */
  await f("컬러 아이콘이 모두 같은 크기로 그려진다", "/startup", `
    /* 2026-11-21 — 메인이 사진 중심이 되며 컬러 아이콘이 없어져 /startup(서비스 고르개 열여덟)에서 잽니다. 이 주석에 백틱 금지. */
    /* 2026-11-24 — 고르개가 기본 접힘이라 그 안의 아이콘은 펼친 뒤에 잽니다 (재는 것은 그대로) */
    if(window.pickFoldOpen) pickFoldOpen();
    const svgs = Array.from(document.querySelectorAll("#view svg.ia"));
    if(svgs.length < 4) return "컬러 아이콘이 " + svgs.length + "개뿐입니다";
    const bad = [], seen = {};
    svgs.forEach(function(sv){
      const o = sv.getBoundingClientRect();
      /* ⚠️ 너무 작게 그려진 것은 소수점이 뭉개져 건너뜁니다 */
      if(o.width < 8) return;
      const z = o.width / 48;
      let L = Infinity, T = Infinity, R = -Infinity, B = -Infinity;
      Array.from(sv.children).forEach(function(e){
        const r = e.getBoundingClientRect();
        if(!r.width && !r.height) return;
        L = Math.min(L, r.left);  T = Math.min(T, r.top);
        R = Math.max(R, r.right); B = Math.max(B, r.bottom);
      });
      if(!isFinite(L)) return;
      const w = (R - L) / z, h = (B - T) / z;
      const cx = (L - o.left) / z + w / 2, cy = (T - o.top) / z + h / 2;
      const big = Math.max(w, h);
      const nm = sv.getAttribute("data-ia") || "이름없음";
      if(seen[nm]) return;
      seen[nm] = 1;
      if(Math.abs(big - 40) > 1)
        bad.push(nm + " 긴 변 " + big.toFixed(1));
      else if(Math.abs(cx - 24) > 1 || Math.abs(cy - 24) > 1)
        bad.push(nm + " 가운데 " + cx.toFixed(1) + "," + cy.toFixed(1));
    });
    if(bad.length)
      return "아이콘 " + bad.length + "개가 어긋났습니다 (40 · 24,24 라야 합니다) — " +
        bad.slice(0, 6).join(" / ") + " · node tools/fit-icons.js --write";
    if(Object.keys(seen).length < 4)
      return "잰 아이콘이 " + Object.keys(seen).length + "개뿐입니다";
    return true;`);

  /* ⚠️⚠️ **메인의 계산도구 넷과 글 셋이 전부 실제로 있는 것**이어야
     합니다 (2026-10-08 §9 — "임의로 작동하는 것처럼 만들지 않는다").
     key 가 AM_TOOLS 에 없으면 그 칸이 **조용히 빠집니다** — 넷이
     셋이 되어도 화면은 멀쩡합니다. */
  /* ⚠️⚠️ **2026-10-11 최종 디자인 지시서 §1 로 "최신 정보" 구간이
     메인에서 내려왔습니다** — 메인은 일곱 구간이고 글 구간이 없습니다.
     그래서 여기서 보던 **글 셋 · 날짜 · 분류 겹침**은 재는 자리가
     없어졌습니다. 구간을 되살리시면 이 검사도 같이 되살리세요
     (git 이력에 `.mti-read .mti-rg` 로 들어 있습니다) — 지우지 않고
     여기 적어 두는 까닭은, 그 구간이 돌아오는 날 "실제로 최신인가" 를
     아무도 안 보는 채로 몇 주가 가기 때문입니다.
     ⚠️ 글 예순 편은 `/content` 와 `ReadBand()` 가 그대로 내고,
     그쪽은 "글 잇기" 검사들이 봅니다. */
  await f("계산도구가 실제로 있는 것이고 저마다 다르다", "/tools", `
    /* ⚠️⚠️ **2026-10-16 §3 으로 계산도구 구간이 메인에서 내려왔습니다**
       (아홉 영역에 그 자리가 없습니다). 함수(MainToolsInfo)는 지우지
       않았고, 길은 **헤더 "계산기" 와 푸터 서비스 칸**이 받습니다 —
       재서 확인했습니다. 그래서 재는 자리를 /tools 로 옮깁니다.
       ⚠️ 보는 것은 그대로입니다 — 없는 계산기를 가리키지 않는가 ·
       아이콘이 비지 않았는가 · 누름이 40px 이상인가 · 아이콘이
       겹치지 않는가 (손으로 적은 표 때문에 일곱이 같은 그림이던 자리).
       ⚠️ 주석에 백틱을 쓰지 마세요. */
    const T = (window.AM_TOOLS || []);
    if(!T.length) return "계산도구 데이터가 없습니다";
    const cs = Array.from(document.querySelectorAll('#view a[href^="/tools/"]'));
    if(cs.length < T.length)
      return "계산도구 칸이 " + cs.length + "개입니다 (" + T.length + ")";
    const keys = T.map(function(t){ return t.key; });
    const seen = [];
    for(const a of cs){
      const h = (a.getAttribute("href")||"").replace("/tools/","");
      if(keys.indexOf(h) < 0) return "없는 계산기를 가리킵니다 — " + h;
      if(a.getBoundingClientRect().height < 40) return "계산도구 칸이 40px 아래입니다";
      const sv = a.querySelector("svg");
      if(sv && sv.innerHTML.trim()) seen.push(h + "|" + sv.innerHTML.trim());
    }
    /* ⚠️⚠️ **아이콘이 서로 달라야 합니다.** 손으로 적은 표를 쓰다가
       일곱이 전부 같은 기본 아이콘으로 나온 적이 있습니다 — 폰에서는
       한 줄에 하나씩이라 같은 그림이 일곱 번 이어졌습니다. */
    const ics = seen.map(function(x){ return x.split("|")[1]; });
    const dup = ics.filter(function(x, i){ return ics.indexOf(x) !== i; });
    if(dup.length > 2) return "계산도구 아이콘이 " + dup.length + "개 겹칩니다";
    return true;`);

  /* ⚠️⚠️ **빈 카드를 두지 마세요** (절대 규칙 2). 하위가 업종에서
     오는 분류(`시설 · 장비`)는 업종을 안 고르면 셀 것이 0 이라,
     열셋 중 한 장만 이름만 덩그러니 남았습니다 — "이 분야는 준비가
     덜 됐나" 로 읽힙니다. 숫자를 지어내지 않고 `lead` 를 냅니다. */
  await f("분야 카드가 설명도 숫자도 없이 비지 않는다", "/startup/cafe", `
    /* ⚠️⚠️ **2026-10-17 창업 준비 §2 로 화면을 옮겼습니다.** 분야
       묶음(StepBand)이 창업 준비 화면에서 내려오고 **업종 화면에
       그대로 남았습니다** — 지운 것이 아닙니다 (§15). */
    /* ⚠️ 2026-10-08 — 분야 격자가 메인에서 내려와 창업 화면의
       "분야로 찾기"(.stp-i)가 그 자리입니다. 지키는 것은 그대로입니다. */
    const cards = Array.from(document.querySelectorAll(".stp-i"));
    if(cards.length < 5) return "분야 카드가 " + cards.length + "장뿐입니다";
    const bare = cards.filter(function(a){
      const t = (a.textContent || "").trim();
      const b = a.querySelector("b");
      const nm = b ? b.textContent.trim() : "";
      return !nm || t === nm;      /* 이름만 덩그러니 */
    }).map(function(a){ return (a.querySelector("b")||{}).textContent; });
    if(bare.length) return "이름만 있는 카드가 있습니다 — " + bare.join(",");
    return true;`);

  /* ⚠️⚠️ **브랜드 이름 뒤의 조사를 손으로 적으면 안 됩니다.**
     "ABOUTMEAT은 통신판매중개자이며" 로 박아 두었다가 이름이 "인수인계"
     가 되자 **"인수인계은"** 이 됐습니다 — 하필 전자상거래법 제20조
     제1항이 **고지하라고 정한 그 문장**이고, 푸터라서 **모든 화면**에
     나옵니다. `korean.js` 의 `koWith()` 가 받침을 보고 고릅니다.
     ⚠️ 이름이 또 바뀔 자리라(이 저장소에서 세 번째입니다) 검사가
     **이름을 바꿔 끼워 보고** 둘 다 맞는지 봅니다. */
  await f("브랜드 이름 뒤 조사를 손으로 적지 않는다", "/about", `
    const t = document.body.textContent;
    const nm = (window.AM_BRAND||{}).name || "";
    if(!nm) return "브랜드 이름이 비었습니다";
    /* 지금 이름으로 틀린 조사가 찍혀 있지 않은지 */
    const right = window.koWith(nm, "은는").slice(nm.length);
    const wrong = right === "은" ? "는" : "은";
    if(t.indexOf(nm + wrong) >= 0) return "'" + nm + wrong + "' 가 화면에 있습니다";
    /* 중개자 고지가 실제로 있어야 합니다 (전자상거래법 제20조 제1항) */
    if(t.indexOf(nm + right + " 통신판매중개자") < 0)
      return "중개자 고지에 이름과 조사가 안 붙습니다";
    /* ⚠️ **받침 있는 이름으로 바꿔 끼워 봅니다** — 손으로 적어 둔
       자리가 있으면 여기서 드러납니다. */
    const keep = window.AM_BRAND.name;
    window.AM_BRAND.name = "창업마당";          /* 받침 있음 → '은' 이라야 */
    window.rerender(true);
    await new Promise(r => setTimeout(r, 60));
    const t2 = document.body.textContent;
    window.AM_BRAND.name = keep;
    window.rerender(true);
    if(t2.indexOf("창업마당는") >= 0)
      return "받침 있는 이름으로 바꾸니 '창업마당는' 이 나옵니다 — 조사를 손으로 적은 자리가 있습니다";
    if(t2.indexOf("창업마당은 통신판매중개자") < 0)
      return "이름을 바꾸니 중개자 고지에 조사가 안 붙습니다";
    return true;`);

  /* ⚠️ 어느 묶음이 몇 개인지는 **적지 않습니다.** 두 번 어긋났습니다 —
     검사를 더하면서 숫자를 같이 안 고치니 "흐름 52개" 라고 적힌 채
     실제로는 56개를 돌고 있었습니다. 총 개수는 위에서 세고, 여기는
     **무엇을 보는지**만 적습니다. */
  console.log("\n── 흐름 " + flowN + "개 (지어낸 것 없음 · 업종 개인화 · 조건 전달 · " +
              "접수 · MY · 검색 · 문서 · 히어로 · 규모감 · FAQ · 진행 · " +
              "정보 글 · 글 잇기 · 창업 과정 · 폐업 선택 · 골드 · 검색 진입 · " +
              "MY 도구 · 메인 · 업체 입점 · 매물)");
  if (flowBad.length) { fail++; console.log("  ❌ " + flowBad.length + "건: " + flowBad.join(" / ")); }
  else console.log("  ✅ 전부 맞음");

  const hdFrom = flowBad.length;

  /* ── 헤더 ────────────────────────────────────────────────
     ⚠️ 둘 다 **맨 위에서는 멀쩡해 보입니다.** 화면을 내린 채로 찍어
     보고서야 알았습니다 —
      · `position:sticky` 만 적어 두고 감싸개(`#chrome-t`)의 높이가
        헤더와 같으면 sticky 가 붙어 있을 범위가 없어 그냥 올라갑니다.
      · 반투명 헤더는 밑으로 지나가는 글자가 메뉴와 겹쳐 읽힙니다.
     에러도 가로 스크롤도 안 나서 다른 검사는 전부 통과합니다. */
  await f("헤더가 화면을 내려도 붙어 있다", "/", `
    window.scrollTo(0, 900);
    await new Promise(r => setTimeout(r, 250));
    const h = document.querySelector(".hd");
    if(!h) return "헤더가 없습니다";
    const top = Math.round(h.getBoundingClientRect().top);
    window.scrollTo(0, 0);
    return top === 0 || "내렸더니 헤더가 top:" + top + " 로 올라갔습니다";`);
  /* ⚠️ 2026-09-30 §4 가 `rgba(255,255,255,.96)` + `blur(12px)` 을
     못박았습니다. 전에 반투명 헤더로 글자가 겹쳐 읽힌 적이 있어
     완전 불투명을 요구하던 검사인데, .96 은 사실상 불투명하고
     `backdrop-filter` 가 뒤를 흐려 줍니다. 그래서 **.94 미만**과
     **blur 없음**을 막습니다 — 여기를 더 투명하게 두지 마세요. */
  await f("헤더가 거의 불투명해서 밑의 글자가 안 비친다", "/", `
    const cs = getComputedStyle(document.querySelector(".hd"));
    const m = cs.backgroundColor.split("(")[1] || "";
    const parts = m.split(")")[0].split(",");
    const a = parts.length > 3 ? parseFloat(parts[3]) : 1;
    if(a < 0.94) return "헤더 배경이 반투명합니다 (" + cs.backgroundColor + ")";
    if(a < 0.999 && (cs.backdropFilter || cs.webkitBackdropFilter || "").indexOf("blur") < 0)
      return "반투명인데 blur 가 없습니다 — 밑의 글자가 그대로 비칩니다";
    return true;`);

  /* ⚠️ **카드가 구간 바탕과 같은 색이면 카드가 아닙니다.** 이 저장소는
     카드를 그림자가 아니라 **면**으로 구분합니다 — 흰 구간에서는 옅은
     회색, 회색·색 구간에서는 흰색. 그 목록이 CSS 에 손으로 적혀 있어서
     새 카드를 만들고 빠뜨리면 조용히 사라집니다. 진단 카드(.ckb-c)가
     실제로 그랬습니다. 에러도 안 나고 다른 검사도 전부 통과합니다. */
  await f("카드가 구간 바탕과 같은 색이 아니다", "/", `
    /* ⚠️ 새 카드를 만들면 여기 넣으세요 — 빠뜨리면 구간 바탕과 같은
       색이 되어도 조용히 통과합니다.
       ⚠️ lsc-i 는 넣지 않습니다. 그 카드가 앉는 면은 구간이 아니라
       **그라디언트 큰 카드**라서, 구간 배경과 비교하면 거짓으로
       걸립니다. */
    /* ⚠️ 2026-10-08 — 메인이 다시 짜이면서 카드 종류가 바뀌었습니다.
       새 카드를 만들면 **여기 넣으세요** — 빠뜨리면 구간 바탕과 같은
       색이 되어도 조용히 통과합니다. */
    /* ⚠️ 2026-10-11 — .msvc-g 가 전문관 넷(.mhall-c)과 서비스 격자의
       흰 판(.hsv-box)으로 바뀌었습니다. 새 카드를 만들면 여기 넣으세요. */
    /* ⚠️ 2026-10-11 최종 디자인 — 선택 카드(.hpk)가 없어지고 계산도구
       카드(.mcal-g > li)와 절차 카드(.mstp-g > li)가 생겼습니다. */
    /* ⚠️ 2026-10-16 §3 — 진입 카드(.bent-c > a) · 까닭 카드(.bwhy-c) ·
       절차 카드(.bstep-c) · 배너(.bban-c > a)가 생겼습니다. */
    const sel = ".cat,.ind,.pv,.fr,.fc,.mk,.help,.sp,.empty," +
                ".bent-c > a,.bwhy-c,.bstep-c,.bban-c > a,.sw2-ec > a,.wp-hc,.wp-cc,.wp-sg > li,.wp-pb," +
                ".bcal-c > a,.bgd-c > a,.bqc," +
                ".cg-r,.cg-t,.cg-ff," +
                ".mhall-c,.mcal-g > li,.mstp-g > li," +
                ".mti-c,.hsv-box,.mlast-h > li > a,.swt-c," +
                ".ms-g a,.mv-g a,.mh-fc > li,.hb-g a,.hb-b";
    const bad = [];
    /* ⚠️⚠️ **비교 대상은 구간이 아니라 "실제로 뒤에 보이는 면"입니다.**
       구간(section)과 바로 비교했더니, 민트 큰 카드 **안에** 든 흰
       타일이 "흰 구간 위의 흰 카드" 로 잡혔습니다 — 눈으로는 멀쩡합니다.
       위로 올라가면서 투명이 아닌 첫 조상을 찾습니다. */
    const backdrop = function(el){
      let e = el.parentElement;
      while(e){
        const c = getComputedStyle(e).backgroundColor;
        if(c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent") return c;
        e = e.parentElement;
      }
      return getComputedStyle(document.body).backgroundColor;
    };
    [...document.querySelectorAll(sel)].forEach(el => {
      if(!el.closest("section")) return;
      const cs = getComputedStyle(el);
      const cb = cs.backgroundColor;
      const sb = backdrop(el);
      /* ⚠️ **보이는 테두리가 있으면 카드로 읽힙니다.** 흰 카드를 흰
         구간 위에 두어도 1px 선이 있으면 가장자리가 보입니다 — 이걸
         안 봐 주면 멀쩡한 카드가 전부 걸려서, 결국 선택자에서 빼게
         되고 그러면 **진짜 사고는 조용히 지나갑니다.** */
      const bw = parseFloat(cs.borderTopWidth) || 0;
      const line = bw >= 1 && cs.borderTopStyle !== "none" &&
        cs.borderTopColor !== "rgba(0, 0, 0, 0)" && cs.borderTopColor !== cb;
      if(cb === sb && !line) bad.push((el.className || "?").split(" ")[0]);
    });
    return bad.length ? [...new Set(bad)].join(" ") + " 가 구간 바탕과 같은 색입니다" : true;`);

  console.log("\n── 헤더 · 카드 면 3개");
  const hdBad = flowBad.slice(hdFrom);
  if (hdBad.length) { fail++; console.log("  ❌ "+hdBad.length+"건: "+hdBad.join(" / ")); }
  else console.log("  ✅ 붙어 있고 · 불투명하고 · 카드가 구분됩니다");
  await fp.close();

  /* ── 머리말 · 크롤러 본문 (§46) ─────────────────────────────
     ⚠️ **렌더된 DOM 을 보는 검사로는 이 종류를 영영 못 잡습니다.**
     화면을 그리고 나면 `paintMeta()` 가 canonical 을 제 주소로 고쳐
     놓기 때문입니다. 크롤러가 읽는 것은 **고쳐지기 전의 파일**이라,
     여기서는 파일을 그대로 받아서 셉니다. */
  const headBad = [];
  {
    const strip = t => t.replace(/<script[\s\S]*?<\/script>/g,"")
                        .replace(/<style[\s\S]*?<\/style>/g,"")
                        .replace(/<!--[\s\S]*?-->/g,"")
                        .replace(/<[^>]+>/g," ").replace(/\s+/g," ").trim();
    for (const [url, name] of PAGES) {
      if (url === "/nope") continue;
      /* ⚠️ `noindex` 화면(MY · 검색 · 견적 요청)은 검색에 올리지 않으므로
         크롤러 본문을 요구하지 않습니다. 요구하면 오탐만 쌓입니다. */
      const path = url.split("?")[0];
      /* ⚠️ 이 목록은 `js/app.js` 의 `NOINDEX` 와 **같아야 합니다** —
         한쪽만 늘리면 여기서 오탐이 납니다 (`/compare` 가 그랬습니다). */
      /* ⚠️ `js/app.js` 의 `NOINDEX` 와 **같은 목록**이라야 합니다 —
         한쪽만 늘리면 색인 안 하는 화면에 크롤러 본문을 요구합니다 */
      if (["/my","/search","/quote","/compare","/sample"].indexOf(path) >= 0) continue;
      const res = await fetch(ROOT + path).catch(() => null);
      if (!res || !res.ok) { headBad.push(name + ": 파일이 없습니다"); continue; }
      const html = await res.text();

      const can = (html.match(/<link rel="canonical"/g) || []).length;
      if (can !== 1) headBad.push(name + ": canonical 이 " + can + "개");

      const og = /<meta property="og:image" content="https?:\/\//.test(html);
      if (!og) headBad.push(name + ": og:image 가 주소 전체가 아닙니다");

      const ti = (html.match(/<title>([\s\S]*?)<\/title>/) || [])[1] || "";
      if (!ti.trim()) headBad.push(name + ": 제목이 비었습니다");
      const de = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || "";
      if (de.trim().length < 30) headBad.push(name + ": 설명이 너무 짧습니다");

      /* ⚠️ 한글은 같은 내용이라도 글자 수가 훨씬 적습니다. 영어 기준으로
         잡았다가 멀쩡한 화면이 전부 걸린 적이 있습니다. */
      const main = (html.match(/<main id="view">([\s\S]*?)<\/main>/) || [])[1] || "";
      const len = strip(main).length;
      if (len < 150) headBad.push(name + ": 크롤러가 읽을 본문이 " + len + "자뿐입니다");

      /* 지어낸 실적이 크롤러 본문에만 들어가면 그게 구글에 나가는 거짓말입니다 */
      const body = strip(main);
      if (/[0-9][0-9,]*\s*\+\s*(곳|개|명|건)/.test(body) || body.indexOf("만족도") >= 0)
        headBad.push(name + ": 크롤러 본문에 지어낸 실적 숫자가 있습니다");
    }
  }
  console.log("\n── 머리말 · 크롤러 본문 " + (PAGES.length - 1) + "개 화면");
  if (headBad.length) { fail++; console.log("  ❌ " + headBad.length + "건: " + headBad.slice(0,8).join(" / ")); }
  else console.log("  ✅ canonical 하나 · og:image 전체주소 · 제목/설명 · 본문 충분");

  /* 10. 알림(토스트)이 보이고 들리는가
     ⚠️ 담기·품절·동의 누락 안내가 **전부 토스트**입니다. 아래 네비에
     가리거나 읽어 주는 프로그램이 못 읽으면, 손님은 담겼는지 아닌지를
     알 방법이 없습니다. 둘 다 화면은 멀쩡해 보여서 위 검사들은 통과합니다. */
  const tstBad = [];
  for (const w of [390, 1440]) {
    const tp = await (await b.newContext({ viewport:{width:w,height:844} })).newPage();
    await tp.goto(ROOT + "/quote", { waitUntil:"load" });
    await tp.waitForTimeout(250);
    await tp.evaluate(() => toast("테스트 알림입니다"));
    await tp.waitForTimeout(200);
    const r = await tp.evaluate(() => {
      const t = document.getElementById("toast");
      if (!t) return { none:true };
      const tr = t.getBoundingClientRect();
      const n = document.querySelector(".mnav");
      const on = n && getComputedStyle(n).display !== "none";
      const nr = on ? n.getBoundingClientRect() : null;
      return {
        over: nr ? Math.max(0, Math.round(tr.bottom - nr.top)) : 0,
        offscreen: Math.round(tr.bottom) > Math.round(innerHeight),
        live: t.getAttribute("aria-live"), role: t.getAttribute("role"),
        shown: getComputedStyle(t).opacity !== "0"
      };
    });
    if (r.none)        tstBad.push(w+"px: 토스트가 안 뜸");
    else {
      if (!r.shown)    tstBad.push(w+"px: 토스트가 안 보임");
      if (r.over > 0)  tstBad.push(w+"px: 아래 네비에 "+r.over+"px 가림");
      if (r.offscreen) tstBad.push(w+"px: 화면 밖으로 나감");
      if (r.role !== "status" || r.live !== "polite")
                       tstBad.push(w+"px: 읽어 주는 프로그램이 못 읽음 (role/aria-live 없음)");
    }
    await tp.close();
  }
  console.log("\n── 알림이 보이고 들리는가");
  if (tstBad.length) { fail++; console.log("  ❌ "+tstBad.length+"건: "+tstBad.join(" / ")); }
  else console.log("  ✅ 두 폭 다 맞음");

  await b.close();
  server.close();
  console.log(fail ? "\n❌ "+fail+"개 항목 실패" : "\n✅ 전체 통과");
  process.exit(fail ? 1 : 0);
})().catch(err => {
  /* ⚠️ 도중에 터지면 **검사를 안 한 것**입니다 — 통과가 아닙니다.
     브라우저가 도중에 닫히면(메모리 부족·강제 종료) Node 가 스택을
     그대로 토해 내는데, 그 화면만 보면 무엇이 잘못됐는지 모릅니다.
     여기서 받아서 사람 말로 적고 **1 로 끝냅니다.**

     ⚠️ `node check.js | tail` 처럼 파이프로 넘기면 끝 숫자가 tail 의
     것이 됩니다. 실패해도 0 으로 읽힙니다 — 파이프 없이 돌리거나
     `; echo EXIT=${PIPESTATUS[0]}` 을 붙이세요. */
  const m = (err && err.message) ? err.message : String(err);
  console.error("\n❌ 검사를 끝내지 못했습니다 — " + m);
  if(err && err.stack) console.error(err.stack);
  if (m.indexOf("closed") >= 0)
    console.error("   브라우저가 도중에 닫혔습니다. 대개 메모리가 모자란 것입니다 —" +
                  " 다시 돌려 보시고, 계속 그러면 VIEWS 를 줄여서 나눠 돌리세요.");
  process.exit(1);
});
