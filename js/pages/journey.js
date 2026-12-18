/* ════════════════════════════════════════════════════════════════════
   여정 넷 — 창업 준비 · 매장 운영 · 인수 · 양도 · 폐업 · 정리
   (2026-10-05 V2 지시서 §1 · §2 · §4 · §6 · §7 · §8 · §31)

   > "사용자가 사이트 구조를 **공부해야 하는** 플랫폼이 아니라,
   >  '내가 지금 무엇을 하려는지' 를 선택하면 필요한 서비스가
   >  **자동으로 좁혀지는** 플랫폼"

   ⚠️ 여기서 나열하는 것은 전부 **이미 있는 분류 · 글 · 도구 · 주소**
   입니다. 없는 것을 적으면 가짜 링크이고 절대 규칙 5 입니다 —
   `build-pages.js` 의 `checkProcess()` 가 빌드를 멈춥니다.
   ════════════════════════════════════════════════════════════════════ */

/* ── 지금 무엇을 준비하고 계신가요 (§2) ──────────────────────────
   ⚠️ 메인과 여정 네 화면이 **같이** 씁니다. 두 곳에 적으면 서로
   달라집니다 — `StageCard()` 를 한 곳에 둔 것과 같은 까닭입니다.
   ⚠️ 카드가 **통째로** 눌립니다. 안에 또 링크를 넣지 마세요. */
/* ⚠️⚠️ **고르개 모드**(2026-10-06 2차 §3 · §4) — 메인에서는 카드를
   눌러도 **화면을 떠나지 않습니다.** 상황을 고르면 주소에 `?j=` 가
   실리고, 바로 아래 업종 구간과 맞춤 CTA 가 그 쪽으로 바뀝니다.
   §4 가 "선택 결과를 유지한다 · URL query 또는 state 를 사용한다" 고
   적은 자리입니다.
   ⚠️ 여정 네 화면에서는 그대로 **링크**입니다 — 거기서는 이미 고른
   뒤이고, 다른 여정으로 건너가는 자리입니다.
   ⚠️ `data-keep` 이 없으면 맨 위로 올라가서 **무엇이 바뀌었는지 못
   봅니다** (업종 거르개와 같은 까닭). */
window.JourneyPick = function(current, pick){
  return '<ul class="jy-g">'+(window.AM_JOURNEYS||[]).map(function(j){
    var on = (j.key === current);
    var to = pick ? jyPickTo(on ? "" : j.key) : j.to;
    return '<li><a class="jy'+tn(j.tone)+(on?" on":"")+'" href="'+esc(to)+'"'+
      (pick ? ' data-keep' : '')+
      (on ? ' aria-current="'+(pick ? "true" : "page")+'"' : '')+'>'+
      '<span class="jy-i">'+icon(j.icon,24)+'</span>'+
      '<b>'+esc(j.name)+'</b>'+
      '<em class="jy-q">'+esc(j.q)+'</em>'+
      '<i class="jy-s">'+esc(j.sub)+'</i>'+
      '<span class="jy-go" aria-hidden="true">'+
        icon(pick ? (on ? "check" : "plus") : "arrow",16)+'</span>'+
    '</a></li>';
  }).join("")+'</ul>';
};

/* 메인에서 상황을 고를 때의 주소 — 업종(`?i=`)은 **지키고** 상황만
   바꿉니다. ⚠️ 상황을 바꾸면 쪽(`?side=`)은 상황에서 다시 나오므로
   주소에서 뺍니다 (둘이 어긋나면 아래 구간이 서로 다른 말을 합니다). */
function jyPickTo(key){
  var q = [], i = nowQS("i");
  if(key) q.push("j=" + encodeURIComponent(key));
  if(i)   q.push("i=" + encodeURIComponent(i));
  return "/" + (q.length ? "?" + q.join("&") : "");
}

/* 고른 상황 — 메인의 여러 구간이 같이 읽습니다.
   ⚠️ 없는 key 는 **안 고른 것**으로 칩니다 (주소를 손으로 고쳐도
   화면이 깨지지 않아야 합니다). */
window.amJourney = function(key){
  var L = window.AM_JOURNEYS || [];
  for(var i = 0; i < L.length; i++) if(L[i].key === key) return L[i];
  return null;
};

/* 상황에서 쪽(창업/폐업)이 나옵니다 — `?side=` 를 따로 들고 다니지
   않습니다. ⚠️ 운영 · 인수양도는 **중립**이라 한쪽으로 물들이지
   않습니다 (`/stores` · `/assets` 와 같은 까닭입니다). */
window.amJourneySide = function(key){
  var j = amJourney(key);
  return j && (j.side === "start" || j.side === "close") ? j.side : "";
};

/* 여정 고르개를 머리말과 같이 내는 구간 */
window.JourneyBand = function(o){
  o = o || {};
  return '<section class="sec jyb'+(o.tone ? " "+o.tone : "")+'"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">'+esc(o.kicker || "WHAT DO YOU NEED")+'</p>'+
      '<h2>'+esc(o.title || "지금 무엇을 준비하고 계신가요?")+'</h2>'+
      '<p>'+esc(o.lead || "고르시면 그 다음에 필요한 것만 추려 드립니다.")+'</p>'+
    '</div>'+
    JourneyPick(o.current || "")+
  '</div></section>';
};

/* ── 걸음 하나 ───────────────────────────────────────────────────
   ⚠️ 카드가 통째로 눌리는 것이 아니라 **안에 링크가 여럿**입니다 —
   같은 걸음에서 정보를 읽을 수도, 업체를 찾을 수도, 도구를 쓸 수도
   있어야 합니다. `<a>` 안의 `<a>` 를 만들지 않으려고 카드 자체는
   링크가 아닙니다. */
function StepLinks(s, ind){
  var out = [], iq = ind ? ("i=" + encodeURIComponent(ind)) : "";
  var cat = s.cat && (typeof amCat === "function") ? amCat(s.cat) : null;

  if(cat){
    var to = catTo(cat), q = [];
    if(s.sub) q.push("s=" + encodeURIComponent(s.sub));
    if(iq) q.push(iq);
    /* 업체를 찾는 분류면 "업체 찾기", 아니면 분류 이름 그대로 */
    out.push(['<a class="pcs-l pcs-l-b" href="'+esc(to + (q.length ? "?"+q.join("&") : ""))+'">'+
      icon(cat.kind === "provider" ? "users" : "doc", 15)+
      esc(cat.kind === "provider" ? (cat.name + " 업체") : cat.name)+'</a>', 1]);
  }
  if(s.to){
    var c2 = (typeof amCat === "function" && s.cat) ? amCat(s.cat) : null;
    var nm = s.to === "/stores" ? "매장 매물" : s.to === "/assets" ? "시설 · 장비"
           : s.to === "/support" ? "지원사업" : s.to === "/quote" ? "접수하기" : "바로가기";
    if(!c2 || catTo(c2) !== s.to)
      out.push(['<a class="pcs-l" href="'+esc(s.to + (iq ? "?"+iq : ""))+'">'+
        icon("arrow",15)+esc(nm)+'</a>', 2]);
  }
  if(s.to2)
    out.push(['<a class="pcs-l" href="'+esc(s.to2 + (iq ? "?"+iq : ""))+'">'+
      icon("arrow",15)+esc(s.to2n || "바로가기")+'</a>', 2]);
  if(s.read){
    var ct = (typeof amContent === "function") ? amContent(s.read) : null;
    if(ct) out.push(['<a class="pcs-l" href="/content/'+esc(ct.slug)+'">'+
      icon("book",15)+esc(ct.title)+'</a>', 3]);
  }
  if(s.tool){
    var tl = (window.AM_TOOLS||[]).filter(function(t){ return t.key === s.tool; })[0];
    /* 2026-11-24 — 계산기도 업종을 싣습니다 (바로 위 업체 · 바로가기 링크와 같은 규칙). /tools/* 는 ?i= 를 읽어
       결과 아래 '다음에 볼 준비 순서 · 업체 · 가이드' 를 그 업종으로 잇습니다 — 안 실으면 거기서 업종이 끊겼습니다. */
    if(tl) out.push(['<a class="pcs-l" href="'+esc(tl.to + (iq ? "?"+iq : ""))+'">'+
      icon("calc",15)+esc(tl.name)+'</a>', 4]);
  }
  return out.map(function(x){ return x[0]; }).join("");
}

/* ── 준비 과정 (§4) ──────────────────────────────────────────────
   ⚠️ 업종을 고르셨으면 **그 업종으로** 넘깁니다 (`?i=`) — 걸음마다
   업체 · 장비 · 글이 그 업종 것으로 좁혀집니다. */
window.ProcessBand = function(o){
  o = o || {};
  var steps = amProcess(o.key);
  if(!steps.length) return "";
  var ind = o.industry || "";
  /* ⚠️⚠️ 2026-10-09 지시서 §6 — **창업 로드맵은 블루 계열 · 폐업
     로드맵은 오렌지 계열**입니다. `sec-ivory` 가 `.side-start` 안에서는
     라이트 블루, `.side-close` 안에서는 라이트 오렌지로 칠해집니다
     (`css/pages.css` 의 `--bg-ivory2` 한 줄) — 구간마다 바탕을 손으로
     적지 않습니다.
     ⚠️ `tone` 을 넘긴 쪽은 그대로 둡니다 — 같은 화면에 로드맵이 둘
     이상 설 때 이웃이 겹치지 않게 하려고 넘기는 값입니다. */
  /* ⚠️ `bare:true` 는 **구간 껍데기 없이 걸음만** 돌려줍니다
     (2026-10-17 창업 준비 §2-D — 접어 두는 자리에 씁니다).
     ⚠️⚠️ `<section>` 안에 `<section>` 을 넣으면 위아래 여백이 두 겹이
     되고 바탕이 한 번 더 깔려 구간이 둘로 읽힙니다 — 그래서 껍데기를
     빼는 쪽입니다. 부르는 쪽이 제 머리말을 답니다. */
  /* 2026-11-25 디자인 개편 — o.first(보일 걸음 수) · o.from(지금 걸음 0부터)을 주면
     '지금 할 일' · '다음 단계' 가 먼저 보이고 나머지는 접힙니다 (DOM 에는 전부 있습니다). */
  var from = Math.max(0, Math.min(steps.length - 1, o.from || 0));
  var first = o.first ? Math.max(1, o.first) : 0;
  var inWin = function(i){ return !first || (i >= from && i < from + first); };
  var stepLi = function(s, i){
      var no = (i + 1 < 10 ? "0" : "") + (i + 1);
      var tag = first ? (i === from ? '<em class="pcs-tag pcs-tag-now">지금 할 일</em>' : (i > from && i < from + first ? '<em class="pcs-tag">다음 단계</em>' : '')) : '';
      return '<li class="pcs-i'+(first && i === from ? ' pcs-now' : '')+'">'+
        '<span class="pcs-n">'+no+'</span>'+
        '<div class="pcs-b">'+tag+
          '<b class="pcs-t">'+esc(s.name)+'</b>'+
          '<p class="pcs-p">'+esc(s.lead)+'</p>'+
          /* ⚠️ 꼭 확인할 것 (2026-10-06 2차 §5) — 걸음마다 **무엇을
             해야 하는가**(lead) 다음에 **무엇을 확인해야 하는가**가
             옵니다. 손님이 실제로 손해를 보는 자리가 거의 전부
             여기입니다.
             ⚠️⚠️ **금액 · 기한 숫자를 적지 마세요.** 업종 · 지역 ·
             법 개정에 따라 갈리고, 적어 두면 틀린 날부터 거짓말이
             됩니다 — "무엇을 어디에 확인하는가" 까지입니다.
             ⚠️ `mark()` 를 안 거치는 칸이라 `**굵게**` 를 쓰면
             별표가 글자로 찍힙니다 (이 저장소에서 13건 겪었습니다). */
          (s.check ? '<p class="pcs-ck">'+icon("check",15)+
             '<i>'+esc(s.check)+'</i></p>' : '')+
          '<div class="pcs-ls">'+StepLinks(s, ind)+'</div>'+
        '</div>'+
      '</li>';
    };
  var rest = first ? steps.map(function(s, i){ return inWin(i) ? "" : stepLi(s, i); }).join("") : "";
  var fid = (o.key || "pcs") + "-rest";
  var body = '<ol class="pcs">'+steps.map(function(s, i){ return inWin(i) ? stepLi(s, i) : ""; }).join("")+'</ol>'+
    (rest ? '<div class="pcs-more">'+FoldAll(fid, "나머지 "+(steps.length - Math.min(first, steps.length - from))+"걸음 모두 보기", "접기")+
      '<ol class="pcs is-fold-all" id="'+esc(fid)+'">'+rest+'</ol></div>' : '')+
    (o.note ? '<p class="sec-note">'+icon("info",15)+esc(o.note)+'</p>' : '');

  if(o.bare) return body;

  return '<section class="sec'+(o.tone ? " "+o.tone : " sec-ivory")+'"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">'+esc(o.kicker || "PROCESS")+'</p>'+
      '<h2>'+esc(o.title || "무엇부터 해야 하나요?")+'</h2>'+
      '<p>'+esc(o.lead || "순서대로 짚어 드립니다. 걸음마다 필요한 정보 · 업체 · 도구를 바로 열어 보실 수 있습니다.")+'</p>'+
    '</div>'+
    (o.cta || '')+
    body+
  '</div></section>';
};

/* ── 운영 중에 막히는 자리 (§6) ───────────────────────────────────
   ⚠️⚠️ **2026-10-06 2차 §6** — 전에는 과제를 누르면 바로 그 분야
   화면으로 갔습니다. §6 은 "문제를 선택하면 관련 **정보 · 도구 ·
   업체** 3개를 같이 보여준다" 고 적었습니다. 지금은 `?op=` 가 실리고
   바로 아래 한 판이 그 셋을 같이 냅니다 — 분야 화면으로 가는 길도
   그 판 안에 그대로 있습니다 (길을 지우지 않았습니다).
   ⚠️ `data-keep` 이 없으면 맨 위로 올라가서 무엇이 열렸는지 못 봅니다. */
