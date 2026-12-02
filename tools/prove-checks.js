#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════
   검사가 **실제로 잡는지** 확인합니다 (playwright 필요)

     node tools/prove-checks.js

   ⚠️ 이 저장소에서 통과만 하고 아무것도 안 잡는 검사를 **세 번**
   만들었습니다. `check.js` 가 초록불이라는 것은 "검사가 통과했다" 이지
   "검사가 일을 한다" 가 아닙니다. 그래서 여기서 화면을 **일부러
   되돌려 놓고** 그 검사가 실패로 바뀌는지 봅니다.

   새 검사를 넣으면 아래 `CASES` 에 한 줄을 같이 넣으세요 —
     [검사 이름, 일부러 망가뜨리는 JS]
   이름은 `check.js` 의 `await f("…")` 이름과 **글자 그대로** 같아야
   합니다.

   ⚠️ **이건 검사가 아니라 검사를 검사하는 도구입니다.** 화면이
   멀쩡한지는 `node check.js` 가 봅니다.
   ════════════════════════════════════════════════════════════════════ */
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const http=require("http"), fs=require("fs"), path=require("path");
const MIME={".html":"text/html;charset=utf-8",".js":"text/javascript;charset=utf-8",
 ".css":"text/css;charset=utf-8",".json":"application/json",".svg":"image/svg+xml",
 ".jpg":"image/jpeg",".png":"image/png",".ico":"image/x-icon",".txt":"text/plain",".xml":"application/xml"};
const PORT=8321, ROOT="http://localhost:"+PORT;
const srv=http.createServer((rq,rs)=>{let p=decodeURIComponent(rq.url.split("?")[0]);
 let f=path.join(process.cwd(),p);
 if(!fs.existsSync(f)||fs.statSync(f).isDirectory()) f=path.join(f,"index.html");
 if(!fs.existsSync(f)){f=path.join(process.cwd(),"404.html");rs.statusCode=404;}
 rs.setHeader("content-type",MIME[path.extname(f)]||"application/octet-stream");
 rs.end(fs.readFileSync(f));});

const src = fs.readFileSync("check.js","utf8");
const guards = {};
for(const m of src.matchAll(/await f\("([^"]+)",\s*"([^"]*)",\s*`([\s\S]*?)`\);/g))
  /* ⚠️ check.js 는 이 글을 **백틱 문자열**로 넘깁니다. 파일에 적힌
     \\d 는 그때 \d 가 됩니다 — 여기서도 똑같이 한 겹 벗겨야
     같은 코드를 돌리는 것입니다. 안 벗기면 정규식이 아무것도 못
     찾아서 "검사가 멀쩡한데도 실패" 로 보입니다. */
  guards[m[1]] = { url:m[2], body:eval("`" + m[3] + "`") };

