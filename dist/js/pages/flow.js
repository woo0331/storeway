

var START_CALC      = ["cost", "vs", "premium", "rent"];
var START_CALC_TONE = { cost:"sv1", vs:"sv2", premium:"t13", rent:"sv3" };

function PageStartup(){
  var ind = nowQS("i");
  var top = amPickTop("startup", ind), rest = amPickRest("startup", ind);

  var stPicked = ["new","take"].indexOf(nowQS("how")) >= 0;
  return StartKpInd() +
    '<div class="w simple-start-more">'+
      StartDetailFold("내 상황에 맞게 준비하기", StartSit(ind), stPicked)+
      StartDetailFold("서비스와 진행 순서", StartKpSvc(ind)+StartKpRoad(ind)+(stPicked ? "" : StartKpCalc(ind)), false)+
      StartDetailFold("여러 서비스 함께 고르기",
        HallPickFold({ side:"start", path:(nowQS("p") === "pick" ? "pick" : ""),
          body:StartPickBody(top, rest, ind), packKeys:["open", "build"] }),
        nowQS("p") === "pick")+
      StartDetailFold("가이드와 자주 묻는 질문", StartGuideBand(ind), false)+
    '</div>'+
    KpCta({ title:"창업 상담이 필요하세요?",
      lead:"업종과 필요한 서비스를 알려 주세요.",
      second:{ href:"/faq", t:"자주 묻는 질문" }, quote:quoteTo({ side:"start", industry:ind || "" }), goName:"무료 상담 신청하기" })+
    PickBar();
}

var KP_WHY = [
  { ic:"grid",   b:"필요한 서비스를 한곳에서", d:"분야별 서비스와 준비 정보를 한 화면에서 고릅니다" },
  { ic:"doc",    b:"한 번 적어 여러 서비스", d:"고르신 서비스를 한 번의 신청으로 함께 보냅니다" },
  { ic:"shield", b:"연락처는 정해진 뒤에", d:"업체가 정해지면 상호를 알려 드리고 그때 동의를 받습니다" }
];
function StartKpSvc(ind){
  var q = ind ? "&i=" + encodeURIComponent(ind) : "";
  var L = [
    kxSvc("area", "", "상권 · 입지 분석", "상권 · 유동인구 · 임대 조건 확인", "mappin", "kp-st-svc-area"),
    kxSvc("interior", "", "인테리어 · 설계", "매장 설계 · 시공 · 간판", "interior", "svc-interior"),
    kxSvc("equip", "", "주방 · 설비", "장비 · 집기 · 전기 · 급배수", "equip", "svc-equip"),
    kxSvc("admin", "", "인허가 · 행정", "영업 신고 · 사업자 등록 · 세무", "permit", "kp-st-svc-permit")
  ].filter(Boolean);
  if(q) L.forEach(function(x){ x.href += (x.href.indexOf("?") >= 0 ? "&" : "?") + q.slice(1); });
  return KpServices({ id:"st-svc", tone:"sec-white", kicker:"창업 핵심 서비스",
    title:"창업에 꼭 필요한 서비스", lead:"자리 찾기부터 공사 · 설비 · 인허가까지, 분야별로 살펴보세요.", items:L });
}
function StartKpRoad(ind){
  var n = amProcess("startup").length;
  return KpProcess({ id:"st-road-sec", cls:"stD", tone:"sec-ivory", kicker:"창업 진행 절차",
    title:"창업은 이렇게 진행됩니다",
    lead:"걸음마다 걸리는 기간과 비용은 업종 · 지역 · 규모에 따라 다릅니다.",
    moreHtml:FoldAll("st-road", "상세 진행 과정 보기 ("+n+"걸음)", "접기"),
    steps:[{ n:"조건 확인", d:"업종 · 지역 · 예산을 정리하고 자리를 고릅니다", ph:"kp-st-pro-check", ia:"mappin" },
           { n:"설계 · 견적", d:"인테리어 · 설비 계획을 세우고 견적을 받아 봅니다", ph:"kp-st-pro-design", ia:"calc" },
           { n:"시공 · 설비", d:"공사 · 장비 설치 · 인허가를 진행합니다", ph:"hero-start", ia:"interior" },
           { n:"오픈 준비", d:"POS · 재료 · 홍보 · 직원을 맞추고 문을 엽니다", ph:"home-startup", ia:"store" }],
    after:'<div class="is-fold-all kp-fold" id="st-road">'+ProcessBand({ key:"startup", bare:true, industry:ind || "" })+'</div>' });
}
function StartKpCalc(ind){
  var q = ind ? "?i=" + encodeURIComponent(ind) : "";
  return KpBanner({ id:"st-calc", kicker:"창업 비용 계산기", photo:"insu-hero",
    title:"창업 비용, 미리 따져 보세요",
    lead:"빠뜨리기 쉬운 비용 항목을 늘어놓고, 받으신 견적을 적으면 합계를 보여 드립니다. 적으신 값은 저장하지 않습니다.",
    btns:[{ href:"/tools/cost" + q, t:"창업 비용 계산하기", ic:"calc" }, { href:"/tools/vs", t:"신규 vs 인수 비교" }],
    note:"계산 결과는 참고값입니다 — 실제 비용은 업체 견적과 계약 조건에 따라 다릅니다.",
    card:{ title:"이런 항목을 함께 봅니다", list:["보증금 · 권리금 · 중개수수료", "인테리어 · 시공 · 간판", "전기 증설 · 급배수 · 소방", "장비 · 집기 · 운영 예비비"] } });
}
function StartKpInd(){
  var L = (window.AM_INDUSTRIES || []);
  return '<section class="startup-picker iind" id="st-ig" tabindex="-1" aria-labelledby="startup-picker-title"><div class="w">'+
    '<div class="startup-picker-head"><div><h1 id="startup-picker-title">어떤 업종을 준비하고 계신가요?</h1>'+
    '<p>업종을 선택하고 필요한 집기를 맞춤 구성해 보세요.</p></div>'+
    '<a class="btn btn-o" href="/tools/cost">창업비 계산 '+icon("arrow",16)+'</a></div>'+
    '<ul class="startup-picker-grid">'+L.map(function(i){
      return '<li><a class="startup-picker-card" href="/startup/'+encodeURIComponent(i.key)+'">'+
        '<span class="startup-picker-photo" aria-hidden="true">'+picBox(picKey("ind",i.key),i.icon||"store","(max-width:640px) 46vw, (max-width:1100px) 30vw, 280px")+'</span>'+
        '<span class="startup-picker-copy"><b>'+esc(i.name)+'</b><small>'+esc(i.lead||"내 사업에 맞는 집기 준비")+'</small><span class="startup-picker-action">패키지 구성하기 '+icon("arrow",15)+'</span></span></a></li>';
    }).join("")+'</ul></div></section>';
}

function StartRoad(ind){
  var n = amProcess("startup").length;
  return KxProcess({ tone:"sec-ivory", cls:"stD", id:"st-road-sec", photo:"home-startup", kicker:"창업 준비 순서",
    title:"상담부터 오픈까지, 이렇게 진행됩니다",
    steps:[["상담", "업종 · 지역 · 예산을 알려 주시면 필요한 일을 함께 정리합니다"],
           ["입지 선정", "상권 · 임대 조건을 확인하고 자리를 고릅니다"],
           ["자금 · 설계", "예산을 나누고 인테리어 · 설비 계획을 세웁니다"],
           ["시공 · 준비", "공사 · 장비 · 인허가 · 직원 준비를 진행합니다"],
           ["오픈", "POS · 식자재 · 홍보를 맞추고 문을 엽니다"]],
    foot:"걸음마다 걸리는 기간과 비용은 업종 · 지역 · 규모에 따라 다릅니다.",

    more:'<div class="kx-more">'+FoldAll("st-road", "자세한 체크리스트 "+n+"걸음 보기", "접기")+
      '<div class="is-fold-all" id="st-road">'+ProcessBand({ key:"startup", bare:true, industry:ind || "" })+'</div></div>' });
}

function StartIntro(ind){
  var indOk = !!(ind && typeof amIndustry === "function" && amIndustry(ind));
  var indN  = indOk ? amIndustryName(ind) : "";

  return HallHero({

    sit:true, side:"start", photo:"insu-startup",

    kicker:"창업 준비 서비스",
    h1raw:"성공하는 창업,<br><em>"+esc(ftWith(amBrand(), "와과"))+" 함께</em><br>시작하세요.",

    leadHtml:'<span data-cta="off">상권 분석부터 인테리어, 설비, 인허가까지 창업에 필요한 서비스와 준비 정보를 확인하세요.</span>'+
             '<span data-cta="on" hidden>상권 분석부터 인테리어, 설비, 인허가까지 창업에 필요한 서비스를 고르고 하나씩 신청하세요.</span>',
    quote: quoteTo({ side:"start", industry:ind || "" }),
    goName:"무료 상담 신청하기",

    second:'<a class="btn btn-lg hh-o" href="/tools/cost'+(indOk ? "?i=" + encodeURIComponent(ind) : "")+'">'+icon("calc",18)+' 창업 비용 계산하기</a>'+

      '<a class="btn btn-lg hh-o hh-mo" href="'+(indOk ? "/startup/" + encodeURIComponent(ind) : "#st-ig")+'">'+
        icon("seed",18)+' '+esc(indN ? indN + " 준비 보기" : "내 업종 준비 보기")+'</a>',

    cardTitle:"무엇부터 해 볼까요?", qfirst:true,
    quick:[{ ic:"calc", b:"창업비 계산하기", d:"빠뜨리기 쉬운 비용 항목을 늘어놓고 받은 견적을 더해 봅니다",
             go:(indN ? indN + " 예산 따져 보기" : "예산 미리 따져 보기"),
             href:"/tools/cost" + (indOk ? "?i=" + encodeURIComponent(ind) : "") },
           { ic:"seed", b:"업종별 준비 보기", d:"업종마다 준비 순서 · 필요한 장비가 다릅니다",
             go:(indN ? indN + " 준비 순서 보기" : "업종 고르고 순서 보기"),
             href:(indOk ? "/startup/" + encodeURIComponent(ind) : "#st-ig") }]
  });
}

function StartSignature(ind){
  var L = (window.AM_INDUSTRIES || []).filter(function(x){ return x.key !== "etc"; }).slice(0, 6);
  return '<section class="sec sec-white hsg"><div class="w hsg-in">'+
    '<form class="hsg-calc" onsubmit="return stCalcGo(event)">'+
      '<h2>창업 비용 계산기</h2>'+

      '<p>빠뜨리기 쉬운 창업 비용 항목을 늘어놓고, 받으신 견적을 적으면 합계를 보여 드립니다. 항목은 업종과 관계없이 같고, 고르신 업종은 결과 아래 준비 순서 · 업체 · 가이드를 그 업종으로 이어 드립니다. 적으신 값은 저장하지 않습니다.</p>'+
      '<div class="f-r"><label for="st-calc-i">업종 <small>(모든 업종 선택 가능 · 서비스 추천 순서와 함께 쓰입니다)</small></label>'+IndustrySelect("st-calc-i", ind || "", "stIndSync(this.value)", "업종을 고르지 않음")+'</div>'+
      '<button class="btn btn-b btn-lg" type="submit">'+icon("calc",18)+' 창업비 정리표 열기</button>'+
      '<p class="hsg-tl"><span>다른 계산도구</span>'+
        '<a href="/tools/vs">새로 차리기 vs 인수</a><a href="/tools/premium">권리금 회수</a><a href="/tools/rent">임대료 비율</a></p>'+
    '</form>'+
    '<div class="hsg-ind" id="st-ig">'+

      '<div class="hsg-hd"><h2>업종별 창업 준비 과정</h2></div>'+
      '<ul class="hsg-ig">'+L.map(function(x){
        return '<li><a href="/startup/'+esc(x.key)+'"><span class="hsg-ii" aria-hidden="true">'+icon(x.icon || "store", 28)+'</span>'+
          '<b>'+esc(x.name)+'</b>'+icon("chev",16)+'</a></li>'; }).join("")+'</ul>'+
      FoldAll("st-ind", "전체 업종 "+(window.AM_INDUSTRIES||[]).length+"개 보기", "접기")+
      '<div class="is-fold-all hsg-all-l" id="st-ind">'+
        IndustryGroupChips("/startup", nowQS("g"))+
        IndustryGrid("/startup","", nowQS("g"))+
      '</div>'+
      '<p class="hsg-note">업종을 고르시면 그 업종에 흔히 필요한 서비스부터 앞에 놓습니다 — 조회수나 신청 건수 같은 통계가 아니라 저희가 추려 둔 차례입니다.</p>'+
    '</div>'+
  '</div></section>';
}

window.stIndSync = function(v){
  go("/startup" + (v ? "?i=" + encodeURIComponent(v) : ""), { keepScroll:true });
};
window.stCalcGo = function(e){
  if(e && e.preventDefault) e.preventDefault();
  var v = (document.getElementById("st-calc-i") || {}).value || "";
  go("/tools/cost" + (v ? "?i=" + encodeURIComponent(v) : ""));
  return false;
};