function opsKey(o){ return o.sub || ("c-" + o.cat); }
function opsTo(o, ind){
  var to = o.to, cat = o.cat && (typeof amCat === "function") ? amCat(o.cat) : null;
  if(!to && cat){
    var q = [];
    if(o.sub) q.push("s=" + encodeURIComponent(o.sub));
    if(ind)   q.push("i=" + encodeURIComponent(ind));
    to = catTo(cat) + (q.length ? "?" + q.join("&") : "");
  }
  return to || "";
}
function OpsGrid(ind, cur){
  return '<ul class="ops-g">'+(window.AM_OPS||[]).map(function(o){
    if(!opsTo(o, ind)) return "";
    var k = opsKey(o), on = (k === cur);
    var q = [];
    if(!on) q.push("op=" + encodeURIComponent(k));
    if(ind) q.push("i=" + encodeURIComponent(ind));
    return '<li><a class="ops'+tn(o.tone)+(on?" on":"")+'" data-keep href="/operation'+
      (q.length ? "?" + q.join("&") : "")+'"'+(on ? ' aria-current="true"' : '')+'>'+
      '<span class="ops-i">'+icon(o.icon,22)+'</span>'+
      '<b>'+esc(o.name)+'</b>'+
      '<span class="ops-go" aria-hidden="true">'+icon(on ? "check" : "chev",15)+'</span>'+
    '</a></li>';
  }).join("")+'</ul>';
}

/* 고른 과제 하나 — 정보 · 도구 · 업체 셋을 같이 냅니다 (§6).
   ⚠️⚠️ **업체 수는 세는 값입니다** (`amProvidersInCat`). 지금 0곳이라
   0 이라고 적힙니다 — 숨기지 않습니다 (절대 규칙 1 · 2).
   ⚠️ 셋 중 비는 칸은 **줄째 뺍니다.** "준비 중" 을 찍지 않습니다. */
function OpsPick(cur, ind){
  var o = (window.AM_OPS||[]).filter(function(x){ return opsKey(x) === cur; })[0];
  if(!o) return "";
  var cat   = o.cat && window.amCat ? amCat(o.cat) : null;
  var reads = window.amContentsFor ? amContentsFor({ cat:o.cat, limit:3 }) : [];
  var tools = window.amToolsForCat ? amToolsForCat(o.cat) : [];
  /* ⚠️ `amProvidersInCat()` 는 **수를 돌려줍니다** (배열이 아닙니다).
     `.length` 를 붙였다가 화면에 "undefined곳" 이 찍혔습니다 —
     자리표시자를 찍지 않는다는 절대 규칙 2 를 제가 어긴 자리입니다. */
  var n     = (window.amProvidersInCat && cat) ? amProvidersInCat(o.cat) : 0;
  var to    = opsTo(o, ind);

  var box = function(ic, h, body, foot){
    if(!body) return "";
    return '<div class="opk-c"><p class="opk-h">'+icon(ic,17)+esc(h)+'</p>'+
      body + (foot || "") + '</div>';
  };
  return '<div class="opk">'+
    '<p class="opk-k">'+icon("check",16)+esc(o.name)+'</p>'+
    '<div class="opk-g">'+
      box("book","알아 두면 좋은 것",
        reads.length ? '<ul class="opk-l">'+reads.map(function(c){
          return '<li><a href="/content/'+esc(c.slug)+'">'+esc(c.title)+'</a></li>';
        }).join("")+'</ul>' : "",
        '<a class="opk-go" href="/content'+(o.cat ? "?side=start" : "")+'">정보 더 보기'+icon("arrow",14)+'</a>')+
      box("calc","숫자로 확인하기",
        tools.length ? '<ul class="opk-l">'+tools.map(function(t){
          return '<li><a href="'+esc(t.to)+'">'+esc(t.name)+'</a></li>';
        }).join("")+'</ul>' : "",
        '<a class="opk-go" href="/tools">도구 전부 보기'+icon("arrow",14)+'</a>')+
      box("users","맡길 곳 찾기",
        '<p class="opk-n">'+esc(cat ? cat.name : o.name)+' 분야 등록 업체 <b>'+n+'곳</b></p>'+
        (n ? "" : '<p class="opk-p">아직 모으는 중입니다. 업체가 등록되면 '+
              '이 자리에 나옵니다.</p>'),
        '<a class="opk-go" href="'+esc(to)+'">'+esc(cat ? (cat.name + " 보기") : "바로가기")+
          icon("arrow",14)+'</a>'+
        '<a class="opk-go" href="'+esc(quoteTo({ cat:o.cat, sub:o.sub,
          industry: ind || "" }))+'">견적 요청'+icon("arrow",14)+'</a>')+
    '</div>'+
  '</div>';
}

/* 운영 쪽 글 — ⚠️ 운영은 창업 · 폐업 어느 쪽도 아니라 `side` 로는
   못 거릅니다. 운영 과제가 가리키는 **분류**로 모읍니다. */
function opsReads(limit){
  var want = {}, out = [];
  (window.AM_OPS||[]).forEach(function(o){ if(o.cat) want[o.cat] = 1; });
  (window.AM_CONTENTS||[]).forEach(function(c){
    if(c.industry) return;                 /* 업종 글은 업종 화면에서만 */
    if(want[c.cat]) out.push(c);
  });
  return out.slice(0, limit || 6);
}

/* ── /operation — 매장 운영 ─────────────────────────────────────── */
/* ═════════════════════════════════════════════════════════════════
   운영 서비스관 — 2026-10-09 최종 통합 지시서 §5
   ═════════════════════════════════════════════════════════════════
   ⚠️⚠️ **운영에 대형 HERO 를 따로 만들지 마세요** (§2-1 이 직접
   적었습니다). 메인의 주인공은 창업과 폐업 둘이고, 운영을 거기에
   같은 크기로 두면 브랜드 구조가 흐려집니다. 이 구간은 `/operation`
   안과 메인의 **한 구간**에만 섭니다.
   ⚠️⚠️ **주문 버튼을 만들지 마세요** (§5-3). 제휴 공급사가 0곳이라
   지금 할 수 있는 것은 **요청을 받아 업체를 찾아 드리는 것**까지입니다 —
   "주문하기" 를 만드는 순간 안 한 일을 했다고 말하는 화면입니다. */

/* 묶음 여섯 — 카드마다 하위 서비스를 칩으로 펼칩니다.
   ⚠️ 칩은 **진짜 화면으로 갑니다** (`/providers/:cat?s=`) — 가짜 링크를
   만들면 절대 규칙 5 입니다. */
function OpsvcGrid(limitPerGroup, fold){
  var G = window.AM_OPSVC || [];
  if(!G.length) return "";
  var n = limitPerGroup || 4;
  /* ⚠️⚠️ **폰에서는 앞 둘만 펼쳐 둡니다** (2026-10-11 사장님 지시).
     묶음 여섯이 390px 에서 2,092px 였습니다 — 지우는 것이 아니라
     **한 번 더 누르면** 그대로 나옵니다 (§12). 넓은 화면은 그대로
     여섯이 다 보입니다 (`@media (max-width:900px)` 안에서만 접힙니다).
     ⚠️ §5-4 로 **업종 것이 앞에** 와 있어서, 접혀도 그 사장님께
     맞는 묶음이 먼저 보입니다.

     ⚠️⚠️ **`/operation` 에서는 접지 않습니다** — 그 화면은 이 여섯이
     **본문**입니다. 지나가는 구간(메인)에서만 접고, 그 여섯을 보러
     들어오신 자리에서 접으면 **자기 본문을 단추 뒤에 숨기는** 것이
     됩니다. 그래서 접는 것은 부르는 쪽이 정합니다(`fold`). */
  var SHOW = 2;
  if(!fold) return '<ul class="opsv-g">'+opsvCards(G, n, -1)+'</ul>';
  return '<ul class="opsv-g is-fold" id="opsv-g">'+opsvCards(G, n, SHOW)+'</ul>'+
    (G.length > SHOW && typeof FoldBtn === "function"
      ? '<p class="fld-row">'+FoldBtn("opsv-g",
          "운영 묶음 " + (G.length - SHOW) + "개 더 보기", "접기")+'</p>'
      : "");
}
/* ⚠️ 카드 생김새는 **여기 한 곳**입니다 — 두 곳에 적으면 메인과
   `/operation` 이 서로 달라집니다 (이 저장소가 랜딩 미니카드 아이콘 ·
   도구 아이콘 표로 두 번 겪은 자리입니다). */
function opsvCards(G, n, showN){
  return G.map(function(g, gi){
    var items = (typeof amOpsvcItems === "function") ? amOpsvcItems(g.key) : [];
    if(!items.length) return "";
    var head = items[0];
    return '<li class="tn-'+esc(g.tone || "t7")+
      (showN >= 0 && gi >= showN ? " fld-x" : "")+'"><div class="opsv-c">'+
      '<a class="opsv-go" href="'+esc(head.to)+'">'+
        '<span class="opsv-hd">'+
          '<span class="ic-t">'+icon(g.icon, 24)+'</span>'+
          '<em class="opsv-no">'+esc(g.no)+'</em>'+
        '</span>'+
        '<span class="opsv-t"><b>'+esc(g.name)+'</b>'+
          '<i>'+esc(g.desc || g.lead)+'</i></span>'+
      '</a>'+
      '<ul class="opsv-l">'+items.slice(0, n).map(function(o){
        return '<li><a href="'+esc(o.to)+'">'+esc(o.name)+'</a></li>'; }).join("")+
        (items.length > n
          ? '<li class="opsv-more"><a href="'+esc(head.to)+'">+'+
            (items.length - n)+'</a></li>' : "")+
      '</ul>'+
    '</div></li>'; }).join("");
}

/* §5-4 — 업종을 고르셨으면 **그 업종 것이 먼저** 나옵니다.
   ⚠️⚠️ 잘라 내는 것이 아니라 **차례를 바꾸는 것**입니다 — 잔 것은
   아래 묶음 여섯에 그대로 있습니다 (`amCatsFor()` 와 같은 규칙).
   ⚠️ 업종을 안 고르셨으면 **구간째 빠집니다** (절대 규칙 2). */
function OpsvcForInd(ind){
  if(!ind) return "";
  var L = (typeof amOpsvcFor === "function") ? amOpsvcFor(ind.key, 10) : [];
  if(!L.length) return "";
  return '<section class="sec sec-blue"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">'+esc(ind.name)+' 운영</p>'+
      '<h2>'+esc(ftWith(ind.name, "은는"))+' 이런 것을 자주 찾으십니다</h2>'+
      '<p>업종에 맞춰 차례를 바꿈 것이고, 나머지도 아래에 그대로 있습니다.</p>'+
    '</div>'+
    '<ul class="opsv-pick">'+L.map(function(o){
      return '<li class="tn-'+esc(o.tone)+'"><a href="'+esc(o.to)+'">'+
        '<span class="ic-t">'+icon(o.icon, 20)+'</span>'+
        '<span class="opsv-pt"><b>'+esc(o.name)+'</b>'+
          '<i>'+esc(o.catName)+'</i></span>'+
      '</a></li>'; }).join("")+'</ul>'+
  '</div></section>';
}

/* ════════════════════════════════════════════════════════════════════
   /operation — 2026-10-18 "매장 운영 전문관 2차" §2 일곱 영역

   > §2 — "서비스를 실제로 선택하는 영역은 **페이지에서 하나만**
   >  운영한다."

   ⚠️⚠️ **전에는 고르는 자리가 없었습니다.** 운영 서비스관 여섯 ·
   업종별 차례 · 운영 과제 스물넷 · 패키지가 **같은 분류를 네 군데서**
   냈는데 전부 **링크**였습니다 — `[data-pick]` 이 0개였습니다
   (`docs/OPERATION_HALL_AUDIT.md` 에 재서 적었습니다). 그래서
   §1 의 "복수 선택이 실제로 동작하는지 확인" 은 고칠 것이 아니라
   **만들 것**이었습니다.

   ⚠️⚠️ **내려온 구간의 함수를 지우지 않았습니다** (§0-6 · §0-8).
   `OpsvcGrid` · `OpsvcForInd` · `OpsGrid` · `OpsPick` · `PackBand` ·
   `IndustryGrid` 가 그대로 있고 **부르지만 않습니다** — 되돌리실 일이
   생기면 `PageOperation()` 한 줄입니다.
   ⚠️ 내려온 것마다 **갈 곳이 남아 있는지** 하나씩 재서 확인했습니다 —
   여섯 묶음과 과제 스물넷이 가리키던 분류는 **대표 여덟 + 전체 서비스
   보기**가 빠짐없이 받습니다 (`checkPickGroup()` 이 빌드마다 셉니다).
   패키지는 `/quote` 와 `/closure` · `/transfer` 가, 업종 고르개는
   `/startup` · `/closure` 첫 화면이 그대로 들고 있습니다.
   ════════════════════════════════════════════════════════════════════ */

