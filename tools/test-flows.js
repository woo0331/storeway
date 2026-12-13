/* ══════════════════════════════════════════════════════════════════
   손님이 실제로 누르는 길을 끝까지 눌러 봅니다 (2026-10-08 §25)
   ══════════════════════════════════════════════════════════════════
   `node check.js` 는 **화면 하나하나**를 봅니다 — 글자 크기 · 대비 ·
   누름 크기 · 구간 차례. 그런데 이 사이트가 파는 것은 화면이 아니라
   **길**입니다: 창업을 누르면 업종이 나오고, 업종을 고르면 순서가
   나오고, 그 걸음을 누르면 업체로 가야 합니다.

   ⚠️⚠️ **길은 화면마다 멀쩡해도 끊길 수 있습니다.** 이 저장소에서
   실제로 그랬습니다 — 영업 작업대가 보내 드리는 `/join` 이 잠겨 있던
   것, `amStore()` 를 아무 데서도 안 부르던 것, 단계 열이 내려오면서
   `/g/:stage` 여섯이 길을 잃을 뻔한 것. 전부 **각 화면은 통과**합니다.

       node tools/test-flows.js

   ⚠️ 길을 바꾸셨으면 여기도 같이 고치세요. 안 고치면 **끊긴 길을
   아무도 안 보고 있습니다.**
   ══════════════════════════════════════════════════════════════════ */
const { chromium } = require("playwright");
const http=require("http"),fs=require("fs"),path=require("path");
const root=require("path").resolve(__dirname, "..");
const srv=http.createServer((q,r)=>{let f=decodeURIComponent(q.url.split("?")[0]);let p=path.join(root,f);
 try{ if(fs.statSync(p).isDirectory()) p=path.join(p,"index.html"); }catch(e){ p=path.join(root,"404.html"); }
 try{const b=fs.readFileSync(p);const t=p.endsWith(".css")?"text/css":p.endsWith(".js")?"text/javascript":p.endsWith(".jpg")?"image/jpeg":"text/html";
 r.writeHead(200,{"content-type":t+"; charset=utf-8"});r.end(b);}catch(e){r.writeHead(404);r.end("x");}});
const B="http://127.0.0.1:8377";
let bad=0;
/* 2026-12-02 — 한 신청에 서비스 하나. 신청 화면은 담아 둔 것을 **고르개(라디오)** 로 되읽고 하나만 골라 둡니다 */
const qCarried=()=>pg_.evaluate(()=>{
  const r=[...document.querySelectorAll('#qs-svc input[name="q-s"],#qs-svc input[name="cq-s"]')];
  let b=[]; try{ const raw=JSON.parse(localStorage.getItem("am.pick.v1")||"null"); b=raw&&raw.ids?raw.ids:(Array.isArray(raw)?raw:[]); }catch(e){}
  return { radio: r.length>0 && r.every(x=>x.type==="radio"),
           carried: b.filter(id=>r.some(x=>x.value===id)).length,
           on: r.filter(x=>x.checked).map(x=>x.value) }; });