function StartPickBand(top, rest, ind){

  var on   = (typeof amPickIndOn === "function") && amPickIndOn("startup", ind);
  var indN = (ind && typeof amIndustryName === "function") ? amIndustryName(ind) : "";
  return '<section class="sec sec-white stB" id="pick"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">STEP 01</p>'+
      '<h2>'+(on && indN
        ? esc(indN)+' 창업에 필요한 것'
        : '필요한 서비스를 골라 주세요')+'</h2>'+
      '<p><b>여러 개를 함께 고르실 수 있습니다.</b> 고르신 것은 아래에 모입니다. '+
        ctaPair("quote", "한 번만 적어 보내시면 됩니다.",
          "지금은 견적 접수를 받지 않아, 고르신 서비스는 이 기기의 브라우저에 남습니다.")+'</p>'+

      '<a class="sec-more" href="/providers'+(ind ? "?i=" + encodeURIComponent(ind) : "")+'">분야별 업체 · 정보 보기'+icon("chev",15)+'</a>'+
    '</div>'+

    '<div class="stB-ind">'+
      '<label class="stB-ind-l" for="st-indsel">서비스 추천 순서 — 업종을 고르시면 그 업종에 '+
        '흔히 필요한 것부터 보여 드립니다</label>'+
      '<div class="stB-ind-r">'+

        IndustrySelect("st-indsel", ind || "", "startIndGo()", "업종을 고르지 않음")+
        '<span class="stB-ind-n">선택하지 않아도 됩니다</span>'+
      '</div>'+
    '</div>'+
    (on && indN
      ? '<p class="stB-why">'+esc(indN)+' 창업에 흔히 필요한 순서로 '+
        '저희가 추려 둔 것입니다. <b>이용 통계가 아닙니다</b> — 필요 없는 '+
        '것은 그냥 끄시고, 빠진 것은 아래 전체 서비스에서 더 고르시면 됩니다.</p>'
      : "")+

    '<div class="pks-g"><div class="pks-main">'+
    '<div id="pkb-find">'+
      '<div class="pkf">'+
        '<label class="pkf-l" for="pkf-q">찾으시는 것을 적어 보세요</label>'+
        '<span class="pkf-w">'+icon("search",18)+
          '<input class="pkf-i" id="pkf-q" type="search" autocomplete="off"'+
            ' placeholder="예: 인테리어, 간판, 세금, 포스"'+
            ' oninput="pickFind(this.value)">'+
        '</span>'+
        '<p class="pkf-r" id="pkb-r" hidden></p>'+
      '</div>'+

    (function(){
      var q = (typeof amPickQuick === "function") ? amPickQuick("startup") : [];
      return q.length
        ? '<div class="pkq">'+
            '<p class="pkq-l">필요한 것이 정해져 있으시면 여기서 '+
              '바로 고르세요</p>'+
            '<ul class="pk-g pk-g-q">'+q.map(PickCard).join("")+'</ul>'+
            '<p class="pkq-n">여기 없는 것은 아래 분야별 목록에 '+
              '전부 있습니다.</p>'+
          '</div>'
        : "";
    })()+
    '<ul class="pk-g">'+top.map(PickCard).join("")+'</ul>'+
    (rest.length
      ? FoldAll("st-rest", "전체 서비스 보기 ("+rest.length+"개 더)", "접기")+
        '<ul class="pk-g pk-g2 is-fold-all" id="st-rest">'+rest.map(PickCard).join("")+'</ul>'
      : "")+
    '</div>'+
    '</div>'+PickAside("start")+'</div>'+
  '</div></section>';
}

function StartPickBody(top, rest, ind){
  var on   = (typeof amPickIndOn === "function") && amPickIndOn("startup", ind);
  var indN = (ind && typeof amIndustryName === "function") ? amIndustryName(ind) : "";
  return ''+
    '<div class="stB-ind">'+
      '<label class="stB-ind-l" for="st-indsel">서비스 추천 순서 — 업종을 고르시면 그 업종에 '+
        '흔히 필요한 것부터 보여 드립니다</label>'+
      '<div class="stB-ind-r">'+

        IndustrySelect("st-indsel", ind || "", "startIndGo()", "업종을 고르지 않음")+
        '<span class="stB-ind-n">선택하지 않아도 됩니다</span>'+
      '</div>'+
    '</div>'+
    (on && indN
      ? '<p class="stB-why">'+esc(indN)+' 창업에 흔히 필요한 순서로 '+
        '저희가 추려 둔 것입니다. <b>이용 통계가 아닙니다</b> — 필요 없는 '+
        '것은 그냥 끄시고, 빠진 것은 아래 전체 서비스에서 더 고르시면 됩니다.</p>'
      : "")+

    '<div class="pks-g"><div class="pks-main">'+
    '<div id="pkb-find">'+
      '<div class="pkf">'+
        '<label class="pkf-l" for="pkf-q">찾으시는 것을 적어 보세요</label>'+
        '<span class="pkf-w">'+icon("search",18)+
          '<input class="pkf-i" id="pkf-q" type="search" autocomplete="off"'+
            ' placeholder="예: 인테리어, 간판, 세금, 포스"'+
            ' oninput="pickFind(this.value)">'+
        '</span>'+
        '<p class="pkf-r" id="pkb-r" hidden></p>'+
      '</div>'+

    (function(){
      var q = (typeof amPickQuick === "function") ? amPickQuick("startup") : [];
      return q.length
        ? '<div class="pkq">'+
            '<p class="pkq-l">필요한 것이 정해져 있으시면 여기서 '+
              '바로 고르세요</p>'+
            '<ul class="pk-g pk-g-q">'+q.map(PickCard).join("")+'</ul>'+
            '<p class="pkq-n">여기 없는 것은 아래 분야별 목록에 '+
              '전부 있습니다.</p>'+
          '</div>'
        : "";
    })()+
    '<ul class="pk-g">'+top.map(PickCard).join("")+'</ul>'+
    (rest.length
      ? FoldAll("st-rest", "전체 서비스 보기 ("+rest.length+"개 더)", "접기")+
        '<ul class="pk-g pk-g2 is-fold-all" id="st-rest">'+rest.map(PickCard).join("")+'</ul>'
      : "")+
    '</div>'+
    '</div>';
}

window.startIndGo = function(){
  var sel = document.getElementById("st-indsel");
  var v   = sel ? sel.value : "";
  go("/startup" + (v ? "?i=" + encodeURIComponent(v) : ""), { keepScroll:true });
};

function StartIndustryBand(){
  return '<section class="sec sec-ivory stI"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">업종별로 자세히</p>'+
      '<h2>업종이 정해지셨나요?</h2>'+
      '<p>업종을 고르시면 그 업종 창업의 준비 순서 · 필요한 장비 · '+
        '자주 막히는 것을 따로 보여 드립니다.</p>'+
    '</div>'+
    FoldAll("st-ind", "업종 고르기 ("+(window.AM_INDUSTRIES||[]).length+"개)", "접기")+
    '<div class="is-fold-all" id="st-ind">'+
      IndustryGroupChips("/startup", nowQS("g"))+
      IndustryGrid("/startup","", nowQS("g"))+
    '</div>'+
  '</div></section>';
}

function StartChecklist(ind){
  var n = amProcess("startup").length;
  return '<section class="sec sec-white stD"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">창업 준비 체크리스트</p>'+
      '<h2>무엇부터 해야 하는지 보고 싶으신가요?</h2>'+
      '<p>'+n+'걸음입니다. 걸음마다 꼭 확인할 것과 읽어 두면 좋은 글이 '+
        '같이 있습니다. <b>여기는 읽는 자리이고 신청은 아래에서 합니다.</b></p>'+
    '</div>'+
    FoldAll("st-road", "준비 순서 "+n+"걸음 보기", "접기")+
    '<div class="is-fold-all" id="st-road">'+
      ProcessBand({ key:"startup", bare:true, industry:ind || "" })+
    '</div>'+
  '</div></section>';
}

function StartGuideBand(ind){
  return ReadBand({ side:"start", industry:ind || "", limit:4,
                    title:"창업 전에 알아 두면 좋은 것" });
}

function StartApplyBand(){
  var n = (typeof amPickCount === "function") ? amPickCount() : 0;
  return '<section class="sec sec-cream stF"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">STEP 02</p>'+

      '<h2><span data-cta="on" hidden>고르셨으면 한 번만 적어 보내세요</span>'+
        '<span data-cta="off">고르신 서비스는 이 화면에 남아 있습니다</span></h2>'+
      '<p><span data-cta="on" hidden>같은 내용을 업체마다 다시 적지 않으셔도 됩니다. '+
        '지역과 연락처만 적어 주시면 서비스마다 맞는 업체가 있는지 '+
        '운영자가 확인합니다. 무료입니다.</span>'+
        '<span data-cta="off">지금은 견적 접수를 받지 않습니다. 고르신 서비스와 준비 정보는 '+
        '그대로 보실 수 있고, 접수 방법은 접수 안내에서 확인하실 수 있습니다.</span></p>'+
    '</div>'+
    '<div class="row-cta">'+
      '<a class="btn btn-b btn-lg" data-pick-go href="'+esc(amPickQuoteTo())+'">'+
        '<span>'+(n ? "선택한 "+n+"개 서비스 견적 신청하기" : "견적 신청하기")+
        '</span>'+icon("arrow",18)+'</a>'+
      '<a class="btn btn-b btn-lg" href="/intake" data-cta="off">접수 안내 보기'+icon("arrow",18)+'</a>'+
      '<a class="btn btn-o btn-lg" href="/faq">자주 묻는 질문</a>'+
    '</div>'+

    '<p class="sec-note">'+icon("info",15)+
      ' 접수 뒤 담당자가 내용을 보고 연락드립니다. 회신 시점을 '+
      '약속드리지는 않습니다.</p>'+
  '</div></section>';
}

function StartDetailFold(title, body, open){
  if(!body) return "";
  return '<details class="simple-start-fold"'+(open ? ' open' : '')+'>'+
    '<summary>'+esc(title)+icon("chevd",18)+'</summary>'+body+'</details>';
}

function StartupIndustryWay(ind, current){
  var base = "/startup/" + encodeURIComponent(ind.key);
  return '<nav class="simple-start-ways" aria-label="창업 방식">'+
    [{ key:"new", name:"새로 창업" }, { key:"take", name:"기존 매장 인수" }].map(function(item){
      var q = new URLSearchParams();
      if(item.key === "take") q.set("how", "take");
      ["r","b","st","when"].forEach(function(k){ var value = nowQS(k); if(value) q.set(k, value); });
      var dest = base + (q.toString() ? "?" + q : "");
      return '<a class="btn '+(item.key === current ? 'btn-b' : 'btn-o')+'" href="'+esc(dest)+'"'+
        (item.key === current ? ' aria-current="page"' : '')+'>'+esc(item.name)+'</a>';
    }).join("")+'</nav>';
}

function CategoryServices(side, services, industry){
  var close = side === "close";
  return '<form class="simple-start-service" data-service-side="'+esc(side)+'" '+
    'onsubmit="return startupIndustryQuote(event)" onchange="startupIndustrySelect(event)">'+
    '<fieldset><legend>어떤 서비스가 필요하세요?</legend><div class="simple-start-options">'+
    services.map(function(service){
      var id = service[0], parts = id.split("/");
      var query = close
        ? "/quote?mode=close&sv="+encodeURIComponent(id)+(industry ? "&i="+encodeURIComponent(industry) : "")
        : quoteTo({side:side,industry:industry,region:nowQS("r"),cat:parts[0],sub:parts[1] || ""});
      return '<label><input type="radio" name="service" value="'+esc(query)+'" required>'+
        '<span>'+esc(service[1])+'</span></label>';
    }).join("")+'</div></fieldset>'+
    '<button class="btn btn-b btn-lg simple-start-submit" type="submit">선택한 서비스로 상담 신청</button>'+
    '<button class="btn btn-b btn-lg simple-start-resume" type="button" data-category-quote="/quote">작성 중인 신청 창 열기</button>'+
  '</form>';
}
function StartupIndustryServices(ind){
  return CategoryServices("start", amPickTop("startup", ind.key).slice(0, 4).map(function(sv){
    return [sv.id, amPickLabel(sv)];
  }), ind.key);
}
window.startupIndustrySelect = function(event){
  var input = event.target;
  if(input.name !== "service" || !input.checked) return;
  var side = event.currentTarget.getAttribute("data-service-side");
  var links = document.querySelectorAll('.cat-bar[data-catbar="'+side+'"] a[data-category-quote]');
  Array.prototype.forEach.call(links, function(link){
    link.setAttribute("data-category-quote", input.value);
    if(link.hasAttribute("data-go-form")){
      link.href = input.value;
      link.textContent = "선택한 서비스로 상담 신청";
    }
  });
};
window.startupIndustryQuote = function(event){
  event.preventDefault();
  var selected = event.currentTarget.querySelector('input[name="service"]:checked');
  if(selected) openCategoryQuote(selected.value);
  return false;
};

function PageStartupIndustry(ind){
  var way = startWay(), key = way === "take" ? "acq-in" : "startup";
  var from = startFrom(key), steps = amProcess(key).slice(from, from + 3);
  var vals = startAskVals(), fcat = amFranchiseCat(ind.key);
  var hasConditions = Object.keys(vals).some(function(k){ return !!vals[k]; });
  var calc = "/tools/cost?i=" + encodeURIComponent(ind.key);
  var second = way === "take" ? "/stores" : calc;
  return PgHero({
    cls:"pgh-form",
    crumb:Crumb([["창업 준비","/startup"],[ind.name]]),
    h1raw:esc(ind.name)+(way === "take" ? " 매장 인수" : " 창업 준비"),
  })+(way === "take" ? "" : StartupPackage(ind))+
  '<section class="sec sec-white simple-start-core"><div class="w">'+
    StartupIndustryServices(ind)+
    '<p class="simple-start-tool"><a href="'+esc(second)+'">'+(way === "take" ? "전체 매물 보기" : "창업비 계산")+'</a></p>'+
  '</div></section>'+
  '<div class="w simple-start-more">'+
    StartDetailFold("아직 뭘 골라야 할지 모르겠어요",
      StartupIndustryWay(ind, way)+
      '<ol class="simple-start-steps" start="'+(from + 1)+'">'+steps.map(function(step){
        return '<li><strong>'+esc(step.name)+'</strong></li>';
      }).join("")+'</ol>'+
      StartDetailFold("전체 준비 순서", ProcessBand({key:key,title:"전체 준비 순서",
        industry:ind.key, tone:"sec-white", from:from, cta:startCalcCta(ind)}), false),
      way === "take")+
    StartDetailFold("내 조건으로 준비 순서 보기", StartAskBand(ind), hasConditions)+
    StartDetailFold("장비와 필요한 서비스",
      (ind.equip && ind.equip.length ? EquipBand(ind) : "")+StepBand(ind)+
      (fcat ? FranchiseHint(fcat, ind) : "")+BridgeFor(ind, "start"), false)+
    StartDetailFold("자주 묻는 내용", ReadBand({side:"start",industry:ind.key,title:"창업에서 자주 막히는 것"})+StartupHelpBand(), false)+
  '</div>';
}

function startWay(){ return nowQS("how") === "take" ? "take" : "new"; }