/* ── 2026-11-23 사진형 시안 (운영) — 본문 조각. ⚠️ 절감 · 매출 숫자를 적지 않습니다 ─────────── */
function OpsKpSvc(ind){
  var q = ind ? "i=" + encodeURIComponent(ind.key || ind) : "";
  var L = [
    kxSvc("supply", "", "식자재 · 납품", "원재료 · 포장재 · 소모품 거래처", "supply", "kp-op-svc-supply"),
    kxSvc("staff", "", "인력 · 노무", "채용 · 아르바이트 · 노무 상담", "staff", "kp-op-svc-staff"),
    kxSvc("it", "pos", "POS · 결제", "POS · 키오스크 · 결제 단말", "pos", "kp-op-svc-pos"),
    kxSvc("repair", "", "시설 · 수리", "냉장 · 냉난방 · 전기 고장과 점검", "repair", "kp-op-svc-repair")
  ].filter(Boolean);
  if(q) L.forEach(function(x){ x.href += (x.href.indexOf("?") >= 0 ? "&" : "?") + q; });
  return KpServices({ id:"op-svc", tone:"sec-white", kicker:"매장 운영 핵심 서비스",
    title:"운영에 꼭 필요한 서비스", lead:"분야를 누르면 그 일을 하는 업체 · 정보로 바로 갑니다.", items:L,
    after:'<p class="kp-all"><a class="btn btn-o" href="#pick" onclick="return hhJump(\'pick\')">운영 서비스 전체 보기'+icon("chev",15)+'</a></p>' });
}
function OpsKpRoad(){
  return KpProcess({ id:"op-road", tone:"sec-ivory", kicker:"운영 서비스 이용 절차",
    title:"운영 서비스는 이렇게 이용합니다",
    lead:"고르신 서비스는 한 번의 신청으로 함께 보내실 수 있습니다.",
    steps:[{ n:"필요한 서비스 고르기", d:"분야별 서비스를 여러 개 함께 고릅니다", ph:"kp-op-pro-pick", ia:"grid", ic:"grid", href:"#pick" },
           { n:"매장 점검", d:"운영 점검표로 놓치는 것을 확인합니다", ph:"kp-op-pro-check", ia:"calc", ic:"check", href:"#ops-check" },
           { n:"업체 연결", d:"조건에 맞는 업체를 찾아 드리고, 업체와 작업 범위를 맞춰 봅니다", ph:"kp-cl-pro-quote", ia:"staff" },
           { n:"진행 · 관리", d:"고르신 업체와 작업 일정 · 진행 상황을 확인하며 진행합니다", ph:"kp-op-pro-run", ia:"clean" }] });
}
function OpsKpDiag(){
  return KpBanner({ id:"op-diag", kicker:"운영 진단", photo:"home-ops",
    title:"우리 매장, 어디서 새고 있을까요?",
    lead:"숫자 몇 개만 적으면 고정비 · 인건비 · 원가 비율을 그 자리에서 계산합니다. 적으신 값은 저장하지 않습니다.",
    btns:[{ href:"/tools/fixed", t:"월 고정비 계산하기", ic:"calc" }, { href:"#ops-check", t:"운영 점검표 보기" }],
    note:"계산 결과는 적으신 값으로 낸 참고값입니다. 절감 효과나 매출 변화를 약속하지 않습니다.",
    card:{ title:"이런 것을 따져 봅니다", list:["월 고정비 — 임대료 · 관리비 · 구독료", "인건비율 — 직원 · 아르바이트 비용", "원가율 · 마진 — 상품 하나에서 남는 돈", "손익분기 — 본전 매출"] } });
}

/* ── 2026-11-23 시안 02_operations — 본문 (KxServices · KxCalc · KxCta) ─────────────
   ⚠️⚠️ 시안의 '매출 18% 증가' 같은 사례 · 절감 숫자는 **넣지 않습니다** — 재 본 값이 없습니다 (절대 규칙 1).
   그 자리는 '무엇을 점검하는가' 안내와 실제 계산도구 · 운영 점검표로 갑니다. */
function OpsKxServices(ind){
  var q = ind ? "i=" + encodeURIComponent(ind.key || ind) : "";
  var L = [
    kxSvc("supply", "", "식자재 · 납품", "원재료 · 포장재 · 소모품 거래처", "supply"),
    kxSvc("staff", "", "인력 · 노무", "채용 · 아르바이트 · 노무 상담", "staff"),
    kxSvc("it", "pos", "POS · 결제", "POS · 키오스크 · 결제 단말", "pos", "svc-it"),
    kxSvc("marketing", "", "온라인 마케팅", "플레이스 · 리뷰 · SNS 운영", "marketing"),
    kxSvc("clean", "", "청소 · 방역", "정기 청소 · 해충 방역 · 주방 청소", "clean", "svc-clean"),
    kxSvc("repair", "", "시설 · 수리", "냉장 · 냉난방 · 전기 고장과 점검", "repair"),
    kxSvc("admin", "tax-agent", "세무 · 기장", "장부 · 부가세 · 종합소득세 신고", "tax"),
    kxSvc("admin", "insurance", "보험 · 안전", "화재 · 배상책임 보험 · 법정 점검", "shield")
  ].filter(Boolean);
  if(q) L.forEach(function(x){ x.href += (x.href.indexOf("?") >= 0 ? "&" : "?") + q; });
  return KxServices({ id:"op-svc", tone:"sec-white", kicker:"매장 운영 핵심 서비스",
    title:"운영 중 생기는 일, 맡길 곳을 찾으세요",
    lead:"분야를 누르면 그 일을 하는 업체 · 정보로 바로 갑니다.", items:L });
}
function OpsKxDiag(){
  return KxCalc({ id:"op-diag", tone:"sec-white", photo:"home-ops", kicker:"운영 진단",
    title:"우리 매장, 어디서 새고 있을까요?",
    lead:"숫자 몇 개만 적으면 고정비 · 인건비 · 원가 비율을 그 자리에서 계산합니다. 적으신 값은 저장하지 않습니다.",
    list:["월 고정비 — 임대료 · 관리비 · 구독료가 매출에서 차지하는 몫",
          "인건비율 — 직원 · 아르바이트 비용이 적정한지",
          "원가율 · 마진 — 메뉴 · 상품 하나에서 남는 돈",
          "손익분기 — 한 달에 얼마를 팔아야 본전인지"],
    btns:[{ href:"/tools/fixed", t:"월 고정비 계산하기", ic:"calc" }, { href:"#ops-check", t:"운영 점검표 보기" }],
    note:"계산 결과는 적으신 값으로 낸 참고값입니다. 절감 효과나 매출 변화를 약속하지 않습니다." });
}
function OpsKxCta(ind){
  return KxCta({ tone:"sec-ivory", kicker:"운영 상담",
    title:"운영 고민, 맞는 업체를 찾아 드립니다",
    lead:"필요한 서비스를 고르거나 상황만 적어 주시면 그 일을 하는 업체를 연결해 드립니다.",
    quote:quoteTo({ side:"ops", industry:(ind && ind.key) || "" }), goName:"운영 상담 신청하기",
    second:{ href:"/providers", t:"업체 둘러보기" } });
}

/* ── A. 소개 (§3) ─────────────────────────────────────────────────
   ⚠️ 단추 둘 다 **실제로 갑니다** — 하나는 바로 아래 고르개로,
   하나는 신청 화면으로. §3 이 적은 글자 그대로입니다.
   ⚠️⚠️ 두 번째는 **빈손으로 가도 되는 길**입니다. 무엇이 필요한지
   모르시는 분께 "먼저 고르고 오세요" 라고 하면 거기서 닫습니다. */
function OpsIntro(ind){
  /* 2026-11-18 카테고리 리뉴얼 — 전문관 머리 + "이런 고민" 넷(OpsWorry). */
  return HallHero({ sit:true,
    side:"ops", photo:"insu-operations",
    kicker:"매장 운영 서비스" + (ind ? " · " + ind.name : ""),
    h1raw:"지금 운영 중인 매장,<br><em>더 효율적으로</em><br>관리해보세요.",
    /* 2026-11-19 — 접수 상태를 따르는 설명 (닫혀 있으면 "신청" 을 약속하지 않습니다). */
    leadHtml:'<span data-cta="off">인력, 비용, 마케팅, 시설관리까지 고민에 맞는 서비스와 계산도구를 찾아보세요.</span>'+
             '<span data-cta="on" hidden>인력, 비용, 마케팅, 시설관리까지 필요한 운영 서비스를 찾고 하나씩 신청하세요.</span>',
    quote: quoteTo({ side:"ops", industry:(ind ? ind.key : "") }),
    goName:"무료 상담 신청하기",
    /* 시안의 '운영 진단 받기' — 저희가 진단해 드리는 서비스는 없습니다. 실제로 있는 운영 점검표(체크리스트)로 갑니다 */
    second:'<a class="btn btn-lg hh-o" href="#ops-check" onclick="return hhJump(\'ops-check\')">'+icon("check",18)+' 운영 점검하기</a>'+
      /* 2026-11-24 — 폰은 바로 가기 카드(고민 넷)를 접어 두어서 고민 카드가 2,200px 아래에만 있었습니다.
         같은 자리(아래 고민 카드 구간)로 가는 한 줄 · 폰 전용(.hh-mo — /startup 과 같은 규칙). */
      '<a class="btn btn-lg hh-o hh-mo" href="#ops-worry" onclick="return hhJump(\'ops-worry\')">'+icon("chat",18)+' 내 매장 고민부터 보기</a>',
    /* 2026-11-20 카테고리 통합 개선 §4 — 첫 화면에서 고민 넷을 바로 고릅니다. 누르면 바로 아래 그 고민의
       카드(서비스 · 계산도구)로 갑니다 — 카드의 목적지는 전부 실제 화면입니다(tools/urls.json · 하위 key 확인). */
    cardTitle:"어떤 고민이세요?", qfirst:true,
    quick:OPS_WORRY.map(function(x){
      /* ⚠️ 설명 줄(d)을 안 붙입니다 — 넷에 두 줄씩 붙으면 PC 머리가 짙은 판 상한(480px)을 넘습니다(check.js).
         무엇으로 이어지는지는 바로 아래 고민 카드가 칸 이름으로 보여 줍니다. */
      return { ic:x[0], b:x[1], go:"계산 · 점검 · 업체 보기", href:"#"+x[3] }; })
    /* 2026-11-19 — "이 화면에서 하실 수 있는 것" 넷(체크 카드)은 바로 아래 고민 카드 넷과 같은 말이라
       뺐습니다. 고민 카드가 머리 바로 다음 구간입니다. */
  }); /* 2026-11-23 — 고민 카드(OpsWorry)는 사진 절차 · 배너 뒤로 옮겼습니다 (PageOperation) */
}

/* 운영 — 시안의 "사장님, 이런 고민이 있으신가요?" 넷.
   ⚠️ 칩마다 **실제로 있는 화면**으로 갑니다 — 분야 화면 · 계산도구 · 고르개.
   ⚠️ 시안의 "매출 상승 전략 제안 · 컨설팅" 은 저희가 하는 일이 아니라 쓰지 않습니다
   (중개자입니다 — 업체를 찾아 드리는 것까지). */
/* 2026-11-19 — 사용자의 **문제**를 기준으로 넷 (비용 절감 · 홍보 · 시설 수리 · 인력 · 세무 · 노무).
   ⚠️ POS · IT(/providers/it — 결제단말 · 재고 · 매출 · 근태급여 프로그램)는 인력 칸에서
      **비용 절감** 칸으로 옮겼습니다 — 매장 시스템은 사람 문제가 아니라 운영비 문제입니다.
   ⚠️ 노무는 실제 경로(/providers/admin?s=labor-agent · 노무사)가 있어 제목을 그대로 둡니다. */
var OPS_WORRY = [
  ["won",       "비용을 줄이고 싶어요",   [["원가율 · 마진 계산","/tools/margin"],["식자재 · 소모품 업체","/providers/supply"],["POS · 매장 시스템","/providers/it"]], "ow-cost",
   [["월 고정비 계산하기","/tools/fixed"], ["매출 · 지출 점검표 보기","@sales"]]],
  ["megaphone", "홍보 · 매출을 늘리고 싶어요", [["온라인 홍보 업체","/providers/marketing"],["리뷰 · 플레이스 관리","/providers/marketing?s=review"]], "ow-mkt",
   [["목표 매출 계산하기","/tools/target"], ["리뷰 · 평판 점검표 보기","@review"]]],
  ["tool",      "시설을 고치고 싶어요",   [["설비 수리 업체","/providers/repair"],["정기 점검","/providers/repair?s=check-up"],["청소 · 방역","/providers/clean"]], "ow-fix",
   [["시설 관리 체크리스트 보기","@equip"], ["소방 · 전기 안전 점검 보기","@safety"]]],
  ["users",     "인력 · 세무 · 노무가 필요해요", [["직원 채용","/providers/staff"],["세무 대리","/providers/admin?s=tax-agent"],["노무 대리","/providers/admin?s=labor-agent"]], "ow-hr",
   [["인건비율 계산하기","/tools/labor"], ["근로계약 점검표 보기","@labor"]]]
];
/* 2026-11-24 — 고민 카드의 **할 일 단추**(x[4]). 누르면 무엇을 하는지 적습니다 ('자세히 보기' 가 아니라).
   ⚠️ "/tools/…" 는 그 계산기 화면, "@키" 는 이 화면 아래 운영 점검표의 **그 항목**(AM_OPS_CHECK 의 key)입니다 —
      접힌 항목(전체 보기 안)이면 펼친 뒤에 갑니다 (opsCheckJump). 없는 key 를 적으면 단추가 조용히 빠집니다.
   ⚠️ 칩(x[2])은 맡길 업체 화면입니다 — 단추와 같은 목적지는 칩에서 뺐습니다 (한 카드에 같은 길 둘). */
function opsWorryActs(L){
  return (L || []).map(function(a, i){
    var cls = "btn " + (i ? "btn-o" : "btn-b") + " hwr-go";
    if(a[1].charAt(0) === "@"){
      var k = a[1].slice(1);
      if(!(typeof amOpsCheckOne === "function" && amOpsCheckOne(k))) return "";
      return '<a class="'+cls+'" href="#ock-row-'+esc(k)+'" onclick="return opsCheckJump(\''+esc(k)+'\')">'+icon("check",16)+esc(a[0])+'</a>';
    }
    return '<a class="'+cls+'" href="'+esc(a[1])+'">'+icon("calc",16)+esc(a[0])+'</a>';
  }).join("");
}
/* 점검표의 한 항목으로 — 접혀 있으면 펼치고, 그 줄로 가서 잠깐 표시합니다.
   ⚠️ 고정 헤더에 가리지 않게 scroll-margin 을 CSS 가 잡습니다 (#ops-check li[id]). */