const CASES = [
  /* ⚠️⚠️ 2026-10-25 §10 — 신청 화면의 단계 안내를 **손으로 적은 말**로
     바꿔 봅니다. 그러면 제휴가 붙은 날에도 "아직 없습니다" 가 남습니다
     (이 저장소가 CLAUDE.md 의 "아직 안 된 것" 표에서 겪은 자리). */
  /* ⚠️ `CASES` 는 **[이름, 되돌리는 코드]** 짝입니다 — 객체로 적었다가
     `.for is not iterable` 로 터졌습니다. */
  ["신청 화면이 지금 어느 단계인지 센 값으로 말한다",
   `window.QuoteStage = function(){
      return '<p class="note-box qt-stage"><b>지금 등록된 제휴업체는 없습니다.</b> ' +
             '손으로 적어 둔 말이라 업체가 생겨도 안 바뀝니다.</p>';
    };
    var el = document.querySelector(".qt-stage");
    if(el) el.outerHTML = window.QuoteStage();`],
  /* ══ 2026-10-25 §4 — 접수 실패 때 대체 연락 수단 ═══════════════
     그 줄을 **만들지 않는** 꼴로 되돌립니다 (복사 단추만 있던 때). */
  ["접수가 실패하면 적은 내용과 대체 연락 수단을 낸다",
   `window.sendFail = function(failId, again, body, msg){
      var box = document.getElementById(failId); if(!box) return;
      box.innerHTML = '<div class="notice-bad"><b>지금은 접수되지 않았습니다.</b>'+
        '<p>적어 주신 내용은 <b>그대로 남아 있습니다.</b></p>'+
        '<button type="button">적은 내용 복사</button></div>';
    };`],

  /* ══ 2026-10-25 P0 — 사업자 정보가 채워도 안 나오던 자리 ══════════
     푸터 렌더러를 **그때 꼴 그대로**(B.name · B.bizNo · B.mailOrderNo ·
     B.addr) 되돌려 놓습니다. 그러면 채워도 네 줄이 안 나옵니다.
     ⚠️ 그리는 함수를 바꿔치기하는 되돌리기가 보통은 안 먹습니다(검사가
     이미 그려진 뒤에 도니까요) — 여기는 **검사가 스스로 다시 그리기**
     때문에 먹습니다. */
  ["사업자 정보를 채우면 푸터에 일곱 줄이 실제로 나온다",
   `window.paintBiz = function(){
      var B = window.WOW_BIZ || {}, box = document.getElementById("ft-biz");
      if(!box) return;
      var rows = [["상호", B.name], ["대표", B.ceo],
                  ["사업자등록번호", B.bizNo], ["통신판매업신고", B.mailOrderNo],
                  ["주소", B.addr], ["문의", B.email], ["전화", B.phone]]
                 .filter(function(r){ return r[1]; });
      box.innerHTML = rows.map(function(r){
        return "<span>" + r[0] + " " + r[1] + "</span>"; }).join("");
    };`],

  /* ══ 2026-10-21 — 새로고침하면 맨 위에서 시작한다 ════════════════
     ⚠️ 브라우저가 되돌려 놓는 것을 다시 켜 봅니다. 화면은 한 픽셀도
     안 바뀌고 **새로고침할 때만** 달라지는 종류라, 되돌리기를 안 넣으면
     그 한 줄이 지워져도 아무도 모릅니다. */
  ["새로고침하면 맨 위에서 시작한다",
   `try{ history.scrollRestoration = "auto"; }catch(e){}`],

  /* ══ 2026-10-20 전체 고도화 — 되돌리기 다섯 ═══════════════════
     ⚠️⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — 그리는 함수를 바꿔치기
     하면 화면은 그대로라 "검사가 안 잡는다" 로 보입니다. DOM 을
     직접 건드리고, **집을 요소가 실제로 있는 화면**에서 합니다. */

  /* PART 10-2 — 탭 숫자를 손으로 적으면 글을 한 편 쓸 때마다
     어긋납니다. 하나를 엉뚱한 수로 바꿔 봅니다. */
  ["글 목록 거르개 숫자가 센 값이다",
   `var c = document.querySelectorAll(".chip-g-fil .chip")[1];
    if(c) c.textContent = "창업 준비 999";`],

  /* PART 10-3 — "작동하지 않는 검색창은 추가하지 않는다."
     칸은 두고 **거르는 일만** 없애 봅니다. */
  ["가이드 검색이 실제로 거른다",
   `window.ctFind = function(){};`],

  /* PART 11-3 — 답이 처음부터 펼쳐져 있으면 아코디언이 아닙니다. */
  ["FAQ 가 접혔다 펴진다",
   `[].slice.call(document.querySelectorAll(".faq-a")).forEach(function(e){
      e.hidden = false; });`],

  /* PART 11-2 — 비어 있는 카테고리 칩을 하나 끼워 넣어 봅니다
     (눌러 보면 아무것도 없는 칸입니다 · 절대 규칙 2). */
  ["FAQ 카테고리가 센 값이고 빈 칸이 없다",
   `var ul = document.querySelector(".chip-g-fil");
    if(ul){ var li = document.createElement("li");
      li.innerHTML = '<a class="chip" href="/faq?c=etc">기타 0</a>';
      ul.appendChild(li); }`],

  /* PART 9-2 — 그 자리에서 고를 수 있어야 합니다. 체크칸을 **링크로**
     되돌려 봅니다 (전에 그랬던 꼴입니다). */
  ["계산 결과에서 서비스를 바로 고를 수 있다",
   `[].slice.call(document.querySelectorAll("#pick .pk-ck")).forEach(function(e){
      if(e.parentNode) e.parentNode.removeChild(e); });`],

  /* ══ 2026-10-11 전면 감사 1차 — 로그인 ═════════════════════════
     ⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — 그려 두고 DOM 을 건드립니다.
     "로그인이 설정되기 전에는 아무것도 안 낸다" 를 어기는 가장 흔한
     꼴이 **미리 만들어 둔 로그인 단추**입니다 (§30-7). */
  ["MY: 로그인이 설정되기 전에는 아무것도 안 낸다",
   `var b = document.getElementById("my-db");
    if(b){ b.hidden = false;
      b.innerHTML = '<div class="w"><p>로그인 준비 중</p></div>'; }`],
  /* ⚠️⚠️ 토큰을 안 보내면 로그인해도 영영 signedIn:false 입니다 —
     에러도 안 나고 화면도 멀쩡해서 **구간이 그냥 안 보일 뿐**입니다. */
  ["MY: 토큰이 있으면 Authorization 을 보낸다",
   `window.amAuthHeaders = function(){ return {}; };`],
  /* ══ 2026-10-17 창업 준비 전문관 — 고르고 · 담기고 · 한 번에 ═══
     ⚠️⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — 그리는 함수를 바꿔치기
     하면 화면은 그대로라 "검사가 안 잡는다" 로 보입니다 (이 저장소가
     열 번 겪은 자리). DOM 을 직접 건드립니다.
     ⚠️ 집을 요소가 **실제로 있는 화면**에서 해야 합니다 — 없는 것을
     집으면 되돌리기가 터지고, 그것도 "안 잡는다" 로 보입니다. */

  /* ══ 2026-10-18 전체 점검 §3 — 네 전문관이 같은 프레임 ════════
     ⚠️⚠️ **넷을 나란히 재는 검사**라 되돌리기도 넷을 다 걸어야 하는데,
     셋은 같은 꼴이라 **제일 늦게 들어온 양도양수** 하나로 봅니다 —
     그 화면에서만 통하는 자리를 집지 않고 **공통 조각**(계산도구
     구간 · 바구니의 신청 단추)을 집기 때문에 넷 다 같이 지켜집니다.
     ⚠️ 집을 요소가 **실제로 있는 화면**이라야 합니다 (이 저장소가
     "되돌리기가 없는 요소를 집었다" 로 열한 번 겪은 자리). */
  ["전문관 공통 여덟 — /transfer",
   `var c = document.querySelector(".sec-calc");
    if(c && c.parentNode) c.parentNode.removeChild(c);`],
  /* ⚠️⚠️ **쪽(side)이 틀리면 엉뚱한 업체를 찾습니다** — 이 저장소가
     ops 와 transfer 로 두 번 겪은 자리라 따로 재 봅니다. */
  /* 2026-11-29 — 하단 '다른 것도 준비하고 계신가요?' 구역이 되살아나면 걸려야 합니다 */
  ["전문관 공통 여덟 — /startup",
   `var x = document.createElement("section"); x.className = "sec jyb";
    document.getElementById("view").appendChild(x);`],
  ["전문관 공통 여덟 — /closure",
   `var b = document.getElementById("pk-bar-go");
    if(b) b.setAttribute("href", "/quote?side=start");`],

  /* ① 구간 하나를 빼 봅니다 (§2 여섯 영역) */
  /* 2026-11-24 — 요약 그리기를 끊어 봅니다 (고르면 요약이 안 섬) */
  /* 2026-12-02 — 품목을 서비스 바구니에 담게 되돌려 봅니다 (한 신청에 서비스 하나가 깨짐) */
  ["집기 매입 상담은 품목을 집기 처분 한 건의 상세로 넘긴다",
   `[].slice.call(document.querySelectorAll(".asp-x")).forEach(function(x){
      x.addEventListener("change", function(){ if(window.pickToggle) pickToggle("asset/" + (x.value === "coffee" ? "espresso" : "fridge"), x); }); });`],
  /* 2026-11-24 — 폰 머리의 '내 업종 준비 보기' 를 지워 봅니다 */
  ["창업 머리에서 업종 고르기로 가는 길이 폰에도 있다",
   `var a = document.querySelector(".ctop .cg-b2"); if(a) a.remove();`],
  /* 2026-11-24 — 점검표 항목 하나를 지워 봅니다 (고민 카드 단추가 없는 곳을 가리키게) */
  ["운영 고민 카드마다 계산 · 점검 단추가 실제 목적지로 간다",
   `var r = document.getElementById("ock-row-labor"); if(r) r.remove();`],
  /* 2026-11-24 — 0건 안내가 조건 칩을 안 내게 해 봅니다 */
  ["매물 0건이 조건 탓인지 전체 0건인지 가르고 다시 찾는 길을 낸다",
   `var o = window.MkZero; window.MkZero = function(x){ return o(x).replace(/mkz-x/g, "mkz-y"); };`],
  /* 2026-11-25 — 도움 카드를 옛날처럼 없는 자리로 되돌려 봅니다 */
  ["업종 폐업 화면의 링크가 없는 자리를 가리키지 않는다",
   `var a = [].slice.call(document.querySelectorAll("#view a.help")).filter(function(x){ return x.textContent.indexOf("여러 곳 견적") >= 0; })[0];
    if(a){ a.setAttribute("href", "#pick"); a.removeAttribute("onclick"); }`],
  ["창업 준비가 §2 의 여섯 영역이다",
   `var b = document.querySelector("#view section.clpf");
    if(b && b.parentNode) b.parentNode.removeChild(b);`],

  /* ② ⚠️⚠️ **색만으로 선택을 표시**해 봅니다 (§3-1 · §14 가 금지).
     체크 표시를 지우면 색을 못 가리는 분께 상태가 안 보입니다. */
  ["담아 둔 서비스는 남고 신청은 서비스 하나씩 간다",
   `var old = window.pickPaint;
    window.pickPaint = function(){
      old();
      [].slice.call(document.querySelectorAll("[data-pick]")).forEach(function(e){
        e.checked = false; });
    };`],

  /* ③ ⚠️⚠️ **저장만 했는데 접수된 것처럼** 적어 봅니다 (§4 · 절대 규칙 5) */
  ["임시저장이 접수가 아니라고 말한다",
   `var p = document.querySelector(".q-draft .q-draft-t span");
    if(p) p.innerHTML = "<b>지금 적은 조건을 저장해 두실 수 있습니다.</b>";`],

  /* ══ 2026-10-18 매장 운영 전문관 2차 ═══════════════════════════ */

  /* ① 고르는 자리를 **둘**로 만들어 봅니다 (§2 가 "하나" 라고 적었습니다) */
  ["매장 운영이 §2 의 아홉 영역이다",
   `var s = document.querySelector(".clpf-sum");
    if(s && s.parentNode) s.parentNode.insertBefore(s.cloneNode(true), s);`],

  /* ② ⚠️⚠️ **대표 카드 머리에 체크칸을 달아 봅니다** (§4-4 가 금지한
     혼동 — 머리와 세부가 둘 다 담기면 하나를 골랐다고 생각하는데
     접수에는 둘이 실립니다) */
  ["운영은 세부까지 고르고 한 신청으로 간다",
   `var h = document.querySelector(".opg-h");
    if(h){ var i = document.createElement("input");
      i.type = "checkbox"; h.appendChild(i); }`],

  /* ③ ⚠️⚠️ **체크가 저희에게 가는 것처럼** 적어 봅니다 (§9 · 절대 규칙 5) */
  ["운영 체크리스트가 신청이 아니라고 말한다",
   `var n = document.querySelector(".opsck .sec-note");
    if(n) n.textContent = "체크해 두시면 담당자가 확인합니다.";`],

  /* ④ §5 — ⚠️⚠️ **0개인데 눌리는 단추**를 만들어 봅니다. 비활성을
     풀어 놓으면 아무것도 안 고른 채로 신청 화면까지 가서, 거기서
     무엇을 적어야 하는지를 손님이 들고 있어야 합니다. */
  /* 2026-11-24 — 0개인데 요약이 보이게 해 봅니다 (0개면 숨기기로 했습니다) */
  ["0개면 요약이 숨고 고르면 접힌 채 요약과 신청이 보인다",
   `var old = window.pickPaint;
    window.pickPaint = function(){ old(); var s = document.querySelector("#pick .clpf-sum"); if(s) s.hidden = false; };`],

  /* ⑤ §6-2 · §9 — ⚠️⚠️ **꺼져 있는데 서버로 보내게** 만들어 봅니다.
     로그인이 `auth:false` 인데 매 화면 왕복이 생기면, 손님은 아무것도
     못 얻은 채로 그만큼 느려집니다. */
  ["로그인이 꺼져 있으면 계정 저장을 묻지 않는다",
   `window.amStateTouch = function(){
      fetch("/api/deal", { method:"POST",
        headers:{ "content-type":"application/json" },
        body: JSON.stringify({ fn:"save_user_state", args:{} }) });
    };`],

  /* ⑥ §7-3 — ⚠️⚠️ **설정 전인데 사진 칸을 내게** 만들어 봅니다.
     올릴 데가 없는 칸은 고르고 눌렀다가 실패하는 길입니다. */
  ["버킷이 설정되기 전에는 사진 칸이 안 나온다",
   `window.amPhotoAfter = function(box){
      var w = document.createElement("div");
      w.className = "phup";
      w.textContent = "사진 고르기";
      box.appendChild(w);
    };`],

  /* ══ 2026-10-09 지시서 PART 4 — 창업 진단 넷 ═══════════════════ */
  /* ⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — DOM 을 직접 건드립니다.
     견적 링크에서 예산 · 일정을 떼면 "받아만 놓는 칸" 이 됩니다. */
  ["창업 진단 넷이 받아만 놓는 칸이 아니다",
   `var a = document.querySelector(".sask-r a[href^='/quote']");
    if(a) a.setAttribute("href", a.getAttribute("href")
      .replace(/&bud=[^&]*/, "").replace(/&when=[^&]*/, ""));`],
  /* ══ 2026-10-08 수익형 플랫폼 지시서 §6 ═══════════════════════ */
  /* ⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — DOM 을 직접 건드립니다
     (그리는 함수를 바꾸면 아무 일이 안 납니다 · 열 번째로 겪은 자리). */
  ["서비스마다 다르게 묻는다",
   `var b = document.querySelector(".rqf"); if(b) b.remove();`],
  ["칸이 없는 분류면 구간째 뺀다",
   `/* 분류를 안 고른 /quote 에 서비스별 구간을 억지로 만들어 둡니다 */
    var d = document.createElement("div"); d.className = "rqf";
    d.innerHTML = '<p class="rqf-h">억지로 넣은 구간</p>';
    document.querySelector("#q-f").prepend(d);`],
  ["빈 칸을 접수에 담지 않는다",
   `/* 0 을 빈 것으로 보는 옛 꼴로 되돌립니다 — 권리금 "무권리" 가
      사라지는 그 꼴입니다 */
    window.amDropEmpty = function(o){
      var out = {}, k;
      for(k in o) if(o[k]) out[k] = o[k];
      return out;
    };`],
  /* ⚠️⚠️ 금지 표현을 한 자리에 넣어 보면 걸려야 합니다 (2026-10-06
     마무리 지시서 §3). 이 저장소에서 "인기 검색어" → "추천 검색어" →
     "바로가기" 로 두 번 옮겼고, 서비스 제목도 하루에 두 번 오갔습니다.
     되돌아가는 것을 막는 것이 이 검사의 일입니다. */
  ["근거 없는 인기 · 추천 표현이 없다",
   /* ⚠️ 2026-10-11 — .msvc 가 전문관 구간(.mhall)으로 바뀌었습니다.
      없는 요소를 집으면 되돌리기가 **터져서** "검사가 안 잡는다" 로
      보입니다 — 이 저장소가 여덟 번 겪은 자리입니다. */
   /* ⚠️ 2026-10-13 §6 — 전문관 구간 머리말이 **h1** 이 됐습니다
      (히어로 두 판이 같은 무게라 h1 을 올릴 수 없어서입니다).
      h2 를 집으면 null 이라 되돌리기가 터집니다 — 아홉 번째. */
   `(document.querySelector(".mhall h1") ||
     document.querySelector(".mhall h2") ||
     document.querySelector("#view h1")).textContent =
       "사장님들이 많이 찾는 서비스";`],
  /* ══ 2026-10-06 2차 지시서 ══════════════════════════════════════ */
  /* 여정 화면의 카드를 고르개로 바꾸면 걸려야 합니다 — 그렇게 되면
     여정 네 화면에서 "눌러도 아무 데도 안 가는 카드" 가 됩니다.
     ⚠️ 되돌리기는 **그려진 뒤에** 돕니다. DOM 을 직접 건드립니다. */
  ["여정 카드가 실제로 그 여정 화면으로 간다",
   /* 2026-11-29 — 여정 카드가 빠져 상단 메뉴를 봅니다. 운영 메뉴를 엉뚱한 주소로 바꿔 봅니다 */
   `[].slice.call(document.querySelectorAll(".hd .gnb-a")).forEach(function(a){
      if(a.getAttribute("href") === "/operation") a.setAttribute("href", "/operationx");
    });`],
  /* 구간이 자기 톤을 숨기면 걸려야 합니다 — `.mjy` 가 꼭 그랬습니다
     (클래스로는 아무 말도 안 하고 CSS 로만 회색) */
  ["이웃한 두 구간이 붙어 보이지 않는다",
   `(function(){
      const S = document.querySelectorAll("#view > section");
      if(S.length < 3) return;
      /* 둘째를 첫째와 같은 색으로 — 클래스를 지우고 직접 칠합니다 */
      const c = getComputedStyle(S[0]).backgroundColor;
      S[1].className = S[1].className.replace(/sec-[a-z0-9]+/g, "");
      S[1].style.background = c;
      S[0].style.background = c;
    })();`],

  /* ══ 매물 내놓기 (/sell) ═══════════════════════════════════════ */
  /* 업종 · 지역을 안 막던 때로 돌려놓습니다 — 딱지에 별표만 붙여 두고
     안 막으면 빈 채로 들어오고, 그 매물은 거르개에서 빠집니다.
     ⚠️ 되돌리기는 **그려진 뒤에** 돕니다 — 보내는 함수를 감쌉니다
     (검사가 window.sellSend 를 그때 찾아 부르기 때문에 먹습니다). */
  ["매물 내놓기: 업종 · 지역 없이는 안 보낸다",
   `(function(){
      const real = window.sellSend;
      window.sellSend = function(ev){
        document.getElementById("sl-ind").value = "cafe";
        document.getElementById("sl-reg").value = "gyeonggi";
        return real(ev);
      };
    })();`],
  /* 무권리(0)가 빈 칸으로 떨어지던 꼴을 만들어 봅니다 — 적는 칸의
     id 를 바꿔 놓으면 값을 못 읽어 그 칸이 통째로 빠집니다. */
  ["매물 내놓기: 적은 조건이 매물 생김새로 나간다",
   `document.getElementById("sl-pm").id = "sl-pm-deleted";`],

  /* ══ 도구 열셋 (2026-10-05 V2 §16) ══════════════════════════════ */
  /* 묶음을 떼면 걸려야 합니다 — 떼면 목록에서 조용히 빠집니다 */
  ["도구 열셋이 저마다 묶음과 갈 곳을 가진다",
   `window.AM_TOOLS = (window.AM_TOOLS||[]).map(function(t){
      return t.key === "margin" ? Object.assign({}, t, { grp:"" }) : t; });`],
  /* 10년 한도를 걷어내면 25,000년이 숫자로 나옵니다 */
  ["권리금 계산이 사람이 못 받는 기간을 숫자로 내지 않는다",
   /* ⚠️⚠️ `PremiumRes` 를 바꿔치기해도 **아무 일이 안 납니다** —
      `tlWire()` 가 적는 함수를 만들 때 그 함수를 **값으로 잡아** 두기
      때문입니다. 적는 함수 쪽을 감싸야 합니다 (열 번째 "되돌리기가
      틀렸습니다"). */
   `window.premiumIn = (function(real){
      return function(k, val){
        real(k, val);
        const el = document.getElementById("tl-res");
        /* 한도를 안 보던 그때 — 300,000개월이 그대로 나왔습니다 */
        if(el) el.innerHTML = el.innerHTML.split("10년이 넘습니다").join("300,000개월");
      };
    })(window.premiumIn);`],
  /* 돌아오는 돈을 안 세면 걸려야 합니다 */
  ["폐업 예상비용이 돌아오는 돈을 같이 센다",
   `window.AM_CLOSE_IN = [];`],
  /* 내려간 업체를 기록에서 안 지우면 걸려야 합니다 */
  ["저장한 업체가 MY 로 이어진다",
   `window.MySaved = (function(real){
      return function(){
        /* 내려간 업체를 안 걸러 내던 그때 */
        const ids = window.amSaved();
        return '<div class="my-next"><h2>저장한 업체 ' + ids.length + '곳</h2></div>';
      };
    })(window.MySaved);`],
  /* 계산 결과에서 업체로 가는 길을 걷어내면 걸려야 합니다 */
  ["계산 결과에서 업체로 가는 길이 있다",
   `window.AM_TOOLS = (window.AM_TOOLS||[]).map(function(t){
      return t.key === "cost" ? Object.assign({}, t, { rel:[] }) : t; });`],
  /* 글 끝의 업체 수를 손으로 적어 넣으면 걸려야 합니다 */
  ["글 끝에 관련 서비스 · 업체 · 도구가 붙는다",
   `document.querySelectorAll(".cn-n").forEach(function(e){
      e.textContent = "인테리어 · 시공 분야에 등록된 업체 23곳";   /* 지어낸 숫자 */
    });`],
  /* 도구를 색인에서 빼면 걸려야 합니다 */
  ["검색이 도구와 여정도 찾는다",
   `window.AM_TOOLS = [];`],
  /* 체크칸을 카드(링크) 안으로 넣으면 걸려야 합니다 */
  ["업체 둘을 나란히 비교할 수 있다",
   `window.ProviderPickCard = function(p){
      /* 체크칸을 카드 안에 넣던 그때 — 링크 안의 누름입니다 */
      return '<div class="pv-w">' + window.ProviderCard(p).replace("</a>",
        '<label class="pv-ck"><input type="checkbox"><span>비교</span></label></a>') + '</div>';
    };`],
  /* 아무도 안 적은 칸을 채워 내면 걸려야 합니다.
     ⚠️ 이 검사는 **스스로 다시 그립니다**(업체를 끼워 넣으니까) —
     DOM 을 미리 고쳐 놓으면 그 그리기에 지워집니다. 그리는 함수를
     감싸야 합니다. */
  ["비교표는 안 적은 값을 지어내지 않는다",
   `window.PageCompare = (function(real){
      return function(){
        return real().split('<em class="cmp-no">\u2014</em>').join("빠름");
      };
    })(window.PageCompare);`],
  /* 예시 프로필을 손님 목록에 섞으면 걸려야 합니다 */
  ["예시 프로필이 손님 화면에 섞이지 않는다",
   `window.AM_PROVIDERS.push(window.amSample("provider"));`],
  /* 예시 딱지를 떼면 걸려야 합니다 */
  ["입점 화면의 예시는 예시라고 밝힌다",
   `document.querySelectorAll(".jn-ex-tag").forEach(function(e){ e.remove(); });`],
  /* ══ 여정 넷 (2026-10-05 V2) — 되돌려 보고 실제로 잡히는지 ══════ */
  /* 단계 하나를 두 여정에 넣으면 걸려야 합니다 */
  ["여정 넷이 단계 여섯을 빠짐없이 나눠 가진다",
   `window.AM_JOURNEYS = (window.AM_JOURNEYS||[]).map(function(j){
      /* 운영 여정이 매장 만들기까지 가져가 버린 그때 */
      return j.key === "operation" ? Object.assign({}, j, { stages:["operation","build"] }) : j; });`],
  /* 없는 하위 분류를 가리키면 걸려야 합니다 */
  ["운영 화면이 실제로 있는 분야로만 보낸다",
   `window.AM_OPS = (window.AM_OPS||[]).map(function(o){
      return o.name === "세무 · 기장" ? Object.assign({}, o, { sub:"없는하위" }) : o; });`],
  /* 인수 · 양도를 한쪽 색으로 칠하면 걸려야 합니다.
     ⚠️ 되돌리기는 **그릴 때가 아니라 그려진 뒤에** 돕니다 — 그리는
     함수를 바꿔치기해도 화면은 이미 그려져 있어서 아무 일이 안
     납니다 (그렇게 짰다가 "검사가 안 잡는다" 로 보였습니다).
     DOM 을 직접 건드립니다. */
  ["인수 · 양도는 한쪽으로 물들지 않고 두 길이 같은 무게다",
   `document.getElementById("view").className = "side-start";`],
  /* 걸음에서 갈 곳을 걷어내면 걸려야 합니다 */
  ["준비 과정의 걸음마다 갈 곳이 있다",
   `document.querySelectorAll(".pcs-ls").forEach(function(e){ e.innerHTML = ""; });`],
  /* ⚠️ 2026-10-06 2차 §8 로 그 자리가 EmptyGuide(.emg)가 됐습니다 —
     옛 클래스(.empty-rl)만 지우고 있어서 아무 일이 안 났습니다.
     ⚠️⚠️ **되돌리기가 옛 생김새를 지우고 있으면 검사는 늘 통과합니다.**
     화면을 고치면 되돌리기도 같이 보세요. */
  ["업체 0곳은 한 줄로 말하고 입점은 목록 아래에 둔다",
   `var j = document.querySelector(".pvs-join"); var n = document.querySelector(".pvs-none");
    if(j && n) n.parentNode.insertBefore(j, n);`],
  /* 몇 곳인지 말하는 줄을 지우면 걸려야 합니다 — 0 을 숨기는 것은
     없는 회사를 광고하는 쪽으로 가는 첫 걸음입니다 (절대 규칙 1) */
  ["업체 0곳은 한 줄로 말하고 입점은 목록 아래에 둔다",
   `document.querySelectorAll(".pvs-none").forEach(function(e){ e.textContent = "업체가 등록되면 이 자리에 나옵니다."; });`],
  /* 시간 제한을 걷어내면 걸려야 합니다 — 멈추면 영원히 "보내는 중…". */
  ["접수가 멈추면 끊고 적은 글을 돌려준다",
   `window.amSendNow = null;
    window.amSend = function(failId, body){
      const btn = document.querySelector("form button[type=submit]");
      if(btn){ btn.disabled = true; btn.textContent = "보내는 중…"; }
      fetch("/api/quote", { method:"POST",
        headers:{ "content-type":"application/json" }, body: JSON.stringify(body) });
      return false;                      /* 시간 제한이 없던 그때 */
    };`],
  /* 데이터가 0이라 안 보이던 자리들 — 되돌리면 걸려야 합니다. */
  ["출처 없는 창업비는 목록에서도 안 나온다",
   `window.FranchiseCard = function(f){
      const c = (f && f.cost) || {};           /* 출처를 안 보던 그때 */
      return "<a>" + f.name + (c.total ? " 총 " + c.total.toLocaleString() + "만원" : "") + "</a>";
    };`],
  ["후기 평점은 계산값이고 이름은 가려서 낸다",
   `window.amProviderBadges = function(p){
      const v = (p && p.verified) || {};
      return v.biz ? ["사업자 확인"] : [];      /* 첫 배지만 내던 그때 */
    };`],
  ["공고는 원문 링크가 있는 것만 낸다",
   `window.amSupports = function(side){
      return (window.AM_SUPPORTS || []).filter(function(s){
        return !side || s.side === side || s.side === "both"; });  /* link 를 안 보던 그때 */
    };`],
  ["가격은 10건 이상 · 기준일 있는 것만 낸다",
   `window.amQuoteStats = function(){ return window.AM_QUOTE_STATS || []; };`],
  /* 분류를 안 넘기면(옛 버그) 모든 업체가 모든 분야에 나옵니다. */
  ["업체는 자기 분야에만 나온다",
   `const real = window.amProviders;
    window.amProviders = function(f){
      f = Object.assign({}, f); delete f.cat;   /* 분류를 빠뜨리던 그때 */
      return real(f);
    };`],
  ["입점 배지와 업체찾기가 같은 규칙으로 센다",
   `window.amProvidersInCat = function(){ return 99; };`],
  /* 업종 차례를 안 따르고 그냥 전부 내던 그때로 되돌리면 걸려야 합니다. */
  /* ⚠️⚠️ **`amCatsFor` 를 바꿔치기하면 안 됩니다.** 검사가 "화면이
     데이터와 같은가" 를 보는데, 데이터 쪽을 망가뜨리면 **둘 다 같이
     틀려서** 검사가 통과해 버립니다 (처음에 그렇게 짰다가 걸렸습니다).
     망가뜨릴 것은 **화면이 업종을 안 읽는 것** 쪽입니다. */
  /* ⚠️⚠️ **되돌리기는 데이터 쪽을 망가뜨려야 합니다.** 업종 차례에서
     빠진 분류를 잘라 내던 그때를 되살립니다 — 잘라 내면 그 업종
     사장님에게는 그 기능이 **아예 없는 것**이 됩니다. */
  ["업종을 고르면 그 업종 것이 펼쳐진다",
   `const real = window.amCatsFor;
    window.amCatsFor = function(i, side){ return real(i, side).slice(0, 3); };
    window.rerender(true);`],
  /* 창업 쪽과 정리 쪽이 같은 분야를 내던 그때. */
  ["같은 업종이어도 창업 쪽과 정리 쪽이 다르다",
   `const real = window.amCatsFor;
    window.amCatsFor = function(i, side){ return real(i, "start"); };
    window.rerender(true);`],
  /* 조사를 손으로 적던 그때 — ⚠️ `koWith` 를 바꿔치기해서는 안 됩니다.
     그러면 **다시 그리지 않아** 화면 글자가 그대로라 엉뚱하게 통과/실패
     합니다 (처음에 그렇게 짰다가 "인수인계는 가 화면에 있습니다" 라는
     앞뒤 안 맞는 말로 걸렸습니다). 실제 사고는 **화면에 찍힌 글자**가
     틀린 것이므로, 글자를 그때처럼 바꿔 놓습니다. */
  ["브랜드 이름 뒤 조사를 손으로 적지 않는다",
   `const nm = (window.AM_BRAND || {}).name || "";
    const right = window.koWith(nm, "은는").slice(nm.length);
    const wrong = right === "은" ? "는" : "은";
    document.querySelectorAll(".ft-role, .note-box").forEach(function(e){
      e.textContent = e.textContent.split(nm + right).join(nm + wrong);
    });`],
  /* 매물 카드가 `<div>` 로 돌아가면(옛 모습) 열 수가 없어야 걸립니다. */
  ["매물 카드가 상세로 열린다",
   `window.StoreCard = function(s){
      return "<div class=mk><b>" + s.title + "</b></div>";   /* 안 열리던 그때 */
    };`],
  /* 매출을 "누가 적은 값" 없이 숫자만 내면 걸려야 합니다. */
  ["점포 상세가 적힌 값만 내고 매출은 누가 적었는지 밝힌다",
   `const real = window.PageStoreOne;
    window.PageStoreOne = function(s){
      return real(s).replace(/사장님이 적으신 값[^<]*/g, "");
    };`],
  /* 장비 key 를 이름으로 안 바꾸면 화면에 `espresso` 가 나와야 걸립니다. */
  ["시설 상세가 장비 종류를 영문 key 로 내지 않는다",
   `window.amEquipName = function(k){ return k; };      /* key 를 그대로 찍던 그때 */`],
  /* 목록을 통째로 그리면(옛 모습) 걸려야 합니다. */
  ["목록이 길어도 한 번에 다 그리지 않는다",
   `window.amShown = function(total){ return total; };  /* 다 그리던 그때 */
    window.MoreBtn  = function(){ return ""; };`],
  /* ⚠️⚠️ 어느 상황을 고르셔도 **같은 열세 걸음**이 나오던 그때로
     되돌리면 걸려야 합니다 (2026-10-08 §15 · §16 · §17).
     ⚠️ 되돌리기는 **데이터 쪽**입니다 — 화면만 고치면 go() 로 넘어갈
     때 다시 그려져서 원래대로 돌아옵니다. */
  ["고르신 상황마다 정리 순서가 다르다",
   `window.CLOSE_PROC.money = window.CLOSE_PROC.fast;
    window.CLOSE_PROC.pass  = window.CLOSE_PROC.fast;`],
  /* 질문을 하나 빼면 걸려야 합니다 (§18 은 다섯입니다). */
  ["모르겠다고 하시면 짧게 묻고 그 순서로 보낸다",
   `window.CLOSE_ASK.pop(); window.rerender(true);`],
  /* 하지 않는 저장을 한다고 적어 두면 걸려야 합니다 (절대 규칙 5). */
  ["견적: 요청을 저장한다는 말과 실제가 같다",
   `/* 2026-11-27 — 단추 아래 안내 줄을 걷어서, 거짓말 줄을 새로 끼워 넣습니다 */
    var p = document.createElement("p"); p.className = "note note-mid";
    p.textContent = "보내고 나면 이 브라우저에 요청 내용이 남아, 아래에서 비교하실 수 있습니다.";
    document.querySelector("#q-f").appendChild(p);`],
  /* ⚠️ 되돌리기가 **없는 요소**를 집으면 터지고, 그러면 "검사가 안
     잡는다" 가 아니라 **되돌리기가 틀린** 것입니다 (이 저장소에서
     아홉 번째). 2026-10-09 시안으로 히어로 카드의 `.hpk-d` 가 체크
     셋(`.hpk-ck`)으로 바뀌었습니다 — 집는 자리를 같이 옮깁니다. */
  /* ⚠️ 2026-10-11 최종 디자인 §3 — 히어로의 체크 셋(.hpk-ck)이
     없어졌습니다. **없는 요소를 집으면 되돌리기가 터지고**, 그러면
     "검사가 안 잡는다" 가 아니라 되돌리기가 틀린 것입니다 (열 번째).
     지금은 전문관 서비스 칸에 지어낸 수를 박아 봅니다. */
  /* ⚠️ 2026-10-16 §3 — 전문관 서비스 격자(.hsv-g)가 메인에서
     내려왔습니다. **없는 요소를 집으면 되돌리기가 터지고**, 그러면
     "검사가 안 잡는다" 가 아니라 되돌리기가 틀린 것입니다 (열한 번째).
     지금은 진입 카드의 대표 서비스 칸에 지어낸 수를 박아 봅니다. */
  /* ⚠️ 2026-10-17 §6 — 대표 서비스 칸이 .bent-sv 가 됐고 안에 아이콘
     이 들어 있습니다. svg 를 지우지 않게 **이름 칸(span)만** 집습니다. */
  ["지어낸 실적 숫자가 메인에 없다",
   /* ⚠️ 2026-10-20 시안 1(확대본) — 카드가 간결해져 대표 서비스
      칸이 없어졌습니다. 지어낸 수를 박는 자리를 카드의 한 줄로
      옮깁니다 — 없는 요소를 집으면 되돌리기가 터져 "검사가 안
      잡는다" 로 보입니다 (이 저장소에서 열두 번 겪은 자리). */
   `document.querySelector(".ihc-p").textContent = "입점 업체 1,200곳";`],
  /* ⚠️ 2026-11-18 메인 개편 — 카드 한 줄이 .sw-qt em 으로 옮겨갔습니다. */
  /* ⚠️⚠️ **2026-10-13 §5 — 히어로에는 h1 이 없습니다.** 전에는 h1
     글자를 바꿔 되돌렸는데, 지금 검사가 보는 것은 **두 판의 크기 ·
     무게**입니다 (한쪽을 좁히면 그게 "덜 중요한 것" 이라는 말입니다).
     글자를 바꾸면 아무 일도 안 나서 "검사가 안 잡는다" 로 보입니다 —
     검사가 아니라 되돌리기가 틀린 자리, 열 번째입니다. */
  /* ⚠️⚠️ **2026-10-17 §4 — 히어로가 메인에서 빠졌습니다.** 검사가
     보는 것은 "첫 구간이 진입 카드 셋이고 머리말이 짧은가" 라서,
     되돌리기도 그쪽입니다 — 머리말을 히어로만큼 키웁니다.
     ⚠️ .bhero 는 메인에 **없으므로** 그걸 집으면 되돌리기가 터집니다
     (이 저장소에서 열한 번 겪은 자리). */
  /* ⚠️⚠️ **2026-10-22 — 히어로가 돌아왔다가 같은 날 "최상단 디자인
     최종 변경" §2 로 다시 빠졌습니다.** 검사가 보는 것은 "첫 구간이
     진입 카드 넷 · h1 이 거기 하나 · **번호가 01~04**" 이고, 되돌리기는
     그중 번호를 끊습니다 — 넷째 카드를 지워 01·02·03 에서 끝냅니다
     (사장님이 실제로 걸린 자리입니다).
     ⚠️ .bhero 는 메인에 **없으므로** 그걸 집으면 되돌리기가 터집니다
     (이 저장소에서 열두 번 겪은 자리). */
  /* ⚠️ 2026-11-18 메인 개편 — 네 걸음의 마지막(폐업)을 지워 차례를 끊습니다. */
  /* 2026-11-19 개편 — 4대 진입 카드의 마지막(폐업)을 지워 차례를 끊습니다. */
  /* 2026-11-19 Warm Premium — 서비스 여섯 중 폐업·철거 카드를 지워 차례를 끊습니다 */
  ["메인은 히어로 다음이 양도양수 배너이고 서비스가 창업 → 운영 → 양도양수 → 폐업 차례다",
   `document.querySelector(".wp-hc img").setAttribute("src", "/img/hero-start.jpg");` /* 2026-11-21 — 히어로 사진을 ZIP 밖 사진으로 바꿔 끼웁니다 */],
  /* ⚠️⚠️ 되돌리기는 **검사가 실제로 보는 것**을 망가뜨려야 합니다.
     검색 가는 길을 지울 때 입력칸만 지우고 돋보기를 남겼다가 "검사가
     안 잡는다" 로 보였던 적이 있습니다 — 검사가 아니라 되돌리기가
     틀렸던 것입니다. 여기서는 바로가기 하나를 가짜 링크로 만듭니다
     (지시서 §26 "버튼 → 실제 Link"). */
  /* ⚠️⚠️ 되돌리기는 **검사가 실제로 보는 것**을 망가뜨려야 합니다.
     검색 가는 길은 입력칸과 돋보기 **둘**이라, 한쪽만 지우면 "검사가
     안 잡는다" 로 보입니다 — 둘 다 지웁니다 (이 저장소에서 겪었습니다). */
  /* ⚠️⚠️ **규칙이 두 번 뒤집혀서 되돌리기도 두 번 바뀌었습니다.**
     ① 2026-10-13 §3 — 메인에서는 검색이 없어야 했습니다 (그때는
        .is-home 을 떼는 것이 되돌리기였습니다).
     ② 2026-10-15 §3 — 다시 **있어야** 합니다. 그래서 지금은 **지우는
        쪽**이 되돌리기입니다.
     ⚠️ 검색 가는 길은 입력칸과 돋보기 **둘**이라 한쪽만 지우면 "검사가
     안 잡는다" 로 보입니다 — 둘 다 지웁니다 (겪은 자리입니다). */
  ["어느 화면에서나 검색으로 가는 길이 있고 메인이 두 갈래로 갈린다",
   `document.querySelectorAll(".hd .hd-s, .hd .hd-ic-s")
      .forEach(function(e){ e.style.display = "none"; });`],
  /* ⚠️⚠️ **폐업이 빨강으로 넘어가던 그때.** 빨강은 "폐업은 나쁜 것"
     이라는 말이 됩니다 — 이 저장소가 여러 곳에 못박아 둔 자리입니다. */
  /* ⚠️ 검사가 보는 자리가 전문관 카드(.mhall-c.hall-close)의 **바탕**
     으로 옮겨갔습니다 — 글자색을 칠하면 아무 일도 안 납니다. */
  /* ⚠️ 2026-10-16 §2-1 — 셋이 **서로 달라야** 합니다. 폐업 카드를
     창업과 같은 색으로 칠해 "색이 겹칩니다" 를 만듭니다.
     ⚠️⚠️ 2026-10-26 — 집는 자리가 **번호 알약**입니다. 브라운 통일로
     카드 면이 넷 다 같은 크림이 되어 검사도 거기를 재는데, 카드 면을
     칠하면 **아무 일도 안 납니다** ("전 true → 후 true") — 되돌리기가
     틀린 자리이고 이 저장소에서 열두 번 겪었습니다. 메인을 전면 리뉴얼
     직전으로 되돌릴 때 이 줄까지 같이 되돌렸다가 실제로 걸렸습니다. */
  /* ⚠️ 2026-11-18 메인 개편 — 재는 자리가 히어로 두 판입니다. 폐업 판을 빨강으로 칠합니다. */
  /* 2026-11-19 개편 — 재는 자리가 4대 진입 카드입니다. 폐업 카드를 빨강으로 칠합니다. */
  /* 2026-11-19 Warm Premium — 서비스 카드 하나를 옛 블루로 칠합니다 */
  ["메인은 브라운 · 아이보리이고 블루 · 그린 · 퍼플 · 오렌지 면이 없다",
   `document.querySelector(".iind-c").style.backgroundColor = "rgb(29, 78, 216)";`],
  /* ⚠️ 2026-10-11 간소화 §2 — 연결 구간이 메인에서 내려와 되돌릴
     요소가 없습니다. **없는 요소를 집으면 되돌리기가 터지고**, 그러면
     "검사가 안 잡는다" 로 보입니다 (이 저장소에서 아홉 번 겪은 자리).
     검사는 "없으면 건너뜀" 으로 남겨 두었으니 되살리시는 날 이 줄도
     같이 되살리세요. */
  ["사진 자리가 비율을 무시하고 늘어나지 않는다",
   `for(const sh of document.styleSheets){
      let rules; try { rules = sh.cssRules; } catch(e){ continue; }
      if(!rules) continue;
      for(const r of rules)
        if(r.selectorText === ".mbr-p .ph") r.style.objectFit = "fill";
    }`],
  /* 이름을 분류에 없는 것으로 바꿔 놓습니다 — 손으로 적으면 이렇게 됩니다 */
  /* ⚠️ 되돌리기는 **데이터 쪽**을 망가뜨려야 합니다 — 화면만 고치면
     "이름이 데이터와 다릅니다" 로 잡혀서, 정작 지키려는 것(분류 스물
     다섯이 빠짐없이 나뉘는가)이 확인되지 않습니다. */
  ["사업 단계 여섯이 분류 스물다섯을 빠짐없이 나눠 가진다",
   `window.AM_STAGES[5].cats = window.AM_STAGES[5].cats.slice(1);`],
  /* ⚠️ 이 검사는 전에 되돌리기가 없었습니다 — 2026-10-11 에 글 셋이
     내려오면서 다시 쓰면서 같이 넣었습니다 (되돌리기 없는 검사는
     아무것도 증명하지 않습니다). */
  /* ⚠️ 2026-10-16 §3 — 계산도구 구간이 메인에서 내려와 검사가
     /tools 로 옮겨갔습니다. 거기서 없는 계산기를 가리키게 만듭니다. */
  ["계산도구가 실제로 있는 것이고 저마다 다르다",
   `document.querySelector('#view a[href^="/tools/"]')
      .setAttribute("href", "/tools/zzz-없는계산기");`],
  /* ⚠️ grid 의 stretch 를 덮어야 합니다 — 폭과 높이를 같이 줄입니다. */
  /* ⚠️ 2026-11-18 메인 개편 — 재는 자리가 히어로 두 판입니다. 폐업 판을 낮춥니다. */
  /* 2026-11-18 — 닫혀 있는데 "견적 신청" 을 같이 보이게 합니다 */
  ["헤더 공통 CTA 가 견적 접수 상태를 따른다",
   `document.querySelector(".hd .hd-cta-on").removeAttribute("hidden");`],
  /* 2026-11-19 개편 — 폐업 카드를 낮춥니다 (grid 의 stretch 를 덮어야 합니다). */
  /* 2026-11-19 Warm Premium — 폐업·철거 카드를 낮춥니다 (grid 의 stretch 를 덮어야 합니다) */
  ["히어로의 창업 준비 · 폐업·철거 두 카드의 크기가 같다",
   `const e = document.querySelector(".wp-hc-cl"); e.style.alignSelf = "start"; e.style.height = "200px";`],
  /* ⚠️⚠️ **아이콘 칸(.stg-i)만 집어야 합니다.** 처음에
     ".mstg-g > li > a svg" 로 적었더니 **화살표까지** 걸려서
     [아이콘0, 화살표0, 아이콘1, …] 이 되고, 0번에 화살표를 넣는 바람에
     아이콘끼리는 여전히 달라 "검사가 안 잡는다" 로 나왔습니다 —
     검사가 아니라 되돌리기가 틀린 것이었습니다 (이 저장소에서 세 번째). */
  /* ⚠️⚠️ **아이콘 칸만 집어야 합니다.** 예전에 카드 안의 svg 를 전부
     집었더니 화살표까지 걸려서 "검사가 안 잡는다" 로 보였습니다 —
     검사가 아니라 되돌리기가 틀린 것이었습니다 (세 번째). */
  /* ⚠️ 2026-10-09 §3 — 카드가 컬러 아이콘 원판(.ia-t)이 되면서 집는
     자리가 바뀌었습니다. **없는 요소를 집으면 되돌리기가 터지고**,
     그러면 "검사가 안 잡는다" 가 아니라 되돌리기가 틀린 것입니다
     (이 저장소에서 아홉 번 겪은 자리). */

  /* ⚠️⚠️ 2026-10-11 — 사진이 원판 밖으로 나가 **카드 전체를 채우는
     바탕**이 됐습니다. 그 갈래 둘을 따로 되돌려 봅니다.
     ⚠️ 사진이 한 장도 없으면 아이콘 쪽을 비워 같은 검사를 때립니다 —
     **없는 요소를 집으면 되돌리기가 터지고**, 그러면 "검사가 안
     잡는다" 로 보입니다 (이 저장소에서 여덟 번 겪은 자리). */

  /* ⚠️ 2026-10-11 — "핵심 서비스 여덟" 검사가 "전문관 넷과 서비스
     아이콘" 으로 바뀌면서 옛 되돌리기 셋을 뺐습니다 (.msvc-g 가
     화면에 없어서 전부 터집니다). 새 되돌리기는 이 목록 맨 아래입니다. */
  ["업종 열넷이 저마다 다른 색을 쓴다",
   /* ⚠️ `.ic-t` 에 transition 이 걸려 있어서 그냥 바꾸면 **색이 번지는
      도중**에 재어 다른 값이 나옵니다 — 되돌리기가 헛돕니다. 끕니다. */
   `const t = document.querySelectorAll(".ind-g > li > a");
    const a0 = t[0].querySelector(".ind-ic"), a1 = t[1].querySelector(".ind-ic");
    t[1].style.transition = "none"; a1.style.transition = "none";
    t[1].style.background = getComputedStyle(t[0]).backgroundColor;
    a1.style.background = getComputedStyle(a0).backgroundColor;`],
  ["메인 구간 차례가 지시서와 같다",
   `const v = document.getElementById("view");
    v.insertBefore(v.children[3], v.children[1]);`],
  /* ⚠️ 되돌리기는 **규칙 쪽**을 망가뜨려야 합니다 — 검사가 1280px 에서
     돌아서 화면을 접어 봐도 아무 일이 안 납니다 (이 저장소가 "되돌리기가
     없는 요소를 집음" 으로 여덟 번 겪은 자리입니다). */
  ["폰에서 긴 묶음을 접어 둔다",
   `for(const sh of document.styleSheets){
      let rules; try { rules = sh.cssRules; } catch(e){ continue; }
      if(!rules) continue;
      for(const r of rules){
        if(!r.media || r.media.mediaText.indexOf("900px") < 0) continue;
        for(const q of (r.cssRules || []))
          if(q.selectorText === ".pkg-l.is-fold") q.style.display = "grid";
      }
    }`],
  /* ⚠️ 색을 **글자로 적지 마세요.** "[7] 을 민트로" 로 적어 두었더니
     구간 차례가 바뀌면서 그 자리가 원래 민트라 **되돌리기가 no-op** 이
     됐고, 검사가 멀쩡한데 "안 잡는다" 로 보였습니다. 이웃의 **실제
     배경을 읽어서** 같게 만듭니다 — 차례가 또 바뀌어도 삽니다. */
  ["이웃한 두 구간이 붙어 보이지 않는다",
   `const S = document.querySelectorAll("#view > section");
    const prev = getComputedStyle(S[S.length - 3]).backgroundColor;
    S[S.length - 2].style.background = prev;`],
  ["규모감 숫자가 손으로 쓴 값이 아니라 센 값이다",
   `document.querySelectorAll(".scale-n")[3].textContent = "500";`],
  ["규모감 숫자가 무엇을 센 값인지 밝힌다",
   `document.querySelector(".scale-n-b").remove();`],
  /* ⚠️ 랜딩을 없앴으므로 "랜딩에 기능을 끌어오지 않았다" 는 반대가
     됐습니다 — 이제 랜딩 구간이 **되살아나는 것**을 되돌려 봅니다. */
  ["메인(/)이 중간 소개 화면이 아니다",
   `document.querySelector("#view").insertAdjacentHTML("afterbegin",
      "<section class=lh>랜딩이 돌아옴</section>");`],
  /* ⚠️⚠️ 2026-10-17 §3-2 — 메인 본문이 **다시 밝아졌습니다.** 그래서
     되돌리기도 다시 뒤집혔습니다: §3-2 가 **이름까지 적은** 구간
     (선택받는 이유)을 어둡게 해서 "밝지 않습니다" 를 만듭니다.
     ⚠️ 아무 구간이나 집으면 안 됩니다 — 양도양수 배너와 하단 CTA 는
     지시서가 다크로 정한 자리라 어둡게 해도 아무 일이 안 납니다
     (되돌리기가 틀린 자리, 이 저장소에서 열한 번 겪었습니다). */
  ["메인 구간 바탕은 밝고 그 표시가 메인 밖으로 안 샌다",
   /* ⚠️ 2026-10-25 §1 — .bwhy 가 내려가서 §3-2 가 이름까지 적은
      자리를 **히어로**가 받습니다 (§1-01 "BRIGHT PREMIUM 유지").
      없는 요소를 집으면 되돌리기가 터집니다 (열세 번째). */
   /* 2026-11-19 — 히어로는 승인된 짙은 사진 히어로라, 반드시 밝아야 하는 진입 카드 구간을 어둡게 합니다 */
   `document.querySelector(".iind").style.backgroundColor = "#2E2219";`],
  /* 짝 검사 — 속화면에 메인 표시가 새면 걸려야 합니다 */
  ["속화면은 그대로 밝고 메인 표시가 안 묻었다",
   `document.documentElement.classList.add("ivh");`],
  /* ⚠️ 길이 **둘**입니다 (넓은 화면은 입력칸, 좁은 화면은 돋보기).
     하나만 지우면 다른 하나가 남아서 되돌리기가 헛돕니다 — 실제로
     돋보기만 지웠다가 "검사가 안 잡는다" 로 보였습니다. */
  ["어느 화면에서나 검색으로 가는 길이 있다",
   `document.querySelectorAll('.hd a[href="/search"], .hd .hd-s')
      .forEach(function(e){ e.remove(); });`],
  /* ⚠️⚠️ **골드 검사에 되돌리기가 없었습니다.** 2026-10-13 §2 로
     행동색이 브라운이 되자 그 검사가 "파랑이 아닙니다" 로 걸렸는데,
     되돌리기가 없어서 **고친 뒤 실제로 잡는지 아무도 못 봤을**
     자리였습니다. 금색을 실제로 칠해 봅니다. */
  ["골드가 버튼 · 링크의 행동색을 빼앗지 않는다",
   `document.querySelector(".btn-b").style.background = "#D5B998";`],
  ["헤더가 거의 불투명해서 밑의 글자가 안 비친다",
   `document.querySelector(".hd").style.background = "rgba(255,255,255,.5)";`],
  ["입점 화면이 업체 0곳을 0 이라고 말한다",
   `document.querySelectorAll(".join-n")[0].textContent = "12곳";`],
  ["입점 화면에 지킬 수 없는 약속이 없다",
   `document.querySelector(".jn-now-t h2").textContent = "월 30건의 요청을 보장합니다";`],
  ["입점 화면이 연락처는 나중에 간다고 밝힌다",
   `document.querySelectorAll(".jn-req-l > li > b")[0].textContent = "연락처";`],
  ["업종 화면에는 그 업종 글이 맨 앞에 온다",
   `document.querySelector(".rd-l b").textContent =
      "사업자등록 — 언제, 어디서, 무엇을 들고 가나";`],
  ["폐업 글은 주황 쪽 · 창업 글은 초록 쪽으로 물든다",
   `document.getElementById("view").className = "";`],
  ["계산기가 말이 안 되는 숫자를 내지 않는다",
   /* 1% 아래 공헌이익률을 막던 것을 풀어 놓습니다 — 전에 그랬습니다 */
   `window.BepRes = (function(orig){
      return function(v){
        const out = orig(v);
        if(out.indexOf("99%를 넘습니다") < 0) return out;
        const fix = ["rent","labor","util","lease","loan","etc"]
          .reduce(function(a,k){ const x=parseFloat(v[k]); return a+(isFinite(x)?x:0); },0);
        const varSum = ["mat","fee"]
          .reduce(function(a,k){ const x=parseFloat(v[k]); return a+(isFinite(x)?x:0); },0);
        const cm = 100 - varSum;
        return out.replace("—", (fix/(cm/100)).toLocaleString()+"만원")
                  .replace("99%를 넘습니다", "공헌이익률 0%");
      };
    })(window.BepRes);
    window.bepIn("mat", 99.99);`],
  ["계산기가 자릿수가 넘는 숫자를 그대로 내지 않는다",
   /* 자릿수 막는 것을 풀어 놓습니다 — 전에 그랬습니다.
      ⚠️ tlRes 는 맨 위 함수 선언이라 전역 객체의 칸입니다. 그래서
         window 쪽을 바꿔 끼우면 부르는 열세 자리가 전부 이것을
         지납니다 (검사가 스스로 타이핑해서 다시 그립니다). */
   `window.tlRes = function(v, f){ return f(v); };`],
  ["검색이 글 본문까지 찾는다",
   /* 글 색인을 **제목 + 머리말**로 되돌려 놓습니다 — 전에 그랬습니다.
      ⚠️ 본문을 편 글자는 slug 로 **캐시**되므로, body 만 비우면 이미
      캐시된 값이 그대로 나와서 되돌리기가 헛돕니다. slug 까지 바꿔
      캐시를 비켜 갑니다 (제목은 그대로라 검사가 보는 값은 같습니다). */
   `window.AM_CONTENTS = window.AM_CONTENTS.map(function(c){
      const d = Object.assign({}, c);
      d.slug = c.slug + "-nobody";
      d.body = [];
      return d;
    });`],
  ["글 목록 거르개 숫자가 센 값이다",
   `document.querySelectorAll(".chip-g-fil .chip")[0]
      .textContent = "전체 120";`],
  ["카드가 구간 바탕과 같은 색이 아니다",
   /* ⚠️ 바탕만 같게 하면 안 잡힙니다 — **테두리가 있으면 카드로
      읽힌다**고 봐 주기 때문입니다. 그림자로만 보이는 상태를
      만들려면 테두리도 같이 없애야 합니다. */
   /* ⚠️⚠️ 전에는 **구간(section)의 배경**을 칠했습니다. 2026-10-06 에
      paintTones() 가 겹치는 톤을 밀면서 그 구간의 톤 클래스가 빠졌고,
      구간 배경이 **투명**이 되자 카드까지 투명으로 칠해 아무것도
      안 잡게 됐습니다 — 검사가 아니라 **되돌리기가 틀린** 열한 번째
      자리입니다. 검사가 보는 것과 똑같이 "실제로 뒤에 보이는 면" 을
      찾아서 칠합니다. */
   /* ⚠️ 2026-10-08 — 메인에 `.mi-g`(업종 카드)가 없습니다. 지울 것이
      **실제로 있는** 카드를 고릅니다 — 없는 것을 집으면 되돌리기가
      터지거나 아무 일도 안 나서 "검사가 안 잡는다" 로 보입니다
      (이 저장소에서 다섯 번 겪은 자리입니다). */
   /* ⚠️ 2026-10-11 최종 디자인 — .msvc-g · .mti-c · .hpk 가 전부
      메인에서 내려왔습니다. 지금 있는 카드는 계산도구(.mcal-g > li) ·
      절차(.mstp-g > li) · 전문관(.mhall-c) 입니다. */
   /* ⚠️ 2026-10-16 §3 — 지금 메인에 있는 카드는 진입(.bent-c > a) ·
      까닭(.bwhy-c) · 절차(.bstep-c) · 배너(.bban-c > a) 입니다.
      **없는 요소를 집으면 되돌리기가 터집니다** (열한 번째). */
   `const a = document.querySelector(".wp-hc") || document.querySelector(".bstep-c") ||
             document.querySelector(".bcal-g > li > a") ||
             document.querySelector(".bent-c > a");
    const back = (function(el){
      let e = el.parentElement;
      while(e){
        const c = getComputedStyle(e).backgroundColor;
        if(c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent") return c;
        e = e.parentElement;
      }
      return getComputedStyle(document.body).backgroundColor;
    })(a);
    a.style.border = "none";
    a.style.boxShadow = "none";
    a.style.background = back;`],

  /* ══ 거르개 (2026-10-05 V2 §7 · §11) ════════════════════════════ */
  /* "확인" 을 두 뜻으로 쓰던 그때 — 사진만 올린 업체가 "확인된 곳만"
     에 같이 걸렸습니다 */
  ["업체 거르개가 확인과 포트폴리오를 가른다",
   `window.amProviderVerified = (function(real){
      return function(p){
        const out = real(p).slice();
        if((((p||{}).portfolio)||[]).length) out.push("포트폴리오 확인");
        return out;
      };
    })(window.amProviderVerified);`],
  /* 위아래를 둘 다 닫던 그때 — 보증금 3,000 이 두 칸에 걸렸습니다 */
  /* ⚠️ 영업기간 묶음을 통째로 빼 봅니다 — 데이터에서 빠지면 화면의
     고르개도 같이 사라지므로 검사가 걸려야 합니다. */
  ["영업기간 · 시설 포함으로 실제로 걸러진다",
   `window.AM_STORE_RANGES = window.AM_STORE_RANGES.filter(function(g){
      return g.key !== "yr"; });
    window.rerender(true);`],
  ["매물 거르개의 칸이 겹치지도 비지도 않는다",
   `window.amInRange = function(val, opt){
      if(val == null || !opt) return false;
      const n = Number(val);
      if(!isFinite(n)) return false;
      if(opt.min != null && n < opt.min) return false;
      if(opt.max != null && n >  opt.max) return false;
      return true;
    };`],
  /* ⚠️ 이 검사는 **스스로 다시 그립니다** — DOM 을 건드려 두면
     rerender 가 덮어 씁니다. 그리는 함수를 감싸야 합니다 (열한 번째
     "되돌리기가 틀렸습니다"). */
  ["거르개로 숨긴 건수를 밝힌다",
   `window.PageProviderCat = (function(real){
      return function(cat){
        /* 숨긴 건수를 안 밝히던 그때 */
        return real(cat).split('class="fil-off"').join('class="fil-off-gone"');
      };
    })(window.PageProviderCat);`],

  /* ══ 메인 카드 (2026-10-06) ═════════════════════════════════════ */
  /* 아이콘을 손으로 적어 둔 표로 되돌리면 — 표에 없는 도구가 전부
     같은 기본 아이콘이 됩니다 */
  /* ⚠️ 보정표가 낡았을 때와 **같은 모양**으로 망가뜨립니다 — 아이콘
     하나의 보정 g 를 줄여 봅니다. 표를 고치는 것이 아니라 **그려진
     것**을 건드려야 맞습니다 (검사가 표를 안 보고 화면을 재니까요).
     ⚠️ 집을 것이 실제로 있는 화면이라야 합니다 — 메인에는 컬러
     아이콘이 스물여덟 장 있습니다 (없는 요소를 집으면 아무 일도 안
     나서 "검사가 안 잡는다" 로 보입니다 — 이 저장소에서 열한 번). */
  ["컬러 아이콘이 모두 같은 크기로 그려진다",
   `const g = document.querySelector("#view svg.ia > g");
    if(g) g.setAttribute("transform", "translate(12 12) scale(0.5)");`],
  ["도구 카드 아이콘이 도구 데이터 것과 같고 저마다 다르다",
   /* ⚠️ /tools 의 아이콘 칸은 tl-c-ic 입니다 (ic-t 가 아닙니다) —
      틀린 칸을 집으면 **아무 일도 안 나서** "검사가 안 잡는다" 로
      보입니다. 검사가 아니라 되돌리기가 틀린 자리, 여덟 번째입니다. */
   `document.querySelectorAll(".tl-g > li .tl-c-ic").forEach(function(e, i){
      if(i > 1) e.innerHTML = document.querySelector(".tl-g > li .tl-c-ic").innerHTML;
    });`],
  /* 하위가 0인 분류의 lead 를 떼면 이름만 남습니다 */
  ["분야 카드가 설명도 숫자도 없이 비지 않는다",
   /* ⚠️ 되돌리기는 **지울 것이 실제로 있는** 자리라야 합니다 — 지울
      것이 없는 화면을 고르면 또 "검사가 안 잡는다" 로 보입니다
      (이 저장소에서 네 번째). .stp-i 안의 이름(b) 말고 전부 지웁니다. */
   `document.querySelectorAll(".stp-i").forEach(function(a){
      [].slice.call(a.children).forEach(function(e){
        if(e.tagName !== "B") e.remove();
      });
      [].slice.call(a.querySelectorAll("b")).slice(1)
        .forEach(function(e){ e.remove(); });
    });`],
  /* ══ 2026-10-11 UI/UX 지시서 — 전문관 넷 ═══════════════════════ */
  /* 한 전문관 안에서 두 칸이 같은 아이콘을 쓰면 걸려야 합니다 —
     열두 칸에 같은 그림이 둘이면 무엇이 무엇인지 흐려집니다.
     ⚠️ 되돌리기는 **그려진 뒤에** 돕니다. DOM 을 직접 건드립니다. */
  ["메인 아이콘이 비지 않고 한 묶음 안에서 겹치지 않는다",
   /* ⚠️ 2026-10-25 §1 — .bwhy-i 가 내려가서 집을 것이 없습니다
      (t[1] 이 undefined 라 되돌리기가 터집니다 · 열네 번째).
      지금 메인에서 한 묶음 안에 아이콘이 여럿인 곳은 진입 카드 넷과
      직접 찾기 여덟입니다. */
   /* 2026-11-25 — 업종 카드가 사진이 되어 아이콘이 없습니다. 네 기둥(.ipil-i)으로 옮겼습니다. */
   `const t = [].slice.call(document.querySelectorAll("#view .ipil-i svg"));
    t[1].innerHTML = t[0].innerHTML;`],
  /* 고른 전문관이 표시되지 않으면 걸려야 합니다 — 거르개는 무엇이
     켜졌는지 보이지 않으면 거르개가 아닙니다 */
  /* ⚠️ 2026-10-16 §3-4 — 양도양수가 가로형 배너가 됐습니다. 세 길
     가운데 하나를 지워 "길이 배너에 없습니다" 를 만듭니다. */
  /* ── 2026-10-20 시안 6 · 2·3 · 7 ────────────────────── */
  /* 업체 찾기 검색을 **장식**으로 바꿉니다 — 칸은 그대로 있고
     아무것도 안 거릅니다. 이게 지시서가 직접 금지한 꼴입니다. */
  ["업체 찾기 검색이 실제로 거르고 거르개가 주소에 실린다",
   `window.pvFind = function(){};`],
  /* 거르개를 분야 링크에서 떼 봅니다 — 들어가자마자 지역과 업종이
     조용히 풀리는 꼴입니다. */
  ["업체 찾기에서 고른 조건이 분야 화면까지 따라간다",
   `[].slice.call(document.querySelectorAll("#pv-g > li a")).forEach(function(a){
      a.setAttribute("href", (a.getAttribute("href")||"").split("?")[0]); });`],
  /* 선택 패널을 **고정에서 풀어** 봅니다 — 규칙 자체를 건드립니다
     (검사가 CSS 규칙을 읽기 때문에 DOM 만 고쳐서는 아무 일도 안 납니다). */
  /* 2026-11-24 — 오른쪽 패널을 되살려 요약을 두 자리로 만들어 봅니다 */
  ["전문관 고르개가 한 구역이고 고른 것이 접힌 채 요약에 보인다",
   `var g = document.querySelector("#pick .pks-g");
    if(g){ var a = document.createElement("aside"); a.className = "pks-side"; g.appendChild(a); }`],
  /* 탭 숫자를 손으로 박아 봅니다 — 센 값이 아니게 되면 걸려야 합니다 */
  ["계산도구 목적별 탭이 센 값이고 실제로 거른다",
   `document.querySelector('.tl-tab a[href="/tools?j=startup"]').textContent = "창업 준비 99";`],

  /* ⚠️ 2026-10-20 시안 1(확대본) — 메인 카드가 간결해져 /sell 은
     **푸터 서비스 칸**이 받습니다. 푸터는 #view 밖이라 문서 전체에서
     지워야 합니다 — #view 안만 지우면 아무 일도 안 납니다. */
  ["양도양수가 인수 · 양도 · 전문관 세 길을 낸다",
   `[].slice.call(document.querySelectorAll('a[href="/sell"]'))
      .forEach(function(a){ a.remove(); });`],

  /* 2026-10-11 간소화 지시서 §6 — 네 구간 중 하나가 조용히 빠지면
     걸려야 합니다. ⚠️ 되돌리기는 **그려진 뒤에** 도니 DOM 을 직접
     건드립니다 (그리는 함수를 바꿔치기하면 아무 일도 안 납니다). */
  ["서비스 상세가 §6 의 여섯 구조를 갖춘다",
   `document.querySelector(".svp-cost > li").remove();`],
  ["서비스 상세가 §6 의 여섯 구조를 갖춘다",
   `var d = document.querySelector(".pvs-info details"); if(d) d.open = true;`],

];