function startFrom(key){
  var stg = window.amStartPick ? amStartPick("AM_START_STAGE", nowQS("st")) : null;
  return stg && stg.at && stg.at[key] ? Math.max(0, stg.at[key] - 1) : 0;
}
function startCalcCta(ind){
  return '<p class="pcs-cta"><a class="btn btn-b" href="/tools/cost?i='+encodeURIComponent(ind.key)+'">'+icon("calc",17)+' 창업비 계산하기</a>'+
    '<span>예산을 먼저 따져 보면 걸음마다 맡길 범위가 정해집니다.</span></p>';
}
var START_WAYS = [
  { k:"new",  ic:"seed",     n:"새로 창업하기", ph:"kp-cl-pro-quote",
    d:"자리를 찾고 공사부터 시작합니다", s:"상권 · 입지부터 영업 시작까지" },
  { k:"take", ic:"handover", n:"기존 매장 인수하기", ph:"kp-tr-pro-ready",
    d:"하던 가게를 받아 이어서 엽니다", s:"매장 탐색부터 인계까지" }
];
function StartWayBand(ind){
  var cur = startWay();
  var base = "/startup/" + ind.key;
  return '<section class="sec sec-white swt"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">어떻게 시작하세요?</p>'+
      '<h2>새로 만드는 것과 받는 것은 순서가 다릅니다</h2>'+
      '<p>고르시면 아래 준비 순서가 그에 맞게 바뀝니다.</p>'+
    '</div>'+
    '<div class="swt-g">'+START_WAYS.map(function(w){
      var on = (w.k === cur);

      var to = (w.k === "new") ? base : (base + "?how=" + w.k);

      return '<a class="swt-c swt-pc'+(on ? " on" : "")+'" href="'+esc(to)+'" data-keep data-focus="sw-next"'+
        (on ? ' aria-current="true"' : '')+'>'+
        '<span class="swt-ph" aria-hidden="true">'+picBox(w.ph, w.ic, "(max-width:640px) 92vw, 360px")+
          (on ? '<em class="swt-on">'+icon("check",14)+' 선택됨</em>' : '')+'</span>'+
        '<span class="ic-t">'+icon(w.ic,26)+'</span>'+
        '<span class="swt-t"><b>'+esc(w.n)+'</b>'+
          '<i>'+esc(w.d)+'</i><em>'+esc(w.s)+'</em></span>'+
        '<span class="swt-k" aria-hidden="true">'+icon("arrow",18)+'</span></a>';
    }).join("")+'</div>'+
    (cur === "take"
      ? '<p class="sec-note">'+icon("info",15)+
        ' 인수하실 매장을 먼저 보시겠어요? '+
        '<a href="/stores?i='+encodeURIComponent(ind.key)+'">'+esc(ind.name)+
        ' 매장 매물</a> · <a href="/tools/vs">신규 vs 인수 비교</a></p>'
      : '')+
  '</div></section><span id="sw-next" tabindex="-1"></span>';
}

function startAskVals(){
  return { r:nowQS("r") || "", b:nowQS("b") || "",
           st:nowQS("st") || "", when:nowQS("when") || "" };
}
window.startAskGo = function(base){
  var v = {};
  ["r","b","st","when"].forEach(function(k){
    var e = document.getElementById("sask-" + k);
    v[k] = e ? e.value : "";
  });
  var q = [];

  if(startWay() === "take") q.push("how=take");
  ["r","b","st","when"].forEach(function(k){
    if(v[k]) q.push(k + "=" + encodeURIComponent(v[k]));
  });
  go(base + (q.length ? "?" + q.join("&") : ""));
};
function startAskSel(id, list, cur, first){
  var L = (window[list] || []);
  return '<select class="sel" id="sask-'+esc(id)+'">'+
    '<option value="">'+esc(first)+'</option>'+
    L.map(function(x){
      return '<option value="'+esc(x.k)+'"'+(x.k === cur ? " selected" : "")+'>'+
        esc(x.n)+'</option>'; }).join("")+'</select>';
}
function StartAskBand(ind){
  var v = startAskVals(), base = "/startup/" + ind.key;
  return '<section class="sec sec-gray sask"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">조건을 좁히면</p>'+
      '<h2>지금 상황을 알려 주시면 순서를 맞춰 드립니다</h2>'+
      '<p>모르시는 것은 비워 두셔도 됩니다 — 비운 칸을 저희가 '+
        '추측하지 않습니다.</p>'+
    '</div>'+
    '<div class="sask-g">'+
      '<div class="f-r"><label for="sask-r">희망 지역</label>'+
        RegionSelect("sask-r", v.r, "", "지역 전체")+'</div>'+

      '<div class="f-r"><label for="sask-b">예산</label>'+
        startAskSel("b", "AM_START_BUD", v.b, "예산 전체")+'</div>'+
      '<div class="f-r"><label for="sask-st">준비 단계</label>'+
        startAskSel("st", "AM_START_STAGE", v.st, "단계 전체")+'</div>'+
      '<div class="f-r"><label for="sask-when">개업 시기</label>'+
        startAskSel("when", "AM_START_WHEN", v.when, "시기 전체")+'</div>'+
    '</div>'+
    '<p class="row-cta"><button type="button" class="btn btn-b btn-lg" '+
      'onclick="startAskGo(\'' + esc(base) + '\')">이 조건으로 보기'+
      icon("arrow",18)+'</button></p>'+

    '<p class="sec-note">'+icon("lock",15)+
      ' 고르신 것은 <b>아무 데도 저장되지 않습니다.</b> 주소에만 실려 '+
      '아래 순서를 맞추고 견적 요청에 그대로 넘어갑니다.</p>'+
    StartAskResult(ind, v)+
  '</div></section>';
}

function StartAskResult(ind, v){
  var key  = (startWay() === "take") ? "acq-in" : "startup";
  var L    = amProcess(key);
  var stg  = window.amStartPick ? amStartPick("AM_START_STAGE", v.st) : null;
  var bud  = window.amStartPick ? amStartPick("AM_START_BUD", v.b) : null;
  var when = window.amStartPick ? amStartPick("AM_START_WHEN", v.when) : null;
  var rn   = v.r ? amRegionName(v.r) : "";
  if(!stg && !bud && !when && !rn) return "";

  var at   = stg ? Math.max(0, (stg.at[key] || 1) - 1) : 0;
  var next = L.slice(at, at + 3);
  var q    = { industry:ind.key, side:"start" };
  if(v.r) q.region = v.r;
  if(bud) q.bud = bud.n;
  if(when) q.when = when.n;
  return '<div class="sask-r">'+
    '<p class="sask-r-k">'+icon("check",16)+
      esc([rn, (bud ? bud.n : ""), (stg ? stg.n : ""), (when ? when.n : "")]
          .filter(Boolean).join(" · "))+'</p>'+
    (next.length
      ? '<h3 class="sask-r-h">'+(stg ? "지금부터 할 일" : "제일 먼저 할 일")+'</h3>'+
        '<ol class="sask-r-l">'+next.map(function(st2, i){
          return '<li><span class="sask-r-n">'+("0"+(at + i + 1)).slice(-2)+'</span>'+
            '<span class="sask-r-t"><b>'+esc(st2.name)+'</b>'+
              '<i>'+esc(st2.lead)+'</i>'+
              '<span class="sask-r-ls">'+StepLinks(st2, ind.key)+'</span></span></li>';
        }).join("")+'</ol>'
      : '')+
    '<p class="row-cta">'+
      '<a class="btn btn-b" href="'+esc(quoteTo(q))+'">이 조건으로 견적 요청'+
        icon("arrow",18)+'</a>'+
      (v.r
        ? '<a class="btn btn-o" href="/stores?i='+encodeURIComponent(ind.key)+
          '&r='+encodeURIComponent(v.r)+'">'+esc(rn)+' '+esc(ind.name)+' 점포</a>'
        : '')+
      (bud ? '<a class="btn btn-o" href="/tools/cost">창업비 직접 재 보기</a>' : '')+
    '</p>'+
  '</div>';
}

function EquipBand(ind){
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">'+esc(ind.name)+' 전용</p>'+
      '<h2>이 업종에 필요한 장비</h2>'+

      '<p>업종마다 다릅니다. 새로 사실 수도 있고, 정리하시는 곳에서 '+
        '중고로 인수하실 수도 있습니다.</p>'+
      '<a class="sec-more" href="/assets?i='+encodeURIComponent(ind.key)+'">'+
        '중고 시설 · 장비 보기'+icon("chev",15)+'</a>'+
    '</div>'+

    (function(){
      var P = ind.equip.filter(function(e){ return picKey("eq", e.key); }),
          C = ind.equip.filter(function(e){ return !picKey("eq", e.key); });
      var to = function(e){ return '/providers/equip?s='+encodeURIComponent(e.key)+'&i='+encodeURIComponent(ind.key); };
      return (P.length ? '<ul class="eqp-g">'+P.map(function(e){
          return '<li><a class="pcd eqp-c" href="'+to(e)+'"><span class="pcd-ph" aria-hidden="true">'+picBox(picKey("eq", e.key), "equip", "(max-width:640px) 46vw, 200px")+'</span>'+
            '<span class="pcd-tx"><b class="pcd-t">'+esc(e.name)+'</b><i class="pcd-d">대표 이미지 · 업체 보기</i></span></a></li>'; }).join("")+'</ul>' : '')+
        (C.length ? '<ul class="chip-g">'+C.map(function(e){ return '<li><a class="chip" href="'+to(e)+'">'+esc(e.name)+'</a></li>'; }).join("")+'</ul>' : '');
    })()+
  '</div></section>';
}

function FranchiseHint(fcat, ind){
  return '<section class="sec"><div class="w band-cta">'+
    '<div><p class="eyebrow">프랜차이즈로 시작한다면</p>'+
      '<h2>'+esc(fcat.name)+' 프랜차이즈 비교</h2>'+
      '<p class="lead">창업비 · 가맹비 · 권장 평수 · 모집지역을 나란히 놓고 보십시오. '+
        '본사가 직접 등록한 값만 올라갑니다.</p></div>'+
    '<a class="btn btn-b btn-lg" href="/franchise/'+esc(fcat.key)+'">'+
      esc(fcat.name)+' 브랜드 보기'+icon("arrow",18)+'</a>'+
  '</div></section>';
}

function CloseKxCalc(){
  return KxCalc({ id:"cl-cost", tone:"sec-calc", photo:"home-closure", kicker:"예상 비용",
    title:"정리 비용, 미리 따져 보세요",
    lead:"철거 · 원상복구 · 폐기물 · 남은 계약 위약금 같은 항목에 받으신 견적을 적으면 합계와 차액을 보여 드립니다. 적으신 값은 저장하지 않습니다.",
    list:["철거 · 원상복구 — 어디까지 되돌려야 하는지(임대차 계약서)",
          "집기 매각 — 팔아서 들어올 돈과 버리는 비용",
          "계약 해지 — 인터넷 · POS · 렌탈의 남은 약정",
          "세금 — 폐업 신고와 부가세 확정신고"],
    btns:[{ href:"/tools/closecost", t:"폐업 예상비용 계산하기", ic:"calc" }, { href:"/tools/close", t:"폐업 체크리스트" }, { href:"/tools/premium", t:"권리금 따져보기" }],
    note:"계산 결과는 적으신 값으로 낸 참고값이며 실제 견적과 다릅니다. 실제 금액은 현장을 본 업체의 견적으로 정해집니다." });
}
function CloseKxSupport(){
  var N = (typeof amSupports === "function") ? amSupports("close").length : 0;
  var W = (typeof amSupportWhere === "function") ? amSupportWhere("close") : [];
  if(!W.length) return "";
  return '<section class="sec sec-ivory kx kx-sup" id="cl-sup"><div class="w">'+
    kxHd({ kicker:"정부지원사업", title:"정리할 때 받을 수 있는 지원, 여기서 찾으세요",
      lead:(N ? "지금 원문을 확인한 공고가 "+N+"건 있습니다. " : "지금 저희가 원문을 확인해 올린 공고는 0건입니다. ")+
        "공고는 해마다 바뀌어서, 모집 여부는 아래 기관에서 확인하십니다." })+
    '<ul class="kx-sup-g">'+W.map(function(x){
      return '<li class="kx-sup-c"><b>'+esc(x.org)+'</b><small>'+esc(x.what)+'</small>'+
        (x.find ? '<span class="kx-sup-f">'+icon("search",14)+'<span>'+esc(x.find)+'</span></span>' : '')+
        (x.url ? '<a class="kx-sup-a" href="'+esc(x.url)+'" target="_blank" rel="noopener">사이트 열기'+icon("arrow",14)+'</a>' : '')+
      '</li>';
    }).join("")+'</ul>'+
    '<p class="kx-note">지원 대상인지 · 얼마를 받는지는 그 기관이 심사합니다. 저희는 지급을 약속하지 않습니다.'+
      (N ? ' <a class="kx-sup-more" href="/support?side=close">공고 보기</a>' : '')+'</p>'+
  '</div></section>';
}