window.opsCheckJump = function(k){
  var li = document.getElementById("ock-row-" + k);
  if(!li) return true;
  var rest = document.getElementById("ock-rest");
  if(rest && rest.contains(li) && rest.classList.contains("is-fold-all")){
    var b = document.querySelector('[aria-controls="ock-rest"]');
    if(b) b.click();
  }
  li.scrollIntoView({ behavior:"auto", block:"start" });
  li.classList.add("is-hit"); setTimeout(function(){ li.classList.remove("is-hit"); }, 2400);
  var lab = li.querySelector(".ock-r"); if(lab){ lab.setAttribute("tabindex","-1"); try{ lab.focus({ preventScroll:true }); }catch(e){} }
  return false;
};
function OpsWorry(){
  return '<section class="sec sec-white hwr" id="ops-worry"><div class="w">'+
    '<div class="sec-hd"><h2>사장님, <em>이런 고민</em>이 있으신가요?</h2>'+
      '<p>고민마다 바로 해 볼 수 있는 계산 · 점검과 맡길 업체를 모았습니다. 서비스를 여러 개 고르시려면 아래 고르개를 쓰세요.</p></div>'+
    '<ul class="hwr-g">'+OPS_WORRY.map(function(x){
      /* 2026-11-25 — 고민마다 사진 (비용=계산기와 노트 · 시설=냉난방 점검 · 인력=근무표와 서류). 홍보(메뉴 촬영)는 맞는 사진이 없어 월넛 면 */
      /* 2026-11-26 — 홍보 = 메뉴 촬영 · 인력 · 세무 · 노무 = 노무 상담 사진 (누락 카드 사진 13장) */
      var ph = { "ow-cost":"kp-tr-svc-premium", "ow-mkt":"service-menu-shoot", "ow-fix":"kp-op-svc-repair", "ow-hr":"service-labor" }[x[3]] || "";
      return '<li id="'+x[3]+'"><div class="hwr-c hwr-pc"><span class="hwr-ph" aria-hidden="true">'+picBox(ph, x[0], "(max-width:640px) 92vw, 320px")+'</span>'+
        '<div class="hwr-b"><h3><span class="hwr-i" aria-hidden="true">'+icon(x[0], 22)+'</span>'+esc(x[1])+'</h3>'+
        '<p class="hwr-acts">'+opsWorryActs(x[4])+'</p>'+
        '<p class="hwr-chk">맡길 업체 찾기</p>'+
        '<p class="hwr-ch">'+x[2].map(function(c){
          return '<a href="'+esc(c[1])+'">'+esc(c[0])+'</a>'; }).join("")+'</p></div></div></li>'; }).join("")+'</ul>'+
  '</div></section>';
}

/* ── D. 운영 체크리스트 (§9) ──────────────────────────────────────
   > §9 — "완료 체크 · 해제 · 진행률 표시 · 회원별 저장 ·
   >  **체크리스트 완료와 견적 신청은 서로 다른 기능으로 유지한다.**"

   ⚠️⚠️ **회원별 저장은 못 했습니다** — 로그인이 `auth:false` 라
   그 길이 없습니다. 지금은 **이 브라우저**에 남고, 화면이 그렇게
   적습니다 (절대 규칙 5 · 있는 척하지 않습니다).
   ⚠️⚠️ **저장이 막힌 브라우저에서는 성공했다고 말하지 않습니다**
   (§15 "저장 실패 시 성공 메시지 금지"). 사파리 비공개 모드에서
   `localStorage` 가 던지는데, `amSet()` 은 그것을 **삼킵니다** —
   그래서 여기서 직접 try/catch 하고 붉은 줄로 알립니다 (영업
   작업대의 `SL_OK` 와 같은 방식입니다). */
var OCK_KEY = "am.opsck.v1";
var OCK_OK  = true;

function ockGet(){
  try{
    var raw = localStorage.getItem(OCK_KEY);
    var d = raw ? JSON.parse(raw) : null;
    return (d && d.done) ? d.done : [];
  }catch(e){ OCK_OK = false; return []; }
}
function ockSet(keys){
  try{
    localStorage.setItem(OCK_KEY, JSON.stringify({ done:keys, at:Date.now() }));
  }catch(e){ OCK_OK = false; return false; }
  /* §9 — 로그인하고 들어와 계시면 **계정에도** 남깁니다. 로그인이
     꺼져 있으면 `amStateTouch()` 가 아무 일도 안 합니다
     (js/state.js 머리말). ⚠️ 브라우저에 적는 것이 **먼저**입니다 —
     서버 왕복이 실패해도 체크는 남아야 합니다. */
  if(typeof amStateTouch === "function") amStateTouch("checks");
  return true;
}

window.opsCheckToggle = function(key, el){
  var done = ockGet(), i = done.indexOf(key);
  var on = el ? !!el.checked : (i < 0);
  if(on && i < 0) done.push(key);
  if(!on && i >= 0) done.splice(i, 1);
  /* ⚠️ 저장이 안 되면 **체크를 되돌립니다.** 그냥 두면 화면에는
     켜져 있는데 다시 오면 꺼져 있어서, 손님은 저장된 줄 압니다. */
  if(!ockSet(done)){
    if(el) el.checked = !on;
    toast("이 브라우저에 저장할 수 없어서 체크가 남지 않습니다");
  }
  opsCheckPaint();
};

window.opsCheckClear = function(){
  if(!ockGet().length) return;
  if(!confirm("체크해 두신 것을 전부 지웁니다. 되돌릴 수 없습니다.")) return;
  try{ localStorage.removeItem(OCK_KEY); }catch(e){ OCK_OK = false; }
  /* ⚠️⚠️ **계정 쪽도 같이 지웁니다** — 한쪽만 지우면 다음에 열 때
     서버 것이 내려와 지운 체크가 되살아납니다.
     ⚠️ 체크만 비웁니다 — 통째로 지우면 적어 두신 조건과 고르신
     서비스까지 계정에서 날아갑니다. */
  if(typeof amStateDrop === "function") amStateDrop("checks");
  opsCheckPaint();
  toast("지웠습니다");
};

/* ⚠️ 체크리스트에서 바로 고르개로 — **실제로 담고** 그 자리로
   올려 드립니다. "맡길 곳" 이라고만 적어 두고 아무 일도 안 하면
   그게 §30-7 입니다. */
window.opsCheckPick = function(id){
  if(typeof amPickGet !== "function") return;
  var ids = amPickGet();
  var add = ids.indexOf(id) < 0;
  if(add){ ids.push(id); amPickSet(ids); pickPaint(); }
  var s = amPickOne(id);
  toast(add ? ((s ? amPickLabel(s) : "서비스") + " 를 선택에 담았습니다")
            : "이미 고르신 것입니다");
  var sec = document.getElementById("pick");
  if(sec) sec.scrollIntoView({ behavior:"auto", block:"start" });
};

/* ⚠️ 다시 그리지 않습니다 — DOM 을 바로 고칩니다 */
window.opsCheckPaint = function(){
  var done = ockGet();
  var all = (window.AM_OPS_CHECK || []).length;
  [].slice.call(document.querySelectorAll("[data-ock]")).forEach(function(el){
    var on = done.indexOf(el.getAttribute("data-ock")) >= 0;
    if(el.checked !== on) el.checked = on;
    var row = el.closest(".ock-r");
    if(row) row.classList.toggle("is-on", on);
  });
  var n = done.filter(function(k){ return !!amOpsCheckOne(k); }).length;
  var t = document.getElementById("ock-n");
  if(t) t.textContent = n + " / " + all;
  var bar = document.getElementById("ock-bar");
  if(bar){
    var pct = all ? Math.round(n / all * 100) : 0;
    bar.style.width = pct + "%";
    bar.parentElement.setAttribute("aria-valuenow", String(pct));
  }
  var x = document.getElementById("ock-x");
  if(x) x.hidden = !n;
  var warn = document.getElementById("ock-warn");
  if(warn) warn.hidden = OCK_OK;
};

function OpsCheckRow(o){
  var id = "ock-" + o.key;
  var go = [];
  if(o.cat)
    go.push('<button class="ock-go" type="button" onclick="opsCheckPick(\''+
      esc(o.cat)+'\')">맡길 곳 고르기'+icon("plus",14)+'</button>');
  if(o.tool)
    go.push('<a class="ock-go" href="/tools/'+esc(o.tool)+'">계산해 보기</a>');
  if(o.read)
    go.push('<a class="ock-go" href="/content/'+esc(o.read)+'">읽어 두기</a>');
  return '<li id="ock-row-'+esc(o.key)+'">'+
    '<label class="ock-r" for="'+esc(id)+'">'+
      '<input type="checkbox" class="pk-ck" id="'+esc(id)+'"'+
        ' data-ock="'+esc(o.key)+'"'+
        ' onchange="opsCheckToggle(\''+esc(o.key)+'\', this)">'+
      '<span class="ock-t"><b>'+esc(o.name)+'</b><i>'+esc(o.lead)+'</i></span>'+
    '</label>'+
    /* ⚠️ 단추들은 `<label>` **밖**입니다 — 안에 두면 누를 때마다
       체크가 같이 켜집니다 (`<a>` 안의 `<a>` 와 같은 자리). */
    (go.length ? '<p class="ock-gos">'+go.join("")+'</p>' : "")+
  '</li>';
}

function OpsCheckBand(){
  var top = (typeof amOpsCheckTop === "function") ? amOpsCheckTop() : [];
  var rest = (typeof amOpsCheckRest === "function") ? amOpsCheckRest() : [];
  if(!top.length) return "";
  var all = top.length + rest.length;
  return '<section class="sec sec-white opsck" id="ops-check"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">운영 체크리스트</p>'+
      '<h2>이번 달, 빠뜨린 것이 없는지 보세요</h2>'+
      '<p>확인한 것을 눌러 두시면 이 브라우저에 남습니다. '+
        '<b>여기는 확인하는 자리이고 신청은 위에서 합니다.</b></p>'+
    '</div>'+
    '<div class="ock-box">'+
      '<p class="ock-sum">'+
        '<b id="ock-n">0 / '+all+'</b><span>확인했습니다</span>'+
        '<span class="ock-track" role="progressbar" aria-label="확인한 항목"'+
          ' aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">'+
          '<i id="ock-bar"></i></span>'+
        '<button class="btn btn-o btn-sm" type="button" id="ock-x" hidden'+
          ' onclick="opsCheckClear()">체크 지우기</button>'+
      '</p>'+
      /* §15 — 저장이 막힌 브라우저에서 "저장했습니다" 라고 하지 않습니다 */
      '<p class="ock-warn" id="ock-warn" hidden>'+icon("warn",15)+
        ' 이 브라우저는 저장을 막아 두어서 체크가 남지 않습니다 '+
        '(비공개 모드일 수 있습니다).</p>'+
      '<ul class="ock-l">'+top.map(OpsCheckRow).join("")+'</ul>'+
      (rest.length
        ? FoldAll("ock-rest", "전체 보기 ("+rest.length+"개 더)", "접기")+
          '<ul class="ock-l is-fold-all" id="ock-rest">'+
            rest.map(OpsCheckRow).join("")+'</ul>'
        : "")+
    '</div>'+
    /* 절대 규칙 5 — 체크는 신청이 아닙니다.
       ⚠️⚠️ **"이 브라우저에만" 이라고 적지 마세요.** 2026-10-18 로
       로그인하신 분은 계정에도 남습니다 (§9) — 그대로 두면 그 줄이
       그분께 거짓이 됩니다. 반대로 "저희에게 안 옵니다" 는 저장되는
       순간 말이 흐려지니, 지켜야 하는 뜻 그대로 **"신청이 아닙니다"**
       로 적습니다. */
    '<p class="sec-note">'+icon("info",15)+
      ' 체크해 두신 것은 <b>신청이 아닙니다</b> — 저희 직원에게 '+
      '일로 가지 않습니다. 이 브라우저에 남고, <b>로그인하신 경우</b> '+
      '계정에도 남아 다른 기기에서 이어집니다. '+
      '맡기실 것이 있으면 위에서 고르고 신청해 주세요.</p>'+
  '</div></section>';
}

/* ── E. 가이드 (§10) ──────────────────────────────────────────────
   > §10 — "가이드는 3개 정도만 노출하고 전체 보기로 연결한다 ·
   >  **가상의 게시글이나 허위 조회수를 만들지 않는다.**"

   ⚠️⚠️ **조회수 · 인기 · 추천을 적지 않습니다.** 조회도 클릭도 하나도
   모으지 않아서 무엇이 많이 읽혔는지 **우리는 모릅니다**. 내는 것은
   분류 · 읽는 시간(둘 다 실제 값)까지입니다.
   ⚠️ 글을 고르는 규칙은 `opsReads()` **한 곳**입니다 — 운영 과제가
   가리키는 분류의 글입니다 (`ReadBand` 의 쪽 기준보다 이쪽이 운영
   화면에 맞습니다. 두 곳에 적으면 어긋납니다).
   ⚠️ 맞는 글이 없으면 **구간째 빠집니다** (절대 규칙 2). */
function OpsGuideBand(){
  var L = opsReads(3);
  if(!L.length) return "";
  return '<section class="sec sec-ivory"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">운영 가이드</p>'+
      '<h2>운영하면서 자주 막히는 것</h2>'+
      '<p>업체를 부르기 전에 읽어 두면 묻는 것이 달라집니다.</p>'+
    '</div>'+
    '<ul class="rd-l">'+L.map(function(c){
      return '<li><a href="/content/'+esc(c.slug)+'">'+
        /* ⚠⚠ `amCatName()` 은 **없는 함수**입니다 (이 저장소에 그렇게
           적어 둔 경고가 있고 저는 거기 그대로 빠졌습니다) — 분류는
           `amCat()` 으로 찾습니다. */
        '<span class="rd-m">'+esc((amCat(c.cat) || {}).name || "")+
          (c.read ? ' · '+esc(String(c.read))+'분' : '')+'</span>'+
        '<b>'+esc(c.title)+'</b>'+
        '<span class="rd-p">'+esc(c.lead)+'</span>'+
        '<span class="rd-go" aria-hidden="true">'+icon("arrow",16)+'</span>'+
      '</a></li>'; }).join("")+'</ul>'+
    '<div class="row-cta"><a class="btn btn-o" href="/content">'+
      '정보 전부 보기'+icon("arrow",16)+'</a></div>'+
  '</div></section>';
}