/* ══════════════════════════════════════════════════════════════════
   ⚠️⚠️ 먼저: **검사 본문에서 백슬래시가 먹었는지** 봅니다.

   검사 본문은 백틱 문자열입니다. `\\d` 라고 두 겹으로 적어야 실행될 때
   `\d` 가 됩니다. 한 겹으로 적으면 템플릿 문자열이 먹어서 그냥 `d` 가
   되고, 정규식이 아무것도 못 맞혀서 **검사가 영원히 통과합니다.**

   이 저장소에서 **네 번** 당했습니다. 화면도 멀쩡하고 문법도 멀쩡하고
   `node --check` 도 통과합니다 — 그냥 아무것도 안 잡을 뿐입니다.
   그래서 돌릴 때마다 먼저 봅니다.
   ══════════════════════════════════════════════════════════════════ */
function proveEscapes(){
  /* ⚠️ **탐지기 자신이 같은 함정에 빠지면 안 됩니다.** 정규식으로 찾으면
     그 정규식의 백슬래시도 먹힐 수 있고, 실제로 `function(w)` 의 `(w)` 를
     오탐으로 잡았습니다. 그래서 **글자 그대로** 비교합니다 —
     `(d+)` · `/s+/` 같은 꼴은 정상 코드에 거의 안 나옵니다. */
  const EATEN = ["(d+)", "(s+)", "(w+)", "(D+)", "(S+)", "(W+)",
                 "/d+/", "/s+/", "/w+/", "/d/", "/s/", "/w/",
                 "[^>]*", "replace(/s", "split(/s", "match(/d"];
  const SAFE = ["[^>]*"];   /* HTML 태그 지우기 — 이건 정상입니다 */
  const bad = [];
  const re = /await f\("([^"]+)",\s*"([^"]+)",\s*`([\s\S]*?)`\);/g;
  let m;
  while((m = re.exec(src))){
    let body;
    try { body = eval("`" + m[3] + "`"); } catch(e){ continue; }
    /* ⚠️⚠️ **검사 이름에 백틱을 쓰지 마세요.** 쓰면 여기 정규식이
       본문을 엉뚱하게 잘라 내고, eval 이 문자열이 아닌 것을 돌려줘서
       `body.indexOf is not a function` 으로 터집니다. 실제로 한 번
       그랬습니다 — 조용히 넘기면 그 검사만 escape 탐지 밖이 됩니다. */
    if(typeof body !== "string"){
      console.log("\n❌ 검사 본문을 못 읽었습니다: " + m[1]);
      console.log("   검사 이름에 백틱이 들어갔는지 보세요.\n");
      return false;
    }
    const hit = EATEN.filter(function(x){
      return SAFE.indexOf(x) < 0 && body.indexOf(x) >= 0; });
    if(hit.length) bad.push(m[1] + "   — " + hit.join(" "));
  }
  /* ⚠️⚠️ **검사 본문의 주석에 백틱이 있으면 문자열이 거기서 끝납니다.**
     이 저장소에서 **세 번** 당했고, 이번(다섯 번째 escape 사고)에도
     `catalog.js` 라고 적었다가 걸렸습니다. node --check 가 잡아 주기는
     하지만, 백틱이 짝을 이루면 파싱이 통과해 버립니다 — 그때는 검사
     본문이 **조용히 잘린 채** 돕니다. 그래서 여기서도 셉니다. */
  {
    const re2 = /await f\("([^"]+)",\s*"([^"]+)",\s*`([\s\S]*?)`\);/g;
    let m2, cut = [];
    while((m2 = re2.exec(src))){
      /* 본문이 return 으로 안 끝나면 잘린 것입니다 */
      if(!/return\s+(true|[^;]+);\s*$/.test(m2[3].trim())) cut.push(m2[1]);
    }
    if(cut.length){
      console.log("\n❌ 검사 본문이 중간에 잘렸습니다 (주석에 백틱?):");
      cut.forEach(function(n){ console.log("   · " + n); });
      console.log("");
      return false;
    }
  }
  /* ⚠️⚠️ **검사 본문이 실제로 돌 수 있는 코드인지 먼저 봅니다.**
     `node --check check.js` 는 **문자열 안을 안 봅니다** — 본문이
     문법적으로 깨져 있어도 통과하고, 그 검사만 조용히 안 돕니다.
     실제로 겪은 것 둘 —
       · 주석에 백틱 (열여섯 번)  → 문자열이 거기서 끝남
       · 주석에 별표 뒤 빗금      → **블록 주석이 거기서 닫힘**
         (굵게 표시로 적은 "별표별표빗금startup..." 이 그랬습니다)
     둘 다 브라우저를 띄우기 전에 여기서 잡힙니다. */
  {
    const broke = [];
    const re3 = /await f\("([^"]+)",\s*"([^"]*)",\s*`([\s\S]*?)`\);/g;
    let m3;
    while((m3 = re3.exec(src))){
      let body; try { body = eval("`" + m3[3] + "`"); } catch(e){ continue; }
      if(typeof body !== "string") continue;
      try { new Function("return (async()=>{ " + body + " })()"); }
      catch(e){ broke.push(m3[1] + "   — " + e.message); }
    }
    if(broke.length){
      console.log("\n❌ 검사 본문이 문법적으로 깨졌습니다 (그 검사는 안 돕니다):");
      broke.forEach(function(n){ console.log("   · " + n); });
      console.log("   주석에 백틱, 그리고 별표 뒤 빗금을 쓰지 마세요.\n");
      return false;
    }
  }
  if(bad.length){
    console.log("\n❌ 검사 본문에서 백슬래시가 먹었습니다:");
    bad.forEach(function(n){ console.log("   · " + n); });
    console.log("   두 겹으로 적으세요. 이 검사들은 아무것도 안 잡습니다.\n");
    return false;
  }
  console.log("✅ 검사 본문이 전부 돌 수 있는 코드입니다 (백슬래시 · 백틱 · 주석 닫힘)");
  return true;
}