function CloseKpSvc(){
  var L = [
    kxSvc("transfer", "", "매장 양도", "넘기면 철거 · 원상복구가 줄어듭니다", "handover", "insu-transfer"),
    kxSvc("asset", "", "집기 · 설비 처분", "냉장고 · 커피머신 · 가구 품목 고르기", "box", "as-fridge"),

    kxSvc("demolish", "", "철거", "무엇을 뜯는지 · 폐기물 범위부터", "demolish", "hero-close"),
    kxSvc("restore", "", "원상복구", "임대 계약 조건에 맞게 바닥 · 벽 복구", "restore", "kind-take"),
    kxSvc("tax", "", "폐업 세무", "폐업 신고 · 부가세 · 종합소득세", "tax", "kp-cl-svc-tax"),

    kxSvc("stock", "", "재고 처분", "팔 수 있는 남은 재고 · 소모품부터", "box", "service-inventory")
  ].filter(Boolean);

  L.forEach(function(x){ if(/^\/assets/.test(x.href)) x.href = "/assets?p=pick"; });
  return KpServices({ id:"cl-svc", tone:"sec-white", kicker:"폐업 · 정리 핵심 서비스",
    title:"폐업에 꼭 필요한 서비스", lead:"넘길 수 있는 것부터 확인하고, 남는 것을 정리합니다.", items:L });
}
function CloseKpRoad(){
  return KpProcess({ id:"cl-road", tone:"sec-ivory", kicker:"폐업 진행 절차",
    title:"정리 작업은 이렇게 진행됩니다",
    lead:"기간과 비용은 평수 · 공사 범위 · 건물 조건에 따라 다릅니다.",
    moreHtml:'<a class="btn btn-o" href="#cl-flow" onclick="return hhJump(\'cl-flow\')">상세 진행 과정 보기'+icon("chev",15)+'</a>',
    steps:[{ n:"상담 접수", d:"상황 · 평수 · 정리할 범위를 알려 주십니다", ph:"kp-cl-pro-consult", ia:"doc", ic:"doc" },
           { n:"현장 확인 · 견적", d:"업체가 현장을 보고 범위와 견적을 냅니다", ph:"kp-cl-pro-quote", ia:"calc" },
           { n:"철거 · 정리 진행", d:"집기 처분 · 철거 · 원상복구를 진행합니다", ph:"home-closure", ia:"demolish" },
           { n:"최종 확인", d:"임대인 확인 · 폐기물 증빙 · 신고를 마칩니다", ph:"insu-closure-in", ia:"contract", ic:"check" }] });
}
function CloseKpCalc(){
  return KpBanner({ id:"cl-cost", kicker:"폐업 예상 비용", photo:"kp-cl-ban-cost",
    title:"정리 비용, 미리 따져 보세요",
    lead:"철거 · 원상복구 · 폐기물 · 남은 계약 위약금에 받으신 견적을 적으면 합계와 차액을 보여 드립니다. 적으신 값은 저장하지 않습니다.",
    btns:[{ href:"/tools/closecost", t:"예상 비용 계산하기", ic:"calc" }],
    note:"계산 결과는 적으신 값으로 낸 참고값이며 실제 견적과 다릅니다.",
    card:{ title:"이런 항목을 함께 봅니다", list:["철거 · 원상복구 범위", "집기 매각으로 들어올 돈", "인터넷 · POS · 렌탈 남은 약정", "폐업 신고 · 부가세"] } });
}
function CloseKpSupport(){
  var N = (typeof amSupports === "function") ? amSupports("close").length : 0;
  var W = ((typeof amSupportWhere === "function") ? amSupportWhere("close") : []).filter(function(x){ return x.url; }).slice(0, 4);
  if(!W.length) return "";
  var ic = ["search", "store", "won", "users"];
  return KpCards({ id:"cl-sup", tone:"sec-white", kicker:"정부지원사업",
    title:"정리할 때 받을 수 있는 지원, 여기서 찾으세요",
    lead:(N ? "지금 원문을 확인한 공고가 "+N+"건 있습니다. " : "지금 저희가 원문을 확인해 올린 공고는 0건입니다. ")+"모집 여부는 아래 기관에서 확인하십니다.",
    more:{ href:"/support?side=close", t:"지원사업 찾는 곳 전체" },

    items:[{ n:"지원사업 찾는 곳 전체", d:"폐업 · 재기 지원을 찾는 기관과 찾는 말을 한곳에", href:"/support?side=close", ph:"service-support", go:"모아 보기" }]
      .concat(W.map(function(x, i){ return { n:x.org, d:x.what, href:x.url, ic:ic[i % ic.length], ia:"", go:"사이트 열기" }; })),
    note:"지원 대상인지 · 얼마를 받는지는 그 기관이 심사합니다. 저희는 지급을 약속하지 않습니다." });
}

var CLOSE_PLAN_KEY = "am.closure-plan.v1";
var CLOSE_PLAN_OPTIONS = { transfer:"매장 넘기기", assets:"집기 처분", demolition:"철거·원상복구" };

function closePlanData(){
  return amGet(CLOSE_PLAN_KEY, {}) || {};
}

function closePlanSummary(plan){
  return [["정리할 일",(plan.jobs || []).map(function(key){ return CLOSE_PLAN_OPTIONS[key]; }).filter(Boolean).join(" · ")],
          ["지역",plan.region],["면적",plan.area ? plan.area+"평" : ""],["층수",plan.floor],
          ["퇴거 예정일",plan.date],["정리 범위",plan.scope]].filter(function(row){ return row[1]; });
}

window.closePlanSave = function(event,next){
  event.preventDefault();
  var plan = closePlanData(), form = new FormData(event.target);
  if(next === "info") plan.jobs = form.getAll("job").filter(function(key){ return !!CLOSE_PLAN_OPTIONS[key]; });
  if(next === "schedule"){
    ["region","area","floor","date","scope"].forEach(function(key){ plan[key] = String(form.get(key) || "").trim(); });
  }
  amSet(CLOSE_PLAN_KEY,plan);
  go("/closure?plan="+next);
  return false;
};

window.closePlanTick = function(input){
  var plan = closePlanData();
  plan.done = plan.done || {};
  plan.done[input.value] = input.checked;
  amSet(CLOSE_PLAN_KEY,plan);
  var list = input.closest(".close-plan");
  var marks = list.querySelectorAll(".close-plan-task input");
  var count = list.querySelectorAll(".close-plan-task input:checked").length;
  list.querySelector("progress").value = count;
  list.querySelector(".close-plan-progress").textContent = count+" / "+marks.length+" 완료";
};

function ClosePlanPage(step){
  var plan = closePlanData(), jobs = plan.jobs || [], done = plan.done || {};
  var start = "/closure?plan=choose";
  var back = { choose:"/closure",info:start,schedule:"/closure?plan=info",review:"/closure?plan=schedule" }[step];
  var title = { choose:"무엇을 정리하시나요?",info:"매장 정보를 알려주세요",schedule:"내 가게 정리 일정",review:"철거 상담 내용 확인" }[step];
  var html = "";
  if(step === "choose"){
    html = '<p>정리할 일을 여러 개 고를 수 있어요.</p><form onsubmit="return closePlanSave(event,&quot;info&quot;)">'+
      Object.keys(CLOSE_PLAN_OPTIONS).map(function(key){
        return '<label class="close-plan-task"><input type="checkbox" name="job" value="'+key+'"'+
          (jobs.includes(key) ? " checked" : "")+'> '+CLOSE_PLAN_OPTIONS[key]+'</label>';
      }).join("")+'<p>아직 모르겠다면 고르지 않고 계속해도 돼요.</p>'+
      '<button class="btn btn-b" type="submit">매장 정보 입력</button></form>';
  }else if(step === "info"){
    html = '<p>아는 항목만 입력하세요. 입력값은 이 브라우저에 남습니다.</p>'+
      '<form onsubmit="return closePlanSave(event,&quot;schedule&quot;)">'+
      [["region","지역","text","예: 경기 안양시"],["area","면적 (평)","number","예: 25"],
       ["floor","층수","text","예: 지하 1층"],["date","퇴거 예정일","date",""],
       ["scope","정리 범위","text","예: 주방 철거, 집기 반출"]].map(function(row){
        return '<label>'+row[1]+'<input name="'+row[0]+'" type="'+row[2]+'" value="'+esc(plan[row[0]] || "")+
          '" placeholder="'+row[3]+'" '+(row[2] === "number" ? 'min="0.1" max="99999" step="0.1"' : 'maxlength="120"')+'></label>';
      }).join("")+'<button class="btn btn-b" type="submit">정리 계획 보기</button></form>';
  }else if(step === "schedule"){
    var demo = !jobs.length || jobs.includes("demolition");
    var tasks = [["contract","지금","계약서에서 원상복구 범위 확인","/c/process","정리 절차 보기"]];
    if(jobs.includes("transfer") || !jobs.length) tasks.push(["transfer","지금","매장 양도 가능성 확인","/transfer?t=out","양도 순서 보기"]);
    if(demo) tasks.push(["support","철거 전","지원사업 신청 시점과 착수 조건 확인","/support?side=close","공고 확인"]);
    if(jobs.includes("assets") || !jobs.length) tasks.push(["assets","퇴거 전","집기 처분과 반출 일정 정리","/assets","집기 거래 보기"]);
    tasks.push(["exit","퇴거 전","임대인과 시설 확인 및 열쇠 인계","/tools/close","폐업 체크리스트"]);
    var count = tasks.filter(function(task){ return done[task[0]]; }).length;
    html = '<p>'+ (plan.date ? '퇴거 예정일 '+esc(plan.date) : '퇴거일이 정해지면 계획에 추가해 보세요.')+'</p>'+
      '<p class="close-plan-progress" role="status">'+count+' / '+tasks.length+' 완료</p>'+
      '<progress aria-label="정리 진행률" value="'+count+'" max="'+tasks.length+'"></progress>'+
      tasks.map(function(task){
        return '<article class="close-plan-task"><label><input type="checkbox" value="'+task[0]+
          '" onchange="closePlanTick(this)"'+(done[task[0]] ? " checked" : "")+'><span><small>'+task[1]+
          '</small> '+task[2]+'</span></label><a href="'+task[3]+'">'+task[4]+'</a></article>';
      }).join("")+'<div class="close-plan-actions">'+
      (demo ? '<a class="btn btn-b" href="/closure?plan=review">철거 상담 내용 확인</a>' : '')+
      '<a class="btn btn-o" href="'+start+'">계획 수정</a><a class="btn btn-o" href="/square">정리 경험 글 보기</a></div>';
  }else{
    var rows = closePlanSummary(plan);
    html = '<p>아래 내용을 상담 신청서에 미리 채워드려요. 업체에 정보를 전달하기 전에는 업체명을 안내하고 동의를 받습니다.</p>'+
      (rows.length ? '<dl>'+rows.map(function(row){ return '<div><dt>'+row[0]+'</dt><dd>'+esc(row[1])+'</dd></div>'; }).join("")+'</dl>' :
        '<p>입력한 매장 정보가 없습니다. 상담 신청서에서 직접 적을 수 있어요.</p>')+
      '<a class="btn btn-b" href="/quote?mode=close&from=closure-plan" data-cta="on" data-cta-form="close" hidden>상담 신청서 열기</a>'+
      '<a class="btn btn-o" href="/intake?f=close" data-cta="off" data-cta-form="close">상담 접수 상태 확인</a>';
  }
  return '<section class="w close-plan"><a href="'+back+'">← 돌아가기</a><h1>'+title+'</h1>'+html+'</section>';
}

function PageClosure(){
  var planStep = nowQS("plan");
  if(["choose","info","schedule","review"].includes(planStep)) return ClosePlanPage(planStep);

  var path  = nowQS("p") === "all" ? "all" : (nowQS("p") === "pick" ? "pick" : "");

  var sel   = ClosurePickFold(path);

  var clPicked = ["pass","money","fast","lost"].indexOf(nowQS("w")) >= 0;
  return PgHero({h1raw:"폐업 · 철거", cls:"pgh-form", tight:true})+
    '<section class="closure-actions"><div class="w"><h2>어떤 일이 필요하세요?</h2>'+
      '<nav aria-label="폐업 서비스">'+
      '<a href="/quote?mode=close&amp;sv=demolish%2Ffull" data-category-quote="/quote?mode=close&amp;sv=demolish%2Ffull"><span>철거 상담 신청하기</span>'+icon("chev",18)+'</a>'+
      '<a href="/sell?t=asset"><span>집기 팔기</span>'+icon("chev",18)+'</a>'+
      '<a href="/sell"><span>매장 내놓기</span>'+icon("chev",18)+'</a></nav>'+
      '<p><a href="/tools/closecost">폐업비 계산</a> · <a href="/square">사장님 광장</a></p></div></section>'+
    '<div class="w simple-start-more">'+
      StartDetailFold("폐업 준비 순서 보기", '<div class="close-plan-entry"><a class="btn btn-b" href="/closure?plan=choose">내 매장 정리 범위 알아보기</a> '+
        (closePlanData().jobs !== undefined ? '<a class="btn btn-o" href="/closure?plan=schedule">내 계획 다시 보기</a>' : '')+'</div>', closePlanData().jobs !== undefined)+
      StartDetailFold("원상복구 · 집기 처분 · 폐기물 상담", '<div id="cg-close-pick">'+CategoryServices("close", [["demolish/full","철거"],["restore/shop-restore","원상복구"],["asset/furniture","집기 처분"],["waste/biz-waste","폐기물 처리"]])+'</div>', false)+
      StartDetailFold("아직 뭘 골라야 할지 모르겠어요", CloseSit()+ClosureFlow(path, true), clPicked || path === "all")+
      StartDetailFold("다른 작업 고르기", sel, path === "pick")+
      StartDetailFold("업종별 정리 · 체크리스트", ClosureMoreBand()+ClosureDemoBand()+CloseKpCalc(), false)+
      StartDetailFold("가이드 · 지원사업", ReadBand({side:"close",limit:4,title:"폐업 가이드"})+CloseKpSupport(), false)+
    '</div>'+PickBar("close");
}

function ClosurePickFold(path){
  return HallPickFold({ side:"close", path:path,
    body:PickGroupBody("closure", "close", { noAside:true }), packKeys:["close"],
    fallback:function(){ return PickGroupBand("closure", "close") + PickBasket("close") + PackPickBand("close"); } });
}

var CLOSE_CALC      = ["close", "closecost", "premium"];
var CLOSE_CALC_TONE = { close:"sv4", closecost:"sv5", premium:"t13" };

function ClosureIntro(path){

  return HallHero({ sit:true,
    side:"close", photo:"insu-closure",
    kicker:"폐업 · 철거 서비스",
    h1raw:"매장 정리부터 철거까지<br>폐업의 모든 과정을<br><em>"+esc(ftWith(amBrand(), "이가"))+" 함께합니다.</em>",
    lead:"복잡하고 부담스러운 폐업 절차, 철거 · 원상복구 · 집기 정리 · 세무까지 순서대로 짚어 드립니다. 바로 철거하기 전에 넘길 수 있는 것부터 확인하세요.",

    quote: "/quote?mode=close&from=closure-hero", ctaForm:"close",
    goName:"무료 상담 신청하기",

    second:'<a class="btn btn-lg hh-o" href="/tools/closecost">'+icon("calc",18)+' 예상 비용 계산하기</a>',
    leadM:"철거 · 원상복구 · 집기 정리 · 세무까지, 넘길 수 있는 것부터 확인하세요.",

    cardTitle:"이런 고민이 있으신가요?",

    quick:[{ ic:"handover", b:"매장을 넘길 수 있는지 보기", d:"넘기면 철거비 · 원상복구비가 줄어듭니다",
             go:"양도 순서 보기", href:"/transfer?t=out" },
           { ic:"clock", b:"철거 일정이 급해요", d:"양도 검토 없이 철거 준비로 바로 갑니다",
             go:"철거 준비 보기", goOn:"집기 처분 + 철거 상담 신청",
             href:"#cl-demo", on:CLOSE_QUICK_URGENT },
           { ic:"box", b:"집기 · 설비 처분", d:"주방기기 · 냉장고 · 가구를 정리합니다",

             go:"정리할 집기 고르기", goOn:"집기 고르고 상담 신청",
             href:"/assets?p=pick", on:"/assets?p=pick" }]
  });
}