/* ── F. 계산도구 (§11) ────────────────────────────────────────────
   > §11 — "운영 중 가장 자주 쓰이는 계산도구를 우선 배치한다 ·
   >  **없는 계산도구를 클릭 가능한 가짜 카드로 표시하지 않는다.**"

   ⚠️⚠️ 넷은 **실제로 있는 도구**입니다 (`/tools/bep` · `/tools/target` ·
   `/tools/labor` · `/tools/margin`). 없는 key 를 적으면 그 카드가
   조용히 빠지고, `checkOpsCheck()` · `checkProcess()` 와 같은 방식으로
   빌드가 막습니다.
   ⚠️ §11 의 "매출 · 순이익" 은 **목표 매출 계산**(`target`)입니다 —
   따로 만들지 않았습니다 (서로 뒤집은 값은 한 도구입니다). */
/* 2026-11-26 모바일 시안 §3 — 원가율 · 인건비 계산은 바로 위 '이번 달 점검표' 가 줄마다 이미 냅니다 (같은 링크 두 번).
   여기는 점검표에 없는 둘(손익분기 · 목표 매출)만 냅니다 — 되돌리려면 이 줄에 "labor", "margin" 을 다시. */
var OPS_CALC = ["bep", "target"];
var OPS_CALC_TONE = { bep:"sv3", target:"sv1", labor:"sv4", margin:"sv6" };

/* ⚠️⚠️ **공통 조각이 `HallCalcBand()` 로 올라갔습니다**
   (`js/components/ui.js`). 2026-10-18 전체 점검 지시서 §3 이 네
   전문관에 **같은 공통 레이아웃 여덟**을 요구해서, 계산도구 구간을
   전문관마다 베껴 쓰지 않고 한 곳에서 만듭니다 — 베껴 두면 한쪽만
   고치게 되고, 이 저장소가 `amCatTo`/`catTo` · 랜딩 아이콘 표로
   겪은 자리입니다.
   ⚠️ 여기 남는 것은 **운영이 어느 계산기를 내는가**뿐입니다. */
function OpsCalcBand(){
  return HallCalcBand({ keys:OPS_CALC, tones:OPS_CALC_TONE, cls:"opsc",
    title:"숫자를 먼저 보고 정하세요" });
}

function PageOperation(){
  if(nowQS("daily")==="1")return DailyHub.page();
  if(nowQS("marketing")==="1")return StoreMarketing.page();
  var ind = (typeof amIndustry === "function") ? amIndustry(nowQS("i")) : null;
  /* §2 일곱 영역 — ① 소개 ② 필요한 서비스 선택 ③ 선택 확인 + 통합
     견적 신청 ④ 체크리스트 ⑤ 가이드 ⑥ 계산도구 · 도움 ⑦ 다른 전문관.
     ⚠️⚠️ ③ 이 **신청 단추를 들고 있는 유일한 자리**입니다 — §1 이
     적은 "신청 버튼 위치가 명확하지 않다" 가 그 자리를 셋으로 두었던
     까닭입니다 (둘은 조건을 안 들고 가는 `quoteTo({})` 였습니다). */
  /* 2026-11-23 사진형 시안 — 큰 대표 사진 → 사진 핵심 서비스 4 → 사진 진행 절차 4 → 사진 배너 + 실제 도구
     → 고민 카드(OpsWorry) → (기존 고르기 · 점검표 · 가이드 · 계산) → 왜 · 하단 안내.
     옛 OpsKxServices · OpsKxDiag · OpsKxCta 는 지우지 않았습니다. 이용 순서(HallSteps)는 위 사진 절차와
     같은 말이라 내렸습니다(함수는 그대로). */
  /* 2026-11-26 모바일 사용성 개편 — 머리 바로 아래가 고민 넷(OpsSit). 옛 고민 카드(OpsWorry)는 같은 선택이라 내렸습니다(함수는 그대로). */
  /* 2026-11-26 모바일 시안 §3 — 고민을 고르면 결과에 그 계산이 첫 행동으로 나옵니다 · 아래 진단 띠(월 고정비)는 고른 뒤 뺍니다 */
  var opPicked = ["cost","mkt","fix","hr"].indexOf(nowQS("need")) >= 0;
  var picking = nowQS("p") === "pick";
  return PgHero({h1raw:"매장 운영",cls:"pgh-form",tight:true})+
    '<section class="sec sec-white simple-start-core"><div class="w">'+
    '<a class="ai-entry" href="/operation?daily=1"><span><b>장사노트</b><small>매출 · 할 일 · 맞춤 광장 · 저장한 정보</small></span>→</a>'+
    '<a class="ai-entry" href="/operation?marketing=1"><span><b>✦ 우리 가게 AI 김실장</b><small>내 가게 홍보글 · 카드 · 숏폼 만들기</small></span>→</a>'+
      CategoryServices("ops", [["it/pos","POS · 결제"],["admin/tax-agent","세무 · 회계"],
        ["repair","시설 · 장비 수리"],["staff","직원 채용"]], ind && ind.key)+
      '<p class="simple-start-tool"><a href="/providers?j=operation">운영 업체 찾기</a></p>'+
    '</div></section>'+
    '<div class="w simple-start-more">'+
      StartDetailFold("아직 뭘 골라야 할지 모르겠어요", OpsSit(ind), opPicked)+
      StartDetailFold("다른 서비스 고르기", HallPickFold({side:"ops",path:picking ? "pick" : "",
        body:PickGroupBody("operation","ops",{noAside:true}),packKeys:["run"]}), picking)+
      StartDetailFold("운영 점검 · 계산 도구", OpsCheckBand()+OpsCalcBand(), nowQS("panel") === "check" || location.hash === "#ops-check")+
      StartDetailFold("운영 가이드", OpsGuideBand(), false)+
    '</div>'+PickBar("ops");
}

/* ── /transfer — 인수 · 양도 ──────────────────────────────────
   ⚠️⚠️ **한쪽으로 물들이지 않습니다.** 넘기시는 분과 받으시는 분이
   같은 화면을 봅니다 (`/stores` · `/assets` 와 같은 까닭입니다).

   ⚠️⚠️ **2026-10-18 전체 점검 §3 — 공통 프레임이 됐습니다.** 재 보니
   이 화면에는 **고르는 체크칸이 0개**였고, 신청으로 가는 단추가
   `aq-m` 메뉴 안의 `quoteTo({cat:"transfer"})` 와 빈 매물 자리의
   접수 단추 **둘**이었는데 둘 다 **고르신 것을 들고 가지 못했습니다**
   (고를 자리가 없었으니까요). 지금은 ① 고르는 자리 ② 선택 확인
   ③ 신청 단추가 셋 다 **한 자리씩**입니다.

   ⚠️ **매물 탐색과 인수 / 양도 탭은 그대로 둡니다** — §3 이 "매장
   양도양수처럼 성격이 다른 전문관은 매물 탐색과 거래 절차를 고려하여
   필요한 구조를 별도로 유지할 수 있다" 고 적었습니다. 받으시는 분과
   넘기시는 분은 **순서가 다르고**, 그 둘을 한 줄로 묶으면 어느 쪽
   순서인지가 묻힙니다.

   ⚠️⚠️ §13 — **공인중개업무로 읽히게 만들지 마세요.** 저희가 하는
   일은 조건을 받아 업체 · 다음 사장님을 **찾아 드리는 것**까지이고,
   매물에 적힌 값은 올리신 사장님이 적으신 값입니다 (`mkRole()` ·
   약관 제5조 · 전자상거래법 제20조 제1항). */
var AQ_CALC      = ["premium", "vs", "rent"];
var AQ_CALC_TONE = { premium:"t13", vs:"sv2", rent:"sv3" };

/* A. 소개 — ⚠️⚠️ 주 단추가 **고르러 가는 자리**입니다. 전에는
   `/stores`(매물 목록)였는데 매물이 0건이라 주 단추를 누르면 빈
   화면이 먼저 나왔습니다 — 매물 보기는 보조로 내리고, 매물이
   올라오면 그 자리가 다시 주인공이 되도록 구간은 그대로 둡니다. */
function AcqIntro(ind, iq, picked){
  /* 2026-11-18 카테고리 리뉴얼 — 전문관 머리 + 매물 찾기 띠(AcqSearch).
     ⚠️⚠️ 시안의 "등록된 매물 3,842건 · 상담 12,736건 · 거래 완료 2,418건" 은
     지어낸 숫자라 쓰지 않습니다 — 확인 카드에는 **센 값**(지금 매물 n건)만 냅니다. */
  var n = (window.AM_STORES || []).length;
  /* 2026-11-20 — 경로를 고르고 들어오시면(주소에 t=in · t=out) 머리를 줄입니다: 사진 띠와 고르는 카드를 빼고
     바로 아래 경로 탭 · 그 경로의 정보가 첫 화면에 오게 합니다 (고르는 일은 그 탭이 그대로 합니다). */
  var compact = picked === "in" || picked === "out";
  return HallHero({ sit:true,
    /* 2026-11-20 — 출처가 확인되지 않은 kind-pass 사진 대신 메인과 같은 자체 일러스트
       (넘기는 매장 → 받는 사장님 · wpPassArt). 경로를 고른 화면은 머리를 줄이므로 판을 안 냅니다. */
    side:"transfer", photo:(compact ? "" : "insu-transfer"), /* 2026-11-21 ZIP 03_transfer — 경로를 고른 줄인 머리에는 안 냅니다 */
    art:(compact || typeof wpPassArt !== "function") ? "" : wpPassArt(),
    kicker:(compact ? (picked === "out" ? "내 매장을 넘기고 싶어요" : "매장을 인수하고 싶어요") : "매장 양도양수 서비스") + (ind ? " · " + ind.name : ""),
    h1raw:(compact ? "매장 <em>양도양수</em>" : "좋은 매장을 찾고,<br><em>안전하게</em><br>넘기세요."),
    lead:"매장을 찾는 분(인수)과 넘기려는 분(양도)의 길을 나눠 안내합니다. 매물에 적힌 값은 올리신 사장님이 적으신 값입니다.",
    leadM:"매장을 찾는 분과 넘기려는 분의 길을 나눠 안내합니다.",
    quote: quoteTo({ side:"transfer", cat:"transfer", industry:(ind ? ind.key : "") }),
    goName:"무료 상담 신청하기",
    second:'<a class="btn btn-lg hh-o" href="/stores'+esc(iq)+'">'+icon("search",18)+' 매장 찾기</a>',
    /* 2026-11-19 — 두 경로를 첫 화면에. ⚠️ "올라온 매물 n건 (센 값)" 줄은 뺐습니다 — 건수는
       아래 매물 구간이 사실대로 냅니다. ⚠️ '내 매장 넘기기' 는 매물 등록(sell) 접수가 닫혀 있으면
       기존 양도 안내(/transfer?t=out)로 갑니다 — data-cta 짝이라 열리면 /sell 입니다. */
    /* 2026-11-20 /transfer 개선 1차 — 첫 화면 카드가 곧 **두 경로 고르기**입니다.
       누르면 같은 화면이 t=in / t=out 으로 열리고 그 경로의 정보가 바로 아래 먼저 섭니다.
       ⚠️ 매물 등록(sell) 접수는 여기서 열지 않습니다 — 넘기는 경로 안에서 접수 상태를 따라 갈립니다. */
    cardTitle:"어느 쪽이세요?", qfirst:!compact,
    quick:compact ? [] : [{ ic:"search", b:"매장을 인수하고 싶어요", d:"권리금 · 인수 비용, 인수 계약 가이드, 매물 찾기",
             go:"인수 경로 보기", href:"/transfer?t=in"+(ind ? "&i="+encodeURIComponent(ind.key) : "") },
           { ic:"handover", b:"내 매장을 넘기고 싶어요", d:"넘기는 순서, 준비 자료, 양도 가이드",
             go:"양도 경로 보기", href:"/transfer?t=out"+(ind ? "&i="+encodeURIComponent(ind.key) : "") }]
  });
}

/* 양도양수 — 시안의 매물 검색 띠. ⚠️ /stores 가 실제로 읽는 거르개만 싣습니다
   (지역 r · 업종 i · 권리금 pm · 보증금 dp · 월세 rt — market.js MK_KEYS).
   ⚠️ 시안의 키워드 칸 · 지도 보기는 /stores 가 읽지 않거나 기능이 없어 넣지 않았습니다. */
function AcqSearch(ind){
  var rg = function(key){
    var g = (window.AM_STORE_RANGES || []).filter(function(x){ return x.key === key; })[0];
    if(!g) return "";
    return '<div class="f-r"><label for="aq-s-'+key+'">'+esc(g.name)+'</label>'+
      '<select class="sel" id="aq-s-'+key+'"><option value="">전체</option>'+
      g.opts.map(function(o){ return '<option value="'+esc(o.k)+'">'+esc(o.name)+'</option>'; }).join("")+'</select></div>';
  };
  /* 2026-11-19 — 폰에서는 지역 · 업종을 먼저 내고 권리금 · 보증금 · 월세는 '가격 조건' 안에 접어 둡니다.
     ⚠️ 접어도 고르신 조건이 있으면 단추에 "n개 적용" 이 남습니다 (aqPxPaint).
     ⚠️ PC 는 다섯 칸이 늘 펼쳐져 있습니다 (단추가 안 보이고 접기도 안 걸립니다 — 900px 아래 규칙만).
     ⚠️ 보내는 값 · 키는 그대로입니다 — /stores 의 r · i · pm · dp · rt (market.js MK_KEYS). */
  return '<section class="sec sec-white asr" id="aq-find"><div class="w">'+
    '<form class="asr-f" onsubmit="return aqSearchGo(event)" aria-label="매장 매물 찾기">'+
      '<div class="f-r"><label for="aq-s-r">지역</label>'+RegionSelect("aq-s-r", "", "", "전체")+'</div>'+
      '<div class="f-r"><label for="aq-s-i">업종</label>'+IndustrySelect("aq-s-i", ind ? ind.key : "", "", "전체")+'</div>'+
      '<button class="btn asr-pxb" type="button" aria-expanded="false" aria-controls="aq-px" onclick="aqPxToggle(this)">'+
        icon("sliders",16)+'<span>가격 조건</span><em id="aq-px-n" hidden></em>'+icon("chevd",16)+'</button>'+
      '<div class="asr-px is-fold-px" id="aq-px">'+ rg("pm") + rg("dp") + rg("rt") +'</div>'+
      '<button class="btn btn-lg asr-go" type="submit">'+icon("search",18)+' 매물 검색</button>'+
    '</form>'+
  '</div></section>';
}
window.aqPxToggle = function(b){
  var box = document.getElementById("aq-px"); if(!box) return;
  var open = box.classList.toggle("is-fold-px") === false;
  b.setAttribute("aria-expanded", open ? "true" : "false");
};
window.aqPxPaint = function(){
  var n = ["aq-s-pm","aq-s-dp","aq-s-rt"].filter(function(id){
    var e = document.getElementById(id); return e && e.value; }).length;
  var t = document.getElementById("aq-px-n"); if(!t) return;
  t.textContent = n + "개 적용"; t.hidden = !n;
};
document.addEventListener("change", function(e){
  if(e.target && /^aq-s-(pm|dp|rt)$/.test(e.target.id || "")) aqPxPaint();
});
window.aqSearchGo = function(e){
  if(e && e.preventDefault) e.preventDefault();
  var q = [];
  [["r","aq-s-r"],["i","aq-s-i"],["pm","aq-s-pm"],["dp","aq-s-dp"],["rt","aq-s-rt"]].forEach(function(p){
    var v = (document.getElementById(p[1]) || {}).value || "";
    if(v) q.push(p[0] + "=" + encodeURIComponent(v));
  });
  go("/stores" + (q.length ? "?" + q.join("&") : ""));
  return false;
};