/* ══════════════════════════════════════════════════════════════════
   전수 점검(AUDIT)의 **묶음 검사**도 되돌려 봅니다.

   `await f(...)` 꼴이 아니라 화면마다 도는 검사라 위의 `CASES` 로는
   못 잡습니다. 그런데 바로 그 묶음에서 사고가 났습니다 — 어두운 면을
   랜딩과 서비스 메인에서만 재고 있었고, 푸터(547px)가 짧은 화면에서는
   **43.9%** 였는데 **78개 화면이 검사 밖**이었습니다.

   그래서 푸터를 일부러 다시 어둡게 해 놓고 "어두운 면이 15% 넘음" 이
   실제로 실패로 바뀌는지 봅니다. ⚠️ 짧은 화면에서 재세요 — 긴 화면만
   보면 통과합니다.
   ══════════════════════════════════════════════════════════════════ */
const BAD = eval(src.match(/^const BAD = (.+);$/m)[1]);
const AUDIT = eval("`" + src.match(/const AUDIT = `([\s\S]*?)`;\n/)[1] + "`");

async function proveAudit(pg){
  let bad = 0;

  /* ⓪ 머리 · 푸터 · 아래 네비가 하나가 아님 (2026-10-20).
     되돌리기 **둘**입니다 —
       ① 푸터를 한 벌 더 그려 봅니다 (렌더링 구조가 덧붙이기로 바뀐 꼴)
       ② 맨 아랫줄에 가로줄을 하나 더 그어 봅니다 (푸터 하나가 덩이
          둘로 갈려 "반복" 으로 읽히던 그 꼴)
     ⚠️ 하나로 묶지 마세요 — ① 만 보면 "줄이 늘어나는 것" 을, ② 만
     보면 "푸터가 두 벌이 되는 것" 을 영원히 놓칩니다. */
  {
    await pg.goto(ROOT + "/", { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).chrome;

    await pg.evaluate(() => {
      const ft = document.querySelector(".ft");
      if(ft) ft.parentNode.appendChild(ft.cloneNode(true));
    });
    await pg.waitForTimeout(60);
    const dup = (await pg.evaluate(AUDIT)).chrome;
    const ok1 = before.length === 0 && dup.some(x => x.indexOf("푸터가 2개") >= 0);
    if(!ok1) bad++;
    console.log((ok1 ? "✅" : "❌") + " 머리 · 푸터 · 아래 네비가 하나가 아님 ① 푸터 두 벌" +
      "  [지금 " + JSON.stringify(before) + " → 한 벌 더 그리면 " +
      JSON.stringify(dup).slice(0,70) + "]");

    /* 되돌려 놓고 ② */
    await pg.goto(ROOT + "/", { waitUntil:"load" });
    await pg.waitForTimeout(260);
    await pg.evaluate(() => {
      /* `.ft-tail` 이 제 가로줄을 다시 들고 있던 꼴 — 다만 그것은
         `.ft-end` **안**이라 안 세집니다. 세는 자리(`.ft .w` 의 바로
         아래 자식)에 긋습니다. */
      const g = document.querySelector(".ft > .w > .ft-g");
      if(g) g.style.borderTop = "1px solid #888";
    });
    await pg.waitForTimeout(60);
    const two = (await pg.evaluate(AUDIT)).chrome;
    const ok2 = two.some(x => x.indexOf("가로줄이 2개") >= 0);
    if(!ok2) bad++;
    console.log((ok2 ? "✅" : "❌") + " 머리 · 푸터 · 아래 네비가 하나가 아님 ② 가로줄 둘" +
      "  [가로줄을 하나 더 그으면 " + JSON.stringify(two).slice(0,70) + "]");
  }

  /* ⓪-2 flex 칸에 글과 태그가 섞임 (2026-10-25).
     메인 범위 숫자 띠의 ⓘ 줄이 실제로 그 꼴이었습니다 — flex 에
     맨글 둘 + `<b>` 하나라 320px 에서 "서비 / 스" · "분류 / 기준" 으로
     쪼개졌습니다. 고친 뒤 되돌려 봅니다: 감싼 태그를 풀어 맨글로
     되돌려 놓습니다.
     ⚠️ 검사는 grid 만 보고 있었고 flex 는 **아무도 안 보고**
     있었습니다 — 이 되돌리기가 그것을 지킵니다. */
  {
    await pg.goto(ROOT + "/", { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).mix;
    const did = await pg.evaluate(() => {
      /* 2026-11-19 개편 — 히어로 머리말 알약(.sw2-k · inline-flex)에 맨글 + <b> + 맨글 을 넣습니다
         (감싸개 없이 섞으면 flex 가 셋을 칸으로 가르는 그 꼴). */
      /* 2026-11-19 대표 확정 시안 — 머리말 알약이 내려가서 2분할 판의 딱지(.sw3-tag · inline-flex)에 넣습니다 */
      const p = document.querySelector(".ih-go");
      if(!p) return false;
      p.innerHTML = "창업 · <b>운영</b> · 준비";
      return true;
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).mix;
    const ok = did && before.length === 0 &&
      after.some(x => x.indexOf("flex 에 맨글") >= 0);
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " grid · flex 칸에 글과 태그가 섞임 (flex)" +
      "  [지금 " + JSON.stringify(before) + " → 감싼 태그를 풀면 " +
      JSON.stringify(after).slice(0,70) + "]");
  }

  /* ① 본문(푸터 제외) 어두운 면 — 구간 하나를 짙게 칠해 봅니다.
     ⚠️⚠️ **전에는 푸터를 어둡게 해서 쟀습니다.** 2026-10-13 지시서
     §12 로 푸터가 **이미 짙은 에스프레소**가 되었고, ① 은 푸터를
     분자에서 빼서 재기 때문에 그 되돌리기는 **아무 일도 안 나서**
     "검사가 안 잡는다" 로 보였을 것입니다 — 이 저장소가 여러 번
     겪은 "되돌리기가 틀린" 자리입니다. 지울 것이 아니라 **본문을**
     어둡게 해야 합니다. */
  for(const u of ["/search", "/tools", "/my"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).dark;
    await pg.evaluate(() => {
      /* ⚠️ 구간이 없는 화면도 있어서 #view 자신을 받침으로 둡니다 */
      /* 2026-11-28 — 간소화한 /my 는 보이는 구간이 제목 띠 하나뿐이라 구간 하나로는 15% 를 못 넘습니다. 본문(#view) 전체를 칠합니다 */
      const s = [];
      const t = s.length ? s[s.length-1] : document.getElementById("view");
      if(t) t.style.background = "#241B15";
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).dark;
    const ok = before.length === 0 && after.some(x => x.indexOf("본문") >= 0);
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 어두운 면 ① 본문 15% 넘음 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 본문 구간을 짙게 하면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* ② 첫 화면 어두운 면 — **#view 의 min-height 를 걷어냅니다.**
     지시서 §12 의 짙은 푸터를 첫 화면에서 막아 주는 줄이 그것
     하나이니, 그것을 지우면 이 검사가 잡아야 합니다.
     ⚠️ 짧은 화면에서만 납니다 — /startup 같은 긴 화면은 min-height 가
     없어도 푸터가 첫 화면에 오지 않습니다 (되돌리기가 틀릴 자리). */
  /* ⚠️ compare 화면은 **안 씁니다** — 문서가 1,949px 이라 min-height 가
     없어도 푸터가 첫 화면에 안 옵니다. 되돌리기가 헛돌면 "검사가 안
     잡는다" 로 보입니다 (검사가 아니라 되돌리기가 틀린 자리). 이
     검사가 지키는 것은 **제일 짧은 화면**이라 /search 가 맞습니다. */
  for(const u of ["/search"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).dark;
    await pg.evaluate(() => {
      const v = document.getElementById("view");
      if(v) v.style.minHeight = "0px";
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).dark;
    const ok = before.length === 0 && after.some(x => x.indexOf("첫 화면") >= 0);
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 어두운 면 ② 첫 화면 15% 넘음 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → min-height 를 떼면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* 제목 차례를 건너뜀 — h2 하나를 h3 으로 바꿔 놓고 봅니다.
     ⚠️ **고쳐 놓고 되돌리기를 안 넣으면** 그 검사가 실제로 잡는지
     아무도 못 봅니다 (골드 검사가 그렇게 비어 있었습니다). */
  for(const u of ["/", "/terms", "/startup"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).hord;
    const did = await pg.evaluate(() => {
      const v = document.getElementById("view");
      const h2 = v && v.querySelector("h2");
      if(!h2) return false;
      const h3 = document.createElement("h3");
      h3.innerHTML = h2.innerHTML;
      h2.replaceWith(h3);
      return true;
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).hord;
    const ok = did && before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 제목 차례를 건너뜀 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → h2 하나를 h3 으로 바꾸면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* 제목 차례 — **푸터**도 보는가 (2026-10-26 에 넓혔습니다).
     ⚠️⚠️ 바로 위 되돌리기는 view 안의 h2 를 바꿉니다. 그러면 검사가
     view 안만 보던 때에도 통과해서, **넓힌 것이 실제로 무엇을 잡는지**
     아무도 못 봅니다 — 푸터 칸 머리말을 h4 로 되돌려서 잽니다.
     (그게 163개 화면에서 h2 → h4 로 건너뛰고 있던 바로 그 자리입니다.) */
  for(const u of ["/", "/providers"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).hord;
    const did = await pg.evaluate(() => {
      const h = document.querySelector(".ft-col h2");
      if(!h) return false;
      const n = document.createElement("h4");
      n.innerHTML = h.innerHTML;
      n.className = h.className;
      h.replaceWith(n);
      return true;
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).hord;
    const ok = did && before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 제목 차례를 건너뜀 (푸터) · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 푸터 h2 를 h4 로 되돌리면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* 이웃한 두 구간이 붙어 보임 — 둘째 구간을 첫째와 같은 색으로
     돌려놓고 잡히는지 봅니다. ⚠️ 바탕을 **안 준** 구간도 봐야 합니다 —
     처음에 투명이라고 건너뛰었다가 업종 화면의 두 쌍을 놓쳤습니다. */
  for(const u of ["/startup", "/startup/cafe", "/providers/interior"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).tone;
    await pg.evaluate(() => {
      /* ⚠️ 맨 앞은 히어로이고 그라디언트라 색 하나로 안 줄어듭니다 —
         검사가 건너뛰므로 되돌리기가 안 먹습니다. **뒤에서 두 구간**을
         씁니다. (처음에 s[0]·s[1] 로 적었다가 "안 잡는다" 로 나왔는데,
         검사가 아니라 되돌리기가 틀린 것이었습니다.) */
      const s = [...document.querySelectorAll("#view > section")];
      if(s.length > 2)
        s[s.length-1].style.background =
          getComputedStyle(s[s.length-2]).backgroundColor;
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).tone;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 이웃한 두 구간이 붙어 보임 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 둘째를 첫째와 같은 색으로 하면 " + JSON.stringify(after).slice(0,50) + "]");
  }

  /* 마지막 구간 ↔ 푸터 — 푸터를 본문 색으로 돌려놓고 봅니다.
     ⚠️ 푸터에 **테두리를 두면 안 됩니다.** 검사가 그 선을 보고
     통과시켜서, 푸터가 다시 본문과 같은 색이 되어도 아무도 모릅니다. */
  for(const u of ["/providers/interior", "/about"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).tone;
    await pg.evaluate(() => {
      const s = [...document.querySelectorAll("#view > section")];
      document.querySelector("footer.ft").style.background =
        getComputedStyle(s[s.length-1]).backgroundColor; });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).tone;
    const ok = before.length === 0 && after.some(x => x.indexOf("푸터") >= 0);
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 마지막 구간 ↔ 푸터 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 푸터를 본문 색으로 하면 " + JSON.stringify(after).slice(0,50) + "]");
  }

  /* 글자가 바탕에 묻힘 — **기준이 1.6 이었습니다.** 그때는 13px 설명글이
     대비 3.4 로 사이트 전체에 앉아 있어도 통과했습니다. 그 상태를
     되돌려 놓고 지금 기준(AA)이 잡는지 봅니다. */
  for(const u of ["/", "/about"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).dim;
    await pg.evaluate(() => {
      /* 옛 --ink3 로 되돌립니다 — 흰 바탕에서 3.66 입니다 */
      document.documentElement.style.setProperty("--ink3", "#7B8794");
      document.querySelectorAll("p, i, span").forEach(function(e){
        if(!e.children.length && (e.textContent||"").trim())
          e.style.color = "#7B8794"; });
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).dim;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 글자가 바탕에 묻힘(AA) · " + u +
      "  [지금 " + JSON.stringify(before).slice(0,40) +
      " → 옛 흐린 색으로 되돌리면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* ⚠️⚠️ **아이콘이 든 칸도 재는가** — 대비 검사가 오래도록
     "잎사귀"(자식이 하나도 없는 칸)만 보고 있었습니다. 이 저장소의
     배지 · 칩 · 단추는 거의 전부 svg 아이콘 하나를 품고 있어서
     **한 번도 안 재졌습니다** (후기 인증 배지가 대비 3.06 으로 그
     밑에 숨어 있었습니다). 아이콘이 든 칸의 글자색만 흐리게 바꿔
     놓고 잡히는지 봅니다 — 잎사귀만 보던 때로 돌아가면 못 잡습니다.
     ⚠️ 지울 것이 **실제로 있는** 화면을 고릅니다 (이 저장소에서
     타일이 없는 화면에 되돌리기를 걸어 헛물을 켠 적이 있습니다). */
  for(const u of ["/closure", "/startup"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).dim;
    const n = await pg.evaluate(() => {
      let k = 0;
      document.querySelectorAll("#view *").forEach(function(e){
        if(!e.querySelector("svg")) return;
        const own = [].slice.call(e.childNodes)
          .filter(function(x){ return x.nodeType === 3; })
          .map(function(x){ return x.nodeValue; }).join("").trim();
        if(!own) return;
        e.style.color = "#E8E8E8";   /* 흰 바탕에서 대비 1.3 */
        k++;
      });
      return k;
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).dim;
    const ok = n > 0 && before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 아이콘이 든 칸도 대비를 잰다 · " + u +
      "  [바꾼 칸 " + n + "개 · 지금 " + JSON.stringify(before).slice(0,30) +
      " → 흐리게 하면 " + JSON.stringify(after).slice(0,60) + "]");
  }

  /* "준비 중" 자리표시자 — 프랜차이즈 분류 칸을 원래대로 돌려놓습니다.
     열두 칸이 전부 "준비 중" 이었고, 세는 값(0개 브랜드)을 내야 할
     자리였습니다 (절대 규칙 2). */
  for(const u of ["/franchise", "/join"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).ph;
    await pg.evaluate(() => {
      const e = document.querySelector("#view .fc-n, #view .jn-now-l b");
      if(e) e.textContent = "준비 중";
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).ph;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " \"준비 중\" 자리표시자 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 한 칸을 준비 중으로 하면 " + JSON.stringify(after).slice(0,50) + "]");
  }
  /* 아이콘 자리가 비었음 — 타일 안의 svg 를 지워 봅니다.
     없는 아이콘 key 를 적으면 icon() 이 **빈 문자열**을 돌려줘서
     타일이 덩그러니 빕니다 (매장 구간의 "장비" 가 fridge 라는 없는
     이름으로 몇 주 비어 있었습니다). 에러도 404 도 안 납니다. */
  /* ⚠️ 되돌리기가 **지울 것이 있는 화면**이라야 합니다 — 처음에
     /startup 을 적었는데 거기에는 .ic-t 도 .stg-i 도 없어서 아무것도
     안 지워졌고, "검사가 안 잡는다" 로 보였습니다 (검사가 아니라
     되돌리기가 틀린 것입니다 — 이 저장소에서 여러 번 겪었습니다).
     지금 타일이 있는 화면은 / (45개) · /transfer (5) · /g/:stage (1)
     입니다. /tools · /providers · /about · /startup 에는 없습니다. */
  for(const u of ["/", "/transfer"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).ico;
    await pg.evaluate(() => {
      /* ⚠️ 2026-10-11 — 메인의 타일이 .ia-t(계산도구) · .mhall-i ·
         .mstp-i 로 바뀌었습니다. 집는 자리를 AUDIT 과 같이 넓힙니다 —
         없는 요소를 집으면 아무 일도 안 나서 "검사가 안 잡는다" 로
         보입니다 (검사가 아니라 되돌리기가 틀린 자리, 열 번째). */
      /* ⚠️ 2026-10-16 §3 — 메인의 타일이 .bent-i · .bwhy-i · .bban-i ·
         .bstep-i 로 바뀌었습니다. 집는 자리를 AUDIT 과 같이 넓힙니다 —
         없는 요소를 집으면 아무 일도 안 나서 "검사가 안 잡는다" 로
         보입니다 (검사가 아니라 되돌리기가 틀린 자리, 열한 번째). */
      const e = document.querySelector("#view .ic-t svg, #view .stg-i svg," +
        " #view .ia-t svg, #view .mhall-i svg, #view .mstp-i svg," +
        " #view .bent-i svg, #view .bwhy-i svg, #view .bban-i svg," +
        " #view .bstep-i svg, #view .bcal-i svg, #view .wp-ci svg, #view .iind-i svg, #view .ipil-i svg," +
        " #view .cg-ri svg");
      if(e) e.remove();
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).ico;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 아이콘 자리가 비었음 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 타일에서 svg 를 지우면 " + JSON.stringify(after).slice(0,50) + "]");
  }

  /* 헤더 메뉴가 오른쪽 위로 올라앉음 — 2026-10-16 §4 로 메뉴가 여덟이
     되면서 넣은 검사입니다.
     ⚠️⚠️ **이것은 어느 검사도 안 보던 자리입니다.** 메뉴가 쓸 수 있는
     폭을 넘기면 가로 스크롤이 나는 것이 아니라 메뉴가 헤더 오른쪽 위로
     올라앉습니다 — gnb 가 min-width:0 이라 문서 폭이 그대로여서
     "가로 스크롤" 도 "낱말 잘림" 도 영원히 통과합니다.
     ⚠️ 되돌리기는 메뉴가 **보이는 폭**에서 해야 합니다 (1100px 아래는
     통째로 접히고 햄버거 서랍이 받습니다). */
  for(const u of ["/"]){
    await pg.setViewportSize({ width:1440, height:900 });
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).hdfit;
    await pg.evaluate(() => {
      document.querySelectorAll(".hd .gnb a").forEach(function(a){
        a.textContent = a.textContent + " 아주아주 긴 메뉴 이름";
      });
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).hdfit;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 헤더 메뉴가 오른쪽 위로 올라앉음 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 메뉴 이름을 길게 하면 " + JSON.stringify(after).slice(0,70) + "]");
  }

  /* 2026-11-30 — 로고 · 소개 문구와 첫 메뉴가 붙어 보이던 자리. 넓은 화면(1600px)에서
     메뉴 칸의 4px 여백을 걷고(헤더 간격 20px 만 남음) 소개 문구를 억지로 보이게 하면 24px 검사가 잡아야 합니다.
     ⚠️ 이 검사 서버에는 /api/session 이 없어 로그인 단추가 안 섭니다 — 그만큼 자리가 남아 폭만 줄여서는 안 걸립니다. */
  {
    await pg.setViewportSize({ width:1600, height:900 });
    await pg.goto(ROOT + "/startup", { waitUntil:"load" });
    await pg.waitForTimeout(400);
    const before = (await pg.evaluate(AUDIT)).hdfit;
    await pg.addStyleTag({ content:".hd .w-wide.hd-in{max-width:1440px!important}.hd .hd-lg-t i{display:block!important}.hd .gnb{padding:0!important;justify-content:flex-start!important}" });
    await pg.waitForTimeout(80);
    const after = (await pg.evaluate(AUDIT)).hdfit;
    const ok = before.length === 0 && after.some(function(x){ return x.indexOf("사이가") > -1; });
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 헤더 로고 · 메뉴 · 검색 사이 24px  [지금 " + JSON.stringify(before) +
      " → 여백을 걷고 소개 문구를 억지로 내면 " + JSON.stringify(after).slice(0,90) + "]");
    await pg.setViewportSize({ width:1440, height:900 });
  }

  /* 고르개 딱지가 칸보다 긺 — 딱지를 길게 바꿔 봅니다. 이 저장소에서
     세 번 당한 자리이고, 세 번 다 select 안이라 다른 검사에 안 걸렸습니다. */
  /* ⚠️⚠️ **넓은 화면에서는 되돌려도 안 잡힙니다** — 거기서는 칸이
     `width:auto` 라 딱지를 길게 하면 **칸이 같이 넓어집니다.** 잘리는
     것은 폭이 좁아 칸이 묶일 때뿐이라, 폰 폭으로 재야 합니다.
     (처음에 기본 폭으로 두었다가 "검사가 안 잡는다" 로 보였습니다 —
     검사가 아니라 되돌리기가 틀린 자리입니다.) */
  const vpWas = pg.viewportSize();
  for(const u of ["/stores", "/assets"]){
    await pg.setViewportSize({ width:360, height:900 });
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).sel;
    await pg.evaluate(() => {
      const e = document.querySelector("#view select.sel");
      /* ⚠️ 칸이 `width:auto` 라 **조금 긴 정도로는 칸이 같이 넓어집니다.**
         줄 폭(max-width:100%)을 넘겨야 잘립니다 — 넉넉히 깁니다. */
      if(e && e.options[0]) e.options[0].textContent =
        "아주 길고 긴 거르개 딱지 전체 — 칸보다 훨씬 더 긴 이름을 일부러 적습니다";
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).sel;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 고르개 딱지가 칸보다 긺 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 딱지를 길게 하면 " + JSON.stringify(after).slice(0,50) + "]");
  }
  if(vpWas) await pg.setViewportSize(vpWas);

  /* 별표(**)가 글자로 남음 — ⚠️ **자식 태그가 있는 칸**에 넣어서
     봅니다. 전에는 잎사귀만 보고 있어서, 약관·방침의 조문(p 안에
     번호 span 이 있습니다)에 남아 있던 별표를 통째로 놓쳤습니다.
     잎사귀에 넣는 되돌리기로는 그 구멍이 안 드러납니다. */
  for(const u of ["/privacy", "/terms"]){
    await pg.goto(ROOT + u, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    const before = (await pg.evaluate(AUDIT)).star;
    await pg.evaluate(() => {
      const e = document.querySelector("#view p.lg-p > span.lg-n");
      if(e) e.insertAdjacentText("afterend", "**별도의 동의**를 받습니다.");
    });
    await pg.waitForTimeout(60);
    const after = (await pg.evaluate(AUDIT)).star;
    const ok = before.length === 0 && after.length > 0;
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " 별표(**)가 글자로 남음 · " + u +
      "  [지금 " + JSON.stringify(before) +
      " → 자식 있는 칸에 별표를 넣으면 " + JSON.stringify(after).slice(0,50) + "]");
  }

  return bad;
}

(async()=>{
  if(!proveEscapes()) process.exit(1);
  await new Promise(r=>srv.listen(PORT,r));
  const b = await chromium.launch();
  const pg = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
  let bad = 0;
  for(const [name, breakJs] of CASES){
    const g = guards[name];
    if(!g){ console.log("? 검사를 못 찾음: " + name); bad++; continue; }
    await pg.goto(ROOT + g.url, { waitUntil:"load" });
    await pg.waitForTimeout(260);
    /* 먼저 멀쩡한 상태에서 통과하는지 */
    const before = await pg.evaluate("(async()=>{ " + g.body + " })()");
    /* ⚠️⚠️ **되돌리기가 터지면 그 한 건만 실패로 적고 넘어갑니다.**
       전에는 여기서 그대로 던져서 **남은 되돌리기가 통째로 안 돌았고**,
       터진 것이 어느 건인지도 안 나왔습니다 (SyntaxError 한 줄만
       보고 범인을 찾느라 한참 걸렸습니다). */
    try {
      await pg.evaluate(breakJs);
    } catch(e){
      bad++;
      console.log("❌ " + name + "  [되돌리기가 터졌습니다 — " +
        String(e.message).split("\n")[0] + "]");
      continue;
    }
    await pg.waitForTimeout(80);
    const after = await pg.evaluate("(async()=>{ " + g.body + " })()");
    const ok = (before === true) && (after !== true);
    if(!ok) bad++;
    console.log((ok ? "✅" : "❌") + " " + name +
      "  [되돌리기 전 " + JSON.stringify(before).slice(0,40) +
      " → 후 " + JSON.stringify(after).slice(0,60) + "]");
  }
  bad += await proveAudit(pg);
  await b.close(); srv.close();
  console.log(bad ? "\n❌ " + bad + "개가 실제로 안 잡습니다" : "\n✅ 전부 실제로 잡습니다");
  process.exit(bad?1:0);
})();