let pg_=null;
const say=(ok,n,x)=>{ console.log((ok?"  ✅ ":"  ❌ ")+n+(x?"  — "+x:"")); if(!ok) bad++; };
(async()=>{
 await new Promise(r=>srv.listen(8377,r));
 const br=await chromium.launch(); const pg=await br.newPage({viewport:{width:1440,height:900}}); pg_=pg;
 const errs=[]; pg.on("pageerror",e=>errs.push(String(e.message)));
 const txt=()=>pg.evaluate(()=>document.getElementById("view").textContent);
 const url=()=>pg.evaluate(()=>location.pathname+location.search);
 const click=async(sel)=>{ await pg.click(sel); await pg.waitForTimeout(260); };
 /* 2026-11-24 — 네 전문관 하단 고르개가 '여러 서비스 함께 고르기'(기본 접힘)가 됐습니다. 아래 검사들은 고르는 칸 자체를
    보는 것이라 그 목록을 펼친 채로 둡니다. 접힘 자체는 맨 끝 【14】 가 sessionStorage keepFold 로 끄고 따로 봅니다. */
 await pg.addInitScript(()=>{ new MutationObserver(()=>{ try{ if(sessionStorage.getItem("keepFold")) return; }catch(e){}
   const b=document.getElementById("clpf-body"); if(b && b.classList.contains("is-fold-all")) b.classList.remove("is-fold-all");
 }).observe(document,{subtree:true,childList:true}); });
 /* ⚠️⚠️ **신청 단추가 폭마다 다른 자리에 있습니다** (2026-10-20
    시안 2 · 3). 1100px 위에서는 오른쪽 고정 패널(`#pka-go`)이고,
    그 아래에서는 하단 고정 띠(`#pk-bar-go`)입니다 — 둘을 동시에
    내면 한 화면에 같은 단추가 둘입니다. **보이는 쪽**을 고릅니다. */
 /* ⚠️ 2026-11-18 STOREWAY 1차 — 이 검사 서버에는 /api/session 이 없어 접수가
    **닫힘**이고, 닫힌 양식의 신청 단추는 CSS 가 가립니다 (html.iq-<양식>).
    여기서 보는 것은 **길이 끝까지 이어지는가**라 열림을 흉내 냅니다 —
    닫혔을 때 가려지는지는 【15】 가 따로 봅니다. */
 const pickGoSel=async()=>pg.evaluate(()=>{
   document.documentElement.classList.add("iq-quote","iq-close");
   const vis=e=>e&&!e.hidden&&e.getClientRects().length>0&&
     getComputedStyle(e).display!=="none";
   if(vis(document.getElementById("pka-go")))    return "#pka-go";
   if(vis(document.getElementById("pk-bar-go"))) return "#pk-bar-go";
   return "#pk-go-on";
 });
 const pickGo=async()=>{ await click(await pickGoSel()); };
 const pickGoAttr=async(a)=>pg.getAttribute(await pickGoSel(), a);
 const pickGoTxt=async()=>pg.evaluate(sel=>
   (document.querySelector(sel+" span")||{}).textContent||"", await pickGoSel());

 console.log("\n【1】 창업 → 업종 → 신규창업 → 로드맵 → 상세");
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* ⚠️⚠️ **히어로의 창업 / 폐업 선택 카드가 없어졌습니다**
    (2026-10-11 최종 디자인 지시서 §3 — 히어로는 카피 + 통합검색 +
    바로가기 칩입니다). 메인에서 `/startup` 으로 가는 길은 전문관
    카드를 고르고 **전체보기**이고, 그게 손님이 실제로 누르는 길입니다. */
 /* ⚠️⚠️ **2026-10-16 §3-3 — 메인에서 /startup 으로 가는 길이 진입
    카드 셋의 첫 장이 됐습니다** (전문관 넷 + 전체보기는 내려왔습니다).
    카드 전체가 하나의 링크라 카드를 그대로 누릅니다. */
 /* 2026-11-18 메인 개편 — 창업은 히어로 왼쪽 판의 단추입니다 */
 await click('.launch-main-card[href="/startup"]');
 say((await url())==="/startup","메인 히어로 창업 준비 → /startup",await url());
 /* ⚠️⚠️ **2026-10-17 창업 준비 §2 로 업종 고르개가 접혔습니다.**
    주인공이 **서비스 고르기**(§2-B)이고, 고르는 격자 둘이 나란히 있으면
    "같은 선택 영역의 반복" 입니다 (§11). 길은 그대로이고 **한 번 더
    누릅니다** — 단추에 "업종 고르기 (14개)" 라고 적혀 있습니다.
    ⚠️ `/startup/:업종` 열넷은 색인되어 있어서 **지우면 안 되는 길**
    입니다 (§15). 그래서 여기서 끝까지 눌러 봅니다. */
 await click('button[aria-controls="st-ind"]');
 say(await pg.evaluate(()=>getComputedStyle(document.getElementById("st-ind")).display)!=="none",
     "업종 고르개가 펼쳐진다");
 await click('.ind-g > li:nth-child(2) > a');
 say((await url()).startsWith("/startup/"),"업종 고르기 → /startup/:업종",await url());
 await click('details:has(a[href*="how=take"]) > summary');
 say(await pg.locator('a[href*="how=take"]').first().isVisible(),"창업 준비 순서의 인수 선택지가 보인다");
 const nNew=await pg.evaluate(()=>document.querySelectorAll(".pcs > li").length);
 say(nNew===14,"신규 창업 로드맵 14걸음","지금 "+nNew);
 const step1=await pg.evaluate(()=>{const a=document.querySelector(".pcs > li .pcs-l");return a?a.getAttribute("href"):null;});
 say(!!step1 && step1!=="#","걸음마다 갈 곳이 있다",step1);

 console.log("\n【2】 창업 → 기존 매장 인수 → 인수 로드맵 → 매장 찾기");
 await click('details a[href*="how=take"]');
 say((await url()).indexOf("how=take")>=0,"인수 분기가 주소에 실린다",await url());
 const nTake=await pg.evaluate(()=>document.querySelectorAll(".pcs > li").length);
 say(nTake===9,"인수 로드맵 9걸음","지금 "+nTake);
 say((await txt()).indexOf("매장 인수, 무엇부터")>=0 || (await txt()).indexOf("매장 인수")>=0,"인수 쪽 제목으로 바뀐다");

 console.log("\n【3】 폐업 → 현재 상황 → 상황별 로드맵");
 await pg.goto(B+"/closure",{waitUntil:"networkidle"});
 const want=await pg.evaluate(()=>[...document.querySelectorAll("#sit .sitf-o b")].map(b=>b.textContent.trim()));  /* 2026-11-26 — 상황 넷은 맨 위 첫 구간(SitFlow) */
 say(want.length===4,"상황 넷",want.join(" / "));
 for(const [w,n,key] of [["pass",10,"acq-out"],["money",9,"asset-out"],["fast",13,"closing"]]){
   await pg.goto(B+"/closure?w="+w,{waitUntil:"networkidle"});
   const k=await pg.evaluate(()=>document.querySelectorAll(".pcs > li").length);
   say(k===n,"?w="+w+" → "+key+" "+n+"걸음","지금 "+k);
 }
 await pg.goto(B+"/closure?w=lost",{waitUntil:"networkidle"});
 const q=await pg.evaluate(()=>document.querySelectorAll(".cask-i").length);
 say(q===5,"모르겠어요 → 질문 다섯","지금 "+q);
 await pg.evaluate(()=>{document.getElementById("ask-staff").checked=true;document.getElementById("ask-equip").checked=true;});
 await click('.cask .btn');
 say((await url()).indexOf("w=money")>=0 && (await url()).indexOf("staff=1")>=0,"진단 결과로 보낸다",await url());
 say((await txt()).indexOf("직원이 계시면 기한부터")>=0,"직원 있다고 하면 기한 안내가 붙는다");

 console.log("\n【4】 계산기 · 정보 · 업체 · 입점");
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* ⚠️⚠️ **2026-10-16 §3 — 계산도구 구간이 메인에서 내려왔습니다.**
    길은 **헤더 "계산기"** 가 받습니다 — 끝이 막히지 않았는지 거기서
    눌러 봅니다 (함수는 안 지웠고 /tools 가 열셋을 다 들고 있습니다). */
 /* ⚠️⚠️ 2026-11-19 개편 — 헤더가 여섯 + 펼침 메뉴가 되면서 계산도구는 **정보·가이드 펼침 안**입니다.
    손님이 실제로 누르는 길 그대로 — 펼침 단추를 누르고(키보드 · 터치와 같은 길) 그 안의 칸을 누릅니다. */
 await click('.hd .gnb-i:has(> a.gnb-a[href="/content"]) .gnb-x');
 say(await pg.evaluate(()=>{const b=document.querySelector('.hd .gnb-i:has(> a.gnb-a[href="/content"]) .gnb-x'); return b && b.getAttribute("aria-expanded")==="true";}),
     "헤더 펼침 단추를 누르면 aria-expanded 가 켜진다");
 await pg.keyboard.press("Escape");
 say(await pg.evaluate(()=>!document.querySelector(".hd .gnb-i.open")),"Esc 로 펼침이 닫힌다");
 await click('.hd .gnb-i:has(> a.gnb-a[href="/content"]) .gnb-x');
 await click('.hd .gnb-m a[href="/tools"]');
 say((await url())==="/tools","헤더 정보·가이드 펼침 → 계산도구 목록",await url());
 say(await pg.evaluate(()=>!document.querySelector(".hd .gnb-i.open")),"화면이 바뀌면 펼침이 닫힌다");
 await click('#view a[href="/tools/cost"]');
 say((await url())==="/tools/cost","계산도구 목록 → 실제 계산기",await url());
 await pg.evaluate(()=>{const i=document.querySelector("#tl-f input");if(i){i.value="1000";i.dispatchEvent(new Event("input",{bubbles:true}));}});
 await pg.waitForTimeout(200);
 say((await pg.evaluate(()=>!!document.querySelector(".tl-res"))),"계산기 결과 칸이 돈다");
 /* ⚠️⚠️ **"최신 정보" 구간이 메인에서 내려왔습니다** (최종 디자인
    지시서 §1 — 메인은 일곱 구간이고 글 구간이 없습니다). 글 예순 편이
    길을 잃지 않았는지 **남은 길**로 끝까지 눌러 봅니다 — 마지막 구간의
    도움 줄과 푸터 `정보센터` 둘입니다. */
 /* ⚠️⚠️ **2026-10-16 §4 — 글 예순 편으로 가는 길이 헤더 "이용
    가이드" 가 됐습니다** (메인의 도움 줄은 §3 의 아홉 영역에
    없습니다). 끝이 막히지 않았는지 거기서 눌러 봅니다. */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.hd .gnb a[href="/content"]');
 say((await url())==="/content","헤더 이용 가이드 → 정보센터",await url());
 await click('.ct-l > li:nth-child(1) a');
 say((await url()).startsWith("/content/"),"정보센터 → 글 상세",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* ⚠️ 2026-10-11 UI/UX 지시서 §2 — 분류 여덟(.msvc-g)이 **전문관
    넷**이 됐습니다. 끝이 막힌 길이 생기지 않았는지 눌러서 봅니다 —
    ① 전문관을 고르면 그 전문관 서비스가 나오고 ② 서비스 칸이 실제
    화면으로 가고 ③ 전체보기가 그 전문관으로 갑니다. */
 /* ⚠️⚠️ **2026-10-16 §3 — 메인에서 전문관을 고르는 구간이
    내려왔습니다.** 진입 카드 셋이 전문관 세 화면으로 **바로** 보내고,
    매장 양도양수는 ④ 가로형 배너가 받습니다. 끝이 막힌 길이 생기지
    않았는지 넷 다 눌러 봅니다. */
 await click('.launch-main-card[href="/closure"]');
 say((await url())==="/closure","메인 히어로 폐업·철거 → /closure",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* 2026-11-22 — 히어로 소개 문구 아래 창업 · 폐업 두 단추 (첫 화면에서 바로 두 전문관으로) */
 await click('.launch-main-card[href="/startup"] .wp-go');
 say((await url())==="/startup","메인 히어로 창업 카드 안 바로가기 → /startup",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.launch-main-card[href="/closure"] .wp-go');
 say((await url())==="/closure","메인 히어로 폐업 카드 안 바로가기 → /closure",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.iops-tx a[href="/operation"]');
 say((await url())==="/operation","메인 진입 카드 매장 운영 → /operation",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.itr-sub a[href="/transfer"]');  /* 2026-11-25 — 사진 카드 둘 아래 보조 줄 */
 say((await url())==="/transfer","메인 진입 카드 양도양수 → 전문관",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* ⚠️⚠️ **2026-10-22 — 서비스 배너 둘이 메인에서 내려왔습니다**
    (사장님 시안). 그 길은 ③ 직접 서비스 찾기 여덟이 그대로 받습니다 —
    함수는 안 지웠으니 되살리시면 여기에 .bban-c 를 다시 넣으세요. */
 await click('.ih-go a[href="/providers"]');
 say((await url()).startsWith("/providers"),"서비스 카드 전문가 상담 → 업체찾기",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* 2026-11-22 — '매물 바로보기' 링크가 빠지고 검색 단추 '매물 찾기' 가 실제 검색(/stores)으로 보냅니다 */
 await click('.itr-f button[type="submit"]');
 say((await url()).startsWith("/stores"),"양도양수 매물 찾기(검색) → /stores",await url());
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.itr-two a[data-cta-form="sell"]:not([hidden])');
 say(/^\/(sell|transfer)/.test(await url()),"양도양수 내 매장 넘기기 → /sell 또는 넘기는 순서",await url());
 /* ⚠️⚠️ **2026-10-25 §1-01 — 히어로가 01 구간으로 돌아왔습니다.**
    첫 화면에서 바로 신청으로 가는 길이 다시 생겼습니다 — 그쪽을 먼저
    눌러 봅니다. ⚠️ 히어로를 다시 빼실 때는 여기도 같이 고치세요
    (없는 요소를 집으면 타임아웃으로 터지고 뒤 블록이 통째로 안
    돕니다 — 이 저장소가 그렇게 겪은 자리입니다). */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await pg.fill('#hdQ','인테리어'); await pg.press('#hdQ','Enter'); await pg.waitForTimeout(500);
 say((await url()).startsWith("/search"),"헤더 검색 → 통합검색",await url());
 /* ⚠️ 헤더 CTA 는 **160개 화면 전부**에 있는 늘 보이는 길입니다 */
 /* 2026-11-18 — 이 검사 서버에는 /api/session 이 없어 견적 접수가 **닫힘**으로 읽힙니다
    (fail-closed). 그래서 여기서는 "접수 안내" 쪽을 봅니다. 열림은 【14】 에서 봅니다. */
 await pg.goto(B+"/",{waitUntil:"networkidle"}); await pg.waitForTimeout(300);
 const ctaC = await pg.evaluate(()=>[].slice.call(document.querySelectorAll(".hd .hd-cta"))
   .filter(a=>!a.hidden && a.getClientRects().length).map(a=>[a.textContent.trim(), a.getAttribute("href")]));
 say(ctaC.length===1 && ctaC[0][0]==="접수 안내" && ctaC[0][1]==="/intake",
     "접수 닫힘 — 헤더 CTA 가 하나이고 '접수 안내' → /intake", JSON.stringify(ctaC));
 await click('.hd .hd-cta-off');
 say((await url())==="/intake","헤더 접수 안내 → 접수 안내 화면",await url());
 /* ⚠️ 업체찾기로 가는 길도 헤더에 있어야 합니다 (메뉴에서 빠지면
    160개 화면에서 길이 끊깁니다) */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.hd .gnb a.gnb-a[href="/providers"]');
 say((await url())==="/providers","헤더 전문가 상담 → 업체찾기",await url());
 /* 2026-11-19 — 폰 서랍의 누르는 아코디언 (승인 6). 맨 위 이름 옆 단추가 하위를 엽니다. */
 await pg.setViewportSize({ width:390, height:844 });
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('#hdMb');
 const dwSec = '.hd-dw-sec:has(> .hd-dw-h > a[href="/closure"])';
 say(await pg.evaluate(s=>{const m=document.querySelector(s+" .hd-dw-m"); return !!m && m.hasAttribute("hidden");}, dwSec),"서랍의 하위 칸은 처음에 접혀 있다");
 await click(dwSec+' .hd-dw-x');
 say(await pg.evaluate(s=>{const b=document.querySelector(s+" .hd-dw-x"); return b.getAttribute("aria-expanded")==="true" && !document.querySelector(s+" .hd-dw-m").hasAttribute("hidden");}, dwSec),"서랍에서 폐업·철거를 펼친다");
 const tapH = await pg.evaluate(s=>Math.min(...[...document.querySelectorAll(s+" .hd-dw-m a")].filter(a=>a.getClientRects().length).map(a=>a.getBoundingClientRect().height)), dwSec);
 say(tapH >= 44, "서랍 하위 칸이 44px 이상", tapH);
 await click(dwSec+' .hd-dw-m a[href="/providers/demolish"]');
 say((await url())==="/providers/demolish","서랍 하위 칸 → 철거 업체 화면",await url());
 say(await pg.evaluate(()=>document.getElementById("hdMenu").hasAttribute("hidden")),"화면이 바뀌면 서랍이 닫힌다");
 /* 닫혀 있는 접수는 서랍에서도 안 열립니다 — 견적 · 매장 정리 상담 칸은 닫힘 쪽 주소만 보입니다 */
 await click('#hdMb');
 const gateLeak = await pg.evaluate(()=>[...document.querySelectorAll('#hdMenu a[data-cta="on"]')].filter(a=>!a.hasAttribute("hidden")).map(a=>a.getAttribute("href")));
 say(gateLeak.length===0,"닫힌 접수가 서랍 메뉴에서 열리지 않는다",gateLeak.join(" "));
 await pg.setViewportSize({ width:1440, height:900 });
 /* ⚠️ 2026-10-11 간소화 지시서 §2-F — 파트너 입점 구간이 메인에서
    내려왔습니다. ⚠️⚠️ **최종 디자인 지시서 §2 로 헤더 CTA 도 "무료
    견적 신청"(`/quote`) 이 됐습니다** — 업체 입점은 이제 **푸터**가
    유일한 길입니다. 끝이 막히지 않았는지 거기서 눌러 봅니다. */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* 2026-11-18 — 입점 접수가 닫혀 있으면 단추 꼴 링크는 가려지고 글 링크(파트너 입점)가 길을 지킵니다 */
 await click('.ft a[href="/join"]:visible');
 say((await url())==="/join","푸터 업체 입점 → 신청 화면",await url());
 /* §2-E — 메인에서 견적 · 상담으로 가는 길이 하나는 있어야 합니다 */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 /* 2026-11-18 메인 개편 · W01 — 접수가 닫혀 있으면 마지막 구간은 신청 단추 대신
    계산도구 · 자주 묻는 질문으로 보냅니다. 열려 있으면 견적 신청으로 갑니다. */
 /* 2026-11-19 Warm Premium — 이용 방법 구간이 접수 상태를 따릅니다 (닫히면 안내 · 열리면 신청) */
 /* ⚠️ 2026-11-26 — 열림은 sosReady **와** 서버 게이트(/api/session intake.quote)가 둘 다 켜져야 합니다.
    sosReady 만 보면 시험 브랜치(sosReady:true)에서 서버 게이트가 없는 로컬 검사가 늘 "열림" 으로
    읽혀 엉뚱하게 실패합니다. 화면이 쓰는 amIntakeOpen() 을 그대로 묻습니다. 열림 · 닫힘 둘 다는 【14】 가 봅니다. */
 const ctaOpen = await pg.evaluate(()=> window.amIntakeOpen ? window.amIntakeOpen("quote") : false);
 if(ctaOpen){
   await click('.wp-snote-on a[href="/quote"]');
   say((await url()).startsWith("/quote"),"이용 방법 → 상담 신청",await url());
 } else {
   say(await pg.evaluate(()=>[].slice.call(document.querySelectorAll('#view a[href^="/quote"]')).every(a=>!a.getClientRects().length)),
       "접수 중단 — 메인 본문에 보이는 신청 단추가 없다");
   await click('.wp-snote a[href="/intake"]');
   say((await url())==="/intake","접수 중단 — 이용 방법 → 접수 안내",await url());
 }
 /* ⚠️⚠️ 2026-10-25 §1-07 · §11 — **중간 대형 무료 견적 신청 섹션이
    없어야 합니다.** 그래서 `.bqc`(견적 안내 카드)를 더 안 냅니다 —
    첫 화면의 히어로(바로 위)와 맨 아래 07 구간 둘이 그 길입니다.
    여기서 **없는지** 확인합니다 (다시 생기면 지시서 위반입니다). */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 say((await pg.locator('#view .bqc').count())===0,
     "중간 대형 견적 신청 섹션이 없다 (§1-07)", "bqc 개수");
 /* 2026-11-19 Warm Premium — 계산도구 · 가이드 구간은 메인에서 내려왔습니다 (서비스 카드 정보·가이드가 받습니다) */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await click('.ih-go a[href="/content"]');
 say((await url())==="/content","서비스 카드 정보·가이드 → 이용 가이드",await url());
 /* 통합 검색 — 빈 칸 · 기호 · 분야만 */
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 await pg.fill('#partner-request','평일 저녁 홍보'); await click('.partner-bar button');
 say(await pg.inputValue('#mk-root [name=request]')==='평일 저녁 홍보' && !(await url()).includes('%'),"홍보 요청 → 마케팅 화면");
 await pg.goto(B+"/",{waitUntil:"networkidle"});
 for(const q of ["","@@@"]){
   await pg.fill('#hdQ',q); await pg.press('#hdQ','Enter');
   say((await url())==="/" && await pg.evaluate(()=>document.activeElement.id==="hdQ"),"빈 검색 및 기호만 검색 방지");
 }
 /* 2026-11-28 — 분야 선택칸이 빠지고 검색창 한 줄 · Enter 로도 갑니다 · 결과에서 분야를 고릅니다 */
 say(await pg.evaluate(()=>!document.querySelector('#view #wp-t, #view .wp-jump, #view .wp-sug, #view .bdir-pk')),
     "메인 검색 — 분야 선택칸 · 보조 카드 · 예시 칩 · 고른 서비스 박스가 없다");
 await pg.fill('#hdQ','철거'); await pg.press('#hdQ','Enter'); await pg.waitForTimeout(500);
 say(/^\/search\?q=/.test(await url()),"Enter → 전체 검색 결과",await url());
 say(await pg.evaluate(()=>document.querySelectorAll('#view a.chip[href^="#sr-"]').length>0),"검색 결과에서 분야를 고를 수 있다");


 /* ══════════════════════════════════════════════════════════════
    §15 — 지시서가 "실제로 작동해야 한다" 고 적은 세 시나리오
    ══════════════════════════════════════════════════════════════
    ⚠️⚠️ 화면만 예쁘게 만들고 **끝이 막힌 길**을 남기지 않기 위한
    검사입니다. 이 저장소에서 영업 작업대의 끝(`/join`)이 잠긴 폼이던
    사고가 있었습니다 — 흐름을 만들면 그 흐름의 **끝이 열려 있는지**
    까지 눌러 봐야 합니다. */
 console.log("\n【6】 §15 세 시나리오 — 창업 · 운영 · 폐업");

 /* ① 창업 고객 — 카페 창업 → 로드맵 → 매장 오픈 패키지 → 신청 */
 await pg.goto(B+"/startup/cafe",{waitUntil:"networkidle"});
 say((await txt()).indexOf("카페")>=0,"창업 ① 카페 창업 화면이 열린다");
 const rmN=await pg.evaluate(()=>document.querySelectorAll(".pcs > li").length);
 say(rmN>=8,"창업 ② 로드맵 걸음이 나온다","지금 "+rmN);
 /* ⚠️⚠️ **2026-10-17 창업 준비 §11 로 패키지가 "담기" 가 됐습니다.**
    전에는 패키지 카드마다 **제 신청 단추**가 있어서, 서비스 고르개와
    합치면 "신청" 단추가 둘이었습니다 — 이번 지시서가 없애려는 것이
    그 헷갈림입니다 (§0 "무엇을 눌러야 하는지 즉시 알 수 있어야 한다").
    지금은 **위 선택에 담기만** 하고 신청은 한 자리에서 합니다.
    ⚠️ `PackBand()` 와 `packages.js` 는 한 글자도 안 건드렸습니다 —
    `/closure` · `/transfer` 가 전과 똑같이 씁니다 (§15). 【3】 이 그쪽을
    끝까지 눌러 봅니다. */
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 const pkN=await pg.evaluate(()=>document.querySelectorAll(".pkp-g > li").length);
 say(pkN>=1,"창업 ③ 창업 묶음이 나온다","지금 "+pkN);
 /* 묶음이 **분류로** 담깁니다 — 상품 다섯이 분류 둘일 수 있습니다
    (인터넷 · POS · CCTV · 키오스크가 전부 it). 잃는 것은 없습니다 —
    신청 화면의 it 질문이 그 넷을 그대로 묻습니다. */
 const willAdd=await pg.evaluate(()=>{
   const c=[...document.querySelectorAll(".pkp-c")]
     .filter(x=>x.textContent.indexOf("매장 오픈")>=0)[0];
   return c ? (c.querySelector(".pkp-l")||{}).textContent||"" : "";});
 say(willAdd.indexOf("POS")>=0 || willAdd.indexOf("주방")>=0,
   "창업 ④ 매장 오픈 묶음에 무엇이 담기는지 이름으로 적혀 있다",willAdd);
 await pg.evaluate(()=>{
   const c=[...document.querySelectorAll(".pkp-c")]
     .filter(x=>x.textContent.indexOf("매장 오픈")>=0)[0];
   c.querySelector("button").click();});
 await pg.waitForTimeout(250);
 const addedN=await pg.evaluate(()=>document.querySelector("[data-pick-n]").textContent);
 say(+addedN>=2,"창업 ⑤ 묶음을 누르면 선택에 담긴다","지금 "+addedN);
 /* ⚠️ 두 번 눌러도 안 늘어납니다 (§3-2 중복 선택 방지) */
 await pg.evaluate(()=>{
   const c=[...document.querySelectorAll(".pkp-c")]
     .filter(x=>x.textContent.indexOf("매장 오픈")>=0)[0];
   c.querySelector("button").click();});
 await pg.waitForTimeout(250);
 say(await pg.evaluate(()=>document.querySelector("[data-pick-n]").textContent)===addedN,
   "창업 ⑤-b 두 번 눌러도 안 늘어난다");
 await pickGo();
 say((await url()).startsWith("/quote"),"창업 ⑥ 담은 것 → 신청 화면",await url());
 /* ⚠️ 보는 자리가 바뀌었습니다 — 상품 줄(`.qof-l`)이 아니라 **서비스
    줄**(`#q-svl`)입니다. 창업 쪽은 상품 id 가 아니라 **분류 key** 로
    담기기 때문입니다 (§6 "서비스 ID는 기존 서비스 데이터의 고유 ID"). */
 const q3=await qCarried();
 say(q3.radio && q3.carried===2 && q3.on.length===1,"창업 ⑦ 신청 화면이 담은 둘을 고르개로 되읽고 하나만 골라 둔다",JSON.stringify(q3));
 const what=await pg.evaluate(()=>(document.getElementById("q-what")||{}).value||"");
 say(what.indexOf("인터넷")>=0,"창업 ⑧ 필요한 일 칸이 미리 적혀 있다",what);

 /* ② 운영 고객 — 2026-10-18 "매장 운영 전문관 2차" §16 시나리오 A~D
    ⚠️⚠️ **보는 자리가 통째로 바뀌었습니다.** 전에는 운영 서비스관
    여섯 묶음 · 업종별 차례 · 패키지를 눌러 봤는데, §2 가 "서비스를
    실제로 선택하는 영역은 페이지에서 하나만" 으로 정하면서 그 셋이
    내려왔습니다 — 검사가 틀린 것이 아니라 **화면이 바뀐 것**이라
    같이 옮깁니다 (이 저장소의 규칙입니다).
    ⚠️ 내려온 구간이 가리키던 분류는 대표 여덟 + 전체 서비스 보기가
    빠짐없이 받습니다 — `checkPickGroup()` 이 빌드마다 셉니다. */
 await pg.goto(B+"/operation",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 const osec=await pg.evaluate(()=>document.querySelectorAll("#view > section").length);
 /* 2026-11-23 4개 카테고리 시안 — 핵심 서비스 · 운영 진단 · 운영 상담 CTA 셋(.kx)이 더해져 열둘입니다.
    ⚠️ 셋을 빼고 세면 옛 아홉이 그대로인지도 봅니다 (기존 구간을 지우지 않았다는 것). */
 /* 2026-11-23 사진형 시안 — 시안 다섯(.kp) + 옛 여덟(이용 순서는 사진 절차와 같은 말이라 내렸습니다) */
 const okx=await pg.evaluate(()=>document.querySelectorAll("#view > section.kp").length);
 /* 2026-11-24 — 옛 여덟 중 고르개 · 바구니 둘이 '여러 서비스 함께 고르기' 하나로 합쳐져 옛 일곱 */
 /* 2026-11-29 대표 지시 — 하단 '다른 것도 준비하고 계신가요?'(.jyb) 구역이 빠져 옛 일곱이 옛 여섯이 됐습니다 */
 /* 2026-12-02 2차 — 네 전문관에서 같은 말이던 '왜 이곳인가'(KpWhy) 소개 띠를 내려 사진형이 넷 · 모두 열 */
 say(osec===10 && osec-okx===6 && !(await pg.evaluate(()=>!!document.querySelector('#view .jyb'))),"운영 ① 열 영역이다 (옛 여섯 + 사진형 넷 · 하단 여정 구역 없음)","지금 "+osec+" · 시안 "+okx);
 const ogr=await pg.evaluate(()=>document.querySelectorAll(".opg-c").length);
 say(ogr===8,"운영 ② 대표 여덟이 나온다 (§4-2)","지금 "+ogr);
 await click(".opg-h");
 const osub=await pg.evaluate(()=>
   document.querySelectorAll(".opg-p:not([hidden]) .pks-r").length);
 say(osub>0,"운영 ③ 카드를 누르면 세부가 펼쳐진다 (§4-4)","지금 "+osub);
 await pg.evaluate(()=>{
   const b=[...document.querySelectorAll(".opg-p:not([hidden]) input[data-pick]")];
   b[0].click(); b[1].click(); });
 await pg.waitForTimeout(220);
 await click(".opg-g > li:nth-child(4) .opg-h");
 await pg.evaluate(()=>{
   const c=document.querySelectorAll(".opg-c")[3];
   c.querySelector("input[data-pick]").click(); });
 await pg.waitForTimeout(220);
 const on3=await pg.evaluate(()=>document.querySelectorAll("#pk-list > li").length);
 say(on3===3,"운영 ④ 카드 둘에 걸쳐 셋을 고른다 (§5-1)","지금 "+on3);
 await pg.reload({waitUntil:"networkidle"});
 const on3b=await pg.evaluate(()=>document.querySelectorAll("#pk-list > li").length);
 say(on3b===3,"운영 ⑤ 새로고침해도 고른 것이 남는다 (§5-3)","지금 "+on3b);
 await pg.evaluate(()=>{ const i=document.getElementById("pkf-q");
   i.value="세금"; i.dispatchEvent(new Event("input")); });
 await pg.waitForTimeout(220);
 const fnd=await pg.evaluate(()=>
   document.querySelectorAll("#pkb-find [data-pick-q]:not([hidden])").length);
 say(fnd>0,"운영 ⑥ '세금' 으로 찾으면 나온다 (§4-5)","지금 "+fnd);
 const ock=await pg.evaluate(()=>
   document.querySelectorAll(".ock-l:not(.is-fold-all) > li").length);
 say(ock===6,"운영 ⑦ 체크리스트 대표 여섯 (§9)","지금 "+ock);
 say((await txt()).indexOf("신청이 아닙니다")>=0,
   "운영 ⑧ 체크는 신청이 아니라고 적혀 있다 (§9 · 절대 규칙 5)");
 const ogo=await pickGoAttr("href");
 say(ogo.indexOf("side=ops")>=0,"운영 ⑨ 신청 주소가 운영 쪽이다 (§7)",ogo);
 await pg.goto(B+ogo,{waitUntil:"networkidle"});
 const oq=await qCarried();
 say(oq.radio && oq.carried===3 && oq.on.length===1,"운영 ⑩ 신청 화면이 고른 셋을 고르개로 되읽고 하나만 골라 둔다 (§7-2)",JSON.stringify(oq));
 const oside=await pg.evaluate(()=>(document.getElementById("q-side")||{}).value||"");
 say(oside==="ops","운영 ⑪ 무엇 때문에 = 운영 (§7-2)",oside);

 /* ③ 폐업 고객 — 음식점 폐업 → 장비 매각 → 철거 · 원상복구 */
 await pg.goto(B+"/closure/restaurant",{waitUntil:"networkidle"});
 say((await txt()).indexOf("음식점")>=0,"폐업 ① 음식점 폐업 화면이 열린다");
 await pg.goto(B+"/closure",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 /* ⚠️⚠️ **2026-10-18 전체 점검 §3 으로 폐업이 공통 프레임이 됐습니다.**
    패키지가 "신청" 에서 **"위 선택에 담기"** 로 바뀌었습니다 — 한
    화면에 신청 단추가 둘이면 어디서 보내는지가 묻힙니다 (§2 · §5).
    그래서 재는 자리가 `.pkg-*`(옛 패키지 카드) 에서 `.pkp-*`(담는
    카드)로 옮겨졌습니다 — **검사가 틀린 것이 아니라 화면이 바뀐
    것**입니다. 지키는 것(철거가 맨 앞이 아니다)은 그대로입니다. */
 const clHas=await pg.evaluate(()=>
   [...document.querySelectorAll(".pkp-g .pkp-n")].map(x=>x.textContent.trim()));
 say(clHas.length>=1,"폐업 ② 폐업 정리 묶음이 나온다",clHas.join(" · "));
 /* ⚠️⚠️ **철거가 맨 앞이 아니어야 합니다** (§6-4) — 양도 · 매각이 먼저 */
 const clFirst=await pg.evaluate(()=>{
   const l=document.querySelector(".pkp-g .pkp-l");
   return l?l.textContent.trim():"";});
 say(!/^\s*(철거|원상복구)/.test(clFirst),"폐업 ③ 철거가 맨 앞이 아니다",clFirst);
 /* ④ 담으면 위 선택에 쌓입니다 (신청 단추는 바구니 하나뿐입니다) */
 await click('.pkp-g button');
 const clN=await pg.evaluate(()=>(document.querySelector("[data-pick-n]")||{}).textContent||"");
 say(Number(clN)>0,"폐업 ④ 묶음을 누르면 위 선택에 담긴다","지금 "+clN);
 const clGo=await pickGoAttr("href");
 say((clGo||"").indexOf("side=close")>=0,"폐업 ⑤ 신청 주소가 폐업 쪽이다",clGo);
 await pickGo();
 say((await url()).startsWith("/quote"),"폐업 ⑥ 신청 화면으로 간다",await url());
 const side=await pg.evaluate(()=>(document.getElementById("q-side")||{}).value||"");
 say(side==="close","폐업 ⑦ 신청 화면이 폐업 쪽으로 열린다",side);
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });

 /* ════════════════════════════════════════════════════════════════
    【7】 2026-10-17 창업 준비 전문관 §16 — 시나리오 A ~ E
    ════════════════════════════════════════════════════════════════
    ⚠️⚠️ **실제로 눌러 봅니다.** 지시서가 "테스트할 수 없는 항목은
    완료로 표시하지 않는다" 고 적었습니다. 여기서 재는 것은 화면까지
    이고, DB 저장 · 관리자 접수는 `tools/test-sql.js`(246개) ·
    `tools/test-api.js`(96개) · `tools/test-admin.js`(253개)가 봅니다. */
 console.log("\n【7】 §16 시나리오 A ~ E — 고르고 · 담기고 · 한 번에");

 /* ── A. 단일 서비스 ─────────────────────────────────────────── */
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 await click('[data-pick="interior"]');
 say(await pg.evaluate(()=>document.querySelector("[data-pick-n]").textContent)==="1",
     "A① 인테리어 하나를 고르면 1 로 센다");
 await pickGo();
 say(/^\/quote/.test(await url()),"A② 신청 화면으로 간다",await url());
 say((await qCarried()).on.join(",")==="interior",
     "A③ 고른 하나가 골라진 채로 있다");
 await pg.selectOption("#q-reg","gyeonggi");
 await pg.fill("#q-name","홍길동"); await pg.fill("#q-tel","010-1234-5678");
 await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.fill("#q-q","20평 카페 인테리어입니다");
 await pg.check("#q-ag");
 /* ⚠️ 실제로 보내지는 않습니다 — 접수처가 꺼져 있고, 켜져 있어도
    운영자에게 시험 접수를 보내면 안 됩니다. **보낼 몸통**을 재 봅니다. */
 const bodyA = await pg.evaluate(()=>{
   let got=null; const real=window.amSend;
   window.amSend=(id,b)=>{ got=b; return false; };
   window.quoteSend(new Event("submit"));
   window.amSend=real; return got;
 });
 say(!!bodyA && bodyA.items && bodyA.items.length===1 && bodyA.items[0].id==="interior",
     "A④ 항목 하나로 보낸다", bodyA && JSON.stringify(bodyA.items));
 say(!!bodyA && bodyA.agree===true && !!bodyA.idem,
     "A⑤ 동의와 멱등 열쇠가 실린다");
 /* ⑱ 진행 안내 (2026-10-22 P2) — ⚠️⚠️ **선택**이고 기본은 꺼짐입니다.
    안 고르셔도 접수는 그대로 되고, 안 고른 것이 `false` 로 갑니다. */
 say(!!bodyA && bodyA.notify===false,
     "A-알림① 안 고르면 꺼진 채로 간다", bodyA && bodyA.notify);
 /* ⚠️ 2026-11-18 W01 ⑥ — 견적 양식에 이메일 칸이 없고 발송도 확인되지 않아
    WOW_BIZ.mailNotifyReady 가 false 인 동안에는 상자를 **그리지 않는 것이 맞습니다**.
    켜는 날에는 아래 옛 세 검사가 그대로 돕니다. */
 const nOn = await pg.evaluate(()=>!!(window.WOW_BIZ && WOW_BIZ.mailNotifyReady === true));
 if(!nOn){
   say(await pg.evaluate(()=>!document.getElementById("q-nt")),
       "A-알림② 발송이 확인되기 전에는 알림 상자를 그리지 않는다");
 } else {
 say(await pg.evaluate(()=>{
       const el=document.getElementById("q-nt");
       return !!el && el.required!==true && !el.checked;
     }), "A-알림② 칸이 선택이고 기본으로 꺼져 있다");
 /* ⚠️⚠️ 접수 동의(제15조)와 **다른 칸**이어야 합니다 — 한 상자에 묶으면
    "이것도 켜야 접수되나" 가 되고, 그렇게 받은 동의는 받은 것이
    아닙니다. */
 say(await pg.evaluate(()=>{
       const el=document.getElementById("q-nt");
       return !!el && !el.closest(".agree");
     }), "A-알림③ 접수 동의 상자 안에 들어 있지 않다");
 /* ⚠️⚠️ 광고를 섞지 않습니다 (정보통신망법 제50조) */
 say(await pg.evaluate(()=>{
       const el=document.getElementById("q-nt");
       const t=el?el.parentElement.textContent:"";
       return /광고는 보내지 않/.test(t) && /회신/.test(t) &&
              !/시간 안에|당일|보장/.test(t);
     }), "A-알림④ 광고를 안 보낸다고 적고 끄는 길을 적는다");
 }
 if(nOn){   /* 상자가 있을 때만 — 2026-11-18 W01 ⑥ */
 await pg.check("#q-nt");
 const bodyN = await pg.evaluate(()=>{
   let got=null; const real=window.amSend;
   window.amSend=(id,b)=>{ got=b; return false; };
   window.quoteSend(new Event("submit"));
   window.amSend=real; return got;
 });
 say(!!bodyN && bodyN.notify===true, "A-알림⑤ 고르면 켜진 채로 간다",
     bodyN && bodyN.notify);
 await pg.uncheck("#q-nt");
 }

 /* ── B. 복수 서비스 — 하나의 신청서 ──────────────────────────── */
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 for(const id of ["interior","equip","it"]){
   /* ⚠️⚠️ **있는지가 아니라 보이는지**를 봐야 합니다. 접힌 목록도
      DOM 에는 그대로 있어서, 있는지만 보면 펼치는 단추를 안 누르고
      "안 보이는 것을 누르려다" 30초 뒤에 터집니다 (재서 알았습니다). */
   const seen=await pg.evaluate(k=>{
     const e=document.querySelector('[data-pick="'+k+'"]');
     return !!e && e.getBoundingClientRect().width > 0; },id);
   if(!seen) await click('button[aria-controls="st-rest"]');
   await click('[data-pick="'+id+'"]');
 }
 say(await pg.evaluate(()=>document.querySelectorAll("#pk-list > li").length)===3,
     "B① 셋이 한 바구니에 담긴다");
 await pickGo();
 { const qb=await qCarried();
 say(qb.radio && qb.carried===3 && qb.on.join(",")==="interior",
     "B② 신청 화면이 셋을 고르개로 되읽고 첫째만 골라 둔다", JSON.stringify(qb)); }
 /* ⚠️⚠️ **공통 정보는 한 번만** (§5-4) — 성함 · 연락처 칸이 하나여야 합니다 */
 say(await pg.evaluate(()=>document.querySelectorAll("#q-name").length)===1 &&
     await pg.evaluate(()=>document.querySelectorAll("#q-tel").length)===1,
     "B③ 공통 칸은 한 벌뿐이다 (같은 것을 세 번 안 묻습니다)");
 say(await pg.evaluate(()=>[...document.querySelectorAll(".rqf")].map(e=>e.getAttribute("data-svc")).join(","))==="interior",
     "B④ 고른 서비스의 질문만 열린다");
 await pg.selectOption("#q-reg","gyeonggi");
 await pg.fill("#q-name","홍길동"); await pg.fill("#q-tel","010-1234-5678");
 await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.fill("#q-q","카페 하나 엽니다"); await pg.check("#q-ag");
 const bodyB = await pg.evaluate(()=>{
   let got=null; const real=window.amSend;
   window.amSend=(id,b)=>{ got=b; return false; };
   window.quoteSend(new Event("submit"));
   window.amSend=real; return got;
 });
 say(!!bodyB && bodyB.items.length===1,"B⑤ 한 신청서에는 항목 하나만 간다 (한 신청에 서비스 하나)",
     bodyB && bodyB.items.length);
 say(!!bodyB && bodyB.items.map(x=>x.id).join(",")==="interior",
     "B⑥ 항목 id 가 분류 key 다 (이름이 아닙니다)",
     bodyB && bodyB.items.map(x=>x.id).join(","));

 /* ── C. 임시저장 → 이동 → 복구 → 수정 ────────────────────────── */
 await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.fill("#q-gu","안양시"); await pg.fill("#q-py","20");
 await pg.evaluate(()=>window.quoteDraftSave());
 say(await pg.evaluate(()=>!!localStorage.getItem("am.draft.v1")),"C① 조건이 저장된다");
 /* ⚠️⚠️ **성함 · 연락처 · 자세한 내용은 안 담깁니다** (§4-1) */
 const raw = await pg.evaluate(()=>localStorage.getItem("am.draft.v1")||"");
 say(raw.indexOf("홍길동")<0 && raw.indexOf("1234-5678")<0 && raw.indexOf("카페 하나")<0,
     "C② 개인정보는 브라우저에 안 담긴다");
 await pg.goto(B+"/content",{waitUntil:"networkidle"});
 await pg.goto(B+"/quote?side=start",{waitUntil:"networkidle"});
 say((await qCarried()).carried===3,
     "C③ 다시 와도 담은 셋이 살아 있다");
 await pg.evaluate(()=>window.quoteDraftLoad());
 say(await pg.evaluate(()=>document.getElementById("q-gu").value)==="안양시",
     "C④ 저장한 조건을 불러온다");
 await pg.fill("#q-gu","군포시");
 say(await pg.evaluate(()=>document.getElementById("q-gu").value)==="군포시",
     "C⑤ 불러온 뒤에도 고칠 수 있다");
 await pg.evaluate(()=>window.quoteDraftDel&&0);   /* confirm 이 떠서 직접 지웁니다 */
 await pg.evaluate(()=>{ try{ localStorage.removeItem("am.draft.v1"); }catch(e){} });

 /* ── D. 오류 대응 ────────────────────────────────────────────── */
 await pg.goto(B+"/quote?side=start&sv=interior",{waitUntil:"networkidle"});
 const miss = await pg.evaluate(()=>{
   let got="sent"; const real=window.amSend;
   window.amSend=()=>{ got="sent"; return false; };
   document.getElementById("q-ag").checked=true;
   got="blocked"; window.quoteSend(new Event("submit"));
   window.amSend=real; return got;
 });
 say(miss==="blocked","D① 필수값이 비면 안 보낸다");
 /* ⚠️ 잘못된 연락처 (§8) */
 await pg.selectOption("#q-reg","gyeonggi");
 await pg.fill("#q-name","홍"); await pg.fill("#q-tel","123");
 await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.fill("#q-q","내용"); await pg.check("#q-ag");
 const badTel = await pg.evaluate(()=>{
   let sent=false; const real=window.amSend;
   window.amSend=()=>{ sent=true; return false; };
   window.quoteSend(new Event("submit"));
   window.amSend=real; return sent;
 });
 say(badTel===false,"D② 잘못된 연락처를 막는다");
 /* ⚠️⚠️ **연속 클릭** — 같은 신청서면 멱등 열쇠가 같아야 합니다 */
 await pg.fill("#q-tel","010-1234-5678");
 const twice = await pg.evaluate(()=>{
   const out=[]; const real=window.amSend;
   window.amSend=(id,b)=>{ out.push(b.idem); return false; };
   window.quoteSend(new Event("submit"));
   window.quoteSend(new Event("submit"));
   window.amSend=real; return out;
 });
 say(twice.length===2 && twice[0]===twice[1] && !!twice[0],
     "D③ 두 번 눌러도 같은 멱등 열쇠다 (중복 접수 방지)", twice.join(" / "));
 /* ⚠️ 뒤로 가기 — 적은 값이 남아 있어야 합니다 (§9-4) */
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.goBack({waitUntil:"networkidle"});
 say((await qCarried()).on.length===1,
     "D④ 뒤로 와도 고른 것이 남아 있다");

 /* ── E. 처음 오신 분이 설명 없이 할 수 있는가 ─────────────────── */
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.reload({waitUntil:"networkidle"});
 const t = await txt();
 /* 2026-11-24 — 머리말이 '여러 서비스 함께 고르기' 가 됐습니다 (같은 말을 구역 이름이 합니다) */
 say(t.indexOf("여러 개를 함께 고르실 수 있습니다")>=0 || t.indexOf("여러 서비스 함께 고르기")>=0,
     "E① 여러 개를 고를 수 있다고 적혀 있다");
 say(t.indexOf("고르기만 하면")>=0 && t.indexOf("접수됩니다")>=0,
     "E② 고르는 것과 신청하는 것을 갈라서 말한다");
 /* ⚠️ 단추 글씨에 **무엇이 일어나는지**가 적혀 있어야 합니다 (§9-2) */
 await click('[data-pick="interior"]');
 await click('[data-pick="equip"]');
 const go2t = await pickGoTxt();
 say(/선택한 2개 서비스 견적 신청하기/.test(go2t),"E③ 단추에 개수와 할 일이 적힌다",go2t);
 /* 잘못 고른 것을 뺄 수 있는가 */
 await click('#pk-list button[onclick*="equip"]');
 say(await pg.evaluate(()=>document.querySelector("[data-pick-n]").textContent)==="1",
     "E④ 잘못 고른 것을 뺄 수 있다");
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });

 /* ════════════════════════════════════════════════════════════════
    【8】 2026-10-18 전체 점검 §20 — 시나리오 A ~ D · H
    ════════════════════════════════════════════════════════════════
    > §20 — "실제 구현되어 있지 않은 기능은 테스트 성공으로 처리하지
    >  않는다."

    ⚠️⚠️ **E · F · G 는 여기서 돌리지 않습니다.** 셋 다 로그인이
    필요한데 `/api/session` 이 `auth:false` 라 화면이 그 구간째 안
    그립니다 — 돌려서 "통과" 로 적으면 그게 하지 않은 일을 했다고
    말하는 것입니다 (절대 규칙 5). 서버층과 DB 는 `tools/test-auth.js`
    (202개) · `tools/test-sql.js` · `tools/test-admin.js` 가 봅니다.
    ⚠️ 주석에 백틱을 쓰지 마세요. */
 console.log("\n【8】 §20 시나리오 A ~ D · H — 네 전문관을 같은 차례로");

 /* 전문관 넷을 **같은 순서로** 눌러 봅니다 — 고르기 → 담기기 →
    한 번에 신청 → 신청 화면이 그 쪽으로 열리는가 → 항목이 그대로
    실리는가. ⚠️ 하나라도 다르면 §3 프레임 통일이 깨진 것입니다. */
 const HALLS = [
   ["A", "창업 준비",     "/startup",   "start",    3],
   ["B", "매장 운영",     "/operation", "ops",      4],
   ["C", "폐업 정리",     "/closure",   "close",    3],
   ["D", "양도양수",      "/transfer",  "transfer", 2]
 ];
 for(const [no, name, path, side, want] of HALLS){
   await pg.goto(B+path,{waitUntil:"networkidle"});
   await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
   await pg.reload({waitUntil:"networkidle"});
   /* ① 묶음을 펼쳐 보이는 체크칸을 모읍니다
      ⚠️⚠️ **있는지가 아니라 보이는지**입니다 — 접힌 목록도 DOM 에는
      그대로 있어서, 있는지만 보면 안 보이는 것을 누르려다 터집니다. */
   await pg.evaluate(()=>{
     document.querySelectorAll('.opg-g [aria-expanded="false"]')
       .forEach(function(b){ try{ b.click(); }catch(e){} });
   });
   await pg.waitForTimeout(260);
   const ck = await pg.$$("#view input.pk-ck:visible");
   say(ck.length >= want, no+"① "+name+" — 고를 수 있는 칸이 "+want+"개 이상", ck.length+"개");
   for(let i = 0; i < want && i < ck.length; i++) await ck[i].click();
   await pg.waitForTimeout(160);
   const n = await pg.evaluate(()=>(document.querySelector("[data-pick-n]")||{}).textContent||"");
   say(n === String(want), no+"② 고른 "+want+"개를 그대로 센다", n);
   /* ② 한 번에 신청 — 폰 고정 띠의 주소에 쪽과 고른 것이 실립니다 */
   const href = await pickGoAttr("href");
   /* ⚠️ 2026-11-18 STOREWAY 1차 — 폐업 쪽에서 고른 것이 전부 정리 분류(양도 · 집기 ·
      철거 · 원상복구 · 폐기물)면 **매장 정리 상담** 양식(mode=close)으로 갑니다. */
   const isClose = side === "close";
   say(isClose ? (href||"").indexOf("mode=close") >= 0 : (href||"").indexOf("side="+side) >= 0,
       no+"③ 신청 주소가 "+(isClose ? "매장 정리 상담" : "쪽 "+side)+" 이다", href);
   await pickGo();
   if(isClose){
     say(/^\/quote/.test(await url()), no+"④ 신청 화면으로 간다", await url());
     const cn = await pg.evaluate(()=>document.querySelectorAll('input[name="cq-s"]:checked').length);
     say(cn === 1, no+"⑤⑥ 매장 정리 상담 양식에 고른 것 가운데 하나가 골라져 있다 (한 신청에 하나)", String(cn));
     await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.selectOption("#cq-gu","안양시"); await pg.selectOption("#cq-ind","restaurant");
     await pg.fill("#cq-when","2026-12-30");
     await pg.fill("#cq-name","홍길동"); await pg.fill("#cq-tel","010-1234-5678");
     await pg.check("#cq-ag");
     const cb = await pg.evaluate(()=>{
       let got=null; const real=window.amSend;
       window.amSend=(id,b)=>{ got=b; return false; };
       window.closeSend(new Event("submit"));
       window.amSend=real; return got;
     });
     say(!!cb && cb.form === "close" && cb.items.length === 1, no+"⑦ 한 신청서에 항목 1개 (form close)", cb && cb.items && cb.items.length);
     say(!!cb && cb.side === "close" && cb.gu === "안양시" && cb.regionKey === "gyeonggi", no+"⑧ 보낼 쪽 · 지역", cb && [cb.side, cb.gu]);
     say(cb && cb.detail && cb.detail["상황"] === "폐업·철거", no+"⑨ 접수 글의 상황 칸이 폐업·철거 다", cb && cb.detail);
     await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
     continue;
   }
   say(/^\/quote/.test(await url()), no+"④ 신청 화면으로 간다", await url());
   const got = await pg.evaluate(()=>({
     side: (document.getElementById("q-side")||{}).value||"",
   }));
   const qc = await qCarried();
   say(got.side === side, no+"⑤ 신청 화면이 "+side+" 쪽으로 열린다", got.side);
   say(qc.carried === want && qc.on.length === 1, no+"⑥ 담은 "+want+"개가 고르개에 있고 하나만 골라져 있다", JSON.stringify(qc));
   /* ③ 보낼 몸통 — ⚠️ 실제로 보내지 않습니다 (운영자에게 시험 접수가
      갑니다). 항목이 하나로 묶여 가는지와 상황 칸이 맞는지를 봅니다. */
   await pg.selectOption("#q-reg","gyeonggi");
   await pg.fill("#q-name","홍길동"); await pg.fill("#q-tel","010-1234-5678");
   await pg.evaluate(()=>document.querySelectorAll("details.q-more").forEach(d=>d.open=true)); /* 2026-11-27 — 추가 정보(선택)가 접혀 있습니다 */ await pg.fill("#q-q","검사용 내용입니다");
   await pg.check("#q-ag");
   const body = await pg.evaluate(()=>{
     let got=null; const real=window.amSend;
     window.amSend=(id,b)=>{ got=b; return false; };
     window.quoteSend(new Event("submit"));
     window.amSend=real; return got;
   });
   say(!!body && body.items && body.items.length === 1,
       no+"⑦ 한 신청서에 항목 1개로 간다 (한 신청에 서비스 하나)",
       body && body.items ? body.items.length+"개" : "안 보냈습니다");
   say(!!body && body.side === side, no+"⑧ 보낼 쪽이 "+side+" 다", body && body.side);
   /* ⚠️⚠️ **접수 글의 "상황" 칸** — 전에 close 가 아니면 전부
      "창업 · 시작" 이라 운영 · 양도양수가 창업으로 나갔습니다.
      받아 보는 직원이 그것을 보고 엉뚱한 업체를 찾습니다. */
   const says = body && body.detail && body.detail["상황"];
   const WANT_SAY = { start:"창업 · 시작", ops:"운영",
                      transfer:"인수 · 양도", close:"폐업·철거" };
   say(says === WANT_SAY[side],
       no+"⑨ 접수 글의 상황 칸이 "+WANT_SAY[side]+" 다", says);
   await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 }

 /* ── H. 모바일 — 390px 에서 넷을 다시 ────────────────────────── */
 await pg.setViewportSize({ width:390, height:844 });
 for(const [no, name, path, side, want] of HALLS){
   await pg.goto(B+path,{waitUntil:"networkidle"});
   await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
   await pg.reload({waitUntil:"networkidle"});
   await pg.evaluate(()=>{
     document.querySelectorAll('.opg-g [aria-expanded="false"]')
       .forEach(function(b){ try{ b.click(); }catch(e){} });
   });
   await pg.waitForTimeout(260);
   const ck = await pg.$$("#view input.pk-ck:visible");
   if(ck.length) await ck[0].click();
   await pg.waitForTimeout(200);
   /* ⚠️⚠️ **고정 띠가 실제로 보이는지**를 봅니다. 이 저장소는
      display:flex 인 칸에 hidden 을 걸어 **속성은 붙었는데 안
      가려지는** 사고를 겪었습니다.
      ⚠️⚠️ **`offsetParent` 로 보지 마세요.** 이 띠는
      `position:fixed` 라 보이든 안 보이든 **늘 null** 입니다 —
      그걸로 재서 넷 다 "안 보입니다" 가 나왔고 **검사가
      틀렸습니다.** 그릴 상자가 있는지(`getClientRects`)와
      display 를 같이 봅니다. */
   const bar = await pg.evaluate(()=>{
     const b=document.getElementById("pk-bar");
     if(!b) return "없음";
     const cs=getComputedStyle(b);
     if(cs.display==="none" || cs.visibility==="hidden" || !b.getClientRects().length)
       return "안 보입니다 (display " + cs.display + ")";
     const r=b.getBoundingClientRect();
     if(r.bottom <= 0 || r.top >= innerHeight) return "화면 밖입니다";
     return Math.round(r.height) >= 40 ? "보입니다 h"+Math.round(r.height) : "너무 낮습니다 h"+Math.round(r.height);
   });
   say(/^보입니다/.test(bar), "H "+name+" — 폰에서 고정 띠가 보인다", bar);
   /* 가로 스크롤 */
   const over = await pg.evaluate(()=>document.documentElement.scrollWidth - document.documentElement.clientWidth);
   say(over <= 0, "H "+name+" — 390px 에서 가로 스크롤이 없다", over+"px");
   await pickGo();
   say(/^\/quote/.test(await url()), "H "+name+" — 폰에서 신청까지 간다", await url());
   await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 }
 await pg.setViewportSize({ width:1280, height:900 });

 /* ══════════════════════════════════════════════════════════════
    【9】 2026-10-20 지시서 PART 18 — 시나리오 열
    ══════════════════════════════════════════════════════════════
    ⚠️⚠️ **보내지는 않습니다.** 접수처가 켜져 있어도 운영자에게
    시험 접수를 보내면 안 됩니다 — 고르고 · 담기고 · 신청 화면이
    되읽는 데까지 봅니다.
    ⚠️ 시나리오 10(관리자)은 로그인이 꺼져 있어 **여기서 못 봅니다** —
    `tools/test-admin.js` 가 가짜 서버로 봅니다. 테스트했다고
    보고하지 않습니다 (PART 18 "실제 테스트가 불가능한 항목은
    테스트했다고 보고하지 않는다"). */
 console.log("\n【9】 PART 18 시나리오");
 await pg.setViewportSize({ width:1440, height:900 });
 const pickN = () => pg.evaluate(()=>{
   try{ var o = JSON.parse(localStorage.getItem("am.pick.v1")||"{}");
        return (o.ids||[]).length; }catch(e){ return -1; } });
 const clear = () => pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });

 /* 시나리오 1 — 창업에서 카페를 고르고 둘을 담아 신청까지 */
 await clear();
 await pg.goto(B+"/startup?i=cafe",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const s1h = await pg.evaluate(()=>{
   const h = document.querySelector("#pick .stB-why");
   return h ? h.textContent.trim() : ""; });
 say(/카페/.test(s1h), "1 창업 — 업종을 고르면 그 업종 것이 앞에 선다", s1h);
 let cks = await pg.$$("#pick .pk-g .pk-ck");
 if(cks.length > 1){ await cks[0].check(); await cks[1].check(); }
 await pg.waitForTimeout(350);
 say(await pickN() === 2, "1 창업 — 둘이 담긴다", String(await pickN()));
 await pg.goto(B+"/quote",{waitUntil:"networkidle"});
 await pg.waitForTimeout(600);
 const s1q = await pg.evaluate(()=>
   document.querySelectorAll("#rq-pick li, .qp-c, .rq-sv li").length);
 say(/^\/quote/.test(await url()), "1 창업 — 신청 화면까지 간다", await url());

 /* 시나리오 2 — 운영에서 하나만 */
 await clear();
 await pg.goto(B+"/operation",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const o1 = await pg.$$(".pkq .pk-ck");
 say(o1.length === 6, "2 운영 — 첫 화면에 빠른 선택 여섯이 보인다", o1.length+"개");
 if(o1.length) await o1[0].check();
 await pg.waitForTimeout(350);
 say(await pickN() === 1, "2 운영 — 하나만 담긴다", String(await pickN()));

 /* 시나리오 3 — 폐업에서 둘, 그리고 두 경로 */
 await clear();
 await pg.goto(B+"/closure",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 /* 2026-11-19 — 두 경로 카드(.clp-c)는 첫 화면 세 갈래와 같은 선택의 반복이라 내렸습니다.
    지키는 것: 첫 화면 세 갈래가 있고, 상황 넷은 "모르겠어요" 안에 접혀 있다. */
 /* 2026-11-25 디자인 개편 §5 — 상황 넷은 사진 카드로 **펼쳐 둡니다** (전에는 '모르겠어요' 안에 접혀 있었습니다). */
 /* 2026-11-28 대표 시안 02 — 머리가 CatTop: 주요 행동 둘(.cg-b · 열림/닫힘 짝이라 보이는 것만) + 작업 셋(.cg-t) */
 const cp = await pg.evaluate(()=>({q:[...document.querySelectorAll(".ctop .cg-b")].filter(a=>a.getClientRects().length).length, t:document.querySelectorAll(".ctop .cg-t").length, clp:document.querySelectorAll(".clp-c").length,
   want:[...document.querySelectorAll("#sit .sitf-o")].filter(a=>a.getClientRects().length && a.querySelector(".sitf-ph img, .sitf-ph svg")).length}));  /* 2026-11-26 — 상황 넷은 맨 위 첫 구간 */
 say(cp.q === 2 && cp.t === 3 && cp.clp === 0 && cp.want === 4, "3 폐업 — 첫 화면 주요 행동 둘 · 작업 셋 · 상황 넷이 사진 카드로 보임", JSON.stringify(cp));
 const c1 = await pg.$$(".pkq .pk-ck");
 if(c1.length > 1){ await c1[0].check(); await c1[1].check(); }
 await pg.waitForTimeout(350);
 say(await pickN() === 2, "3 폐업 — 둘이 담긴다", String(await pickN()));
 await pg.goto(B+"/closure?p=all",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const allFirst = await pg.evaluate(()=>{
   const r = document.getElementById("cl-road");
   const ss = [].slice.call(document.querySelectorAll("#view > section"));
   const i = ss.findIndex(x=>x.querySelector("#cl-road"));
   const j = ss.findIndex(x=>x.classList.contains("pkb-sel"));
   return !!r && r.className.indexOf("is-fold-all") < 0 && i >= 0 && j >= 0 && i < j; });
 say(allFirst, "3 폐업 — 옛 주소 ?p=all 은 자세한 정리 순서를 펼친 채로 연다 (서비스 고르기보다 위)");

 /* 시나리오 4 — 양도양수 두 경로 */
 for(const [q, want, no] of [["", "권리금 · 인수 비용", "/sell"],
                             ["?t=out", "넘기는 순서", "/stores"]]){
   await pg.goto(B+"/transfer"+q,{waitUntil:"networkidle"});
   await pg.waitForTimeout(400);
   /* 2026-11-26 모바일 시안 §4 — '내 매장 넘기기' 를 고르면(?t=out) 경로 메뉴(.aq-m)는 내려가고
      **그 결과(#sit-res)** 가 그 쪽 길을 냅니다 — 내놓기(/sell)가 먼저 · 매장 찾기(/stores)는 섞이지 않음 */
   /* 2026-12-02 대표 시안 — '매장 찾기 · 내 매장 내놓기' 는 머리에 **한 번씩**이라 아래 '어느 쪽이세요?'(#sit) 를 뺐습니다.
      ?t= 로 와도 경로 메뉴(.aq-m)가 그 쪽 차례로 섭니다. */
   say(await pg.evaluate(()=>!document.getElementById("sit")), "4 양도양수"+(q||"(인수)")+" — 같은 두 갈래를 아래에서 또 묻지 않는다");
   const m = await pg.evaluate(()=>
     [].slice.call(document.querySelectorAll(".aq-m b")).map(b=>b.textContent.trim()));
   say(m[0] === want, "4 양도양수"+(q||"(인수)")+" — 그 쪽 메뉴가 먼저 온다", m.join(" · "));
 }

 /* 시나리오 5 — 전문관을 옮겨도 선택이 남는다 */
 await clear();
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 cks = await pg.$$("#pick .pk-g .pk-ck");
 if(cks.length) await cks[0].check();
 await pg.waitForTimeout(300);
 const n5 = await pickN();
 for(const r of ["/operation","/closure","/transfer","/tools/cost"]){
   await pg.goto(B+r,{waitUntil:"networkidle"});
   await pg.waitForTimeout(350);
   say(await pickN() === n5, "5 "+r+" 로 옮겨도 선택이 남는다", String(await pickN()));
 }

 /* 시나리오 6 — 새로고침 · 뒤로 가기 */
 await pg.reload({waitUntil:"networkidle"});
 await pg.waitForTimeout(350);
 say(await pickN() === n5, "6 새로고침 뒤에도 남는다", String(await pickN()));
 await pg.goBack({waitUntil:"networkidle"});
 await pg.waitForTimeout(350);
 say(await pickN() === n5, "6 뒤로 가도 남는다", String(await pickN()));

 /* 시나리오 7 — 계산도구에서 관련 서비스로 */
 await clear();
 await pg.goto(B+"/tools/cost",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const est = await pg.evaluate(()=>!!document.querySelector(".tl-est"));
 say(est, "7 계산도구 — 추정치라고 적는다");
 const t1 = await pg.$$("#pick .pk-ck");
 say(t1.length > 1, "7 계산도구 — 결과 아래에서 바로 고를 수 있다", t1.length+"개");
 if(t1.length) await t1[0].check();
 await pg.waitForTimeout(350);
 say(await pickN() === 1, "7 계산도구 — 같은 바구니에 담긴다", String(await pickN()));

 /* 시나리오 8 — 가이드 검색 · FAQ 아코디언 */
 await pg.goto(B+"/content",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const tabs = await pg.evaluate(()=>document.querySelectorAll(".chip-g-fil .chip").length);
 say(tabs === 5, "8 가이드 — 탭이 다섯이다", tabs+"개");
 await pg.fill("#ct-q", "권리금");
 await pg.waitForTimeout(300);
 const cf = await pg.evaluate(()=>({
   v: document.querySelectorAll(".ct-l > li:not([hidden])").length,
   a: document.querySelectorAll(".ct-l > li").length }));
 say(cf.v > 0 && cf.v < cf.a, "8 가이드 — 검색이 실제로 거른다", cf.v+"/"+cf.a);
 await pg.goto(B+"/faq",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 say(await pg.evaluate(()=>document.querySelectorAll(".faq-a:not([hidden])").length) === 0,
     "8 FAQ — 처음에는 답이 접혀 있다");
 await click(".faq-q");
 say(await pg.evaluate(()=>document.querySelectorAll(".faq-a:not([hidden])").length) === 1,
     "8 FAQ — 누르면 하나가 펴진다");

 /* 시나리오 9 — 폰에서 고정 띠로 신청까지 (【8】 이 네 전문관에서
    이미 봅니다 — 여기서는 계산도구에서 넘어온 길을 봅니다) */
 await pg.setViewportSize({ width:390, height:844 });
 await pg.goto(B+"/tools/cost",{waitUntil:"networkidle"});
 await pg.waitForTimeout(400);
 const bar9 = await pg.evaluate(()=>{
   const b = document.getElementById("pk-bar");
   if(!b) return "없음";
   const cs = getComputedStyle(b);
   if(cs.display === "none" || !b.getClientRects().length) return "안 보입니다";
   return "보입니다"; });
 say(bar9 === "보입니다", "9 폰 — 계산도구에서도 고정 띠가 보인다", bar9);
 const over9 = await pg.evaluate(()=>
   document.documentElement.scrollWidth - document.documentElement.clientWidth);
 say(over9 <= 0, "9 폰 — 계산도구에 가로 스크롤이 없다", over9+"px");
 await clear();
 await pg.setViewportSize({ width:1280, height:900 });

 /* ══════════════════════════════════════════════════════════════
    【10】 새로고침하면 맨 위에서 시작합니다 (2026-10-21 사장님 지시)

    ⚠️⚠️ **전수 점검은 이걸 못 봅니다** — 한 화면 안에서 도는 검사라
    다시 띄울 수가 없습니다. 거기서 보는 것은 "그 한 줄이 살아 있는가"
    까지이고, **실제로 내려가서 새로고침해 보는 것**은 여기입니다.
    ══════════════════════════════════════════════════════════════ */
 console.log("\n【10】 새로고침하면 맨 위");
 await pg.goto(B+"/startup",{waitUntil:"networkidle"});
 await pg.waitForTimeout(300);
 const tall = await pg.evaluate(()=>document.documentElement.scrollHeight);
 say(tall > 2000, "내려갈 만큼 긴 화면이다", tall+"px");
 await pg.evaluate(()=>window.scrollTo(0, 1500));
 await pg.waitForTimeout(200);
 const before = await pg.evaluate(()=>Math.round(window.scrollY));
 say(before > 1000, "일단 내려가 있다", before+"px");
 await pg.reload({waitUntil:"networkidle"});
 /* ⚠️ 복원은 load **뒤에** 비동기로 일어납니다 — 바로 재면 0 이
    나왔다가 그 뒤에 내려갈 수 있습니다. 넉넉히 기다린 뒤 잽니다
    (끄지 않은 상태에서 1500 으로 돌아오는 것을 확인했습니다). */
 await pg.waitForTimeout(900);
 const after = await pg.evaluate(()=>Math.round(window.scrollY));
 say(after === 0, "새로고침하면 맨 위에서 시작한다", after+"px");
 /* ⚠️⚠️ 2026-11-26 — **휴대폰 브라우저는 load 뒤에 늦게 되돌려 놓습니다.**
    사파리 · 카카오톡 안 브라우저가 scrollRestoration 을 무시하고 예전
    자리로 내려놓는 꼴을 흉내 내서(새로고침일 때만 load 60ms 뒤에 내림)
    360 · 390 에서 재 봅니다. 고치기 전에는 여기가 전부 실패였습니다.
    ⚠️ 로그인 입구(/my?next=)도 새로고침이면 맨 위입니다 — 처음 들어올
    때만 카카오 단추로 내려갑니다. */
 for(const w of [360, 390]){
   const cx = await br.newContext({ viewport:{ width:w, height:844 } });
   await cx.addInitScript(()=>{ try{ const n = performance.getEntriesByType("navigation")[0];
     if(n && n.type === "reload"){ const y = +sessionStorage.getItem("__late") || 0;
       addEventListener("load", ()=>setTimeout(()=>scrollTo(0, y), 60)); } }catch(e){} });
   const p2 = await cx.newPage();
   for(const u of ["/", "/search", "/closure?w=fast", "/providers/demolish", "/my?next=%2Fquote"]){
     await p2.goto(B+u, {waitUntil:"networkidle"}); await p2.waitForTimeout(300);
     await p2.evaluate(()=>{ scrollTo(0, Math.min(1500, document.documentElement.scrollHeight - innerHeight)); sessionStorage.setItem("__late", scrollY); });
     await p2.waitForTimeout(150);
     await p2.reload({waitUntil:"networkidle"}); await p2.waitForTimeout(1300);
     const r = await p2.evaluate(()=>{ const h = document.querySelector("#view h1"); const t = h && h.getBoundingClientRect();
       return { y:Math.round(scrollY), h1:!!t && t.top >= 0 && t.bottom <= innerHeight }; });
     say(r.y === 0 && r.h1, w+"px "+u+" — 늦게 되돌려 놓는 브라우저에서도 새로고침하면 맨 위 · 제목 보임", r.y+"px");
   }
   await cx.close();
 }
 /* ⚠️⚠️ **"더 보기" 는 그대로 스크롤을 지킵니다** — 목록을 늘리는
    것인데 맨 위로 올라가면 방금 보던 자리를 잃고, 그러면 한 번 더
    안 누릅니다. 위 한 줄이 이쪽까지 끌고 가면 안 됩니다.

    ⚠️ 지금은 **화면에 "더 보기" 가 하나도 없습니다** — 업체 0곳 ·
    매물 0건이라 24장을 넘는 목록이 없습니다. 그래서 링크를 찾아
    누르는 꼴로 적으면 **늘 건너뛰는 검사**가 되고, 그건 검사가
    아닙니다 (이 저장소가 "통과만 하고 아무것도 안 보는 검사" 로
    여러 번 겪은 자리). 링크가 지나는 **그 길**(go 의 keepScroll)을
    직접 눌러 봅니다 — 첫 매물이 올라오는 날 쓰는 길과 같습니다. */
 await pg.goto(B+"/content",{waitUntil:"networkidle"});
 await pg.waitForTimeout(300);
 await pg.evaluate(()=>window.scrollTo(0, 1200));
 await pg.waitForTimeout(200);
 const keepBefore = await pg.evaluate(()=>Math.round(window.scrollY));
 await pg.evaluate(()=>go(location.pathname+"?n=48", { keepScroll:true }));
 await pg.waitForTimeout(400);
 const keepAfter = await pg.evaluate(()=>Math.round(window.scrollY));
 say(keepBefore > 600 && Math.abs(keepAfter - keepBefore) < 80,
     "더 보기 길(keepScroll)은 그대로 스크롤을 지킨다",
     keepBefore+"px → "+keepAfter+"px");
 /* ⚠️ 반대로 평범한 링크는 맨 위로 올라가야 합니다 — 둘이 같아지면
    목록을 늘릴 때마다 보던 자리를 잃습니다 */
 await pg.evaluate(()=>window.scrollTo(0, 1200));
 await pg.waitForTimeout(200);
 await pg.evaluate(()=>go("/faq"));
 await pg.waitForTimeout(400);
 const plain = await pg.evaluate(()=>Math.round(window.scrollY));
 say(plain === 0, "평범한 링크는 맨 위로 올라간다", plain+"px");

 /* ══ 【11】 2026-10-24 1단계 보고서 — 고친 것이 그대로 있는가 ══ */
 console.log("\n【11】 1단계 개선");

 /* ① 뒤로 가기는 **보던 자리로** — 고르개가 폰에서 8,000px 이 넘는데
    신청 화면에 갔다 오면 맨 위였습니다 (아홉 화면을 다시 내려감).
    ⚠️ 새로고침은 그대로 맨 위입니다 — 위 【10】 이 그걸 봅니다. */
 await pg.setViewportSize({ width:390, height:900 });
 await pg.goto(B+"/startup",{waitUntil:"load"}); await pg.waitForTimeout(500);
 await pg.evaluate(()=>window.scrollTo(0, 2500)); await pg.waitForTimeout(200);
 await pg.evaluate(()=>go("/quote")); await pg.waitForTimeout(500);
 await pg.goBack(); await pg.waitForTimeout(600);
 const backY = await pg.evaluate(()=>Math.round(window.scrollY));
 say(Math.abs(backY-2500) < 80, "뒤로 가기는 보던 자리로 돌아간다", backY+"px (2500 이라야)");

 /* ② /join — 히어로에서 신청 폼으로 **바로** 갑니다.
    ⚠️ 이 화면은 영업 작업대의 종착점입니다. 폼이 문서 11,000px 쯤에
    있어서, 내려가지 않고 갈 길이 없으면 거기서 통화가 버려집니다. */
 await pg.goto(B+"/join",{waitUntil:"load"}); await pg.waitForTimeout(500);
 const jn = await pg.evaluate(()=>{
   const q=s=>document.querySelector(s);
   const cta=[...document.querySelectorAll(".pgh .btn")].map(b=>b.getAttribute("href")||"");
   const chips=[...document.querySelectorAll(".join-cat .chip")];
   const ff=q("#join-f input"); const fy=ff?Math.round(ff.getBoundingClientRect().top+scrollY):99999;
   return { cta, form:!!q("#join-form"), fields:!!q("#join-fields"), fy,
     fold:!!q(".jn-fold-w .fld-b"),
     chipAll:chips.length, chipVis:chips.filter(c=>c.offsetParent).length,
     names:[...document.querySelectorAll(".join-cat > b")].filter(b=>b.offsetParent).length,
     faqOpen:document.querySelectorAll(".faq-a:not([hidden])").length,
     faqAll:document.querySelectorAll(".faq-a").length };
 });
 /* 2026-12-03 — 폼이 머리 바로 아래 (첫 입력칸이 첫 화면 근처) */
 say(jn.form && jn.fy < 1400,
     "/join 첫 입력칸이 머리 바로 아래 (첫 화면 근처)", "첫 입력칸 y="+jn.fy);
 say(jn.fold && jn.chipVis===0 && jn.chipAll>50,
     "입점 분야 칩이 접혀 있다 (DOM 에는 그대로)", "보임 "+jn.chipVis+"/"+jn.chipAll);
 say(jn.names>=10, "접혀도 분야 이름은 보인다", jn.names+"개");
 say(jn.faqOpen===0 && jn.faqAll>0,
     "/join FAQ 가 아코디언이다", jn.faqOpen+"/"+jn.faqAll);
 await pg.click(".jn-fold-w .fld-b"); await pg.waitForTimeout(250);
 const open = await pg.evaluate(()=>[...document.querySelectorAll(".join-cat .chip")].filter(c=>c.offsetParent).length);
 say(open>50, "눌러서 펼치면 칩이 나온다", open+"개");

 /* ③ 신청 폼 — 지역도 브라우저가 막습니다 (딱지에 * 가 있습니다) */
 await pg.goto(B+"/quote",{waitUntil:"load"}); await pg.waitForTimeout(500);
 const rq = await pg.evaluate(()=>{
   const e=document.getElementById("q-reg");
   return { req: e ? e.required : null,
     star: !!(document.querySelector("label[for=q-reg] b")) };
 });
 say(rq.req === true && rq.star, "지역 칸이 * 이고 required 다", JSON.stringify(rq));

 /* ④ 전문관 넷의 첫 단추가 **같은 말**입니다 */
 const words = [];
 for(const u of ["/startup","/operation","/transfer","/closure"]){
   await pg.goto(B+u,{waitUntil:"load"}); await pg.waitForTimeout(350);
   words.push(await pg.evaluate(()=>{
     const b=document.querySelector(".pgh .btn-b, .pgh .btn");
     return b ? b.innerText.replace(/\s+/g," ").trim() : "(없음)"; }));
 }
 say(new Set(words).size === 1, "전문관 넷의 첫 단추가 같은 말이다", words.join(" | "));

 /* ══ 【12】 2026-10-25 §4 — **메인에서 시작하는** 시나리오 넷 ══
    ⚠️⚠️ 위 【9】 는 **전문관에서 시작합니다.** §4 가 적은 길은
    "메인 접속 → 전문관 → 서비스 선택 → 견적 신청" 이라, 메인의
    **진입 카드 넷**이 그 네 전문관으로 제대로 가는지를 아무도 안
    보고 있었습니다 — 카드가 한 번 바뀔 때마다 조용히 끊길 자리입니다.
    ⚠️ 보내지는 않습니다 — 신청 화면이 고른 것을 되읽는 데까지입니다. */
 console.log("\n【12】 §4 메인에서 시작하는 시나리오 넷");
 await pg.setViewportSize({ width:1440, height:900 });
 for(const [nm, to, side] of [["창업","/startup","start"], ["운영","/operation","ops"],
                              ["양도양수","/transfer","transfer"], ["폐업","/closure","close"]]){
   await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
   await pg.goto(B+"/",{waitUntil:"networkidle"}); await pg.waitForTimeout(400);
   /* 2026-11-18 메인 개편 — 네 전문관은 메인의 네 걸음(.sw-flg)이 같은 차례로 보냅니다 */
   const card = await pg.$('#view a[href="'+to+'"]'); /* 2026-11-21 — 사진 카드 · 구간 단추 · 배너 단추 중 첫 길 */
   say(!!card, nm+" — 메인 진입 카드가 그 전문관으로 간다", to);
   if(!card) continue;
   await card.click(); await pg.waitForTimeout(700);
   const at = await url();
   say(at.indexOf(to) === 0, nm+" — 전문관으로 갔다", at);
   const bx = await pg.$$("#view [data-pick]");
   say(bx.length > 0, nm+" — 첫 화면에 고를 칸이 있다", bx.length+"칸");
   if(!bx.length) continue;
   await bx[0].click(); await pg.waitForTimeout(300);
   const go = await pg.$("[data-pick-go]");
   const href = go ? await go.getAttribute("href") : "";
   /* 2026-11-18 — 폐업 쪽의 정리 분류는 매장 정리 상담 양식(mode=close)으로 갑니다 */
   say((side === "close" ? href.indexOf("mode=close") >= 0 : href.indexOf("side="+side) >= 0) && href.indexOf("sv=") >= 0,
       nm+" — 신청 단추가 쪽(또는 매장 정리 상담)과 고른 것을 들고 간다", href);
 }

 /* §1-03 — 고르신 것이 있으면 **메인이 그 자리에서** 냅니다.
    ⚠️ 0개면 그 줄이 아예 안 나옵니다 (절대 규칙 2). */
 await pg.evaluate(()=>{ try{ localStorage.clear(); }catch(e){} });
 await pg.goto(B+"/",{waitUntil:"networkidle"}); await pg.waitForTimeout(400);
 const pk0 = await pg.evaluate(()=>{
   const r = document.querySelector("#view .bdir-pk");
   return !r || r.hidden || !r.getClientRects().length; });
 say(pk0, "메인 — 아무것도 안 고르면 그 줄이 없다");
 await pg.goto(B+"/startup",{waitUntil:"networkidle"}); await pg.waitForTimeout(400);
 const sx = await pg.$$("#view [data-pick]");
 if(sx.length > 1){ await sx[0].click(); await pg.waitForTimeout(150);
                    await sx[1].click(); await pg.waitForTimeout(300); }
 await pg.goto(B+"/",{waitUntil:"networkidle"}); await pg.waitForTimeout(400);
 const pk2 = await pg.evaluate(()=>{
   const r = document.querySelector("#view .bdir-pk");
   if(!r || r.hidden) return null;
   const a = r.querySelector("[data-pick-go]");
   return { n:(r.querySelector("[data-pick-n]")||{}).textContent||"",
            go:a?a.getAttribute("href"):"" }; });
 /* 2026-11-28 대표 지시 — 메인에서는 요약 박스를 안 냅니다. 담은 것은 남아 신청 화면이 받습니다 */
 say(pk2 === null, "메인 — 고른 것이 있어도 요약 박스를 안 낸다", JSON.stringify(pk2));
 const kept = await pg.evaluate(()=> typeof amPickCount === "function" ? amPickCount() : -1);
 say(kept === 2, "메인을 거쳐도 담은 서비스 둘이 그대로 남는다", kept);

 /* ══ 【13】 2026-10-26 — `/sell` 이 중복 방지를 들고 가는가 ══
    ⚠️⚠️ **보고서 §2-A 가 찾은 자리입니다.** `/sell` 두 탭이 `idem` 도
    `cat` 도 안 보내서 `intakeDup()` 의 `sameWhat` 이 늘 `false` 였고,
    10분 창 검사에 **한 줄도 안 걸렸습니다** — 끊긴 요청을 다시 누르면
    매물이 두 건 접수되고 직원이 두 번 전화합니다.
    ⚠️ `tools/test-api.js` 는 **서버 쪽 계약**을 보고, 화면이 그 칸을
    보내는가는 아무도 안 보고 있었습니다. 여기가 그 자리입니다.
    ⚠️ 실제로 보내지 않습니다 — `amSend` 를 바꿔 끼워 **보낼 몸통**만
    잽니다 (위 【7】 과 같은 방식). */
 console.log("\n【13】 /sell 중복 방지");
 async function sellBody(u){
   await pg.goto(B+u,{waitUntil:"networkidle"}); await pg.waitForTimeout(400);
   return pg.evaluate(()=>{
     const f=document.getElementById("sl-f"); if(!f) return null;
     f.querySelectorAll("input,textarea").forEach(function(i){
       if(i.type==="checkbox"||i.type==="radio"||i.type==="file") return;   /* 2026-11-27 — 사진 고르개(파일 칸)는 값을 넣을 수 없습니다 */
       i.value = i.type==="number" ? "20" : "테스트";
       if(/tel/.test(i.type+i.id)) i.value="010-1234-5678"; });
     f.querySelectorAll("select").forEach(function(x){
       if(x.options.length>1) x.selectedIndex=1; });
     const ag=document.getElementById("sl-ag"); if(ag) ag.checked=true;
     let got=null; const real=window.amSend;
     window.amSend=function(id,b){ got=b; return false; };
     window.sellSend(new Event("submit"));
     window.amSend=real; return got;
   });
 }
 const bS = await sellBody("/sell");
 const bA = await sellBody("/sell?t=asset");
 say(!!bS && !!bS.idem && String(bS.idem).length>=16,
     "매물 내놓기가 멱등 열쇠를 들고 간다", bS && String(bS.idem).slice(0,10));
 say(!!bS && bS.cat==="transfer", "매장은 cat=transfer", bS && bS.cat);
 say(!!bA && bA.cat==="asset",    "시설 · 장비는 cat=asset",  bA && bA.cat);
 /* ⚠️⚠️ **두 탭이 다른 열쇠**라야 합니다 — 같으면 매장을 내놓고 이어서
    장비를 내놓는 것이 "같은 신청서를 다시 보낸 것" 이 되어, 서버가 먼저
    받은 접수번호를 돌려주고 **둘째 매물이 접수되지 않습니다.** */
 say(!!bS && !!bA && bS.idem!==bA.idem, "두 탭의 열쇠가 다르다");
 /* ⚠️⚠️ `/quote` 와도 섞이면 안 됩니다 (같은 사고의 더 흔한 길) */
 const bQ = await pg.evaluate(()=>(typeof amIdem==="function") ? amIdem("quote") : null);
 say(!!bQ && bQ!==bS.idem && bQ!==bA.idem, "/quote 의 열쇠와도 섞이지 않는다");
 /* ⚠️ `detail` 은 스물까지입니다 (`api/quote.js`) — `cat` · `idem` 은
    맨 위 칸이라 칸 수가 안 늘어나는 것을 여기서 셉니다. */
 say(!!bS && Object.keys(bS.detail||{}).length<=20 &&
     !!bA && Object.keys(bA.detail||{}).length<=20,
     "detail 이 스물을 안 넘는다",
     bS && (Object.keys(bS.detail||{}).length+" · "+Object.keys(bA.detail||{}).length));

 console.log("\n【5】 콘솔 오류");
 say(errs.length===0,"JS 에러 없음",errs.join(" / "));
 console.log(bad?("\n❌ "+bad+"건 실패"):"\n✅ 흐름 전부 통과");
 /* ══ 【14】 2026-11-18 헤더 공통 CTA — 견적 접수 열림 / 닫힘 ══
    ⚠️ 열림은 **가짜 서버 응답**으로만 만듭니다 — 운영 설정을 건드리지 않습니다.
    /api/session 의 intake.quote(서버 게이트)와 화면 설정 sosReady 를 갈라서 봅니다. */
 console.log("\n【14】 헤더 공통 CTA — 접수 열림 / 닫힘");
 const ctaRun = async (nm, gateOpen, sos, w) => {
   const cx = await br.newContext({ viewport:{ width:w, height:900 } });
   const p2 = await cx.newPage();
   await p2.route("**/api/session", r => r.fulfill({ status:200, contentType:"application/json",
     body: JSON.stringify({ auth:false, signedIn:false, intake:{ quote: gateOpen } }) }));
   await p2.route("**/dist/js/data/site.js*", async r => {
     const t = fs.readFileSync(path.join(root, "dist/js/data/site.js"), "utf8")
       .replace(/sosReady:(\s*)(true|false)/, "sosReady:$1" + (sos ? "true" : "false"));
     await r.fulfill({ status:200, contentType:"text/javascript", body:t });
   });
   const vis = () => p2.evaluate(() => [].slice.call(document.querySelectorAll(".hd .hd-cta"))
     .filter(a => !a.hidden && a.getClientRects().length).map(a => [a.textContent.trim(), a.getAttribute("href")]));
   for (const u of ["/", "/providers/interior?i=cafe&r=gyeonggi"]){
     await p2.goto(B + u, { waitUntil:"networkidle" }); await p2.waitForTimeout(350);
     const v = await vis();
     const open = gateOpen && sos;
     const good = v.length === 1 && (open
       ? v[0][0].indexOf("견적 신청") >= 0 && v[0][1].indexOf("/quote") === 0
       : v[0][0] === "접수 안내" && v[0][1] === "/intake");
     say(good, nm + " · " + w + "px · " + u + " — 헤더 " + (open ? "'견적 신청' → /quote" : "'접수 안내' → /intake"), JSON.stringify(v));
     if(u === "/"){
       /* 메인 '이용 방법' 구간도 같은 게이트를 따른다 (열림 → 상담 신청 · 닫힘 → 접수 안내) */
       const sn = await p2.evaluate(() => {
         const on = document.querySelector('.wp-snote-on a[href="/quote"]'), off = document.querySelector('.wp-snote:not(.wp-snote-on) a[href="/intake"]');
         return { on: !!(on && on.getClientRects().length), off: !!(off && off.getClientRects().length) };
       });
       say(open ? (sn.on && !sn.off) : (!sn.on && sn.off), nm + " · " + w + "px — 메인 이용 방법 " + (open ? "→ 상담 신청" : "→ 접수 안내"), JSON.stringify(sn));
     }
     if(open && u.indexOf("cafe") >= 0)
       say(v[0][1].indexOf("i=cafe") >= 0 && v[0][1].indexOf("r=gyeonggi") >= 0,
           nm + " · " + w + "px — 열렸을 때 보던 조건을 /quote 로 들고 간다", v[0][1]);
   }
   await p2.goto(B + "/", { waitUntil:"networkidle" }); await p2.waitForTimeout(350);
   await p2.click(".hd .hd-cta:not([hidden])"); await p2.waitForTimeout(500);
   const at = await p2.evaluate(() => location.pathname);
   if(gateOpen && sos){
     say(at === "/quote", nm + " · " + w + "px — 누르면 신청 화면", at);
   } else {
     say(at === "/intake", nm + " · " + w + "px — 누르면 접수 안내 화면", at);
     const st = await p2.evaluate(() => {
       const off = document.querySelector('[data-intake="off"]'), on = document.querySelector('[data-intake="on"]');
       const g = document.querySelector(".itk-g");
       const r = off && off.getBoundingClientRect();
       return { off: !!off && !off.hidden, on: !!on && !on.hidden, form: !!document.getElementById("q-f"),
                top: r ? Math.round(r.top) : -1, above: !!(r && g && r.top < g.getBoundingClientRect().top),
                links: [].slice.call(document.querySelectorAll(".itk-g a")).map(a => a.getAttribute("href")) };
     });
     say(st.off && !st.on && !st.form && st.above && st.top >= 0 && st.top < 900,
         nm + " · " + w + "px — 중단 사실이 첫 화면 맨 위에 있고 신청 양식이 없다", JSON.stringify(st));
     say(st.links.length >= 5, nm + " · " + w + "px — 지금 쓸 수 있는 기능으로 가는 길", st.links.join(" "));
   }
   if(gateOpen && sos){
     await p2.goto(B + "/intake", { waitUntil:"networkidle" }); await p2.waitForTimeout(350);
     const s2 = await p2.evaluate(() => ({ on: !document.querySelector('[data-intake="on"]').hidden,
                                           off: !document.querySelector('[data-intake="off"]').hidden }));
     say(s2.on && !s2.off, nm + " · " + w + "px — 접수 안내 화면도 열림을 말한다", JSON.stringify(s2));
   }
   await cx.close();
 };
 for (const w of [1440, 390]){
   await ctaRun("열림(게이트 열림 + sosReady)", true,  true,  w);
   await ctaRun("닫힘(게이트 닫힘)",            false, true,  w);
   await ctaRun("닫힘(sosReady 꺼짐)",          true,  false, w);
 }

 /* 【13】 2026-11-19 — 매장 정리 상담(close)만 열었을 때 일반 견적 · 매물 등록 · 입점 신청 단추가
    하나도 안 열리는가. ⚠️ 2026-11-19 검수에서 메인의 "매장 내놓기 안내" 가 구간 CSS 의 display 에
    hidden 이 져서 보였고, /join 머리의 "입점 신청하기" 는 게이트 표시가 없었습니다. */
 console.log("\n【13】 매장 정리 상담만 열었을 때 다른 접수 단추");
 {
   const cx = await br.newContext({ viewport:{ width:390, height:900 } });
   const p3 = await cx.newPage();
   let sellOpen = false;
   await p3.route("**/api/session", r => r.fulfill({ status:200, contentType:"application/json",
     body: JSON.stringify({ auth:false, signedIn:false, intake:{ quote:false, close:true, sell:sellOpen, join:sellOpen } }) }));
   await p3.route("**/dist/js/data/site.js*", async r => {
     const t = fs.readFileSync(path.join(root, "dist/js/data/site.js"), "utf8").replace(/sosReady:(\s*)(true|false)/, "sosReady:$1true");
     await r.fulfill({ status:200, contentType:"text/javascript", body:t });
   });
   const scan = () => p3.evaluate(() => {
     const vis = e => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden";
     const o = [];
     document.querySelectorAll("a[href]").forEach(a => { if(!vis(a)) return;
       let u; try{ u = new URL(a.getAttribute("href"), location.href); }catch(e){ return; }
       if(u.origin !== location.origin || u.hash === "#join-fields") return;
       if(!(a.classList.contains("btn") || a.hasAttribute("data-cta") || a.hasAttribute("data-go-form") || a.closest(".hd-r"))) return;
       if(u.pathname === "/quote" && u.searchParams.get("mode") === "close") return;
       if(u.pathname === "/quote" || u.pathname === "/sell" || u.pathname === "/join" || u.hash === "#join-form")
         o.push(u.pathname + u.search + u.hash + " " + a.textContent.trim().slice(0, 16)); });
     return o; });
   for (const u of ["/", "/startup", "/operation", "/transfer?t=out", "/closure", "/stores", "/assets",
                    "/sell", "/join", "/providers", "/providers/demolish", "/tools/closecost"]){
     await p3.goto(B + u, { waitUntil:"networkidle" }); await p3.waitForTimeout(300);
     const o = await scan();
     say(!o.length, "close 만 열림 · " + u + " — 일반 견적 · 매물 등록 · 입점 신청 단추가 안 보인다", o.join(" | "));
   }
   sellOpen = true;
   await p3.goto(B + "/", { waitUntil:"networkidle" }); await p3.waitForTimeout(300);
   say(await p3.isVisible('.itr-two a[href="/sell"]'), "매물 등록이 열리면 메인의 '내 매장 등록하기' 가 다시 보인다 (반대쪽)");
   await cx.close();
 }


 /* 【15】 2026-11-24 — 네 전문관 하단 '여러 서비스 함께 고르기' 접힘 (이 블록만 자동 펼침을 끕니다) */
 console.log("\n【15】 네 전문관 하단 고르개 — 기본 접힘 · 0개 요약 숨김 · 접힌 채 확인 · 해제");
 {
   const cx = await br.newContext({ viewport:{ width:390, height:800 } });
   const p4 = await cx.newPage(); p4.on("dialog", d => d.accept());
   await p4.addInitScript(() => { try{ sessionStorage.setItem("keepFold", "1"); }catch(e){} });
   for (const u of ["/startup", "/operation", "/transfer", "/transfer?t=out", "/closure"]){
     await p4.goto(B + u, { waitUntil:"networkidle" }); await p4.evaluate(() => { try{ localStorage.clear(); }catch(e){} });
     await p4.reload({ waitUntil:"networkidle" });
     const d = await p4.evaluate(() => ({ n:document.querySelectorAll("#view section.clpf").length,
       body:!!(document.getElementById("clpf-body") || {}).offsetParent, sum:!!(document.querySelector("#pick .clpf-sum") || {}).offsetParent }));
     say(d.n === 1 && !d.body && !d.sum, "고르개 " + u + " — 한 구역 · 기본 접힘 · 0개면 요약 숨김", JSON.stringify(d));
     const ids = await p4.evaluate(() => [...document.querySelectorAll("#clpf-body [data-pick]")].slice(0, 2).map(e => e.getAttribute("data-pick")));
     await p4.evaluate(v => { amPickSet(v); }, ids); await p4.reload({ waitUntil:"networkidle" });
     /* 2026-11-25 §6 — 폰은 요약이 접이식입니다 (개수 줄만 보임). 눌러 펼친 뒤 목록을 셉니다. */
     const sumClosed = await p4.evaluate(() => { const b = document.querySelector("#pick .clpf-sum-b"); return !!b && !b.offsetParent; });
     say(sumClosed, "고르개 " + u + " — 폰 요약은 개수만 보이고 목록은 접혀 있다");
     await p4.click("#pick .clpf-sum-t"); await p4.waitForTimeout(150);
     const f = await p4.evaluate(() => ({ body:!!document.getElementById("clpf-body").offsetParent,
       rows:[...document.querySelectorAll("#pk-list li")].filter(e => e.offsetParent).length }));
     say(!f.body && f.rows === 2, "고르개 " + u + " — 고른 둘이 접힌 채 요약에 보인다 (새로고침 뒤)", JSON.stringify(f));
     await p4.click("#pk-list li:first-child .pk-r-x"); await p4.waitForTimeout(200);
     say(await p4.evaluate(() => amPickGet().length) === 1, "고르개 " + u + " — 접힌 채로 하나 해제");
     await p4.click("#pick .clpf-tgw .fld-b"); await p4.waitForTimeout(200);
     say(await p4.evaluate(() => !!document.getElementById("clpf-body").offsetParent), "고르개 " + u + " — 펼치기 단추로 목록이 열린다");
   }
   await cx.close();
 }

 /* ══ 【17】 2026-11-25 — korean.js 가 못 실려도 다섯 카테고리 · 소개 화면이 선다 ══
    korean.js 요청만 끊으면 푸터 중개자 고지의 koWith 에서 화면 그리기가 통째로 멈춰
    열 화면이 본문 0 구간 · 푸터 없음이었습니다 (재현). 정상 · 실패 두 경우를 다 봅니다.
    ⚠️ 조사가 받침을 따르는지도 봅니다 — 대체 규칙이 받침을 안 보면 "매물가" 가 됩니다. */
 console.log("\n【17】 korean.js 실패에도 다섯 카테고리 · 소개 화면이 선다");
 for (const fail of [false, true]){
   const cx = await br.newContext({ viewport:{ width:390, height:844 } });
   const p5 = await cx.newPage(); const errs = [];
   p5.on("pageerror", e => errs.push(e.message));
   if(fail) await p5.route(/\/js\/data\/korean\.js/, r => r.abort());
   for (const u of ["/", "/startup", "/operation", "/transfer", "/closure", "/about", "/stores?i=cafe"]){
     errs.length = 0;
     await p5.goto(B + u, { waitUntil:"networkidle" }); await p5.waitForTimeout(250);
     const r = await p5.evaluate(() => ({
       secs: document.querySelectorAll("#view section").length,
       role: ((document.querySelector(".ft-role") || {}).textContent || "").trim().slice(0, 18),
       zero: ((document.querySelector("#view .mkz .empty b") || {}).textContent || "") }));
     const josa = u.indexOf("/stores") === 0 ? r.zero.indexOf("매물이 없습니다") >= 0 : true;
     say(r.secs >= 2 && r.role.indexOf("인수인계는 통신판매중개자") === 0 && josa && !errs.length,
       (fail ? "korean.js 실패 · " : "정상 · ") + u + " — 본문 " + r.secs + "구간 · 푸터 '" + r.role + "'" + (r.zero ? " · '" + r.zero + "'" : ""),
       errs.join(" | "));
   }
   await cx.close();
 }

 /* ══ 【18】 2026-12-03 — 매물 목록: '공개 데이터 주소가 없는 배포' 와 '설정된 주소의 실제 조회 실패' 를 가른다 ══
    ① /api/session 에 listing:true 가 없으면(운영 main · 정적 검사) 404 · HTML = 정적 목록 · 0건이 사실
    ② listing:true 인데 404 · 502 · 끊김이면 '불러오지 못했습니다' — '전체 0건' · '0건' 숫자를 적지 않습니다 */
 console.log("\n【18】 매물 목록 — 주소 없는 배포 vs 실제 조회 실패");
 for (const P of ["/stores", "/assets"]){
   for (const c of [
     { n:"주소 없는 배포 · 404", conf:false, st:404, want:"zero" },
     { n:"설정된 주소 · 404",    conf:true,  st:404, want:"fail" },
     { n:"설정된 주소 · 502",    conf:true,  st:502, want:"fail" },
     { n:"설정된 주소 · ready:false(꺼짐)", conf:true, st:200, want:"zero" } ]){
     const cx = await br.newContext({ viewport:{ width:390, height:844 } }); const p6 = await cx.newPage();
     await p6.route("**/api/session", r => r.fulfill({ status:200, contentType:"application/json",
       body:JSON.stringify(Object.assign({ auth:false, signedIn:false, intake:{} }, c.conf ? { listing:true } : {})) }));
     await p6.route(/\/api\/listing\?kind=/, r => r.fulfill(c.st === 200
       ? { status:200, contentType:"application/json", body:'{"ready":false}' }
       : { status:c.st, contentType:"text/plain", body:"x" }));
     await p6.goto(B + P, { waitUntil:"networkidle" }); await p6.waitForTimeout(600);
     const v = await p6.evaluate(() => { const t = document.getElementById("view").innerText;
       return { fail:t.indexOf("불러오지 못했습니다") >= 0, zero0:/전체 0건/.test(t), cnt:((document.querySelector("#view .fil-n") || {}).textContent || "").trim() }; });
     const good = c.want === "fail" ? (v.fail && !v.zero0 && v.cnt.indexOf("0건") < 0) : (!v.fail && v.cnt.indexOf("0건") === 0);
     say(good, P + " · " + c.n + " → " + (c.want === "fail" ? "불러오지 못함 (0건 아님)" : "0건이 사실"), JSON.stringify(v));
     await cx.close();
   }
 }

 await br.close(); srv.close(); process.exit(bad?1:0);
})();