/* B. 어느 쪽이세요 — 탭 + 메뉴 다섯 (그대로) */
function AcqWhich(t, ind, iq, noTabs){
  /* 2026-11-20 /transfer 개선 1차 — 두 경로 탭 + **고른 경로에 맞는 것부터**.
     인수: 권리금 · 인수 비용 → 인수 계약 가이드 → 매물 찾기 (+ 받는 순서 · 필요한 것 고르기)
     양도: 넘기는 순서 → 준비 자료 → 양도 가이드 (+ 권리금 · 필요한 것 고르기)
     ⚠️ 전부 **실제로 있는 화면 · 글 · 계산기**입니다 (tools/urls.json · content.js · AM_PROCESS).
     ⚠️ 탭 둘(.aq-tb .aq-t)과 메뉴(.aq-m)는 check.js · test-flows 가 이름으로 봅니다. */
  /* 2026-11-25 — 두 경로를 사진으로 가릅니다 (받는 분=점포를 살펴보는 장면 · 넘기는 분=열쇠와 서류 인계).
     고른 쪽은 테두리 + '선택됨' 글자 (색만으로 가르지 않습니다). 클래스 aq-t 는 검사가 봅니다 */
  function tab(k, name, lead){
    var ph = k === "in" ? "kp-tr-pro-visit" : "kp-tr-pro-ready";
    return '<a class="aq-t aq-pc'+(t===k?" on":"")+'" href="/transfer?t='+k+
      (ind ? "&i="+encodeURIComponent(ind.key) : "")+'"'+
      (t===k?' aria-current="page"':'')+'>'+
      '<span class="aq-tph" aria-hidden="true">'+picBox(ph, k === "in" ? "search" : "handover", "(max-width:640px) 46vw, 560px")+
        (t===k ? '<em class="swt-on">'+icon("check",14)+' 선택됨</em>' : '')+'</span>'+
      '<span class="aq-tx"><b>'+esc(name)+'</b><em>'+esc(lead)+'</em></span></a>';
  }
  var P = window.AM_PROCESS || {};
  var nIn = (P["acq-in"] || []).length, nOut = (P["acq-out"] || []).length;
  var nStore = (typeof amStores === "function") ? amStores({}).length : 0;
  var jump = function(id){ return ' onclick="return aqJump(\''+id+'\')"'; };
  var L = (t === "out") ? [
      ["#aq-steps",            "handover", "넘기는 순서",        "넘길 때 거치는 "+nOut+"걸음 — 조건 정하기부터 인계까지", "aq-steps"],
      ["#aq-prep",             "doc",      "준비 자료",          "매장 정보 · 임대차 · 매출 자료 · 권리금 · 시설 목록", "aq-prep"],
      ["/content?j=acquisition","book",    "양도 가이드",        "넘기기 전에 보셔야 하는 글"],
      ["/tools/premium",       "gauge",    "권리금 알아보기",    "인수하시는 분이 먼저 하는 계산을 미리 해 봅니다"],
      ["#pick",                "check",    "넘길 때 필요한 것",  "시설 인계 · 계약 · 세무를 골라 보세요"]
    ] : [
      ["/tools/premium",       "gauge",    "권리금 · 인수 비용", "권리금이 몇 달이면 돌아오는지 따져 봅니다"],
      ["/tools/vs",            "scale",    "새로 차리기 vs 인수", "같은 매장을 새로 만들 때와 비용을 비교합니다"],
      ["/content?j=startup&cat=store", "book", "인수 계약 가이드", "상가 계약 · 권리금, 계약 전에 볼 것"],
      ["/stores"+iq,           "store",    "매물 찾기",          nStore ? "지금 올라온 매장 매물 "+nStore+"건" : "현재 등록된 매물이 없습니다"],
      ["#aq-steps",            "doc",      "받는 순서",          "인수할 때 거치는 "+nIn+"걸음", "aq-steps"],
      ["#pick",                "check",    "인수할 때 필요한 것", "점검 · 임대차 검토 · 승계를 골라 보세요"]
    ];
  return '<section class="sec sec-white aq-path" id="aq-path"><div class="w">'+
    (noTabs ? '' : '<div class="aq-tb">'+
      tab("in",  "매장을 인수하고 싶어요",  "있던 가게를 받습니다")+
      tab("out", "내 매장을 넘기고 싶어요", "하던 가게를 넘깁니다")+
    '</div>')+
    '<div class="sec-hd aq-ph">'+
      '<p class="eyebrow">'+(t === "out" ? "넘기시는 분" : "받으시는 분")+'</p>'+
      '<h2>'+(t === "out" ? "넘기기 전에 이것부터 보세요" : "인수하기 전에 이것부터 보세요")+'</h2>'+
    '</div>'+
    '<ul class="aq-m">'+L.map(function(x){
      return '<li><a href="'+esc(x[0])+'"'+(x[4] ? jump(x[4]) : "")+'>'+
        '<span class="ic-t">'+icon(x[1],22)+'</span>'+
        '<b>'+esc(x[2])+'</b><i>'+esc(x[3])+'</i></a></li>';
    }).join("")+'</ul>'+
  '</div></section>';
}
/* 같은 화면 안의 자리로 — 접혀 있으면 펴고 그 자리로 갑니다.
   ⚠️ 주소에 # 을 남기지 않습니다 (popstate 로 화면이 다시 그려지면 편 것이 도로 접힙니다). */
window.aqJump = function(id){
  var sec = document.getElementById(id); if(!sec) return true;
  var road = document.getElementById("aq-road");
  if(id === "aq-steps" && road && road.classList.contains("is-fold-all")){
    var b = document.querySelector('[aria-controls="aq-road"]');
    if(b && typeof foldToggle === "function") foldToggle("aq-road", b, "is-fold-all");
  }
  sec.scrollIntoView({ behavior:"auto", block:"start" });
  return false;
};

/* 양도 — 준비 자료. 넘기는 순서(acq-out)의 **앞 다섯 걸음**이 곧 챙길 자료입니다.
   ⚠️ 글을 새로 쓰지 않았습니다 — 걸음의 이름 · 한 줄 · 이어지는 글(read)을 그대로 씁니다.
   ⚠️ 매물 등록 접수가 닫혀 있으면 "지금은 받지 않는다" 와 함께 **준비를 이어 가는 길**을 냅니다. */
function AcqPrep(ind){
  var S = ((window.AM_PROCESS || {})["acq-out"] || []).slice(0, 5);
  if(!S.length) return "";
  return '<section class="sec sec-gray aq-prep" id="aq-prep"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">준비 자료</p>'+
      '<h2>넘기기 전에 챙겨 둘 다섯 가지</h2>'+
      '<p>인수하시는 분이 제일 먼저 묻는 것들입니다. 미리 한 벌로 묶어 두면 이야기가 빨라집니다.</p>'+
    '</div>'+
    '<ol class="aq-pl">'+S.map(function(st, i){
      var c = (st.read && typeof amContent === "function") ? amContent(st.read) : null;
      return '<li><span class="aq-pn">'+(i+1)+'</span><span class="aq-pt"><b>'+esc(st.name)+'</b>'+
        '<em>'+esc(st.lead || "")+'</em>'+
        (c ? '<a href="/content/'+esc(c.slug)+'">'+icon("book",14)+'<span>'+esc(c.title)+'</span></a>' : '')+
        '</span></li>';
    }).join("")+'</ol>'+
    '<p class="aq-sell" data-cta="on" data-cta-form="sell" hidden>'+icon("info",16)+
      '<span>준비가 됐으면 매물 등록 양식에 적어 보내 주세요. 올리기 전에 한 번 연락드립니다.</span>'+
      '<a class="btn btn-b" href="/sell">내 매물 올리기'+icon("arrow",16)+'</a></p>'+
    '<p class="aq-sell" data-cta="off" data-cta-form="sell">'+icon("info",16)+
      '<span>지금은 매물 등록 접수를 받지 않습니다. 위 자료와 넘기는 순서로 먼저 준비해 두시면, 접수가 열릴 때 바로 내놓으실 수 있습니다.</span>'+
      '<a href="#aq-steps" onclick="return aqJump(\'aq-steps\')">넘기는 순서 보기'+icon("chev",14)+'</a></p>'+
  '</div></section>';
}

/* E. 거래 절차 — ⚠️⚠️ **접어 둡니다.** 열 걸음(받는 쪽) · 일곱
   걸음(넘기는 쪽)이 펼쳐진 채로 있으면 390px 에서 그 구간 하나가
   화면 서넛이고, 그만큼 **위의 고르는 자리와 아래 매물이 멀어집니다.**
   ⚠️ 접힌 것도 DOM 에 그대로 있어서 크롤러 · 링크 검사 · 색인이 한
   글자도 안 바뀝니다 (폐업 로드맵과 같은 방식). */
function AcqProcess(t, ind){
  var key = (t === "out") ? "acq-out" : "acq-in";
  var n   = ((window.AM_PROCESS || {})[key] || []).length;
  return '<section class="sec sec-gray stD" id="aq-steps"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">'+(t === "out" ? "넘기는 순서" : "받는 순서")+'</p>'+
      '<h2>'+esc((ind ? ind.name + " — " : "")+
        (t === "out" ? "넘길 때는 이 순서입니다" : "받을 때는 이 순서입니다"))+'</h2>'+
      '<p>'+esc(n + "걸음입니다. " + (t === "out"
        ? "통째로 넘기면 철거와 원상복구를 안 하셔도 되는 경우가 있습니다. 조건부터 정합니다."
        : "권리금과 시설이 같이 오는지, 임대차가 승계되는지가 금액을 가릅니다."))+' '+
        '<b>여기는 읽는 자리이고 신청은 위에서 합니다.</b></p>'+
    '</div>'+
    FoldAll("aq-road", (t === "out" ? "넘기는 순서 " : "받는 순서 ")+n+"걸음 보기", "접기")+
    '<div class="is-fold-all" id="aq-road">'+
      ProcessBand({ key:key, bare:true, industry: ind ? ind.key : "",
        note: t === "out"
          ? "매물을 올리는 일은 사람이 합니다 — 접수가 열려 있을 때 적어 보내 주시면 확인하고 올립니다."
          : "매물에 적힌 평수 · 보증금 · 월세 · 권리금 · 매출은 올리신 사장님이 적으신 값이고, 저희가 확인하거나 보증하는 값이 아닙니다." })+
    '</div>'+
  '</div></section>';
}

/* F. 지금 올라온 것 — ⚠️ 0건이면 **0 이라고 말합니다** (절대 규칙 1).
   한 건이라도 올라오면 코드를 한 줄도 안 고치고 단추가 섭니다. */
function AcqMarket(t, ind, iq){
  var nStore = (typeof amStores === "function") ? amStores({}).length : 0;
  var nAsset = (typeof amAssets === "function") ? amAssets({}).length : 0;
  /* ⚠️⚠️ **넘기시는 분께는 "올라온 매물" 이 할 일이 아닙니다** —
     내놓으시는 자리(`/sell`)가 할 일입니다 (PART 7-2 양도인 ·
     "매장 기본 정보"). 머리말과 단추만 갈리고 **건수는 둘 다 사실
     그대로**입니다 (절대 규칙 1 — 0건이면 0건이라고 적습니다). */
  var out = (t === "out");
  return '<section class="sec"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">'+(out ? "내놓으시려면" : "지금 올라온 것")+'</p>'+
      /* 2026-11-19 — 매물 등록(sell) 양식이 닫혀 있으면 "올려 드립니다" 를 약속하지 않습니다. */
      '<h2>'+(out
        ? ctaPair("sell", "한 번만 적어 보내시면 저희가 올려 드립니다", "지금은 매물 등록 접수를 받지 않습니다")
        : esc("매장 매물 "+nStore+"건 · 시설 · 장비 "+nAsset+"건"))+'</h2>'+
      '<p>'+(out
        ? ctaPair("sell", "평수 · 보증금 · 월세 · 권리금을 적는 칸이 따로 있습니다. "+
            "올리기 전에 한 번 연락드립니다. 지금 올라온 매물은 "+
            nStore+"건 · 시설 · 장비 "+nAsset+"건입니다.",
            "내놓을 때 적는 칸(평수 · 보증금 · 월세 · 권리금)은 매장 내놓기 화면에서 미리 보실 수 있고, "+
            "넘기기 전에 맞출 것은 아래 순서와 양도 가이드에 있습니다. 지금 올라온 매물은 "+
            nStore+"건 · 시설 · 장비 "+nAsset+"건입니다.")
        : "등록된 차례로 냅니다. 광고로 위에 올린 자리는 없습니다.")+'</p>'+
    '</div>'+
    (out
      ? '<div class="row-cta">'+
          '<a class="btn btn-b" href="/sell">내 매물 올리기'+icon("arrow",16)+'</a>'+
          '<a class="btn btn-o" href="/sell?t=asset">시설 · 장비만 내놓기</a>'+
          /* 2026-11-19 — 매물 등록이 닫히면 위 둘이 가려집니다(ctaTagLinks · sell). 그때 할 수 있는 것. */
          '<a class="btn btn-b" href="/content?j=acquisition" data-cta="off" data-cta-form="sell">양도 가이드 보기'+icon("arrow",16)+'</a>'+
          '<a class="btn btn-o" href="/intake" data-cta="off" data-cta-form="sell">접수 안내 보기</a>'+
        '</div>'
      :
    (nStore || nAsset
      ? '<div class="row-cta"><a class="btn btn-b" href="/stores'+esc(iq)+'">매장 매물 보기'+icon("arrow",16)+'</a>'+
        '<a class="btn btn-o" href="/assets'+esc(iq)+'">시설 · 장비 보기</a></div>'
      /* ⚠️⚠️ 빈 자리의 단추를 **고르는 자리**로 보냅니다. 전에는 여기서
         바로 접수로 가서, 이 화면에 신청 단추가 셋이 되고 그중 둘이
         고르신 것을 안 들고 갔습니다. */
      /* 2026-11-19 — 전체가 0건일 때의 말입니다 (거르개 결과 0건은 /stores 가 따로 말합니다).
         ⚠️ 빈 자리에는 지금 실제로 쓸 수 있는 길 — 인수 가이드 글(reads) · 권리금 · 신규vs인수 계산기. */
      /* 2026-11-20 — 0건은 짧게 한 줄 + 바로 쓸 수 있는 둘(인수 계약 가이드 · 권리금 계산).
         ⚠️ 매물은 서버 조회가 아니라 빌드된 데이터(AM_STORES)라 "조회 실패" 상태가 따로 없습니다. */
      : '<p class="aq-zero">'+icon("info",16)+'<span>현재 등록된 매물이 없습니다.</span></p>'+
        '<div class="row-cta"><a class="btn btn-b" href="/content?j=startup&cat=store">인수 계약 가이드'+icon("arrow",16)+'</a>'+
        /* 2026-11-25 — 넘기시려는 분의 길도 같은 자리에 (양도 준비 · 같은 화면 t=out) */
        '<a class="btn btn-o" href="/transfer?t=out">양도 준비 보기</a></div>'))+
  '</div></section>';
}