var CLOSE_DEMO_READ = ["cheolgeo-gyeonjeok-gareuneun-geot", "wonsang-bokgu-beomwi", "pyegimul-jeungmyeong"];
var CLOSE_DEMO_HEAD = { "cheolgeo-gyeonjeok-gareuneun-geot":"철거 범위 · 견적",
                        "wonsang-bokgu-beomwi":"원상복구 범위", "pyegimul-jeungmyeong":"폐기물 처리 · 증빙" };
function ClosureDemoBand(){
  var C = (window.AM_CONTENTS || []);
  var cards = CLOSE_DEMO_READ.map(function(slug){
    var c = C.filter(function(x){ return x.slug === slug; })[0];
    if(!c || !c.check || !c.check.length) return "";
    return '<li class="cld-c"><b>'+esc(CLOSE_DEMO_HEAD[slug] || c.title)+'</b>'+
      '<ul>'+c.check.slice(0, 3).map(function(t){ return '<li>'+icon("check",15)+'<span>'+esc(t)+'</span></li>'; }).join("")+'</ul>'+
      '<a class="cld-r" href="/content/'+esc(slug)+'">'+icon("book",15)+'<span>'+esc(c.title)+'</span></a></li>';
  }).join("");
  if(!cards) return "";
  return '<section class="sec sec-white cld" id="cl-demo"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">철거가 급할 때</p>'+
      '<h2>철거 전에 이것만 정리해 두세요</h2>'+
      '<p>견적이 갈리는 것은 평수보다 <b>무엇을 뜯고 어떻게 내보내는가</b>입니다. 업체에 묻기 전에 아래를 먼저 적어 두시면 견적을 비교하기 쉽습니다.</p></div>'+
    '<ul class="cld-g">'+cards+'</ul>'+
    '<div class="row-cta cld-go">'+
      '<a class="btn btn-b" href="'+esc(CLOSE_QUICK_URGENT)+'" data-cta="on" data-cta-form="close" hidden>철거 · 집기 처분 상담 신청'+icon("arrow",16)+'</a>'+
      '<a class="btn btn-o" href="/providers/demolish">철거 분야 보기</a>'+
      '<a class="btn btn-o" href="/providers/restore">원상복구 분야 보기</a>'+
    '</div>'+
    '<p class="cld-n" data-cta="off" data-cta-form="close">'+icon("info",15)+'<span>지금은 매장 정리 상담을 받지 않습니다. 위 항목과 비용 계산으로 먼저 준비해 두세요.</span></p>'+
  '</div></section>';
}

var CLOSE_QUICK_URGENT = "/quote?mode=close&from=closure-urgent&sv=" +
  encodeURIComponent("asset/kitchen-eq,demolish/full");
var CLOSE_QUICK_ASSET  = "/quote?mode=close&from=closure-asset&sv=" +
  encodeURIComponent("asset/kitchen-eq,asset/furniture");

var CLOSE_FLOW = [
  ["handover", "매장 양도 검토",   "넘기면 철거비 · 원상복구비가 줄어듭니다", "/transfer?t=out"],
  ["box",      "집기 · 설비 처분", "주방기기 · 가구 · 비품을 팔 길",        "/assets"],
  ["hammer",   "철거 견적",        "무엇을 뜯는지부터 정리",                "/providers/demolish"],
  ["roller",   "원상복구",         "임대 계약 조건에 맞는 범위",            "/providers/restore"],
  ["doc",      "폐업 신고 · 지원", "신고 순서와 지원사업 찾는 곳",          "/c/process"],
  ["calc",     "세무 정리",        "부가세 · 종합소득세 등 폐업 세무",       "/providers/tax"]
];
function ClosureFlow(path, noWant){

  var w = nowQS("w"), wSel = (window.amCloseWant ? amCloseWant(w) : null);
  var openRoad = !!wSel || path === "all";
  return '<section class="sec sec-white hfl" id="cl-flow"><div class="w">'+
    '<div class="sec-hd sec-hd-c"><p class="eyebrow">CLOSE FLOW</p>'+
      '<h2>폐업도 순서대로, 단계별로 정리하세요</h2>'+
      '<p>앞 걸음이 뒤 걸음의 비용을 줄입니다. 칸을 누르면 그 단계 화면으로 갑니다.</p></div>'+
    '<ol class="hfl-g">'+CLOSE_FLOW.map(function(x, i){
      return '<li><a href="'+esc(x[3])+'"><span class="hfl-n">0'+(i+1)+'</span>'+
        '<span class="hfl-i" aria-hidden="true">'+icon(x[0], 28)+'</span>'+
        '<b>'+esc(x[1])+'</b><span class="hfl-d">'+esc(x[2])+'</span></a></li>'; }).join("")+'</ol>'+

    '<div class="hfl-job"><b>업체에 맡기면</b><ol>'+
      ["상담 접수", "현장 확인 · 견적", "작업 진행", "완료 · 확인"].map(function(t, i){
        return '<li><span aria-hidden="true">'+(i+1)+'</span>'+esc(t)+'</li>'; }).join("")+
    '</ol><small>기간과 비용은 평수 · 공사 범위 · 건물 조건에 따라 다릅니다.</small></div>'+
    '<div class="hfl-more">'+
      ClosingProcess(null, true, openRoad)+
      '<p class="row-cta hfl-links">'+
        '<a class="btn btn-o" href="/c/process">'+icon("list",16)+' 폐업 신고 순서 · 필요서류</a>'+
        '<a class="btn btn-o" href="/tools/close">'+icon("check",16)+' 폐업 체크리스트</a>'+

        '<a class="btn btn-o" href="#cl-cost" onclick="return hhJump(\'cl-cost\')">'+icon("calc",16)+' 예상 비용 계산</a>'+
        '<a class="btn btn-o" href="#cl-sup" onclick="return hhJump(\'cl-sup\')">'+icon("badge",16)+' 폐업 지원사업 찾는 곳</a>'+
      '</p>'+

      (noWant ? "" : ClosureWantFold(wSel))+
    '</div>'+
  '</div></section>';
}

function ClosureWantFold(sel){
  var wants = (window.AM_CLOSE_WANTS || []);
  if(!wants.length) return "";
  var list = '<ul class="wnt-l">'+ wants.map(function(w){
      var on = (sel && sel.key === w.key);
      return '<li><a class="wnt'+(on?" on":"")+'" href="'+
        esc("/closure?w=" + encodeURIComponent(w.key))+'"'+
        (on ? ' aria-current="true"' : '')+'>'+

        '<span class="wnt-ph" aria-hidden="true">'+picBox(WANT_PH[w.key] || "", w.icon, "(max-width:640px) 46vw, 300px")+
          (on ? '<em class="swt-on">'+icon("check",14)+' 선택됨</em>' : '')+'</span>'+
        '<span class="wnt-ic">'+icon(w.icon,20)+'</span>'+
        '<b>'+esc(w.name)+'</b>'+
        '<span class="wnt-l-d">'+esc(w.lead)+'</span>'+
      '</a></li>'; }).join("")+'</ul>';
  var hit = "";
  if(sel){
    var g = amCloseCatsFor(sel.key, "");
    hit = (sel.key === "lost" ? CloseAsk("/closure", true) : "")+
      '<div class="sec-hd sec-hd-sub"><h3 class="pg-h2">'+esc(sel.name.replace(/[.?]$/, ""))+' — 이것부터입니다</h3>'+
        '<p>'+esc(sel.lead)+' 나머지 분야는 아래 <b>분야별 상세</b>에 그대로 있습니다.</p></div>'+
      '<div class="cat-g cat-g4">'+g.hit.map(function(c){ return CatCard(c, ""); }).join("")+'</div>';
  }

  return '<div class="hfl-want">'+
    '<h3 class="hfl-want-h">지금 상황을 골라 주세요</h3>'+
    '<p class="hfl-want-p">상황을 고르시면 그에 맞는 순서와 분야를 앞으로 꺼내 드립니다.</p>'+
    FoldAll("cl-want", "상황 카드 숨기기", "상황 카드 숨기기", "", true)+
    '<div id="cl-want">'+
      list + hit +
    '</div></div>';
}

function ClosureMoreBand(){
  var all = (window.amCatsFor ? amCatsFor("", "close") : (window.AM_CLOSE_CATS||[]));
  return '<section class="sec cl-det stI"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">분야 · 업종별로 자세히</p>'+
      '<h2>정리할 것을 분야와 업종으로 보기</h2>'+
      '<p>분야를 누르면 그 분야 화면으로, 업종을 고르면 그 업종의 정리 목록으로 갑니다. 헬스장은 운동기구와 락커가, 음식점은 주방과 닥트가 남습니다.</p>'+
    '</div>'+
    '<div class="clm-f">'+
      FoldAll("cl-all", "분야 "+all.length+"개 펼쳐 보기", "분야 접기")+
      FoldAll("cl-ind", "업종 고르기 ("+(window.AM_INDUSTRIES||[]).length+"개)", "업종 접기")+
    '</div>'+
    '<div class="cat-g cat-g4 is-fold-all" id="cl-all">'+
      all.map(function(c){ return CatCard(c, ""); }).join("")+
    '</div>'+
    '<div class="is-fold-all" id="cl-ind">'+
      IndustryGroupChips("/closure", nowQS("g"))+
      IndustryGrid("/closure","", nowQS("g"))+
    '</div>'+
  '</div></section>';
}

var CLOSE_PATHS = [
  { key:"all",  ic:"listck",
    name:"폐업 전체 절차 안내받기",
    lead:"처음 정리하십니다. 임대차 · 원상복구 · 집기 처분 · 직원 · "+
         "세무 · 철거를 순서대로 짚어 드립니다." },
  { key:"pick", ic:"check",
    name:"필요한 서비스만 찾기",
    lead:"무엇이 필요한지 이미 아십니다. 바로 고르시고 한 번에 "+
         "견적을 받으십니다." }
];
function ClosurePathBand(path){

  return '<section class="sec sec-white clp"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">어느 쪽이 가까우신가요?</p>'+
      '<h2>어떻게 도와드릴까요?</h2>'+
      '<p>고르시면 그 차례로 보여 드립니다. '+
        '<b>안 고르셔도 아래에 전부 그대로 있습니다.</b></p>'+
    '</div>'+
    '<ul class="clp-g">'+ CLOSE_PATHS.map(function(p){
      var on = (path === p.key);
      return '<li><a class="clp-c'+(on ? " on" : "")+'" href="'+
        esc("/closure?p=" + p.key + (p.key === "pick" ? "#pick" : ""))+'"'+
        (on ? ' aria-current="true"' : '')+'>'+
        '<span class="clp-i">'+icon(p.ic, 24)+'</span>'+
        '<b>'+esc(p.name)+'</b>'+
        '<i>'+esc(p.lead)+'</i>'+
        '<span class="clp-go">'+(on ? "보고 계십니다" : "이쪽으로 보기")+
          icon("arrow",15)+'</span>'+
      '</a></li>';
    }).join("")+'</ul>'+
  '</div></section>';
}

var WANT_PH = { pass:"kp-tr-pro-ready", money:"as-fridge", fast:"insu-closure", lost:"kp-op-pro-prior" };
function WantBand(ind){
  var wants = (window.AM_CLOSE_WANTS || []);
  if(!wants.length) return "";
  var i    = ind ? ind.key : "";
  var base = ind ? ("/closure/" + ind.key) : "/closure";
  var now  = nowQS("w");
  var sel  = (window.amCloseWant ? amCloseWant(now) : null);

  var pick = '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">먼저 한 가지만</p>'+
      '<h2>어떻게 정리하고 싶으세요?</h2>'+
      '<p>고르시면 그에 맞는 절차만 앞으로 꺼내 드립니다. '+
        '나머지도 아래에 그대로 있습니다.</p>'+
    '</div>'+
    '<ul class="wnt-l">'+ wants.map(function(w){
      var on = (sel && sel.key === w.key);
      return '<li><a class="wnt'+(on?" on":"")+'" href="'+
        esc(base + "?w=" + encodeURIComponent(w.key))+'"'+
        (on ? ' aria-current="true"' : '')+'>'+

        '<span class="wnt-ph" aria-hidden="true">'+picBox(WANT_PH[w.key] || "", w.icon, "(max-width:640px) 46vw, 300px")+
          (on ? '<em class="swt-on">'+icon("check",14)+' 선택됨</em>' : '')+'</span>'+
        '<span class="wnt-ic">'+icon(w.icon,20)+'</span>'+
        '<b>'+esc(w.name)+'</b>'+
        '<span class="wnt-l-d">'+esc(w.lead)+'</span>'+
      '</a></li>';
    }).join("")+'</ul>'+
  '</div></section>';

  if(!sel){

    var all = (window.amCatsFor ? amCatsFor(i, "close") : (window.AM_CLOSE_CATS||[]));

    return pick + '<section class="sec"><div class="w">'+
      '<div class="sec-hd sec-hd-c">'+
        '<p class="eyebrow">분야별로 자세히</p>'+
        '<h2>정리에 필요한 것 전부</h2>'+
        '<p>어느 분야에 무엇이 있는지 먼저 보고 싶으시면 펼쳐 보세요. '+
          '고르시는 것은 아래에서 하시면 됩니다.</p>'+
      '</div>'+
      FoldAll("cl-all", "분야 "+all.length+"개 펼쳐 보기", "접기")+
      '<div class="cat-g cat-g4 is-fold-all" id="cl-all">'+
        all.map(function(c){ return CatCard(c, i); }).join("")+
      '</div>'+
    '</div></section>';
  }

  var g = amCloseCatsFor(sel.key, i);
  return pick + (sel.key === "lost" ? CloseAsk(base) : "") +
  '<section class="sec"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">고르신 것에 맞춰</p>'+
      '<h2>'+esc(sel.name.replace(/[.?]$/, ""))+' — 이것부터입니다</h2>'+
      '<p>'+esc(sel.lead)+'</p>'+
    '</div>'+
    '<div class="cat-g cat-g4">'+
      g.hit.map(function(c){ return CatCard(c, i); }).join("")+
    '</div>'+

    (g.rest.length
      ? '<div class="sec-hd sec-hd-sub sec-hd-c">'+
          '<h2 class="pg-h2">나머지도 그대로 있습니다</h2>'+
          '<p>해당 없으면 건너뛰셔도 됩니다.</p>'+
        '</div>'+
        FoldAll("cl-rest", "나머지 "+g.rest.length+"개 보기", "접기")+
        '<div class="cat-g cat-g4 is-fold-all" id="cl-rest">'+
          g.rest.map(function(c){ return CatCard(c, i); }).join("")+
        '</div>'
      : "")+

  '</div></section>';
}