/* ── 2026-11-23 사진형 시안 (양도양수) — 본문 조각 ──────────────────────────────────
   ⚠️ 매물 사진 · 지역 · 가격 · 매출을 시안에서 옮기지 않았습니다 — 매물은 AcqMarket 이 실제 건수로 냅니다.
   ⚠️ 권리금 계산은 참고값입니다. 공인중개업무로 읽히는 말("중개 · 보장")을 쓰지 않습니다. */
function AcqKpSvc(ind, iq){
  var nStore = (typeof amStores === "function") ? amStores({}).length : 0;
  return KpServices({ id:"aq-svc", tone:"sec-white", kicker:"양도양수 핵심 서비스",
    title:"매장을 넘기고 받을 때 필요한 것", lead:"넘기시는 분과 받으시는 분이 같은 곳에서 시작합니다.",
    items:[{ n:"매물 찾기", d:nStore ? "지금 올라온 매장 "+nStore+"건" : "현재 등록된 매물이 없습니다", href:"/stores"+(iq || ""), ph:"kp-tr-svc-search", ia:"store" },
           { n:"내 매장 넘기기", d:"내놓을 때 적는 칸 · 넘기는 순서", href:"/sell", ph:"kp-tr-svc-sell", ia:"handover" },
           { n:"권리금 계산", d:"몇 달이면 돌아오는지 참고값으로 따져 봅니다", href:"/tools/premium", ph:"kp-tr-svc-premium", ia:"won", ic:"gauge" },
           { n:"계약 가이드", d:"상가 계약 · 권리금, 계약 전에 볼 것", href:"/content?j=startup&cat=store", ph:"kp-tr-svc-contract", ia:"contract" }] });
}
function AcqKpRoad(t){
  var out = (t === "out");
  var steps = out
    ? [{ n:"조건 정하기", d:"권리금 · 시설 · 넘길 시점을 정합니다", ph:"kp-tr-pro-nego", ia:"won", ic:"gauge" },
       { n:"자료 준비", d:"임대차 · 매출 자료 · 시설 목록을 챙깁니다", ph:"kp-st-svc-permit", ia:"doc", ic:"doc" },
       { n:"다음 사장님 찾기", d:"매물로 내놓고 조건을 맞춰 봅니다", ph:"kp-tr-pro-search", ia:"handover" },
       { n:"계약 · 인계", d:"계약 · 명의 정리를 마치고 열쇠와 인계 서류를 넘깁니다", ph:"kp-tr-pro-ready", ia:"contract" }]
    : [{ n:"매장 탐색", d:"업종 · 지역 · 조건으로 매물을 봅니다", ph:"kp-tr-pro-search", ia:"store" },
       { n:"현장 확인", d:"시설 상태 · 매출 자료 · 임대 조건을 확인합니다", ph:"kp-tr-pro-visit", ia:"mappin" },
       { n:"조건 협의", d:"권리금 · 시설 · 인수 시점을 맞춥니다", ph:"kp-tr-pro-nego", ia:"won", ic:"gauge" },
       { n:"인수 준비", d:"계약 · 승계 · 영업 신고를 준비합니다", ph:"kp-tr-pro-ready", ia:"contract" }];
  return KpProcess({ id:"aq-road-sec", tone:"sec-ivory", kicker:out ? "양도 진행 절차" : "인수 진행 절차",
    title:out ? "매장 양도는 이렇게 진행됩니다" : "매장 인수는 이렇게 진행됩니다",
    lead:"권리금과 시설이 같이 오는지, 임대차가 승계되는지가 금액을 가릅니다.",
    moreHtml:'<a class="btn btn-o" href="#aq-steps" onclick="return aqJump(\'aq-steps\')">상세 진행 과정 보기'+icon("chev",15)+'</a>',
    steps:steps });
}
function AcqKpCalc(t){
  return KpBanner({ id:"aq-calc", kicker:"권리금 계산기", photo:"home-transfer",
    title:"권리금, 몇 달이면 돌아올까요?",
    lead:"권리금과 월 순이익을 적으면 회수 기간을 그 자리에서 계산합니다. 적으신 값은 저장하지 않습니다.",
    btns:[{ href:"/tools/premium", t:"권리금 계산하기", ic:"calc" }, { href:"/tools/vs", t:"새로 차리기 vs 인수" }],
    note:"계산 결과는 참고값입니다 — 실제 권리금은 당사자 협의와 계약 조건으로 정해집니다.",
    card:{ title:"이런 것을 따져 봅니다", list:["권리금 회수 기간", "새로 차리기와 인수 비용 비교", "임대료가 매출에서 차지하는 몫", "시설 인수비 · 보증금"] } });
}
function AcqKpPros(ind){
  var q = ind ? "i=" + encodeURIComponent(ind.key) : "";
  var L = [
    kxSvc("law", "lease", "임대차 · 계약 법률", "임대차 승계 · 양도 계약서 검토", "law", "kp-tr-svc-contract"),
    kxSvc("admin", "tax-agent", "양도 세무", "권리금 · 시설 대금의 세금 정리", "tax", "kp-cl-svc-tax"),
    kxSvc("labor", "consult", "직원 · 노무 승계", "넘기거나 받을 때 직원 문제 상담", "staff", "kp-op-svc-staff"),
    kxSvc("contract", "", "계약 · 명의 정리", "인터넷 · POS · 렌탈 명의 이전 · 해지", "contract", "kp-tr-pro-nego")
  ].filter(Boolean);
  if(q) L.forEach(function(x){ x.href += (x.href.indexOf("?") >= 0 ? "&" : "?") + q; });
  return KpCards({ id:"aq-pro", tone:"sec-white", kicker:"전문가 연결",
    title:"계약 · 세무 · 법률, 혼자 하지 마세요",
    lead:"권리금 · 임대차 승계 · 세금은 거래가 끝난 뒤에 문제가 됩니다.", items:L.map(function(x){ x.go = "업체 · 정보 보기"; return x; }),
    note:"전문가는 거래 당사자가 아닙니다. 저희도 거래의 당사자가 아니라 연결해 드리는 자리입니다." });
}

/* ── 2026-11-23 시안 03_transfer — 본문 (KxServices · KxCta) ───────────────────────
   ⚠️⚠️ 매물은 위 AcqMarket 이 **실제 데이터**(AM_STORES · AM_ASSETS)로 셉니다 — 시안의 매물 사진 · 지역 ·
   가격 · 매출을 옮기지 않았습니다. 여기는 '계약 · 세무 · 법률 전문가 연결' 과 마지막 CTA 둘입니다. */
function AcqKxPros(ind){
  var q = ind ? "i=" + encodeURIComponent(ind.key) : "";
  var L = [
    kxSvc("law", "lease", "임대차 · 계약 법률", "임대차 승계 · 양도 계약서 검토", "law", "kp-tr-svc-contract"),
    kxSvc("admin", "tax-agent", "양도 세무", "권리금 · 시설 대금의 세금 정리", "tax", "kp-cl-svc-tax"),
    kxSvc("labor", "consult", "직원 · 노무 승계", "넘기거나 받을 때 직원 문제 상담", "staff", "kp-op-svc-staff"),
    kxSvc("contract", "", "계약 · 명의 정리", "인터넷 · POS · 렌탈 명의 이전 · 해지", "contract", "kp-tr-pro-nego")
  ].filter(Boolean);
  if(q) L.forEach(function(x){ x.href += (x.href.indexOf("?") >= 0 ? "&" : "?") + q; });
  return KxServices({ id:"aq-pro", tone:"sec-white", kicker:"전문가 연결",
    title:"계약 · 세무 · 법률, 혼자 하지 마세요",
    lead:"권리금 · 임대차 승계 · 세금은 거래가 끝난 뒤에 문제가 됩니다. 그 일을 하는 전문가를 찾아 드립니다.",
    items:L,
    note:"전문가는 거래 당사자가 아닙니다. 저희도 거래의 당사자가 아니라 연결해 드리는 자리입니다." });
}
function AcqKxCta(t){
  return KxCta({ tone:"sec-ivory", photo:"home-transfer", kicker:t === "out" ? "매장 양도" : "매장 인수",
    title:t === "out" ? "내 매장, 다음 사장님께 넘기세요" : "좋은 매장, 조건부터 확인하세요",
    lead:t === "out"
      ? "평수 · 보증금 · 월세 · 권리금을 적어 주시면 확인한 뒤 매물로 올려 드립니다."
      : "권리금 · 임대 조건 · 시설 상태를 따져 보고, 계약 전 필요한 전문가를 연결해 드립니다.",
    quote:quoteTo({ side:"transfer", cat:"transfer" }), goName:"양도양수 상담 신청하기",
    second:t === "out" ? { href:"/sell", t:"매물 등록하기" } : { href:"/stores", t:"매물 보러 가기" } });
}

function PageAcquisition(){
  var t    = (nowQS("t") === "out") ? "out" : "in";
  var ind  = (typeof amIndustry === "function") ? amIndustry(nowQS("i")) : null;
  var iq   = ind ? ("?i=" + encodeURIComponent(ind.key)) : "";

  /* §3 공통 여덟 — ① 소개 ② 서비스 선택 ③ 선택 확인 ④ 통합 견적
     신청(③ 안) ⑤ 체크리스트(= 거래 절차) ⑥ 가이드 ⑦ 계산도구
     ⑧ 다른 전문관. 여기에 이 전문관만의 **탭 · 메뉴 · 매물 탐색**이
     더 붙습니다 (§3 이 허용한 자리).
     ⚠️⚠️ **`side` 는 `transfer` 입니다.** DB 가 처음부터 받는 값인데
     (0001 — start | ops | transfer | close) 신청 화면에 그 선택지가
     없어서, 양도양수로 들어온 분이 **"창업"** 으로 접수됐습니다 —
     `ops` 하나를 고치고도 같은 자리에 그대로 남아 있었습니다. */
  /* ⚠️⚠️ **차례가 경로를 따릅니다** (PART 7-3). 받으시는 분은
     **매장을 먼저 보시고** 고르시고(PART 7-2 양수인 — "매장 탐색" 이
     첫 항목), 넘기시는 분은 **넘길 때 필요한 것을 먼저 고르시고**
     내놓으십니다. 지우거나 더한 구간은 없습니다 — 차례만 바뀝니다. */
  /* 2026-11-24 하단 간소화 — '여러 서비스 함께 고르기' 한 구역 · 기본 접힘 (옛 PickGroupBand + PickBasket) */
  var sel = HallPickFold({ side:"transfer", path:(nowQS("p") === "pick" ? "pick" : ""),
    body:PickGroupBody("transfer", "transfer", { noAside:true }), packKeys:[] });
  var mkt = AcqMarket(t, ind, iq);
  /* 2026-11-20 — 머리 바로 아래가 **고른 경로의 정보**입니다 (AcqWhich).
     인수: 경로 → 매물 찾기(AcqSearch) → 매물 → 고르기 · 양도: 경로 → 준비 자료 → 고르기 → 매물 등록 */
  /* 2026-11-23 사진형 시안 — 큰 대표 사진 → 사진 핵심 서비스 4 → 사진 진행 절차 4 → 사진 배너(권리금 · 참고값)
     → 경로 탭 · 매물(실제 건수) · 고르기 → 거래 절차(접힘) → 전문가 연결 → 왜 · 하단 안내.
     계산도구 구간(HallCalcBand) · 이용 순서(HallSteps)는 위 배너 · 사진 절차와 같은 말이라 내렸습니다(함수는 그대로).
     옛 AcqKxPros · AcqKxCta 도 지우지 않았습니다. */
  /* 2026-11-26 모바일 사용성 개편 — 머리 바로 아래가 두 갈래(AcqSit). 아래 경로 구간은 탭 없이 메뉴만 냅니다. */
  /* 2026-11-26 모바일 시안 §4 — '매장 찾기 / 내 매장 넘기기' 를 고르면 그 경로가 결과에 바로 섭니다.
     결과에 이미 있는 권리금 계산 띠 · 경로 메뉴(aq-path) · (넘기기면) 매물 건수 띠는 고른 뒤 뺍니다 — 같은 링크가 여섯 번 나왔습니다.
     안 고르면 그대로입니다. */
  /* 2026-12-02 대표 시안 — '매장 찾기 · 내 매장 내놓기' 는 머리(AcqTop)에 **한 번씩**입니다.
     바로 아래 '어느 쪽이세요?'(AcqSit)가 같은 두 갈래를 또 물어서 뺐습니다 (함수는 그대로 · 되살리기는 이 줄).
     그래서 ?t= 로 와도 고른 결과 칸이 없으니 아래 경로 구간을 빼지 않습니다 (aqPicked = false). */
  return PgHero({h1raw:"매장 양도양수",cls:"pgh-form",tight:true})+
    '<section class="closure-actions"><div class="w">'+
      '<h2>어떤 일이 필요하세요?</h2>'+
      '<nav aria-label="매장과 집기 거래">'+
        '<a href="/stores'+esc(iq)+'"><span>인수할 매장 찾기</span>'+icon("chev",18)+'</a>'+
        '<a href="/sell" data-cta="on" data-cta-form="sell" hidden><span>내 매장 양도하기</span>'+icon("chev",18)+'</a>'+
        '<a href="/sell?t=asset" data-cta="on" data-cta-form="sell" hidden><span>집기만 내놓기</span>'+icon("chev",18)+'</a>'+
        '<a href="/intake?f=sell" data-cta="off" data-cta-form="sell"><span>매장·집기 등록 안내</span>'+icon("chev",18)+'</a>'+
      '</nav>'+
      '<p><a href="/tools/premium'+esc(iq)+'">권리금 계산</a> · <a href="#transfer-help" onclick="this.closest(\'section\').nextElementSibling.querySelector(\'#transfer-help details\').open=true">양도양수 상담</a></p>'+
    '</div></section>'+
    '<div class="w simple-start-more">'+
      StartDetailFold("조건으로 매물 찾기", AcqSearch(ind)+mkt, false)+
      StartDetailFold("거래 순서 · 준비 사항", AcqWhich(t,ind,iq,true)+
        (t === "out" ? AcqPrep(ind) : "")+AcqProcess(t,ind), !!nowQS("t"))+
      '<div id="transfer-help">'+StartDetailFold("양도양수 상담", CategoryServices("transfer", [
        ["transfer/store-transfer","매장 양도·인수 상담"],["transfer/premium","권리금 상담"],
        ["law/lease","임대차 계약 검토"],["asset/furniture","시설 · 집기 인계"]
      ], ind && ind.key), false)+'</div>'+
      StartDetailFold("다른 서비스 고르기", sel, nowQS("p") === "pick")+
      StartDetailFold("가이드 · 권리금 계산", AcqKpCalc(t)+AcqKpPros(ind)+
        ReadBand({cat:"transfer",side:"both",limit:3,title:"양도양수 가이드"}), false)+
    '</div>'+PickBar("transfer");
}


/* ════════════════════════════════════════════════════════════════════
   2026-11-26 모바일 사용성 개편 — 운영 · 양도양수의 첫 구간 (SitFlow)
   ════════════════════════════════════════════════════════════════════ */
function jSitIds(L){ return (L || []).filter(function(x){ return typeof amPickOne === "function" && amPickOne(x); }); }
function jSitSteps(L){ return L; }

/* 운영 — 고민 넷. 고민마다 **계산 · 점검 · 업체 중 하나**를 앞세웁니다 (main).
   ⚠️ 점검표 항목으로 가는 단추는 같은 화면 아래 점검표(opsCheckJump)입니다. 고르신 고민은 주소 ?need= */
function OpsSit(ind){
  var need = nowQS("need");
  var iq = ind ? "?i=" + encodeURIComponent(ind.key) : "";
  return SitFlow({ id:"sit", key:"need", base:"/operation", keep:{ i:ind ? ind.key : "" }, side:"ops",
    tone:"sec-white", kicker:"매장 운영 도움받기", title:"지금 어떤 고민이 있으세요?",
    lead:"고민을 고르시면 먼저 해 볼 것 하나와 맡길 서비스가 바로 아래에 나옵니다.",
    sel:["cost","mkt","fix","hr"].indexOf(need) >= 0 ? need : "",
    opts:[{ k:"cost", b:"비용", d:"고정비 · 원가를 줄이고 싶어요", ph:"kp-tr-svc-premium", ia:"money" },
          { k:"mkt", b:"홍보 · 매출", d:"손님 · 매출을 늘리고 싶어요", ph:"service-menu-shoot", ia:"marketing" },
          { k:"fix", b:"시설", d:"장비 · 설비를 고치고 싶어요", ph:"kp-op-svc-repair", ia:"repair" },
          { k:"hr", b:"인력 · 세무 · 노무", d:"직원 · 세금 · 계약이 걱정돼요", ph:"service-labor", ia:"staff" }],
    res:function(k){
      if(k === "cost") return { title:"비용 — 먼저 계산해 보세요",
        lead:"매달 나가는 돈(고정비)을 먼저 적어 보면 줄일 곳이 보입니다.",
        todo:[["고정비 적기","임대료 · 인건비 · 관리비 · 통신비"],["원가율 확인","메뉴 · 상품별로 남는 몫"],["줄일 곳 맡기기","재료 · 소모품 · POS · 통신 요금"]],
        main:{ href:"/tools/fixed" + iq, t:"월 고정비 계산하기", ic:"calc" },
        more:[{ href:"/tools/margin" + iq, t:"원가율 · 마진 계산" }, { href:"/providers/supply" + iq, t:"재료 · 소모품 업체" }],
        pick:{ side:"ops", ids:jSitIds(["supply/consumable","it/pos","it/internet","admin/tax-agent"]) } };
      if(k === "mkt") return { title:"홍보 · 매출 — 맡길 업체부터",
        lead:"온라인 홍보와 리뷰 관리는 업체마다 하는 범위가 다릅니다. 무엇을 맡길지 고르고 비교하세요.",
        todo:[["목표 정하기","한 달에 얼마를 더 팔아야 하는지"],["홍보 범위 고르기","플레이스 · SNS · 리뷰 · 촬영"],["여러 곳 비교","같은 조건으로 제안을 받아 봅니다"]],
        main:{ href:"/providers/marketing" + iq, t:"홍보 · 마케팅 업체 보기", ic:"search" },
        more:[{ href:"/tools/target" + iq, t:"목표 매출 계산" }],
        pick:{ side:"ops", ids:jSitIds(["marketing/open-mkt","marketing/review","marketing/sns","marketing/photo","marketing/blog"]) } };
      if(k === "fix") return { title:"시설 — 고칠 업체부터",
        lead:"멈춘 장비는 기다릴수록 손해입니다. 고장 난 것을 고르고 수리 업체를 찾으세요.",
        todo:[["무엇이 멈췄는지","냉장 · 냉난방 · 전기 · 배관"],["사진 남기기","고장 상태와 모델명"],["누가 내는지 확인","임대인 · 임차인 부담을 계약서로"]],
        main:{ href:"/providers/repair" + iq, t:"설비 수리 업체 보기", ic:"repair" },
        more:[{ href:"/providers/repair?s=check-up", t:"정기 점검 업체" }, { href:"/providers/clean" + iq, t:"청소 · 방역" }],
        pick:{ side:"ops", ids:jSitIds(["repair/fridge-fix","repair/aircon-fix","repair/elec-fix","repair/legal-check","clean/pest"]) } };
      return { title:"인력 · 세무 · 노무 — 먼저 점검하세요",
        lead:"근로계약 · 4대보험 · 신고 기한은 놓치면 바로 돈이 됩니다. 점검표로 빠진 것부터 확인하세요.",
        todo:[["근로계약 점검","계약서 · 근무시간 · 휴게"],["인건비 따져 보기","매출 대비 인건비 비율"],["맡길 곳 고르기","세무 대리 · 노무 대리 · 채용"]],
        main:{ href:"#ock-row-labor", t:"근로계약 점검표 보기", ic:"check", js:"return opsCheckJump('labor')" },
        more:[{ href:"/tools/labor" + iq, t:"인건비율 계산" }, { href:"/providers/admin?s=labor-agent", t:"노무 대리 업체" }],
        pick:{ side:"ops", ids:jSitIds(["staff/fulltime","staff/parttime","admin/tax-agent","admin/labor-agent"]) } };
    } });
}

/* 양도양수 — 매장 찾기 / 내 매장 넘기기 (주소 ?t= — 아래 경로 구간이 같은 값을 씁니다).
   매장 찾기는 업종 · 지역 거르개와 **센 결과 수**까지 이 자리에서, 넘기기는 등록과 준비 목록으로 */
window.aqSitGo = function(){
  var i = $("aqs-i") ? $("aqs-i").value : "", r = $("aqs-r") ? $("aqs-r").value : "";
  var q = ["t=in"]; if(i) q.push("i=" + encodeURIComponent(i)); if(r) q.push("r=" + encodeURIComponent(r));
  go("/transfer?" + q.join("&"), { keepScroll:true, focus:"sit-res" });
};
function AcqSit(ind){
  var t = nowQS("t"), reg = nowQS("r");
  var regOk = !!(reg && typeof amRegionName === "function" && amRegionName(reg));
  return SitFlow({ id:"sit", key:"t", base:"/transfer", keep:{ i:ind ? ind.key : "", r:regOk ? reg : "" }, side:"transfer",
    tone:"sec-white", kicker:"매장 양도양수", title:"어느 쪽이세요?",
    lead:"매장을 찾는 분과 넘기려는 분의 길이 다릅니다. 고르시면 바로 아래에서 이어집니다.",
    sel:(t === "in" || t === "out") ? t : "",
    opts:[{ k:"in", b:"매장 찾기", d:"영업 중인 매장을 인수", ph:"kp-tr-svc-search", ia:"store" },
          { k:"out", b:"내 매장 넘기기", d:"하던 가게를 다음 사장님께", ph:"kp-tr-svc-sell", ia:"handover" }],
    res:function(k){
      if(k === "in"){
        var all = typeof amStores === "function" ? amStores({}) : [];
        var hit = typeof amStores === "function" ? amStores({ industry:ind ? ind.key : null, region:regOk ? reg : null }) : [];
        var fail = !window.AM_STORES;
        var q = []; if(ind) q.push("i=" + encodeURIComponent(ind.key)); if(regOk) q.push("r=" + encodeURIComponent(reg));
        var to = "/stores" + (q.length ? "?" + q.join("&") : "");
        var conds = [ind ? [ind.name, sitQs({ base:"/transfer", key:"t", keep:{ r:regOk ? reg : "" } }, "in")] : null,
                     regOk ? [amRegionName(reg), sitQs({ base:"/transfer", key:"t", keep:{ i:ind ? ind.key : "" } }, "in")] : null];
        return { title:"매장 찾기 — 조건을 고르고 결과를 보세요",
          lead:"매물에 적힌 값은 올리신 사장님이 적으신 값입니다. 계약 전에 꼭 확인하세요.",
          first:'<div class="sitf-fil">'+
              '<div class="pvs-geo"><label class="sr-only" for="aqs-i">업종</label>'+IndustrySelect("aqs-i", ind ? ind.key : "", "aqSitGo()", "업종 전체")+
              '<label class="sr-only" for="aqs-r">지역</label>'+RegionSelect("aqs-r", regOk ? reg : "", "aqSitGo()")+'</div>'+
              ListHead({ id:"aqs-h", total:fail ? null : all.length, n:hit.length, unit:"건", fail:fail, conds:conds, reset:"/transfer?t=in" })+
              (ListState({ fail:fail, total:all.length, n:hit.length, what:"매장", reset:"/transfer?t=in",
                 zeroAll:'<div class="lst lst-all">'+icon("info",18)+'<p><b>지금 올라온 매장 매물이 없습니다.</b> 올라오면 이 자리에 바로 나옵니다. 그동안 인수 비용과 계약 전에 볼 것을 먼저 확인하세요.</p>'+
                   '<a class="btn btn-o" href="/tools/premium">권리금 계산</a>'+
                   /* 2026-11-26 시안 §4 — 전체 0건이면 권리금 계산 · 인수 체크리스트 (같은 화면의 받는 순서 #aq-steps 로) */
                   '<a class="btn btn-o" href="/content?j=startup&amp;cat=store" onclick="return hhJump(\'aq-steps\')">인수 체크리스트</a></div>' }) ||
               '<div class="sitf-next"><a class="btn btn-b btn-lg sitf-main" href="'+esc(to)+'">'+icon("search",18)+' 조건에 맞는 매장 '+hit.length+'건 보기'+icon("arrow",18)+'</a></div>')+
            '</div>',
          todo:[],
          /* 전체 0건 안내에 권리금 계산이 이미 있으면 여기서 다시 내지 않습니다 */
          more:(!fail && !all.length ? [] : [{ href:"/tools/premium", t:"권리금 따져 보기", ic:"calc" }]).concat([{ href:"/tools/vs", t:"신규 vs 인수 비교" }]),
          pick:{ side:"transfer", title:"인수할 때 맡길 서비스", ids:jSitIds(["law/lease","transfer/premium","repair/check-up","it/pos"]) } };
      }
      var P = (window.AM_PROCESS && AM_PROCESS["acq-out"]) || [];
      return { title:"내 매장 넘기기 — 등록하고 준비하세요",
        lead:"매장을 내놓으시면 올리기 전에 한 번 연락드립니다. 연락처 · 상호 · 번지는 매물에 나가지 않습니다.",
        main:{ href:"/sell", t:"매장 내놓기 등록", ic:"handover", gate:"sell" }, mainFirst:true,
        todo:P.slice(0, 4).map(function(s){ return [s.name, s.lead || ""]; }),
        more:[{ href:"/sell?t=asset", t:"시설 · 장비만 내놓기" }, { href:"/tools/premium", t:"권리금 따져 보기", ic:"calc" }],
        pick:{ side:"transfer", title:"넘길 때 맡길 서비스", ids:jSitIds(["transfer/store-transfer","transfer/premium","law/lease","tax/close-report"]) } };
    } });
}