var CLOSE_PROC = {
  pass:  { key:"acq-out",   kicker:"TRANSFER PROCESS",
           title:"매장을 넘길 때는 이 순서입니다",
           lead:"통째로 넘기면 철거비와 원상복구가 줄어듭니다. 조건부터 정합니다.",
           note:"매물에 적는 평수 · 보증금 · 월세 · 권리금 · 매출은 사장님이 적으신 값으로 나갑니다 — 저희가 확인하거나 보증하는 값이 아닙니다." },
  money: { key:"asset-out", kicker:"ASSET PROCESS",
           title:"시설 · 장비를 정리할 때는 이 순서입니다",
           lead:"버리면 비용이고 넘기면 돈입니다. 무엇이 남는지부터 적습니다.",
           note:"리스 · 할부 · 렌탈이 남은 장비는 내 것이 아닙니다 — 계약서부터 확인하세요." },
  fast:  { key:"closing",   kicker:"CLOSING PROCESS",
           title:"완전히 정리할 때는 이 순서입니다",
           lead:"기한이 있는 것이 여럿이라 순서가 곧 돈입니다.",
           note:"통째로 넘길 수 있으면 철거비와 원상복구가 줄어듭니다 — 일곱째 걸음을 먼저 보셔도 됩니다." }
};

function StaffNote(){
  if(nowQS("staff") !== "1") return "";
  return '<section class="sec sec-white"><div class="w">'+StaffNoteBox()+'</div></section>';
}
function StaffNoteBox(){
  if(nowQS("staff") !== "1") return "";
  return '<div class="note-box">'+
      '<b>직원이 계시면 기한부터 보세요.</b>'+
      '<p>해고예고 · 퇴직금 · 4대보험 상실 신고는 날짜가 정해져 있습니다. '+
        '아래 순서를 다 읽기 전에 먼저 확인하실 자리입니다.</p>'+
      '<p class="row-cta">'+
        '<a class="btn btn-b btn-sm" href="/content/pyeeop-jigwon-jeongri">'+
          '정리할 때 직원 — 무엇을 언제'+icon("arrow",15)+'</a>'+
        '<a class="btn btn-o btn-sm" href="/providers/labor">노무 전문가 찾기</a>'+
      '</p>'+
    '</div>';
}
function ClosingProcess(ind, bare, opened){
  var w = nowQS("w");

  var o = CLOSE_PROC[w] || CLOSE_PROC.fast;
  var n = amProcess(o.key).length;

  if(bare){
    return '<div class="stD hfl-road">'+
      '<div class="sec-hd sec-hd-sub"><h3 class="pg-h2">'+esc(o.title)+'</h3>'+
        '<p>'+esc(n + "걸음입니다. " + o.lead)+' 걸음마다 꼭 확인할 것과 기한을 적어 두었습니다.</p></div>'+
      StaffNoteBox()+
      FoldAll("cl-road", "자세한 정리 순서 "+n+"걸음 보기", "접기", "", !!opened)+
      '<div class="'+(opened ? "" : "is-fold-all")+'" id="cl-road">'+
        ProcessBand({ key:o.key, bare:true, industry:"", note:o.note })+
      '</div></div>';
  }
  return StaffNote() +
    '<section class="sec sec-white stD"><div class="w">'+
      '<div class="sec-hd sec-hd-c">'+
        '<p class="eyebrow">'+esc(o.kicker)+'</p>'+
        '<h2>'+esc((ind ? ind.name + " — " : "") + o.title)+'</h2>'+
        '<p>'+esc(n + "걸음입니다. " + o.lead)+' '+
          '<b>여기는 읽는 자리이고 신청은 위에서 합니다.</b></p>'+
      '</div>'+
      FoldAll("cl-road", "정리 순서 "+n+"걸음 보기", "접기")+
      '<div class="is-fold-all" id="cl-road">'+
        ProcessBand({ key:o.key, bare:true, industry: ind ? ind.key : "",
                      note:o.note })+
      '</div>'+
    '</div></section>';
}

var CLOSE_ASK = [
  { k:"open",  q:"지금도 영업 중이신가요?" },
  { k:"lease", q:"임대차 계약이 아직 남아 있나요?" },
  { k:"hand",  q:"매장을 넘길 생각이 있으신가요?" },
  { k:"equip", q:"쓸 만한 시설 · 장비가 남아 있나요?" },

  { k:"staff", q:"직원이 있으신가요?" }
];
window.closeAskGo = function(base){
  var on = {};
  CLOSE_ASK.forEach(function(a){
    var e = document.getElementById("ask-" + a.k);
    on[a.k] = !!(e && e.checked);
  });

  var w = on.hand ? "pass" : (on.equip ? "money" : "fast");

  var sit = !!document.getElementById("sit");
  go(base + "?w=" + encodeURIComponent(w) + (on.staff ? "&staff=1" : ""), sit ? { keepScroll:true, focus:"sit-res" } : {});
};
function CloseAsk(base, bare){
  return (bare ? '<div class="cask cask-in">' : '<section class="sec sec-white cask"><div class="w">')+
    '<div class="sec-hd">'+
      '<p class="eyebrow">짧게 네 가지만</p>'+
      '<h2>지금 상황을 알려 주시면 순서를 맞춰 드립니다</h2>'+
      '<p>해당하는 것만 체크하세요. 모르시는 것은 비워 두셔도 됩니다 — '+
        '비운 칸을 저희가 추측하지 않습니다.</p>'+
    '</div>'+
    '<ul class="cask-l">'+CLOSE_ASK.map(function(a){
      return '<li><label class="cask-i" for="ask-'+esc(a.k)+'">'+
        '<input type="checkbox" id="ask-'+esc(a.k)+'">'+
        '<span>'+esc(a.q)+'</span></label></li>';
    }).join("")+'</ul>'+
    '<p class="row-cta"><button type="button" class="btn btn-b btn-lg" '+
      'onclick="closeAskGo(\''+esc(base)+'\')">맞는 순서 보기'+icon("arrow",18)+'</button></p>'+

    '<p class="sec-note">'+icon("lock",15)+

      ' 체크하신 내용은 <b>아무 데도 저장되지 않습니다.</b> 어느 순서를 '+
      '먼저 보여 드릴지 고르는 데에만 씁니다.</p>'+
  (bare ? '</div>' : '</div></section>');
}

function PageClosureIndustry(ind){
  return PgHero({
    crumb: Crumb([["폐업","/closure"],[ind.name]]),
    kicker:"CLOSE · " + ind.name,

    h1raw:esc(ind.name)+" 정리를<br class=\"br-m\"> 준비하고 계시네요.",
    lead:"순서가 있는 일입니다. 지금부터 필요한 차례와 걸음마다 꼭 확인할 것을 보여 드립니다.",

    photo:picKey("ind", ind.key),
    cta:'<a class="btn btn-b btn-lg" href="'+esc("/quote?mode=close&i=" + encodeURIComponent(ind.key))+'">'+
        '폐업·철거 상담 신청'+icon("arrow",18)+'</a>'+

        '<a class="btn btn-o btn-lg" href="/sell?t=asset&amp;i='+encodeURIComponent(ind.key)+'">'+
        '집기 팔기</a>'
  })+

  ClosingProcess(ind)+
  (ind.equip && ind.equip.length ? SellBand(ind) : "")+
  WantBand(ind)+
  BridgeFor(ind, "close")+
  ReadBand({ side:"close", industry:ind.key,
             title:"정리할 때 자주 막히는 것" })+
  ClosureHelpBand();
}

function SellBand(ind){
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">'+esc(ind.name)+' 정리</p>'+
      '<h2>이 장비들은 버리지 마세요</h2>'+
      '<p>같은 업종을 준비하는 사장님이 찾습니다. 개별로도, 일괄로도, '+
        '시설 전체 인수로도 넘길 수 있는 것들입니다.</p>'+
    '</div>'+
    '<ul class="chip-g">'+ind.equip.map(function(e){
      return '<li><a class="chip" href="/assets?i='+encodeURIComponent(ind.key)+
        '&s='+encodeURIComponent(e.key)+'">'+esc(e.name)+'</a></li>';
    }).join("")+
    (ind.stock||[]).map(function(s){
      return '<li><a class="chip chip-2" href="/assets?i='+encodeURIComponent(ind.key)+
        '&c=stock">'+esc(s)+'</a></li>';
    }).join("")+'</ul>'+
  '</div></section>';
}

function BridgeFor(ind, side){
  var m = amMatchForStartup(ind.key, "");
  var n = m.stores.length + m.assets.length;
  if(side === "start"){
    if(!n) return "";
    return '<section class="sec"><div class="w band-cta band-cta-b">'+
      '<div><p class="eyebrow">창업 ↔ 폐업</p>'+
        '<h2>정리하시는 '+esc(ind.name)+'에서 나온 것</h2>'+
        '<p class="lead">지금 '+n+'건이 올라와 있습니다. 새로 사는 것보다 싸고, '+
          '시설을 그대로 인수하면 공사 기간이 줄어듭니다.</p></div>'+
      '<a class="btn btn-b btn-lg" href="/assets?i='+encodeURIComponent(ind.key)+'">'+
        '보러 가기'+icon("arrow",18)+'</a>'+
    '</div></section>';
  }
  return '<section class="sec"><div class="w band-cta band-cta-b">'+
    '<div><p class="eyebrow">창업 ↔ 폐업</p>'+
      '<h2>한 사장님의 끝이 다른 사장님의 시작이 됩니다</h2>'+
      '<p class="lead">점포 · 시설 · 집기 · 재고를 올려 두시면 같은 업종을 '+
        '준비하는 사장님에게 보입니다. 등록은 무료입니다.</p></div>'+
    '<a class="btn btn-b btn-lg" href="/assets?i='+encodeURIComponent(ind.key)+'">'+
      '내놓기'+icon("arrow",18)+'</a>'+
  '</div></section>';
}

function StartupHelpBand(){
  return '<section class="sec sec-white"><div class="w help-g">'+

    HelpCard("doc","무엇부터 할지 모르겠다면","신청 내용을 확인한 뒤 상담할 업체를 안내합니다. 연락처는 전달에 동의하신 뒤에 공유합니다.","/quote","견적 요청하기", ' data-cta="on" data-cta-form="quote" hidden')+
    HelpCard("doc","무엇부터 할지 모르겠다면","지금은 견적 접수를 받지 않습니다. 접수 방법과 지금 쓰실 수 있는 길을 확인하세요.","/intake","접수 안내 보기", ' data-cta="off" data-cta-form="quote"')+
    HelpCard("won","돈이 걱정이라면","창업자금과 정책자금 중 조건에 맞는 것을 모아 둡니다.","/support","지원사업 보기")+
    HelpCard("book","먼저 알아보고 싶다면","창업비용 · 권리금 · 인허가처럼 실제로 막히는 것만 정리했습니다.","/content","정보 보기")+
  '</div></section>';
}
function ClosureHelpBand(){
  return '<section class="sec sec-white"><div class="w help-g">'+
    HelpCard("list","순서를 모르겠다면","폐업 절차와 필요서류, 기한이 있는 것부터 정리했습니다.","/c/process","폐업 절차 보기")+
    HelpCard("badge","지원을 받으실 수 있는지","철거비 지원처럼 조건만 맞으면 신청할 수 있는 것이 있습니다.","/support","폐업지원 보기")+

    HelpCard("doc","여러 곳 견적을 한 번에","철거 · 원상복구 · 폐기물처럼 필요한 것을 한곳에서 함께 고릅니다.","/closure","필요한 것 고르기",
      ' onclick="return hhGoJump(\'/closure\',\'pick\')"')+
  '</div></section>';
}
function HelpCard(ic, t, p, to, label, attr){
  return '<a class="help" href="'+esc(to)+'"'+(attr || "")+'>'+
    '<span class="help-ic">'+icon(ic,20)+'</span>'+
    '<b>'+esc(t)+'</b><span class="help-p">'+esc(p)+'</span>'+
    '<span class="help-go">'+esc(label)+icon("arrow",15)+'</span></a>';
}

function PageCat(cat){
  var side = amCatSide(cat.key);
  var ind  = nowQS("i");
  var items = amCatItems(cat, ind);
  return PgHero({
    crumb: Crumb([[side === "start" ? "창업" : "폐업", side === "start" ? "/startup" : "/closure"],[cat.name]]),
    kicker:(side === "start" ? "START" : "CLOSE") + " · " + cat.lead,
    h1:cat.name,
    lead:cat.desc,

    photo:picKey("cat", cat.key)
  })+
  '<section class="sec sec-white"><div class="w">'+
    (items.length
      ? '<ul class="chip-g">'+items.map(function(i){
          var to = i.to || (cat.to || "");
          return '<li>'+(to
            ? '<a class="chip" href="'+esc(to)+'">'+esc(i.name)+'</a>'
            : '<span class="chip chip-flat">'+esc(i.name)+'</span>')+'</li>';
        }).join("")+'</ul>'
      : "")+
    Empty({
      icon:cat.icon,
      title:"아직 여기에 올라온 것이 없습니다",
      text:"실제 업체와 자료가 확인된 것만 올립니다. 그동안에는 견적 요청 화면에서 "+
           "지금 접수를 받는지 확인하실 수 있습니다.",
      cta:'<a class="btn btn-b" href="'+esc(quoteTo({cat:cat.key,industry:ind,side:side}))+'">'+
          '견적 요청하기'+icon("arrow",16)+'</a>'+
          '<a class="btn btn-o" href="/join">이 분야 업체라면 입점하기</a>'
    })+
  '</div></section>'+

  SvcPageBands(cat, items)+

  ReadBand({ cat:cat.key, side:side, industry:ind,
             title:cat.name+"에서 자주 막히는 것" });
}

function PageStage(st){
  var cats = amStageCats(st);
  var ind  = nowQS("i");

  var n = cats.reduce(function(a, c){ return a + amCatItems(c, ind).length; }, 0);
  var side = (st.side === "both") ? "" : st.side;
  return PgHero({
    crumb: Crumb([["사업 단계","/"],[st.name]]),
    kicker:"STEP " + st.no + " · " + st.sub,
    h1:st.name,

    lead:st.lead + " 이 단계에 필요한 분야 " + cats.length +
         (n ? "가지와 세부 서비스 " + n + "가지를 모았습니다." : "가지를 모았습니다."),
    cta:'<a class="btn btn-b btn-lg" href="'+esc(quoteTo({industry:ind, side:side || "start"}))+'">'+
        '한 번에 견적 요청'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-o btn-lg" href="/join">이 분야 업체라면 입점하기</a>'
  })+
  '<section class="sec sec-white"><div class="w">'+
    '<ul class="cat-g">'+
      cats.map(function(c){ return '<li>'+CatCard(c, ind)+'</li>'; }).join("")+

      (st.extra || []).map(function(x){
        return '<li><a class="cat" href="'+esc(x.to)+'">'+
          '<span class="cat-ic">'+icon(x.icon,22)+'</span>'+
          '<b>'+esc(x.name)+'</b>'+
          '<span class="cat-l">'+esc(x.lead)+'</span>'+
          '<span class="cat-go" aria-hidden="true">'+icon("arrow",16)+'</span>'+
        '</a></li>'; }).join("")+
    '</ul>'+
  '</div></section>'+

  StageNear(st)+
  ReadBand({ side:side, industry:ind,
             title:st.name+"에서 자주 막히는 것" });
}

function StageNear(st){
  var L = (window.AM_STAGES || []);
  var i = L.indexOf(st);
  if(i < 0) return "";
  var near = [L[i-1], L[i+1]].filter(Boolean);
  if(!near.length) return "";
  return '<section class="sec sec-cream"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">이 앞뒤로는</p>'+
      '<h2>사업은 한 단계에서 끝나지 않습니다</h2></div>'+

    '<ul class="mstg-g mstg-g-near">'+near.map(function(s){
      return '<li>'+StageCard(s)+'</li>'; }).join("")+'</ul>'+
  '</div></section>';
}

function StepBand(ind){
  var steps = (window.AM_START_STEPS || []);
  if(!steps.length) return "";
  var i = ind ? ind.key : "";
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+

      '<p class="eyebrow">분야로 찾기</p>'+
      '<h2>'+(ind ? esc(ind.name)+' 창업에 필요한 분야' : '창업에 필요한 분야 전부')+'</h2>'+
      '<p>분류를 외우실 필요 없습니다. 지금 하실 단계만 보세요 — '+
        '필요 없는 것은 건너뛰셔도 됩니다.</p>'+
    '</div>'+
    '<ol class="stp-l">'+ steps.map(function(st){
      var cs = (window.amStepCats ? amStepCats(st, i) : []);

      if(!cs.length) return "";
      return '<li class="stp">'+
        '<div class="stp-h">'+
          '<span class="stp-n">STEP '+esc(st.n)+'</span>'+
          '<b class="stp-t">'+esc(st.name)+'</b>'+
          '<span class="stp-d">'+esc(st.lead)+'</span>'+
        '</div>'+
        '<div class="stp-c">'+ cs.map(function(c){
          var items = (window.amCatItems ? amCatItems(c, i) : []).slice(0, 5);
          return '<a class="stp-i'+tn(c.tone)+'" href="'+esc(catTo(c))+
            (i ? '?i='+encodeURIComponent(i) : '')+'">'+
            '<span class="stp-i-ic">'+icon(c.icon,20)+'</span>'+
            '<b>'+esc(c.name)+'</b>'+

            '<span class="stp-i-s">'+
              (items.length
                ? items.map(function(x){ return esc(x.name); }).join(" · ")
                : esc(c.lead || ""))+'</span>'+
            '<span class="stp-i-go" aria-hidden="true">'+icon("arrow",15)+'</span>'+
          '</a>';
        }).join("")+'</div>'+
      '</li>';
    }).join("")+'</ol>'+
  '</div></section>';
}

function sitSteps(key, n){
  return (typeof amProcess === "function" ? amProcess(key) : []).slice(0, n || 3).map(function(s){ return [s.name, s.lead || ""]; });
}
function sitIds(L){ return (L || []).filter(function(x){ return typeof amPickOne === "function" && amPickOne(x); }); }

window.startSitGo = function(){
  var i = $("sit-i") ? $("sit-i").value : "", how = nowQS("how");
  var q = []; if(i) q.push("i=" + encodeURIComponent(i)); if(how) q.push("how=" + encodeURIComponent(how));
  go("/startup" + (q.length ? "?" + q.join("&") : ""), { keepScroll:true, focus:how ? "sit-res" : "sit" });
};
function StartSit(ind){
  var how = nowQS("how");
  var indOk = !!(ind && typeof amIndustry === "function" && amIndustry(ind));
  var indN = indOk ? amIndustryName(ind) : "";
  var iq = indOk ? "?i=" + encodeURIComponent(ind) : "", ia = indOk ? "&i=" + encodeURIComponent(ind) : "";
  return SitFlow({ id:"sit", key:"how", base:"/startup", keep:{ i:indOk ? ind : "" }, side:"start",
    tone:"sec-white", kicker:"창업 시작하기", title:"어떻게 시작하세요?",
    lead:"고르시면 바로 아래에 지금 할 일과 다음 행동이 나옵니다. 업종을 같이 고르시면 그 업종 기준으로 바뀝니다.",
    sel:(how === "new" || how === "take") ? how : "",
    opts:[{ k:"new", b:"새로 창업", d:"빈 자리에 내 매장을 처음부터", ph:"insu-startup", ia:"store" },
          { k:"take", b:"기존 매장 인수", d:"영업 중인 매장을 넘겨받아 시작", ph:"kind-take", ia:"handover" }],
    extra:'<div class="sitf-ind"><label for="sit-i">업종</label>'+
      IndustrySelect("sit-i", indOk ? ind : "", "startSitGo()", "업종을 골라 주세요")+
      (indOk ? '<span class="sitf-ind-on">'+icon("check",14)+' '+esc(indN)+' 기준</span>' : '')+'</div>',
    res:function(k){
      var take = k === "take";
      return {
        title:(indN ? indN + " · " : "") + (take ? "기존 매장 인수 — 지금 할 일" : "새로 창업 — 지금 할 일"),
        lead:take ? "인수는 들어가는 돈보다 넘겨받는 조건(권리금 · 임대차 · 시설)을 먼저 확인하는 일입니다."
                  : "자리 · 예산 · 업종 조건을 먼저 정리하면 업체 견적이 정확해집니다.",
        todo:sitSteps(take ? "acq-in" : "startup", 3),
        pick:{ side:"start", title:"맡길 서비스 고르기",
          ids:sitIds(take ? ["law/lease","transfer/premium","repair/check-up","interior/interior","it/pos","admin/tax-agent"]
                          : (typeof amPickTopIds === "function" ? amPickTopIds("startup", indOk ? ind : "") : [])) },
        main:take ? { href:"/tools/vs" + iq, t:"신규 vs 인수 비용 비교", ic:"calc" }
                  : { href:"/tools/cost" + iq, t:"창업비 계산하기", ic:"calc" },
        more:(take ? [{ href:"/stores" + iq, t:"인수 가능한 매장 보기", ic:"search" },
                      { href:"/providers/law" + iq, t:"계약 · 법률 업체 보기" }]
                   : [{ href:"/providers/interior" + iq, t:"인테리어 업체 보기", ic:"search" },
                      { href:"/providers" + iq, t:"분야별 업체 전체" }])
          .concat([{ href:indOk ? "/startup/" + encodeURIComponent(ind) + (take ? "?how=take" : "") : "#st-ig",
                     t:indOk ? indN + " 준비 순서 전체" : "업종별 준비 순서" }])
      };
    } });
}

function CloseSit(){
  var w = nowQS("w");
  var CQ = "/quote?mode=close&from=closure-sit";
  return SitFlow({ id:"sit", key:"w", base:"/closure", side:"close",
    tone:"sec-white", kicker:"폐업 · 정리 시작하기", title:"지금 어떤 상황이세요?",
    lead:"정리하기 전에 넘길 수 있는 것부터 확인하면 철거비와 원상복구비가 줄어듭니다.",
    sel:["pass","money","fast","lost"].indexOf(w) >= 0 ? w : "",

    opts:[{ k:"fast", b:"철거가 급해요", d:"전체 철거 · 상가 원상복구를 한 번에", ph:"insu-closure", ia:"demolish" },
          { k:"money", b:"집기만 정리할래요", d:"쓸 만한 장비 · 가구 처분", ph:"as-furniture", ia:"equip" },
          { k:"pass", b:"매장을 넘기고 싶어요", d:"권리금 · 시설째 다음 사장님께", ph:"kind-pass", ia:"handover" },
          { k:"lost", b:"아직 모르겠어요", d:"다섯 가지만 답하면 길을 알려 드려요", ph:"kp-cl-pro-consult", ia:"bulb" }],
    res:function(k){
      if(k === "pass") return { title:"매장을 넘기고 싶어요 — 양도 준비",
        lead:"양도가 되면 철거도 원상복구도 하지 않을 수 있습니다. 넘길 조건부터 정리하세요.",
        todo:sitSteps("acq-out", 3),
        pick:{ side:"close", ids:sitIds(["transfer/store-transfer","asset/kitchen-eq","asset/furniture","tax/close-report"]) },
        main:{ href:"/sell", t:"매장 내놓기 등록", ic:"handover", gate:"sell" }, mainFirst:true,
        more:[{ href:"/tools/premium", t:"권리금 따져 보기", ic:"calc" }, { href:"/transfer?t=out", t:"넘기는 순서 전체" }] };
      if(k === "money") return { title:"집기만 정리할래요 — 품목부터 고르세요",
        lead:"붙박이(떼면 못 쓰는 것)와 떼어 옮길 수 있는 것을 나누면 팔 것과 버릴 것이 갈립니다.",
        todo:sitSteps("asset-out", 3),
        pick:{ side:"close", ids:sitIds(["asset/kitchen-eq","asset/fridge","asset/furniture","waste/biz-waste"]) },
        main:{ href:"/assets?p=pick", t:"처분할 집기 고르기", ic:"equip" },
        more:[{ href:"/sell?t=asset", t:"집기 팔기" }, { href:"/tools/closecost", t:"정리 비용 계산" }] };
      if(k === "fast") return { title:"철거가 급해요 — 전체 철거 · 원상복구를 한 신청에",
        lead:"전체 철거와 상가 원상복구를 바로 아래에서 함께 고르시면 한 번의 신청(접수번호 하나)에 같이 담깁니다.",
        todo:sitSteps("closing", 4).slice(1),
        pick:{ side:"close", title:"맡길 정리 서비스 고르기",
          ids:sitIds(["demolish/full","restore/shop-restore","demolish/partial","demolish/sign","waste/biz-waste","asset/kitchen-eq"]),
          note:"철거와 원상복구를 함께 고르시면 한 신청에 담기고, 업체는 서비스마다 따로 연결해 드립니다." },
        main:{ href:"/tools/closecost", t:"폐업 예상비용 계산", ic:"calc" },
        more:[{ href:"/tools/close", t:"폐업 체크리스트" }, { href:"/providers/demolish", t:"철거 업체 보기" }] };
      return { title:"아직 모르겠어요 — 먼저 다섯 가지만 확인해요",
        lead:"영업 중인지 · 임대차가 남았는지 · 넘길 생각이 있는지 · 쓸 만한 시설이 있는지 · 직원이 있는지로 길이 갈립니다. 적으신 것은 저장하지 않습니다.",
        todo:[["넘길 수 있는지","양도가 되면 철거 · 원상복구가 줄어듭니다"],["남은 계약","임대차 · 렌탈 · 통신 계약을 확인합니다"],["정리 비용","철거 · 원상복구 · 폐기물을 미리 따져 봅니다"]],
        more:[{ href:CQ, t:"상황만 적어 상담 신청" }, { href:"/tools/close", t:"폐업 체크리스트" }],

        after:CloseAsk("/closure", true) };
    } });
}

var STARTUP_PACKAGE_THUMBNAILS = [
  [/쇼케이스|진열장|냉동 평대|온장고|온장 진열/, "display-case"],
  [/냉장고|냉동고|냉장·냉동 보관|숙성고|와인셀러/, "refrigerator"],
  [/제빙|얼음|아이스빈/, "ice-maker"],
  [/그라인더/, "grinder"],
  [/에스프레소|탬퍼|넉박스|스팀 피처|드리퍼|정수 필터/, "coffee"],
  [/세척|싱크|급배수|온수기|수전|정수기/, "sink"],
  [/후드|덕트|환기|배기/, "hood"],
  [/튀김기|튀김유|오일 보관/, "fryer"],
  [/오븐|발효기|제빵 팬|전자레인지/, "oven"],
  [/반죽|도우|믹서|블렌더|제면/, "mixer"],
  [/레인지|인덕션|화로|조리기|볶이|삶는 기계/, "cooktop"],
  [/가스|밥솥|보온|육수|국솥|도마|칼|팬|식기|밧드|웍|육절|진공포장|절단/, "cookware"],
  [/와인|칵테일|디캔터|스피드랙|맥주|케그|셰이커|글라스|유리잔|오프너/, "barware"],
  [/POS|단말기|결제기|바코드|키오스크|스캐너|프린터|출입|공유기|잠금|태그/, "terminal"],
  [/저울|온도계|온도 기록/, "scale"],
  [/배송|포장|출고|보냉|아이스팩|완충|박스|테이프|밀봉/, "packing"],
  [/샴푸/, "shampoo-chair"],
  [/염색|펌기|미용 가위|미용가위|클리퍼|드라이어|트리머|커트보|핀셋|브러시|빗/, "salon-tools"],
  [/네일|젤 램프|집진기|니퍼|페디/, "nail-station"],
  [/시술 베드|관리 베드|시술 조명|스툴|화장품/, "beauty-bed"],
  [/시술 의자|이발 의자|시술대|메이크업 거울/, "salon-chair"],
  [/리포머|캐딜락|바렐|필라테스/, "reformer"],
  [/러닝머신|로잉머신|자전거/, "treadmill"],
  [/덤벨|벤치|파워랙|바벨|프레스|케이블 머신|스트레칭|운동|중량/, "weights"],
  [/미용 테이블|반려동물 욕조/, "grooming"],
  [/케이지|급수기|급식기|배변|펜스|돌봄 공간|격리 공간/, "pet-care"],
  [/학생|교사|교구|교재|화이트보드|출결|프로젝터|이젤|전자피아노/, "classroom"],
  [/촬영|카메라|삼각대|마이크|조명|헤드폰/, "studio"],
  [/모니터|PC|문서|네트워크|사무|충전|멀티탭|복합기|파쇄기|화상회의|업무/, "office"],
  [/세탁기|건조기|세제|빨래/, "laundry"],
  [/침대|매트리스|침구|린넨|객실|수하물|욕실|타월/, "hotel"],
  [/청소|소독|폐기물|수거통|위생|행주/, "cleaning"],
  [/작업대|테이블형|카운터|데스크|접수대|트롤리/, "worktable"],
  [/진열|행거|마네킹|가격표|상품용|상품 관리/, "retail-shelf"],
  [/선반|보관|수납|사물함|진열대|신발장|랙/, "shelving"],
  [/의자|테이블|좌석|거울|칸막이|바닥|펜스/, "furniture"]
];

var STARTUP_PACKAGE_INDUSTRY_IMAGE = {
  restaurant:"cookware", cafe:"coffee", bar:"barware", hair:"salon-tools",
  beauty:"beauty-bed", gym:"weights", academy:"classroom", pet:"pet-care",
  retail:"retail-shelf", unmanned:"terminal", stay:"hotel", office:"office",
  online:"packing", etc:"worktable"
};

function startupPackageThumb(name, industry, known){
  var photo = STARTUP_PACKAGE_THUMBNAILS.find(function(entry){ return entry[0].test(name); });
  var image = photo ? photo[1] : (known ? STARTUP_PACKAGE_INDUSTRY_IMAGE[industry] : "");
  if(!image) return '<span class="sw-package-thumb" aria-hidden="true">'+icon("box",24)+'</span>';
  return '<img class="sw-package-thumb" src="/img/package/'+image+'.webp" alt="" width="80" height="80" loading="lazy" decoding="async">';
}

function StartupPackage(ind){
  var catalog = window.AM_STARTUP_PACKAGES[ind.key] || window.AM_STARTUP_PACKAGES.etc;
  var references = window.AM_STARTUP_PACKAGE_SOURCES;
  var optionGroups = Object.assign({"기본 품목 다시 담기":catalog.base}, catalog.options);
  var options = Object.keys(optionGroups).map(function(group){
    return '<div class="sw-package-group"><strong>'+esc(group)+'</strong><div class="sw-planner-btns">'+
      optionGroups[group].split("|").map(function(name){
        return '<button class="btn btn-o" type="button" data-package-option="'+esc(name)+'">'+startupPackageThumb(name, ind.key, true)+'<span>'+esc(name)+'</span><span data-option-action aria-hidden="true">+</span></button>';
      }).join("")+'</div></div>';
  }).join("");
  var sources = catalog.sources.concat(["ksic","disclosure"]).map(function(id){
    var source = references[id];
    return '<li><a href="'+esc(source[1])+'" target="_blank" rel="noopener">'+esc(source[0])+'</a></li>';
  }).join("");
  return '<section class="sec sw-package-section"><div class="w"><div class="sw-planner sw-package-white" id="startup-package" data-ind="'+esc(ind.key)+'" data-items="'+esc(JSON.stringify(catalog.base.split("|")))+'">'+
    '<header class="sw-package-header"><a class="sw-package-change" href="/startup#st-ig" data-focus="st-ig">'+icon("chev",14)+' 다른 업종 선택</a><h2>'+esc(ind.name)+' 맞춤 창업 패키지</h2><p>기본 품목에서 필요 없는 집기는 빼고, 필요한 집기와 수량·예상 단가를 직접 조정하세요.</p><div class="sw-package-head-actions"><button type="button" class="btn btn-o" data-package-open-options>+ 품목 추가 · 다시 담기</button><a class="sw-package-budget-link" href="#startup-package-estimate">예상 예산 보기 '+icon("chevd",14)+'</a></div></header>'+
    '<div class="sw-package-layout"><div class="sw-package-list">'+
      '<div class="sw-package-list-head"><h3>선택한 집기 <span data-package-count></span></h3><button class="sw-package-reset" type="button" data-package-reset>기본 구성 복원</button></div>'+
      '<div data-package-rows></div><p class="sw-package-caption">집기 사진은 AI 참고 이미지입니다.</p>'+
      '<details class="sw-package-options" id="startup-package-options"><summary>기본 품목 다시 담기 · 운영 방식별 추가 품목</summary>'+options+'</details>'+
      '<form data-package-add><label>직접 추가할 품목 <input name="item" required maxlength="60" placeholder="예: 배송·설치비"></label> <button class="btn btn-o">품목 추가</button></form>'+
      '<p data-package-status role="status"></p>'+
    '</div><aside class="sw-package-estimate" id="startup-package-estimate" aria-label="예상 예산">'+
      '<h3>예상 예산</h3><div aria-live="polite"><strong data-package-total></strong><p data-package-unpriced></p></div>'+
      '<p class="sw-package-price-note">입력한 단가 기준으로 계산합니다. 배송·설치비는 품목으로 추가할 수 있습니다.</p>'+
      '<a class="btn btn-b sw-package-quote" data-package-quote href="/quote?side=start&sv=equip&package=1&i='+encodeURIComponent(ind.key)+'">이 구성으로 장비 견적 요청 '+icon("arrow",16)+'</a>'+
      '<a class="sw-package-support" href="/support?side=start">창업 지원사업 보기</a>'+
    '</aside></div>'+
    '<details class="sw-package-options sw-package-sources"><summary>시설 기준과 조사 출처</summary><ul>'+sources+'</ul></details>'+
    '</div></div></section>';
}

function startupPackageRead(industry){
  try {
    var saved = JSON.parse(localStorage.getItem("storeway-startup-package:" + industry));
    if(Array.isArray(saved) && saved.length <= 40 && saved.every(function(item){
      return item && typeof item.name === "string" && Number.isInteger(item.qty) && item.qty >= 1 && item.qty <= 999 &&
        (item.price === null || Number.isInteger(item.price) && item.price >= 0 && item.price <= 1000000000);
    })) return saved;
  } catch(e) {}
  return null;
}

function startupPackageMemo(industry){
  if(!industry || nowQS("package") !== "1") return "";
  var items = startupPackageRead(industry);
  if(!items || !items.length) return "";
  return "창업 패키지 견적 요청\n" + items.map(function(item){
    return item.name.slice(0,60) + " × " + item.qty + (item.price === null ? "" : " (예상 단가 " + item.price.toLocaleString("ko-KR") + "원)");
  }).join("\n");
}

function startupPackageMount(){
  var planner = document.getElementById("startup-package");
  if(!planner) return;
  var key = "storeway-startup-package:" + planner.dataset.ind;
  var rows = planner.querySelector("[data-package-rows]");
  var total = planner.querySelector("[data-package-total]");
  var unpricedLabel = planner.querySelector("[data-package-unpriced]");
  var status = planner.querySelector("[data-package-status]");
  function defaults(){
    return JSON.parse(planner.dataset.items).map(function(name){ return {name:name, qty:1, price:null}; });
  }
  var items = startupPackageRead(planner.dataset.ind) || defaults();
  var options = Array.from(planner.querySelectorAll("[data-package-option]"));
  var catalogNames = new Set(defaults().map(function(item){ return item.name; }).concat(options.map(function(button){ return button.dataset.packageOption; })));
  var quote = planner.querySelector("[data-package-quote]");
  var mobileBar = document.querySelector(".cat-bar[data-catbar=start]");
  var mobileTotal = null;
  if(mobileBar){
    mobileBar.classList.add("sw-package-mobile-bar");
    mobileBar.insertAdjacentHTML("afterbegin",'<p class="cat-bar-t sw-package-mobile-summary" data-package-mobile-total></p><a class="btn btn-b sw-package-mobile-summary" href="#startup-package-estimate">내 패키지 예상 비용 보기 '+icon("arrow",16)+'</a>');
    mobileTotal = mobileBar.querySelector("[data-package-mobile-total]");
  }
  var optionPanel = planner.querySelector("#startup-package-options");
  planner.querySelector("[data-package-open-options]").addEventListener("click",function(){
    optionPanel.open = true;
    optionPanel.scrollIntoView({block:"start"});
    optionPanel.querySelector("summary").focus({preventScroll:true});
  });
  quote.addEventListener("click",function(event){
    save();
    if(!startupPackageRead(planner.dataset.ind)?.length){
      event.preventDefault();
      status.textContent = "품목을 저장할 수 없거나 선택한 품목이 없습니다. 다시 확인해 주세요.";
    }
  });
  function updateTotal(){
    var subtotal = items.reduce(function(sum,item){ return sum + (item.price || 0) * item.qty; },0);
    var unpriced = items.filter(function(item){ return item.price === null; }).length;
    quote.hidden = !items.length;
    planner.querySelector("[data-package-count]").textContent = items.length + "개";
    total.textContent = items.length && unpriced === items.length ? "견적 확인 필요" : subtotal.toLocaleString("ko-KR") + "원";
    unpricedLabel.textContent = unpriced ? "단가 미입력 " + unpriced + "개 품목은 견적 확인 필요 · 입력 금액만 합산" : "";
    if(mobileTotal) mobileTotal.textContent = "선택 집기 " + items.length + "개 · " + (unpriced === items.length && items.length ? "단가 미입력" : subtotal.toLocaleString("ko-KR") + "원" + (unpriced ? " (입력 금액)" : ""));
  }
  function save(){
    updateTotal();
    try {
      localStorage.setItem(key, JSON.stringify(items));
      status.textContent = "이 브라우저에 저장했습니다.";
    } catch(e) { status.textContent = "이 브라우저에 저장할 수 없습니다."; }
  }
  function draw(){
    rows.innerHTML = items.map(function(item,index){
      return '<div class="sw-planner-row" data-item="'+index+'"><div class="sw-package-item-name">'+startupPackageThumb(item.name, planner.dataset.ind, catalogNames.has(item.name))+'<strong>'+esc(item.name)+'</strong></div>'+
        '<label>수량 <input aria-label="'+esc(item.name)+' 수량" data-field="qty" type="number" inputmode="numeric" min="1" max="999" value="'+item.qty+'"></label>'+
        '<label>단가(원) <input aria-label="'+esc(item.name)+' 단가(원)" data-field="price" type="number" inputmode="numeric" min="0" max="1000000000" placeholder="미입력" value="'+(item.price === null ? "" : item.price)+'"></label>'+
        '<button class="btn btn-o" type="button" data-remove aria-label="'+esc(item.name)+' 빼기">빼기</button></div>';
    }).join("") || '<p class="sw-package-empty">선택한 품목이 없습니다. 아래 품목을 추가하거나 기본 구성을 복원해 주세요.</p>';
    options.forEach(function(button){
      var selected = items.some(function(item){return item.name === button.dataset.packageOption;});
      button.disabled = selected;
      button.setAttribute("aria-pressed",selected ? "true" : "false");
      button.querySelector("[data-option-action]").textContent = selected ? "추가됨" : "+";
      button.setAttribute("aria-label",button.dataset.packageOption + (selected ? " · 추가됨" : " 추가"));
    });
    updateTotal();
  }
  rows.addEventListener("input",function(event){
    var input = event.target, row = input.closest("[data-item]");
    if(!row || !input.dataset.field || !input.validity.valid || input.dataset.field === "qty" && !input.value) return;
    items[row.dataset.item][input.dataset.field] = input.value === "" ? null : Number(input.value);
    save();
  });
  rows.addEventListener("focusout",function(event){
    var input = event.target, row = input.closest("[data-item]");
    if(row && input.dataset.field) input.value = items[row.dataset.item][input.dataset.field] ?? "";
  });
  rows.addEventListener("click",function(event){
    var button = event.target.closest("[data-remove]");
    if(!button) return;
    items.splice(Number(button.closest("[data-item]").dataset.item),1);
    draw();
    save();
    (rows.querySelector("[data-remove]") || planner.querySelector("[name=item]")).focus();
  });
  function addItem(name){
    if(!name) return false;
    if(items.length >= 40){ status.textContent = "품목은 최대 40개까지 담을 수 있습니다."; return false; }
    if(items.some(function(item){return item.name === name;})){
      status.textContent = "이미 담긴 품목입니다. 목록에서 수량을 바꿀 수 있습니다.";
      return false;
    }
    items.push({name:name, qty:1, price:null});
    draw();
    save();
    return true;
  }
  options.forEach(function(button){
    button.addEventListener("click",function(){
      if(!addItem(button.dataset.packageOption)) return;
      (options.find(function(candidate){ return !candidate.disabled; }) ||
        planner.querySelector("[name=item]")).focus();
    });
  });
  planner.querySelector("[data-package-add]").addEventListener("submit",function(event){
    event.preventDefault();
    var input = event.target.elements.namedItem("item");
    if(addItem(input.value.trim())) input.value = "";
    input.focus();
  });
  planner.querySelector("[data-package-reset]").addEventListener("click",function(){
    if(!window.confirm("이 업종의 기본 구성으로 복원할까요? 입력한 품목과 단가가 초기화됩니다.")) return;
    items = defaults();
    draw();
    save();
  });
  draw();
}
