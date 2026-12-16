/* ════════════════════════════════════════════════════════════════════
   점포 · 상가 · 매장 양도 (§9 · §23) / 시설 · 집기 · 재고 (§24 · §25)

   **여기가 창업과 폐업이 만나는 자리입니다** (§34).

   ⚠️⚠️ **매물을 지어내지 않습니다.** 가짜 매물은 허위매물이고, 보고
   연락한 사람의 시간을 훔치는 일입니다. 지금 0 건이고 화면은 0 이라고
   말합니다.
   ⚠️ **중고거래 사이트처럼 보이게 만들지 마세요** (§54). 여기 올라오는
   것은 "쓰던 물건" 이 아니라 **사업을 정리하면서 나오는 자산**입니다.
   그래서 업종 · 평수 · 운영기간 · 시설 포함 여부를 같이 답니다.
   ⚠️ **부동산 매물사이트처럼 만들지 마세요** (§54). 지도와 목록이
   주인공이 아니라 **업종과 상황**이 주인공입니다.
   ⚠️ 매출 · 권리금은 **사장님이 적으신 값**입니다. 우리가 보증하지
   않습니다 — 화면에 그렇게 적습니다.
   ════════════════════════════════════════════════════════════════════ */

function PageStores(){
  var ind = nowQS("i"), reg = nowQS("r");
  mkLiveLoad("store");
  var lvS = (window.AM_LIVE || {}).store;
  var loaded = typeof amStores === "function" && Array.isArray(window.AM_STORES);
  var filters = {industry:ind || null,region:reg || null,kind:nowQS("kd") || null,withEquip:nowQS("eq")==="1"};
  (window.AM_STORE_RANGES || []).forEach(function(g){ filters[g.key]=nowQS(g.key); });
  var list = loaded ? amStores(filters) : [];
  var total = loaded ? amStores({}).length : 0;
  var active = mkActive("/stores");
  var direction = nowQS("t");
  var industry = ind && typeof amIndustry === "function" ? amIndustry(ind) : null;
  return '<section class="store-feed" aria-labelledby="store-feed-title"><div class="w">'+
    '<header class="store-feed-head"><h1 id="store-feed-title">매장 매물</h1>'+
      '<a class="btn btn-b" href="/sell'+(reg ? '?r='+encodeURIComponent(reg) : '')+'">글쓰기</a></header>'+
    '<div class="store-filter-box"><div class="store-filter-primary">'+
      RegionSelect("fil-r",reg,"mkGo('/stores')")+IndustrySelect("fil-i",ind,"mkGo('/stores')")+
      '<a class="btn btn-o" href="/my?v=records#saved-listings">찜한 매물 '+icon("chev",14)+'</a></div>'+
      '<details class="store-filter-more"'+(active.some(function(a){return a.k!=="i"&&a.k!=="r";})?' open':'')+'><summary>상세 조건 '+icon("sliders",16)+'</summary>'+
      '<div class="store-filter-grid">'+(window.AM_STORE_RANGES||[]).map(function(g){return mkRangeSel(g,nowQS(g.key),"/stores");}).join("")+
      '<select class="sel" id="fil-kd" aria-label="거래 유형" onchange="mkGo(\'/stores\')"><option value="">거래 유형 전체</option><option value="transfer"'+(nowQS("kd")==="transfer"?' selected':'')+'>매장 양도</option><option value="lease"'+(nowQS("kd")==="lease"?' selected':'')+'>임대</option></select>'+
      mkCk("eq","시설 포함",filters.withEquip,"/stores")+'</div></details>'+
      (active.length?'<div class="store-filter-active">'+active.map(function(a){return '<a class="chip" href="'+esc(a.href)+'" aria-label="'+esc(a.t)+' 조건 풀기">'+esc(a.t)+' ×</a>';}).join("")+'<a class="store-filter-reset" href="/stores">전체 초기화</a></div>':'')+
      '</div>'+
    mkHead(list.length,total,loaded&&lvS!=="wait"&&lvS!=="fail","매물")+
    (list.length ? mkLiveFail("store") : "")+
    (list.length
      ? '<ul class="store-feed-list">'+list.slice(0, amShown(list.length)).map(StoreFeedRow).join("")+'</ul>'+
        MoreBtn(list.length)
      : lvS === "wait" ? mkLiveWait("store")
      /* 2026-11-19 — 전체 0건과 거르개 결과 0건을 가릅니다 (같은 말이면 조건을 바꿔 볼지 말지를 모릅니다).
         ⚠️ 매물 수를 채우지 않습니다 — 0 은 0 입니다. */
      /* 2026-11-19 — 셋을 가릅니다: ① 불러오지 못함 ② 전체 0건 ③ 거르개 결과 0건.
         같은 말이면 조건을 바꿔 볼지, 기다릴지, 새로 불러올지를 모릅니다.
         ⚠️ 매물 수를 채우지 않습니다 — 0 은 0 입니다. */
      : MkZero({ path:"/stores", loaded:loaded && lvS !== "fail", live:"store", total:total, what:"매물", icon:"key",
          note:"매물에 적힌 값은 올리신 사장님이 적으신 값입니다.",
          reads: amContentsFor({ cat:"store", side:"start", industry:ind, limit:3 }),
          readTitle:"자리를 보러 가시기 전에",
          /* 2026-12-03 — '찾는 조건 남기기' 를 뺐습니다: 매물 찾기 요청을 받는 실제 경로가 없습니다
             (상가 · 점포는 고르개에서 내려놓은 분류 · 배정할 곳이 없음). 경로가 생기면 그때 둡니다. */
          buy:'<a class="btn btn-b" href="/content?j=startup&amp;cat=store">인수 계약 가이드</a>'+
              '<a class="btn btn-o" href="/tools/premium">권리금 계산하기</a>',
          sell:"" }))+
  '</div></section>'+
  '<div class="w simple-start-more" id="store-guide">'+
    '<p class="simple-start-tool"><a href="/tools/premium">권리금 계산</a> · <a href="/assets">중고집기 보기</a></p>'+
    StartDetailFold("매장 인수 준비", AcqProcess("in", industry), direction === "in")+
    StartDetailFold("매장 양도 준비", AcqPrep(industry)+AcqProcess("out", industry), direction === "out")+
    StartDetailFold("양도양수 상담", '<div id="pick">'+CategoryServices("transfer", [
      ["transfer/store-transfer","매장 양도·인수 상담"],["transfer/premium","권리금 상담"],
      ["law/lease","임대차 계약 검토"],["asset/furniture","시설 · 집기 인계"]
    ], ind)+'</div>', nowQS("p") === "pick" || location.hash === "#pick")+
  '</div>'+
  BridgeNote()+
  /* 자리를 보러 오신 분께 계약 전에 확인할 것을 냅니다 —
     이 화면이 `store` 분류의 진짜 주소라 `/c/store` 가 아니라
     여기에 붙습니다 */
  ReadBand({ cat:"store", side:"start", industry:ind,
             title:"계약 전에 확인하실 것" });
}

function StoreFeedRow(store){
  var region = amRegionName(store.region, store.gu);
  var industry = store.industry ? amIndustryName(store.industry) : "";
  var meta = [region, industry].filter(Boolean).join(" · ");
  var photo = (store.images || [])[0];
  var terms=[];
  if(store.pyeong!=null)terms.push("면적 "+store.pyeong+"평");
  if(store.deposit!=null)terms.push("보증금 "+won(store.deposit)+"만원");
  if(store.rent!=null)terms.push("월세 "+won(store.rent)+"만원");
  if(store.premium!=null)terms.push("권리금 "+won(store.premium)+"만원");
  return '<li><a class="store-feed-row" href="'+esc(mkHref(store, "s"))+'"><span>'+
    '<strong>'+esc(store.title)+'</strong>'+
    (meta ? '<small>'+esc(meta)+'</small>' : '')+
    (terms.length?'<span class="store-feed-terms">'+esc(terms.join(" · "))+'</span>':'')+'</span>'+
    (photo ? '<img src="'+esc(photo)+'" alt="" loading="lazy" decoding="async">' : '')+
    '</a></li>';
}

function StoreCard(s){
  /* ⚠️ **값이 없는 항목은 줄째 뺍니다** (절대 규칙 2). 전에는 업종과
     지역을 " · " 로 그냥 이어서, 지역을 안 적은 매물에 **구분점이
     매달려** "카페 · " 로 나왔습니다 — 매물이 0건이라 아무도 못 봤습니다. */
  /* 2026-12-02 — 카드마다 **같은 차례**: 지역 · 업종 · 면적 · 보증금 · 월세 · 권리금 (값이 없는 칸은 줄째 뺍니다 · 0 은 값입니다) */
  var meta = [amRegionName(s.region, s.gu), amIndustryName(s.industry)].filter(Boolean);
  var m = [];
  if(s.pyeong)  m.push("면적 "+s.pyeong+"평");
  if(s.deposit != null) m.push("보증금 "+won(s.deposit)+"만원");
  if(s.rent    != null) m.push("월세 "+won(s.rent)+"만원");
  if(s.premium != null) m.push("권리금 "+won(s.premium)+"만원");
  /* ⚠️ 사진이 없으면 액자를 안 그립니다 (업체 카드와 같은 까닭) */
  var ph = (s.images||[]).length
    ? '<img class="ph" src="'+esc(s.images[0])+'" alt="'+esc(s.title)+'" loading="lazy" decoding="async">'
    : "";
  return '<a class="mk'+(ph ? "" : " nph")+'" href="'+esc(mkHref(s, "s"))+'">'+
    (ph ? '<span class="mk-ph">'+ph+'</span>' : '')+
    '<span class="mk-b">'+
      (meta.length || s.withEquip
        ? '<span class="mk-m">'+esc(meta.join(" · "))+
          (s.withEquip ? (meta.length ? ' · ' : '')+'<em>시설 인수 가능</em>' : '')+'</span>'
        : '')+
      '<b>'+esc(s.title)+'</b>'+
      (m.length ? '<span class="mk-p">'+esc(m.join(" · "))+'</span>' : '')+
      '<span class="mk-go">자세히 보기'+icon("arrow",16)+'</span>'+
    '</span></a>';
}

/* ── 어떤 집기를 정리하시나요? (2026-11-24 폐업 → 집기 처분 동선) ─────────
   /closure 의 '집기 · 설비 처분' 이 도착하는 자리입니다 (/assets?p=pick).
   ⚠️⚠️ **새 분류도 새 저장소도 아닙니다.** 품목은 catalog.js 의 asset 분류
   하위 아홉 그대로(서비스 코드 asset/<key>)이고, 고른 것은 전문관과 같은
   바구니(am.pick.v1)에 담깁니다 — 신청 화면 · 관리자 접수함이 이미 그 코드를 읽습니다.
   ⚠️ 이름은 catalog.js 에서 옵니다. 여기 적는 것은 **사진 · 아이콘 · 한 줄 설명**뿐입니다.
   ⚠️⚠️ 사진은 **그 품목이 바로 보이는 것만** 씁니다 (지금 둘 — 주방장비 · POS).
   없으면 빈 액자 대신 아이콘 면이 자리를 지킵니다 (절대 규칙 2).
   ⚠️ 접수가 닫혀 있으면 고르기 **전에** 알리고, 다음 단추는 '접수 안내 보기'와
   실제로 쓸 수 있는 준비 자료입니다. 지역은 여기서 묻지 않습니다 — 실제 신청 화면이 받습니다.
   ⚠️ '매입 업체 찾기' 는 내지 않습니다 — asset 은 매물(listing) 분류라 조회할 업체가 없습니다. */
var ASP_LOOK = {
  "kitchen-eq": { ph:"svc-equip",     ia:"kitchen", d:"가스레인지 · 오븐 · 튀김기 · 작업대" },
  "fridge":     { ph:"as-fridge", ic:"snow",                        d:"업소용 냉장고 · 냉동고 · 쇼케이스" },
  "espresso":   { ph:"as-espresso", ic:"cup",                         d:"에스프레소 머신 · 그라인더" },
  "furniture":  { ph:"as-furniture", ia:"sofa",                        d:"테이블 · 의자 · 소파 · 진열장" },
  "pos":        { ph:"kp-op-svc-pos", ia:"pos",     d:"계산대 단말 · 카드 결제기" },
  "kiosk":      { ph:"as-kiosk", ia:"kiosk",                       d:"무인 주문기 · 테이블 주문기" },
  "fitness":    { ph:"as-fitness", ic:"dumbbell",                    d:"러닝머신 · 웨이트 기구" },
  "salon-eq":   { ph:"as-salon-eq", ic:"scissors",                    d:"미용 의자 · 샴푸대 · 드라이어" },
  "biz-eq":     { ph:"as-biz-eq", ia:"equip",                       d:"그 밖의 업소용 기계 · 설비" }
};
function aspItems(){
  var c = (window.AM_CATS || []).filter(function(x){ return x.key === "asset"; })[0];
  return (c && c.items || []).map(function(it){
    var L = ASP_LOOK[it.key] || {};
    return { id:"asset/" + it.key, name:it.name, look:L };
  });
}
function aspFace(L, name){
  if(L.ph && typeof hasPhoto === "function" && hasPhoto(L.ph))
    /* ⚠️ 집기 자리(as-*)는 자기 슬롯의 sizes 를, 다른 화면과 같이 쓰는 둘(svc-equip · kp-op-svc-pos)만 이 칸 크기를 넘깁니다 */
    return photoBox(L.ph, "", false, L.ph.indexOf("as-") === 0 ? "" : "(max-width:600px) 46vw, (max-width:900px) 47vw, (max-width:1100px) 30vw, 420px");
  var art = (L.ia && typeof hasIconArt === "function" && hasIconArt(L.ia))
    ? iconArt(L.ia, 72) : icon(L.ic || "box", 56);
  return '<span class="asp-ic" aria-hidden="true">'+art+'</span>';
}
/* ── 매입 상담 — 품목 카드 (2026-12-02 대표 시안 '집기 팔기') ─────────────
   ⚠️⚠️ **한 신청에 서비스 하나 — '집기 처분'(asset) 입니다.** 고르신 품목은 서비스가 아니라
   그 서비스의 **상세(품목 · 수량)** 로 갑니다. 그래서 바구니(am.pick.v1)에 안 담고 이 화면 안에서만 고릅니다
   (전에는 품목마다 asset/<key> 를 담아서, 한 신청에 서비스 하나가 된 뒤로는 하나만 남았습니다).
   ⚠️ 품목 이름은 손님이 알아보기 쉬운 말입니다 — 냉난방기처럼 분류 하위에 없는 것도 있어서
   catalog.js 와 따로 둡니다. 신청 화면(quote.js)이 ?eq= 를 이 표로 되읽어 '품목 · 수량' 칸에 미리 적습니다.
   ⚠️ 사진은 그 품목이 바로 보이는 것만 (없으면 아이콘 면 · 빈 액자를 깔지 않습니다). */
window.ASP_ITEMS = [
  { k:"fridge",  n:"냉장 · 냉동고",   ph:"as-fridge",     ic:"snow",     d:"업소용 냉장고 · 냉동고 · 쇼케이스" },
  { k:"coffee",  n:"커피머신",        ph:"as-espresso",   ic:"cup",      d:"에스프레소 머신 · 그라인더" },
  { k:"table",   n:"테이블 · 의자",   ph:"as-furniture",  ia:"sofa",     d:"테이블 · 의자 · 소파 · 진열장" },
  { k:"aircon",  n:"냉난방기",        ic:"snow",                         d:"천장형 · 스탠드 에어컨 · 온풍기" },
  { k:"kitchen", n:"주방기기",        ph:"svc-equip",     ia:"kitchen",  d:"가스레인지 · 오븐 · 튀김기 · 작업대" },
  { k:"pos",     n:"POS · 키오스크",  ph:"kp-op-svc-pos", ia:"pos",      d:"계산대 단말 · 무인 주문기" },
  { k:"fitness", n:"운동기구",        ph:"as-fitness",    ic:"dumbbell", d:"러닝머신 · 웨이트 기구" },
  { k:"salon",   n:"미용기기",        ph:"as-salon-eq",   ic:"scissors", d:"미용 의자 · 샴푸대 · 드라이어" },
  { k:"etc",     n:"그 밖의 집기",    ph:"as-biz-eq",     ia:"equip",    d:"그 밖의 업소용 기계 · 설비" }
];
window.aspName = function(k){ var x = (window.ASP_ITEMS || []).filter(function(i){ return i.k === k; })[0]; return x ? x.n : ""; };
function AssetPickBand(top){
  var items = window.ASP_ITEMS || [];
  var SC = window.AM_CLOSE_SCOPE || { gu:[] };
  var H = top ? "h1" : "h2";
  var cards = items.map(function(s){
    var fid = "asp-" + s.k;
    return '<li><label class="asp-c" for="'+fid+'">'+
      '<input class="asp-x" type="checkbox" id="'+fid+'" name="asp-i" value="'+esc(s.k)+'" onchange="aspPaint()">'+
      '<span class="asp-ph">'+aspFace({ ph:s.ph, ia:s.ia, ic:s.ic }, s.n)+'</span>'+
      '<span class="asp-tx"><b class="asp-n">'+esc(s.n)+'</b>'+
        (s.d ? '<span class="asp-d">'+esc(s.d)+'</span>' : '')+'</span>'+
      '<span class="asp-st" aria-hidden="true">'+
        '<span class="asp-st-off">'+icon("plus",18)+'고르기</span>'+
        '<span class="asp-st-on">'+icon("check",18)+'선택됨</span></span>'+
    '</label></li>';
  }).join("");
  return '<section class="sec sec-ivory asp" id="as-pick"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">매입 상담 신청</p>'+
      '<'+H+'>어떤 집기를 파시나요?</'+H+'>'+
      '<p>파실 품목을 모두 고르시고 매장 지역을 골라 주세요. 고르신 것은 <b>집기 처분 견적 한 건</b>의 품목으로 신청서에 그대로 적힙니다.</p></div>'+
    /* ⚠️ 고르기 **전에** 접수 상태를 알립니다 (data-cta 짝 · 닫혀 있을 때만 보임) */
    '<p class="asp-closed" data-cta="off" data-cta-form="close">'+icon("info",18)+
      '<span>지금은 매입 상담(집기 처분) 신청을 받지 않습니다. 품목은 둘러보실 수 있지만 신청은 접수가 열린 뒤에 하실 수 있습니다.</span></p>'+
    '<ul class="asp-g">'+cards+'</ul>'+
    '<p class="asp-note">'+icon("info",14)+' 품목 사진은 고르기 쉽게 붙인 안내 사진이며 실제 매물이 아닙니다.</p>'+
    '<div class="asp-sum" id="asp-sum">'+
      '<p class="asp-sum-t">고르신 품목 <b id="asp-n">0</b>개 <span class="asp-sum-l" id="asp-list"></span></p>'+
      '<div class="f-r asp-gu"><label for="asp-gu">매장 지역 <b>*</b></label>'+
        '<select class="sel" id="asp-gu" onchange="aspPaint()"><option value="">골라 주세요</option>'+
          SC.gu.map(function(g){ return '<option value="'+esc(g)+'">경기 '+esc(g)+'</option>'; }).join("")+
          '<option value="out">그 밖의 지역</option></select></div>'+
      '<p class="notice-bad asp-out" id="asp-out" hidden role="status">'+esc(window.AM_CLOSE_OUT_SAY || "")+'</p>'+
      '<div class="asp-go">'+
        '<a class="btn btn-b btn-lg" id="asp-go" href="/quote?mode=close&amp;sv=asset" data-cta="on" data-cta-form="close" hidden onclick="return aspGo(event)"><span>고른 품목으로 상담 신청</span>'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-b btn-lg" href="/intake" data-cta="off" data-cta-form="close">접수 안내 보기'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-o btn-lg" href="/tools/closecost">폐업 예상비용 계산</a>'+
      '</div>'+
    '</div>'+
  '</div></section>';
}
/* 고르신 품목 · 지역 — 이 화면 안에서만 읽습니다 (저장하지 않습니다) */
function aspSel(){
  return [].slice.call(document.querySelectorAll('input[name="asp-i"]:checked')).map(function(x){ return x.value; });
}
window.aspPaint = function(){
  var ks = aspSel();
  var n = document.getElementById("asp-n"); if(n) n.textContent = String(ks.length);
  var l = document.getElementById("asp-list"); if(l) l.textContent = ks.length ? "— " + ks.map(aspName).join(" · ") : "";
  var gu = document.getElementById("asp-gu"), out = gu && gu.value === "out";
  var o = document.getElementById("asp-out"); if(o){ if(out) o.removeAttribute("hidden"); else o.setAttribute("hidden", ""); }
  var b = document.getElementById("asp-go"); if(b) b.setAttribute("aria-disabled", (out || !ks.length || !gu || !gu.value) ? "true" : "false");
};
/* 집기 처분 견적으로 — 서비스는 asset 하나 · 품목은 ?eq= · 지역은 ?gu= (신청 화면이 되읽습니다) */
window.aspGo = function(e){
  var ks = aspSel(), gu = (document.getElementById("asp-gu") || {}).value || "";
  if(!ks.length){ if(e) e.preventDefault(); toast("파실 품목을 하나 이상 골라 주세요"); return false; }
  if(!gu){ if(e) e.preventDefault(); toast("매장 지역을 골라 주세요"); var g = document.getElementById("asp-gu"); if(g) g.focus(); return false; }
  if(gu === "out"){ if(e) e.preventDefault(); toast(window.AM_CLOSE_OUT_SAY || ""); return false; }
  if(e) e.preventDefault();
  go("/quote?mode=close&from=assets-pick&sv=asset&gu=" + encodeURIComponent(gu) + "&eq=" + encodeURIComponent(ks.join(",")));
  return false;
};

function PageAssets(){
  var ind = nowQS("i"), reg = nowQS("r"), cat = nowQS("c"), sub = nowQS("s");
  var dl = nowQS("dl"), pr = nowQS("pr");
  var base = { industry:ind||null, region:reg||null, cat:cat||null, sub:sub||null };
  var list = amAssets({ industry:ind||null, region:reg||null, cat:cat||null, sub:sub||null,
                        deal:dl||null, pr:pr||null });
  var all  = amAssets(base);
  var indObj = ind ? amIndustry(ind) : null;
  mkLiveLoad("asset");
  /* 2026-11-24 — 폐업의 '집기 · 설비 처분' 은 ?p=pick 으로 옵니다: 품목 고르기가 **맨 위**(h1)이고
     매물 머리는 안 냅니다 (h1 은 화면에 하나). 그냥 /assets 로 오면 머리 바로 아래에 같은 고르기가 섭니다. */
  var pickTop = nowQS("p") === "pick";
  /* 2026-12-02 대표 시안 '집기 팔기' — 사진 머리 + 행동 둘(직접 판매 등록 · 매입 상담 신청) → 품목 카드 → 올라온 매물.
     ⚠️ 직접 판매 등록은 매물 등록(sell) 접수 상태를 따릅니다 (닫혀 있으면 그 자리가 '접수 안내'). */
  /* 2026-12-02 2차 — 둘러보기가 먼저입니다. 머리 바로 아래가 올라온 시설 · 집기이고, 파는 길은 머리의 '집기 팔기' **하나**
     (→ /sell?t=asset 등록 화면). '직접 판매 등록' · '집기 내놓기' · '내 시설 내놓기' 처럼 같은 곳으로 가던 단추를 걷었습니다.
     ⚠️ 매입 상담(품목 고르기 → 집기 처분 견적)은 폐업 · 철거에서 오는 ?p=pick 에만 둡니다 (AssetPickBand 는 그대로). */
  return (pickTop ? AssetPickBand(true) : PgHero({
    kicker:"시설 · 집기 · 재고",
    h1raw:"시설 · 집기",
    lead:"카페 · 식당 · 매장에서 쓰던 시설 · 집기를 둘러보세요. 파실 때는 아래 단추 하나로 등록 화면에 갑니다.",
    tight:true,
    /* ⚠️ /sell 단추는 ctaTagLinks() 가 매물 등록(sell) 접수 상태에 묶습니다 — 닫혀 있으면 '접수 안내' 가 그 자리를 받습니다 */
    cta:'<a class="btn btn-o btn-lg" href="/sell?t=asset">집기 팔기'+icon("arrow",18)+'</a>'
  }))+
  '<section class="sec sec-white" id="as-list"><div class="w">'+
    (pickTop ? '<div class="sec-hd"><p class="eyebrow">시설 · 집기 · 재고</p><h2>올라와 있는 시설 · 집기</h2></div>' : '')+
    mkHead(list.length, amAssets({}).length, ["fail","wait"].indexOf((window.AM_LIVE || {}).asset) < 0, "시설 · 집기")+
    (indObj && indObj.equip.length ? '<ul class="chip-g chip-g-fil">'+
      '<li><a class="chip'+(sub?"":" on")+'" href="'+esc(mkKeep("/assets",{s:""}))+'">전체</a></li>'+
      indObj.equip.map(function(e){
        return '<li><a class="chip'+(sub===e.key?" on":"")+'" href="'+
          esc(mkKeep("/assets",{s:e.key}))+'">'+esc(e.name)+'</a></li>';
      }).join("")+'</ul>' : "")+
    '<div class="fil fil-wrap"><span class="fil-ic" aria-hidden="true">'+icon("sliders",18)+'</span>'+
      /* ⚠️⚠️ 고른 장비 칩(`?s=`)과 종류(`?c=`)를 **숨은 칸으로 들고
         갑니다.** 안 들고 가면 지역을 바꾸는 순간 칩이 조용히 꺼지고,
         손님은 자기가 끈 줄 모르고 결과가 늘어난 것만 봅니다 —
         `/providers/:cat` 에서 하위 분류를 그렇게 지키고 있습니다. */
      '<input type="hidden" id="fil-c" value="'+esc(cat)+'">'+
      '<input type="hidden" id="fil-s" value="'+esc(sub)+'">'+
      IndustrySelect("fil-i", ind, "mkGo('/assets')")+
      RegionSelect("fil-r", reg, "mkGo('/assets')")+
      '<select class="sel" id="fil-dl" aria-label="거래 단위" onchange="mkGo(\'/assets\')">'+
        /* ⚠️ 딱지를 길게 적으면 **360px 에서 잘립니다** — "낱개 · 일괄
           전체" 가 97px 인데 칸이 90px 이었습니다. select 안이라 낱말
           잘림 검사도 가로 스크롤 검사도 안 걸립니다 (재 봐야 압니다).
           옆 칸들과 같은 "<무엇> 전체" 꼴로 맞춥니다. */
        '<option value="">거래단위 전체</option>'+
        '<option value="single"'+(dl==="single"?" selected":"")+'>낱개로</option>'+
        '<option value="bulk"'+(dl==="bulk"?" selected":"")+'>묶음으로</option>'+
        '<option value="all"'+(dl==="all"?" selected":"")+'>시설 전체</option>'+
      '</select>'+
      '<select class="sel" id="fil-pr" aria-label="값" onchange="mkGo(\'/assets\')">'+
        '<option value="">값 전체</option>'+
        (window.AM_ASSET_PRICE||[]).map(function(o){
          return '<option value="'+esc(o.k)+'"'+(pr===o.k?" selected":"")+'>'+
            esc(o.name)+'</option>'; }).join("")+
      '</select>'+
      mkCount(list.length, all.length, "asset")+
    '</div>'+
    (list.length ? mkLiveFail("asset") : "")+
    (list.length
      ? '<div class="mk-g">'+list.slice(0, amShown(list.length)).map(AssetCard).join("")+'</div>'+
        MoreBtn(list.length)
      : (window.AM_LIVE || {}).asset === "wait" ? mkLiveWait("asset")
      : MkZero({ path:"/assets", keepQ:(pickTop ? "p=pick" : ""), live:"asset",
          loaded:(typeof amAssets === "function") && Array.isArray(window.AM_ASSETS) && (window.AM_LIVE || {}).asset !== "fail",
          total:(typeof amAssets === "function") ? amAssets({}).length : 0, what:"시설 · 집기", icon:"box",
          reads: amContentsFor({ cat:"asset", side:"close", industry:ind, limit:3 }),
          readTitle:"장비를 사고 넘기기 전에",
          /* 2026-12-03 — '찾는 조건 남기기' 를 뺐습니다 (중고 집기 찾기 요청을 받는 경로가 없습니다) */
          buy:'',
          sell:"" }))+
  '</div></section>'+
  BridgeNote()+
  ReadBand({ cat:"asset", side:"close", industry:ind,
             title:"넘기기 전에 알아 두면" });
}

function AssetCard(a){
  var deal = (window.AM_DEAL_KINDS||[]).filter(function(d){ return d.key === a.deal; })[0];
  var meta = [amIndustryName(a.industry), amRegionName(a.region, a.gu)].filter(Boolean);
  var m = [];
  m.push(a.price != null ? won(a.price)+"만원" : "가격 협의");
  if(a.year) m.push(a.year+"년식");
  var ph = (a.images||[]).length
    ? '<img class="ph" src="'+esc(a.images[0])+'" alt="'+esc(a.title)+'" loading="lazy" decoding="async">'
    : "";
  return '<a class="mk'+(ph ? "" : " nph")+'" href="'+esc(mkHref(a, "a"))+'">'+
    (ph ? '<span class="mk-ph">'+ph+'</span>' : '')+
    '<span class="mk-b">'+
      (meta.length || deal
        ? '<span class="mk-m">'+esc(meta.join(" · "))+
          (deal ? (meta.length ? ' · ' : '')+'<em>'+esc(deal.name)+'</em>' : '')+'</span>'
        : '')+
      '<b>'+esc(a.title)+'</b>'+
      '<span class="mk-p">'+esc(m.join(" · "))+'</span>'+
      '<span class="mk-go">자세히 보기'+icon("arrow",16)+'</span>'+
    '</span></a>';
}

/* ── 매물 거르개 (2026-10-05 V2 §7) ──────────────────────────────
   ⚠️⚠️ **주소에 전부 실립니다.** 뒤로 가기 · 새로고침 · 링크 공유에
   살아남아야 "이 조건으로 본 것" 을 가족에게 보낼 수 있습니다.
   ⚠️ 칸 이름(`id`)이 곧 주소의 key 입니다 — `mkGo()` 가 한 곳에서
   읽어 모으기 때문에, 칸을 늘려도 거기만 고치면 됩니다. */
/* ⚠️ 구간 거르개 key(`py` · `dp` · `rt` · `pm` · **`yr`**)와 체크칸
   (`pk` · **`eq`**)을 여기 안 적으면, 칩을 누르는 순간 **켜 둔
   거르개가 조용히 꺼집니다** — 손님은 자기가 끈 줄 모르고 결과가
   늘어난 것만 봅니다. */
var MK_KEYS = ["i","r","c","s","py","dp","rt","pm","yr","pk","eq","kd","dl","pr"];

window.mkGo = function(base){
  var q = [];
  MK_KEYS.forEach(function(k){
    var e = $("fil-" + k);
    if(!e) return;
    var v = (e.type === "checkbox") ? (e.checked ? "1" : "") : e.value;
    if(v) q.push(k + "=" + encodeURIComponent(v));
  });
  go(base+(q.length ? "?"+q.join("&") : ""));
};

/* 켜 둔 거르개는 그대로 두고 **한 칸만** 바꾼 주소를 만듭니다.
   ⚠️ 칩을 누를 때 나머지가 꺼지면, 손님은 자기가 끈 줄 모르고 결과가
   늘어난 것만 봅니다. 빈 문자열을 주면 그 칸만 끕니다. */
function mkKeep(base, over){
  var q = [];
  MK_KEYS.forEach(function(k){
    var v = (over && Object.prototype.hasOwnProperty.call(over, k))
      ? over[k] : nowQS(k);
    if(v) q.push(k + "=" + encodeURIComponent(v));
  });
  return base + (q.length ? "?" + q.join("&") : "");
}

/* 구간 고르개 하나 — ⚠️ 이름을 손으로 적지 마세요. `market.js` 의
   `AM_STORE_RANGES` 한 곳에서 옵니다. */
function mkRangeSel(g, val, base){
  return '<select class="sel" id="fil-'+esc(g.key)+'" aria-label="'+esc(g.name)+'" '+
    'onchange="mkGo(\''+esc(base)+'\')">'+
    '<option value="">'+esc(g.name)+' 전체</option>'+
    (g.opts||[]).map(function(o){
      return '<option value="'+esc(o.k)+'"'+(val===o.k?" selected":"")+'>'+
        esc(o.name)+'</option>';
    }).join("")+'</select>';
}
/* 체크 한 칸 — ⚠️ `<label>` 로 감싸 글자를 눌러도 켜집니다 (누름 44px) */
function mkCk(id, name, on, base){
  return '<label class="fil-ck'+(on?" on":"")+'">'+
    '<input type="checkbox" id="fil-'+esc(id)+'"'+(on?" checked":"")+
    ' onchange="mkGo(\''+esc(base)+'\')">'+
    '<span>'+esc(name)+'</span></label>';
}
/* 거르개로 몇 건이 빠졌는지 — ⚠️ 안 밝히면 손님은 원래 그만큼인 줄 압니다 */
/* 2026-11-25 디자인 개편 §7 — 결과 수를 거르개보다 **먼저** 냅니다.
   ⚠️ 전체 0건과 조건 때문에 0건을 가릅니다 (같은 말이면 조건을 바꿔 볼지 기다릴지 모릅니다). */
function mkHead(shown, total, loaded, what){
  if(!loaded) return "";
  var t = !total ? "지금 올라온 "+what+" 전체 0건"
    : (shown === total ? what+" "+total+"건" : "조건에 맞는 "+what+" "+shown+"건 · 전체 "+total+"건");
  return '<p class="mk-head" role="status">'+icon("search",16)+'<b>'+esc(t)+'</b></p>';
}
function mkCount(shown, all, live){
  /* 2026-12-03 — 공개 매물을 아직 확인 중이거나 못 읽었으면 '0건' 을 적지 않습니다 */
  var lv = live ? (window.AM_LIVE || {})[live] : "";
  if(!shown && (lv === "wait" || lv === "fail")) return '<span class="fil-n">—</span>';
  return '<span class="fil-n">'+shown+'건'+
    (all > shown ? '<em class="fil-off">거르개로 '+(all - shown)+'건 숨김</em>' : '')+
  '</span>';
}

/* ── 매물 0건 화면 (2026-11-24) — /stores · /assets 가 같이 씁니다 ─────────────
   셋을 가릅니다: ① 불러오지 못함 ② **조건 때문에 0건** ③ **전체가 0건**.
   ② 에서는 걸어 두신 조건을 칩으로 보여 주고 **하나씩 풀거나 한 번에 초기화**합니다
      (조건이 보이지 않으면 무엇을 바꿔야 할지 모릅니다 · 380px 고르개가 아홉 칸입니다).
   ③ 에서는 조건 탓이 아니라는 것을 밝히고, 내놓으려는 분께 **양도 준비 안내**(/transfer?t=out)를
      늘 보입니다 — 매물 등록(sell)이 닫혀 있으면 /sell 단추는 가려지는데 그러면 길이 없습니다.
   ⚠️ 매물 수를 채우지 않습니다 — 0 은 0 입니다 (절대 규칙 1). */
function mkActive(path, extra){
  var R = {}, name = function(arr, k){ var o = (arr||[]).filter(function(x){ return x.k === k; })[0]; return o ? o.name : k; };
  (window.AM_STORE_RANGES||[]).forEach(function(g){ R[g.key] = g; });
  var cats = window.AM_CATS || [];
  var lab = {
    i:  function(v){ return (typeof amIndustryName === "function" && amIndustryName(v)) || v; },
    r:  function(v){ return (typeof amRegionName === "function" && amRegionName(v)) || v; },
    kd: function(v){ return v === "transfer" ? "매장 양도" : v === "lease" ? "신규 임대" : v; },
    eq: function(){ return "시설 포함"; },
    pk: function(){ return "주차 가능"; },
    c:  function(v){ var c = cats.filter(function(x){ return x.key === v; })[0]; return c ? c.name : v; },
    s:  function(v){ return (typeof amEquipName === "function" && amEquipName(v)) || v; },
    dl: function(v){ return { single:"낱개로", bulk:"묶음으로", all:"시설 전체" }[v] || v; },
    pr: function(v){ return name(window.AM_ASSET_PRICE, v); }
  };
  var out = [];
  MK_KEYS.forEach(function(k){
    var v = nowQS(k); if(!v) return;
    var t = R[k] ? R[k].name + " " + name(R[k].opts, v) : (lab[k] ? lab[k](v) : v);
    var o = {}; o[k] = "";
    out.push({ k:k, t:t, href: mkKeep(path, o) + (extra || "") });
  });
  return out;
}
function mkJoinQ(href, extra){ return extra ? href + (href.indexOf("?") > 0 ? "&" : "?") + extra : href; }
window.MkZero = function(o){
  /* ⚠️ korean.js 가 못 실려도 받침을 보고 고르는 ftWith (chrome.js) — 전에는 받침을 안 봐서 "매물가" 가 됐습니다 */
  var J = function(pair){ return ftWith(o.what, pair); };
  var on = mkActive(o.path).map(function(a){
    a.href = mkJoinQ(a.href, o.keepQ); return a; });
  if(!o.loaded) return Empty({ icon:"info", title:"매물 정보를 불러오지 못했습니다",
      text:"잠시 뒤 다시 불러와 주세요. 등록된 매물이 없다는 뜻이 아닙니다.",
      cta:'<button class="btn btn-b" type="button" onclick="'+(o.live ? 'mkLiveRetry(\''+o.live+'\')' : 'location.reload()')+'">다시 불러오기'+icon("arrow",16)+'</button>'+
          '<a class="btn btn-o" href="/transfer">양도양수 안내 보기</a>' });
  var chips = on.length
    ? '<div class="mkz-on"><p class="mkz-h">걸어 두신 조건 '+on.length+'개 — 눌러서 하나씩 풀 수 있습니다</p><ul class="chip-g">'+
        on.map(function(a){ return '<li><a class="chip mkz-x" data-keep href="'+esc(a.href)+'" aria-label="'+esc(a.t)+' 조건 풀기">'+
          esc(a.t)+'<span class="mkz-xi" aria-hidden="true">✕</span></a></li>'; }).join("")+'</ul></div>'
    : "";
  var reset = '<a class="btn btn-b" data-keep href="'+esc(mkJoinQ(o.path, o.keepQ))+'">조건 초기화하고 다시 찾기'+icon("arrow",16)+'</a>';
  if(o.total) return '<div class="mkz">'+Empty({ icon:"sliders", title:"선택한 조건에 맞는 "+J("이가")+" 없습니다",
      text:"조건을 바꾸거나 초기화해서 다시 찾아보세요. 지금 올라온 "+J("은는")+" 전체 "+o.total+"건입니다."+
           (o.note ? " "+o.note : ""),
      cta: chips + reset })+'</div>';
  /* 2026-12-02 — 전체 0건이어도 걸어 둔 조건이 있으면 '조건 초기화' 를 같이 냅니다 */
  var reset0 = on.length ? '<a class="btn btn-b" data-keep href="'+esc(mkJoinQ(o.path, o.keepQ))+'">조건 초기화'+icon("arrow",16)+'</a>' : "";
  return '<div class="mkz">'+Empty({ icon:o.icon || "key", title:"현재 등록된 "+J("이가")+" 없습니다",
      text:(on.length ? "걸어 두신 조건 때문이 아니라, 지금 올라온 "+J("이가")+" 전체 0건입니다. " : "")+
           "없는 매물을 지어내지 않습니다. 올라오면 이 목록에 나옵니다 (따로 알려 드리는 기능은 아직 없습니다).",
      reads:o.reads, readTitle:o.readTitle,
      cta:reset0+(o.buy || "")+
          /* ⚠️ 매물 등록(sell) 접수 상태를 따릅니다 — 닫혀 있으면 등록이 되는 것처럼 말하지 않고
             '접수 안내 보기'(/intake)로 잇습니다. /sell 단추는 열려 있을 때만 보입니다 (ctaTagLinks). */
          /* 2026-12-02 2차 — 머리에 이미 내놓기 단추가 있는 화면은 sell 을 비워 넘깁니다 (같은 곳으로 가는 단추가 둘이 되지 않게) */
          (!o.sell ? '<a class="btn btn-o" href="/transfer?t=out">양도 준비 안내 보기</a>' :
          '<p class="mkz-sell">'+icon("store",16)+'<span>'+
            ctaPair("sell", "매장 · 시설을 내놓으시려면 아래에서 등록을 신청하실 수 있습니다. 넘기기 전에 맞출 것은 양도 준비 안내에 있습니다.",
                            "지금은 매물 등록 접수를 받지 않습니다. 내놓으시려는 분은 접수 안내와 양도 준비 안내를 먼저 보세요.")+'</span></p>'+
          '<a class="btn btn-o" href="'+esc(o.sell)+'">'+esc(o.sellName)+'</a>'+
          '<a class="btn btn-o" href="/intake" data-cta="off" data-cta-form="sell">접수 안내 보기</a>'+
          '<a class="btn btn-o" href="/transfer?t=out">양도 준비 안내 보기</a>') })+'</div>';
};

/* ⚠️ 중개자라는 사실과, 적힌 값이 누구 것인지를 같이 말합니다 */
function BridgeNote(){
  return '<section class="sec sec-note"><div class="w">'+
    '<p class="note note-box">여기 적힌 평수 · 보증금 · 월세 · 권리금 · 매출은 '+
      '<b>올리신 사장님이 적은 값</b>이고, 저희가 확인하거나 보증하는 값이 아닙니다. '+
      '저희는 통신판매중개자이며 거래 당사자가 아닙니다 — 계약 전에 반드시 '+
      '현장과 서류를 직접 확인하세요.</p>'+
  '</div></section>';
}

/* ══════════════════════════════════════════════════════════════════
   /s/:id — 점포 상세 · /a/:id — 시설 상세
   ══════════════════════════════════════════════════════════════════
   ⚠️⚠️ **`amStore()` 와 `amAsset()` 은 아무 데서도 안 불리고 있었습니다.**
   한 건을 찾아 오는 함수가 처음부터 있었는데 그걸 쓰는 화면이 없었고,
   카드는 `<div>` 라 **열리지 않았습니다.** 그래서 사장님이 적어 주신
   `text`(설명) · `images`(사진 둘째 장부터) · `sales`(매출) ·
   `equipCost` · `months` · `wantAt` · `fc` · `brand` · `count` ·
   `state` · `nego` · `storeId` 가 **전부 죽은 칸**이었습니다 —
   `gu` 가 그랬던 것과 같은 사고이고, 매물이 0건이라 아무도 못 봤습니다.

   ⚠️ **적는 것은 전부 올리신 사장님이 적은 값**입니다. 평수 · 보증금 ·
   월세 · 권리금 · 매출을 우리가 확인하거나 보증하지 않습니다 — 화면이
   그렇게 밝힙니다 (전자상거래법 제20조 제1항 · 약관 제5조).
   ⚠️⚠️ **연락처 · 상호 · 번지까지의 주소를 내지 않습니다.** 스키마에
   그런 칸이 없는 것이 맞습니다 — 매물을 보고 바로 전화가 가면 중개가
   아니고, 올리신 사장님의 개인정보가 공개되는 것입니다. 연결은 문의를
   받아서 합니다.
   ⚠️ **결정에 쓰는 값이 위로 옵니다** — 조건표가 사진·설명보다 먼저입니다. */

/* 조건표 한 벌 — 값이 없는 칸은 **아예 안 들어갑니다** (절대 규칙 2).
   ⚠️ `0` 은 값입니다 ("권리금 0" 은 "권리금 없음" 이라는 뜻이라 뺄 수
   없습니다). 그래서 `!= null` 로 봅니다. */
function mkSpecs(rows){
  var on = rows.filter(function(r){ return r[1] !== null && r[1] !== undefined && r[1] !== ""; });
  if(!on.length) return "";
  return '<ul class="mk-sp">'+on.map(function(r){
    return '<li><span class="mk-sp-l">'+esc(r[0])+'</span>'+
      '<span class="mk-sp-v">'+esc(String(r[1]))+'</span></li>';
  }).join("")+'</ul>';
}

/* 사진 — 첫 장은 카드에서 봤으니 여기서는 전부 냅니다.
   ⚠️ `object-fit:cover` 를 반드시 줍니다 — `<img class="ph">` 는 기본값이
   `fill` 이라 안 주면 사진이 비율을 무시하고 늘어납니다. CSS 의
   `.mk-gal .ph` 가 들고 있습니다. */
function mkGallery(images, alt){
  var L = (images||[]).filter(Boolean);
  if(!L.length) return "";
  return '<div class="pv-sec"><h2>사진</h2><div class="mk-gal">'+
    L.slice(0, 8).map(function(src){
      return '<img class="ph" src="'+esc(src)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">';
    }).join("")+'</div>'+
    '<p class="note">올리신 사장님이 올린 사진입니다.</p></div>';
}

/* 중개자 고지 — 전자상거래법 제20조 제1항. 매물 화면마다 같은 말입니다. */
function mkRole(){
  return '<div class="note-box"><b>저희는 거래 당사자가 아닙니다</b>'+
    '<p>적힌 값은 올리신 사장님이 적으신 것이고, 저희가 확인하거나 보증하는 값이 '+
    '아닙니다. 계약은 두 사장님이 직접 하시고, 저희는 연결까지만 합니다. '+
    '보러 가시기 전에 등기부 · 임대차계약서 · 관리비 · 원상복구 범위를 '+
    '직접 확인하세요.</p></div>';
}

function PageStoreOne(s){
  var meta = [amIndustryName(s.industry), amRegionName(s.region, s.gu)].filter(Boolean);
  var tags = [];
  if(s.kind === "transfer") tags.push("매장 양도");
  if(s.kind === "lease")    tags.push("임대");
  if(s.withEquip)           tags.push("시설 그대로 인수 가능");
  if(s.fc)                  tags.push("프랜차이즈 매장");
  /* ⚠️ 조건을 견적 화면까지 그대로 넘깁니다 — 업체 상세에서 `quoteTo({})`
     로 두어 빈 화면이 떴던 것과 같은 자리입니다. */
  /* ⚠️ 같은 가게에서 나온 시설 · 장비. 장비 상세의 `same` 과 **같은 규칙**
     입니다 — 두 곳에 다르게 적으면 한쪽에만 나오는 매물이 생깁니다. */
  var mine = (window.AM_ASSETS || []).filter(function(x){
    return x.storeId === s.id; });
  var q = quoteTo({ cat:"store", side:"start", industry:s.industry, region:s.region,
                    lst:s.id, lt:s.title });
  return PgHero({
    crumb: Crumb([["매장 인수","/stores"],[s.title]]),
    kicker: meta.join(" · "),
    h1: s.title,
    tight:true
  })+
  '<section class="sec sec-white"><div class="w pv-one">'+
    (tags.length ? '<ul class="chip-g">'+tags.map(function(t){
      return '<li><span class="chip chip-flat">'+esc(t)+'</span></li>'; }).join("")+'</ul>' : '')+

    mkListingTools(s,"s")+
    /* ⚠️ 결정에 쓰는 값이 맨 위입니다 */
    mkSpecs([
      ["면적",      s.pyeong  != null ? s.pyeong + "평" : null],
      ["보증금",    s.deposit != null ? won(s.deposit) + "만원" : null],
      ["월세",      s.rent    != null ? won(s.rent) + "만원" : null],
      ["권리금",    s.premium != null ? won(s.premium) + "만원" : null],
      ["시설 인수비", s.equipCost != null ? won(s.equipCost) + "만원" : null],
      ["운영 기간",  s.since ? s.since + "년부터" : (s.months ? s.months + "개월" : null)],
      ["넘기고 싶은 시점", s.wantAt || null]
    ])+

    /* ⚠️⚠️ **매출은 확인할 방법이 없습니다.** 숫자만 적어 두면 그 숫자를
       믿고 권리금을 주게 됩니다 — 반드시 누가 적은 값인지 같이 냅니다. */
    (s.sales != null ? '<div class="pv-sec"><h2>매출</h2>'+
      '<p class="mk-sales">월 '+esc(won(s.sales))+'만원</p>'+
      '<p class="note">사장님이 적으신 값입니다. 저희가 확인한 값이 아닙니다 — '+
      '계약 전에 카드 매출 자료 · 부가세 신고서로 직접 확인하세요.</p></div>' : '')+

    (s.text ? '<div class="pv-sec"><h2>사장님 설명</h2>'+
      '<p class="mk-text">'+esc(s.text)+'</p></div>' : '')+

    mkGallery(s.images, s.title + " 매장 사진")+

    /* 이 가게에서 같이 나온 시설 · 장비 — ⚠️⚠️ `storeId` 를 **장비 쪽에서만**
       읽고 있었습니다. 묶는 규칙은 같은데 길이 한 방향뿐이라, 매장을 보고
       계신 분은 "시설도 같이 넘기시나" 를 알 수가 없었습니다 (시설 인수비
       칸만 숫자로 보입니다). `gu` · `amStore()` · `withEquip` 과 같은
       **반쪽만 읽던 칸**입니다.
       ⚠️ 0건이면 구간째 뺍니다 (절대 규칙 2). */
    (mine.length ? '<div class="pv-sec"><h2>이 가게에서 같이 나온 시설 · 장비</h2>'+
      '<div class="mk-g">'+mine.slice(0, 6).map(AssetCard).join("")+'</div>'+
      (mine.length > 6
        ? '<p class="note">'+esc(mine.length)+'건 가운데 여섯만 냅니다.</p>' : '')+
      '<p class="note">한 가게를 정리하면서 같이 나온 것입니다. 매장과 함께 '+
      '일괄로도 상담하실 수 있습니다.</p></div>' : '')+

    (s.at ? '<p class="note">'+esc(s.at)+'에 올라왔습니다.</p>' : '')+

    mkRole()+

    Empty({
      icon:"chat",
      title:"이 매장을 보고 싶으시면",
      text:"연락처를 바로 드리지 않습니다. 보시려는 날짜와 알고 싶은 것을 적어 주시면 "+
           "올리신 사장님께 그대로 전달하고, 연락처는 두 분이 동의하신 뒤에만 오갑니다.",
      cta:'<a class="btn btn-b" href="'+esc(q)+'">이 매장 문의하기'+icon("arrow",16)+'</a>'
    })+
  '</div></section>'+
  ReadBand({ cat:"store", side:"start", industry:s.industry,
             title:"계약 전에 확인하실 것" })+
''; /* 2026-12-03 — 아래 고정 단추를 뺐습니다: 본문 '문의하기' 와 같은 곳이라 폰에서 둘이 같이 보였습니다 */
}

function PageAssetOne(a){
  var meta = [amIndustryName(a.industry), amRegionName(a.region, a.gu)].filter(Boolean);
  var deal = (window.AM_DEAL_KINDS||[]).filter(function(d){ return d.key === a.deal; })[0];
  var tags = [];
  if(deal) tags.push(deal.name);
  if(a.cat === "stock") tags.push("재고");
  /* ⚠️ `a.sub` 는 **key** 입니다 (`espresso`). 그대로 찍으면 화면에 영문이
     나옵니다 — 포트폴리오에서 `gyeonggi` 가 나왔던 것과 같습니다. */
  var subName = (typeof amEquipName === "function") ? amEquipName(a.sub) : "";
  if(subName) tags.push(subName);
  /* 같은 가게에서 나온 것 — `storeId` 는 적어 받아 놓고 아무 데서도
     안 읽던 칸입니다. 일괄로 보시려는 분에게는 이게 결정적입니다. */
  var same = a.storeId
    ? (window.AM_ASSETS||[]).filter(function(x){
        return x.storeId === a.storeId && x.id !== a.id; })
    : [];
  var q = quoteTo({ cat:"asset", side:"start", industry:a.industry, region:a.region,
                    lst:a.id, lt:a.title });
  return PgHero({
    crumb: Crumb([["시설 · 집기","/assets"],[a.title]]),
    kicker: meta.join(" · "),
    h1: a.title,
    tight:true
  })+
  '<section class="sec sec-white"><div class="w pv-one">'+
    (tags.length ? '<ul class="chip-g">'+tags.map(function(t){
      return '<li><span class="chip chip-flat">'+esc(t)+'</span></li>'; }).join("")+'</ul>' : '')+

    mkListingTools(a,"a")+
    mkSpecs([
      ["가격",   a.price != null ? won(a.price) + "만원" + (a.nego ? " (협의 가능)" : "") : "협의"],
      ["제조사", a.brand  || null],
      ["연식",   a.year   ? a.year + "년식" : null],
      ["수량",   a.count  ? a.count + "개" : null],
      ["상태",   a.state  || null]
    ])+

    (a.text ? '<div class="pv-sec"><h2>사장님 설명</h2>'+
      '<p class="mk-text">'+esc(a.text)+'</p></div>' : '')+

    mkGallery(a.images, a.title + " 사진")+

    (same.length ? '<div class="pv-sec"><h2>같은 가게에서 나온 것</h2>'+
      '<div class="mk-g">'+same.slice(0, 6).map(AssetCard).join("")+'</div>'+
      '<p class="note">한 가게를 정리하면서 같이 나온 것입니다. 일괄로도 '+
      '상담하실 수 있습니다.</p></div>' : '')+

    (a.at ? '<p class="note">'+esc(a.at)+'에 올라왔습니다.</p>' : '')+

    mkRole()+

    Empty({
      icon:"chat",
      title:"이 시설을 보고 싶으시면",
      text:"연락처를 바로 드리지 않습니다. 보시려는 날짜와 알고 싶은 것을 적어 주시면 "+
           "올리신 사장님께 그대로 전달하고, 연락처는 두 분이 동의하신 뒤에만 오갑니다.",
      cta:'<a class="btn btn-b" href="'+esc(q)+'">이 시설 문의하기'+icon("arrow",16)+'</a>'
    })+
  '</div></section>'+
  ReadBand({ cat:"asset", side:"close", industry:a.industry,
             title:"넘기기 전에 알아 두면" })+
''; /* 2026-12-03 — 아래 고정 단추를 뺐습니다: 본문 '문의하기' 와 같은 곳이라 폰에서 둘이 같이 보였습니다 */
}


/* ══════════════════════════════════════════════════════════════════
   매물 내놓기 (/sell) — **내놓는 길**입니다
   ══════════════════════════════════════════════════════════════════
   ⚠️⚠️ 전에는 "매장 내놓기" 가 목록 화면(/stores)으로, "내 시설
   내놓기" 가 폐업 가이드(/closure)로 갔습니다 — 셋 다 **막다른 길**
   이었고, 내놓으시려는 사장님이 적을 자리가 일반 견적 폼 하나뿐이라
   평수 · 보증금 · 월세 · 권리금이 전부 줄글로 들어왔습니다.
   여기서 받는 칸은 market.js 의 생김새 그대로입니다 — 받은 그대로
   AM_STORES · AM_ASSETS 에 옮겨 적으면 됩니다.

   ⚠️⚠️ **바로 올라가지 않습니다.** 접수는 저장되지 않고 밖으로
   전달만 됩니다 (api/quote.js). 사람이 확인하고 올립니다 — 화면에도
   그렇게 적혀 있고, "올려 드립니다" 라고 단정하지 않습니다
   (절대 규칙 5).
   ⚠️⚠️ **연락처 · 상호 · 번지 주소는 매물에 안 나갑니다.** 지역은
   시 · 군 · 구까지입니다. 성함과 연락처는 저희가 연락드리려고 받는
   것이고, 보시려는 분께는 두 분이 동의하신 뒤에만 오갑니다
   (개인정보보호법 제17조).
   ⚠️ **첨부 칸을 만들지 마세요** — 파일을 받아 둘 곳이 없습니다.
   사진은 주소로 받습니다 (견적 요청과 같습니다). */
var SELL_TABS = [
  { k:"store", name:"매장 · 점포", lead:"가게를 통째로 넘기거나 임대 놓습니다" },
  { k:"asset", name:"시설 · 장비", lead:"쓰던 장비 · 집기 · 남은 재고를 넘깁니다" }
];

/* 2026-11-25 디자인 개편 §7 — 무엇을 내놓으시는지 고르는 탭을 사진 카드로.
   ⚠️ 주소(?t=)는 그대로입니다 — 링크가 바뀌면 밖으로 나간 주소가 깨집니다.
   ⚠️ 사진은 **연출 사진**입니다 (실제 매물이 아닙니다) — 카드 안에 그렇게 적습니다. */
var SELL_PH = { store:"kp-tr-svc-sell", asset:"as-fridge" };
function sellTabs(t){
  return upTabs(t === "store" ? "store" : "asset");
}
/* 2026-11-28 대표 최종 시안 — 올리기 셋(매장 · 집기 · 상품)을 한 줄 탭으로 오갑니다.
   ⚠️ 상품은 로그인 계정에 저장되는 다른 양식(/my?v=product)이라 주소가 다릅니다 — 탭은 링크입니다. */
window.upTabs = function(k){
  /* 사진형 시안 — 매장 · 집기 · 상품을 사진으로 가릅니다. 고른 칸에 체크 동그라미 · 링크라 누르면 그 등록 화면으로 */
  var T = [["store","매장","/sell","insu-transfer"],["asset","집기","/sell?t=asset","as-espresso"],["product","상품","/my?v=product","service-inventory"]];
  return '<nav class="up-tab" aria-label="무엇을 올리시나요">'+T.map(function(x){
    var on = x[0] === k, ph = typeof hasPhoto === "function" && hasPhoto(x[3]);
    return '<a class="up-tc'+(on ? " on" : "")+'" href="'+x[2]+'"'+(on ? ' aria-current="page"' : '')+'>'+
      (ph ? '<span class="up-tp" aria-hidden="true">'+photoBox(x[3], "", true, "120px")+'</span>' : '')+
      '<b>'+x[1]+'</b>'+(on ? '<em class="up-on" aria-hidden="true">'+icon("check",14)+'</em>' : '')+'</a>'; }).join("")+'</nav>';
};

/* 필수 칸 진행 — 적으실 때마다 "필수 n / m" 이 바뀝니다 (색만이 아니라 글로) */
window.sellProg = function(){
  var f = document.getElementById("sl-f"), out = document.getElementById("sl-prog");
  if(!f || !out) return;
  /* ⚠️ 필수는 * 가 붙은 넷 — 업종 · 지역 · (거래 방식 | 품목) · 설명. 고르개는 helper 가 그려 id 로 집습니다. */
  var req = ["sl-title", "sl-ind", "sl-reg", document.getElementById("sl-item") ? "sl-item" : "sl-kind", "sl-q", "sl-name", "sl-tel"]
    .map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var done = req.filter(function(el){ return String(el.value || "").trim() !== ""; }).length;
  var b = out.querySelector("b"); if(b) b.textContent = done + " / " + req.length;
  var bar = out.querySelector("i"); if(bar) bar.style.width = (req.length ? Math.round(done / req.length * 100) : 0) + "%";
  out.classList.toggle("is-done", done === req.length);
  var t = out.querySelector("em"); if(t) t.textContent = done === req.length ? "필수 항목을 모두 적으셨습니다" : "* 표시 항목을 적어 주세요";
};

/* ═════════════════════════════════════════════════════════════════
   2026-11-27 대표 지시 — **간단한 집기 내놓기** (세 화면 시안의 둘째)

   순서  사진 → 집기 이름 → 상태 → 희망 가격 → 거래 지역 → 이름 · 휴대폰
         → 추가 정보(선택 · 접힘: 제조사 · 모델명 · 사용 기간 · 크기 · 반출 조건 · 업종)
         → 동의 → 집기 등록하기

   ⚠️⚠️ **바로 공개되지 않습니다** — 접수로 들어와 운영자가 확인한 뒤 올립니다.
   완료 화면도 그 상태(검수 대기)를 그대로 말합니다 (절대 규칙 5).
   ⚠️ 매장 쪽(/sell)은 그대로입니다 — 집기를 고르셨을 때만 이 폼입니다.
   ⚠️ 사진 링크 칸을 뺐습니다 (사진은 바로 고릅니다). 예전 접수에 담긴
   '사진 주소' 는 관리자 화면이 그대로 읽습니다. */
var SL_STATE = ["거의 새것", "사용감 조금", "사용감 많음", "고장 · 부품용"];
function PageSellAsset(){
  var ind = nowQS("i"), reg = nowQS("r");
  /* 2026-12-02 2차 — 시설 · 집기 화면의 '집기 팔기' 단추 하나가 여기로 옵니다 (이름을 맞췄습니다) */
  return PgHero({ kicker:"매물 내놓기", h1raw:"집기 팔기",
    lead:"사진과 집기 이름, 상태, 가격만 적어 주세요. 운영자가 확인한 뒤 올립니다. 무료입니다.", cls:"pgh-form", tight:true })+
  '<section class="sec sec-white sec-form"><div class="w form-wrap qf">'+
    sellTabs("asset")+
    '<div class="notice-bad" data-cta="off" data-cta-form="sell"><b>지금은 이 양식으로 접수하지 못합니다.</b>'+
      '<p>적으셔도 보내지지 않습니다. 그동안 <a href="/assets">지금 나와 있는 시설 · 집기</a>를 보실 수 있습니다.</p></div>'+
    '<form id="sl-f" onsubmit="return sellSend(event)" data-sl="asset">'+
      PhotoPick("sl", { say:"앞면과 명판(제조사 · 모델이 적힌 스티커)을 찍어 주시면 확인이 빨라집니다. 없어도 등록하실 수 있습니다." })+
      '<div class="f-r"><label for="sl-item">집기 이름 <b>*</b></label>'+
        '<input id="sl-item" required placeholder="예: 4도어 냉장고 / 에스프레소 머신 2그룹"></div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-state">상태 <b>*</b></label>'+
          '<select class="sel" id="sl-state"><option value="">골라 주세요</option>'+
            SL_STATE.map(function(x){ return '<option>'+esc(x)+'</option>'; }).join("")+'</select></div>'+
        '<div class="f-r"><label for="sl-price">희망 가격 (만원)</label>'+
          '<input id="sl-price" inputmode="numeric" placeholder="비워 두면 협의"></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-reg">거래 지역 <b>*</b></label>'+
          RegionSelect("sl-reg", reg, "", "지역을 골라 주세요")+'</div>'+
        '<div class="f-r"><label for="sl-gu">시 · 군 · 구 <i>(선택)</i></label>'+
          '<input id="sl-gu" autocomplete="address-level2" placeholder="예: 안양시"></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-name">이름 <b>*</b></label>'+
          '<input id="sl-name" required autocomplete="name"></div>'+
        '<div class="f-r"><label for="sl-tel">휴대폰 <b>*</b></label>'+
          '<input id="sl-tel" type="tel" required autocomplete="tel" inputmode="tel" placeholder="010-0000-0000"></div>'+
      '</div>'+
      QMore("sl-more",
        '<div class="f-2">'+
          '<div class="f-r"><label for="sl-brand">제조사</label><input id="sl-brand" placeholder="예: 라마르조코"></div>'+
          '<div class="f-r"><label for="sl-model">모델명</label><input id="sl-model" placeholder="명판에 적힌 이름"></div>'+
        '</div>'+
        '<div class="f-2">'+
          '<div class="f-r"><label for="sl-age">사용 기간</label><input id="sl-age" placeholder="예: 3년"></div>'+
          '<div class="f-r"><label for="sl-size">크기</label><input id="sl-size" placeholder="예: 가로 120 · 깊이 80 cm"></div>'+
        '</div>'+
        '<div class="f-2">'+
          '<div class="f-r"><label for="sl-out">반출 조건</label><input id="sl-out" placeholder="예: 직접 가져가셔야 함 / 3층 계단"></div>'+
          '<div class="f-r"><label for="sl-ind">쓰던 업종</label>'+IndustrySelect("sl-ind", ind, "", "골라 주세요")+'</div>'+
        '</div>'+
        '<div class="f-r"><label for="sl-q">더 전하실 것</label>'+
          '<textarea id="sl-q" rows="3" placeholder="보실 수 있는 시간 등"></textarea></div>')+
      AgreeBox("sl-ag","성함 · 연락처 · 업종 · 지역 · 적어 주신 매물 조건과 설명",
               "매물 등록 확인과 문의 전달","등록을 내리신 날로부터 1년")+
      '<p class="note note-mid">이름 · 휴대폰과 번지 주소는 매물에 나가지 않습니다. 지역은 시 · 군 · 구까지만 올립니다.</p>'+
      '<div id="sl-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" type="submit" disabled data-gate="sell">'+
        '집기 등록하기'+icon("arrow",18)+'</button>'+
    '</form>'+
  '</div></section>';
}

function PageSell(){
  var t = nowQS("t") === "asset" ? "asset" : "store";
  if(t === "asset") return PageSellAsset();
  var ind = nowQS("i"), reg = nowQS("r");
  var ready = !!(window.WOW_BIZ && WOW_BIZ.sosReady);
  var isStore = t === "store";

  var fields = isStore
    ? '<div class="f-2">'+
        '<div class="f-r"><label for="sl-kind">거래 방식 <b>*</b></label>'+
          '<select class="sel" id="sl-kind">'+
            /* ⚠️ 딱지를 길게 적지 마세요 — 320px 에서 칸이 214px 이라
               넘치면 **낱말 가운데서 잘립니다.** `<select>` 안은 낱말
               잘림 검사에도 가로 스크롤 검사에도 안 걸려서, 재는 것은
               전수 점검의 "고르개 딱지가 칸보다 긺" 하나뿐입니다
               (이 저장소가 네 번 겪은 자리). */
            '<option value="transfer">매장 양도 — 권리금 받고 넘기기</option>'+
            '<option value="lease">임대 — 보증금 · 월세로 내놓기</option>'+
          '</select></div>'+
        '<div class="f-r"><label for="sl-py">평수</label>'+
          '<input id="sl-py" inputmode="numeric" placeholder="예: 18"></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-dep">보증금 (만원)</label>'+
          '<input id="sl-dep" inputmode="numeric" placeholder="예: 3000"></div>'+
        '<div class="f-r"><label for="sl-rent">월세 (만원)</label>'+
          '<input id="sl-rent" inputmode="numeric" placeholder="예: 180"></div>'+
      '</div>'+
      '<div class="f-2">'+
        /* ⚠️ 0 은 값입니다 — "무권리" 는 0 을 적으신 것이지 안 적으신
           것이 아닙니다 (화면도 그렇게 가릅니다). */
        '<div class="f-r"><label for="sl-pm">권리금 (만원)</label>'+
          '<input id="sl-pm" inputmode="numeric" placeholder="무권리면 0을 적어 주세요"></div>'+
        '<div class="f-r"><label for="sl-eqc">시설 인수비 (만원)</label>'+
          '<input id="sl-eqc" inputmode="numeric" placeholder="따로 받으시면 적어 주세요"></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-since">문 연 해</label>'+
          '<input id="sl-since" inputmode="numeric" placeholder="예: 2019"></div>'+
        '<div class="f-r"><label for="sl-want">넘기고 싶은 시점</label>'+
          '<input id="sl-want" placeholder="예: 2026년 12월 / 빠를수록"></div>'+
      '</div>'+
      '<div class="f-r"><label class="f-ck" for="sl-eq">'+
        '<input type="checkbox" id="sl-eq"> 시설 · 장비를 그대로 두고 갑니다</label></div>'+
      /* ⚠️⚠️ **매출은 확인할 방법이 없는 값**입니다. 받되, 올릴 때
         "사장님이 적으신 값" 이라고 밝혀서 올립니다 — 적는 자리에서도
         미리 말씀드립니다. */
      '<div class="f-r"><label for="sl-sales">월 매출 (만원)</label>'+
        '<input id="sl-sales" inputmode="numeric" placeholder="적어 주시면 그대로 올립니다 (선택)">'+
        '<span class="f-h">저희가 확인하는 값이 아니라서, 화면에 '+
          '&ldquo;사장님이 적으신 값&rdquo; 이라고 밝혀서 올립니다.</span></div>'
    : '<div class="f-2">'+
        '<div class="f-r"><label for="sl-item">무엇을 내놓으시나요 <b>*</b></label>'+
          '<input id="sl-item" required placeholder="예: 에스프레소 머신 2그룹 / 4도어 냉장고"></div>'+
        '<div class="f-r"><label for="sl-deal">거래 단위</label>'+
          '<select class="sel" id="sl-deal">'+
            '<option value="single">낱개로 팔겠습니다</option>'+
            '<option value="bulk">묶음으로 넘기겠습니다</option>'+
            '<option value="all">시설 전체를 한 번에</option>'+
          '</select></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-brand">제조사</label>'+
          '<input id="sl-brand" placeholder="예: La Marzocco"></div>'+
        '<div class="f-r"><label for="sl-year">연식</label>'+
          '<input id="sl-year" inputmode="numeric" placeholder="예: 2021"></div>'+
      '</div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-cnt">수량</label>'+
          '<input id="sl-cnt" inputmode="numeric" placeholder="예: 1"></div>'+
        '<div class="f-r"><label for="sl-price">희망가 (만원)</label>'+
          '<input id="sl-price" inputmode="numeric" placeholder="협의 가능하시면 비워 두세요"></div>'+
      '</div>'+
      '<div class="f-r"><label for="sl-state">상태</label>'+
        '<input id="sl-state" placeholder="예: 정기 점검 받아 왔습니다 / 한 군데 찍힘"></div>';

  return PgHero({
    /* 2026-12-03 — '내 매물 올리기' 로 용어를 맞춥니다 (양도양수 · 매물 목록의 단추와 같은 말).
       ⚠️ 보내신 직후에는 검수 대기 — 바로 올라간다고 하지 않습니다 (절대 규칙 5). */
    kicker:"매장 매물",
    h1raw:"매장 매물 글쓰기",
    lead:"매장 정보와 사진을 보내 주시면 본사가 확인한 뒤 공개합니다. 보내신 직후에는 '검수 대기'이고 아직 공개되지 않습니다. 무료입니다.",
    cls:"pgh-form",
    tight:true
  })+
  '<section class="sec sec-white sec-form"><div class="w form-wrap">'+
    sellTabs(t)+
    /* 2026-11-26 모바일 시안 §9 — 유형을 고르면 **준비 자료**가 먼저 섭니다 (탭 설명을 한 번 더 적던 자리).
       ⚠️ 금액 · 기한을 적지 않습니다 — 무엇을 챙겨 두면 연락이 빨라지는가까지입니다. */


    (
      '<div class="notice-bad" data-cta="off" data-cta-form="sell"><b>지금은 매물 등록을 받지 않습니다.</b>'+
        '<p>보내셔도 접수되지 않습니다. 재개 일정은 정해지지 않았습니다. 그동안에는 '+
        '<a href="/stores">지금 나와 있는 매장</a>이나 '+
        '<a href="/closure">폐업·철거에 필요한 것</a>을 먼저 '+
        '보실 수 있습니다.</p></div>')+

    /* ⚠️⚠️ **먼저 밝히는 것이 폼 아래가 아니라 위입니다.** */
    '<div class="note-box">'+
      '<b>올리기 전에 한 번 연락드립니다.</b>'+
      '<p>적어 주신 내용은 바로 올라가지 않습니다. 저희가 보고 빠진 것을 '+
      '여쭌 다음에 올립니다. <b>연락처 · 상호 · 번지 주소는 매물에 '+
      '나가지 않습니다</b> — 지역은 시 · 군 · 구까지만 올리고, 보시려는 '+
      '분께 연락처를 전하는 것은 사장님이 그때 다시 동의하셔야 합니다.</p>'+
    '</div>'+

    '<div class="sl-prog" id="sl-prog" role="status" aria-live="polite">'+
      '<span class="sl-prog-t">필수 <b>0 / 7</b> · <em>* 표시 항목을 적어 주세요</em></span>'+
      '<span class="sl-prog-bar" aria-hidden="true"><i></i></span></div>'+
    '<form id="sl-f" onsubmit="return sellSend(event)" oninput="sellProg()" onchange="sellProg()">'+
      '<div class="f-r"><label for="sl-title">제목 <b>*</b></label>'+
        '<input id="sl-title" required maxlength="80" placeholder="예: 안양시 18평 카페 양도"></div>'+
      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-ind">업종 <b>*</b></label>'+
          IndustrySelect("sl-ind", ind, "", "업종을 골라 주세요")+'</div>'+
        '<div class="f-r"><label for="sl-reg">지역 <b>*</b></label>'+
          RegionSelect("sl-reg", reg, "", "지역을 골라 주세요")+'</div>'+
      '</div>'+
      '<div class="f-r"><label for="sl-gu">시 · 군 · 구 <i>(선택)</i></label>'+
        '<input id="sl-gu" autocomplete="address-level2" placeholder="예: 안양시">'+
        '<span class="f-h">번지까지는 적지 마세요. 화면에는 시 · 군 · 구까지만 나갑니다.</span></div>'+

      StartDetailFold("거래 조건 추가", fields, false)+

      '<div class="f-r"><label for="sl-q">설명 <b>*</b></label>'+
        '<textarea id="sl-q" rows="6" required '+
          'placeholder="상태와 넘기시는 까닭, 보실 수 있는 시간을 적어 주세요. 양식이 없어도 됩니다."></textarea></div>'+

      /* 2026-12-03 — 매장 정보 → 사진 → 연락처 · 필수 동의 → 제출 하나.
         '사진 링크' 칸은 뺐습니다 — 사진은 여기 한 곳에서 받습니다 (지난 신청의 링크는 detail 에 그대로 남아 관리자 화면에서 읽힙니다). */
      PhotoPick("sl", { imgOnly:true, say:"매장 사진을 최대 5장 추가할 수 있습니다. 공개할 사진은 검수 후 결정합니다." })+

      '<div class="f-2">'+
        '<div class="f-r"><label for="sl-name">성함 <b>*</b></label>'+
          '<input id="sl-name" required autocomplete="name"></div>'+
        '<div class="f-r"><label for="sl-tel">연락처 <b>*</b></label>'+
          '<input id="sl-tel" type="tel" required autocomplete="tel" '+
            'placeholder="010-0000-0000"></div>'+
      '</div>'+

      AgreeBox("sl-ag","성함 · 연락처 · 업종 · 지역 · 적어 주신 매물 조건과 설명",
               "매물 등록 확인과 문의 전달","등록을 내리신 날로부터 1년")+
      '<div id="sl-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" type="submit"'+' disabled data-gate="sell"'+'>'+
        (isStore ? "내 매물 올리기" : "시설 · 장비 내놓기")+icon("arrow",18)+'</button>'+
      '<p class="note note-mid">내리고 싶으시면 같은 연락처로 말씀해 주세요. '+
        '오래된 매물을 그대로 두지 않습니다 — 올린 날짜를 화면에 같이 냅니다.</p>'+
    '</form>'+
  '</div></section>'+
  ReadBand({ cat:"transfer", side:"close",
             title:"넘기기 전에 알아 두면" });
}

/* ⚠️ **화면이 보내는 칸 = api/quote.js 가 읽는 칸.** 어긋나면 조용히
   사라집니다 — node tools/test-api.js 로 같이 확인하세요.
   ⚠️ detail 은 스물까지입니다 (매장이 열둘이라 상한에 닿아 있었습니다). */
window.sellSend = function(ev){
  ev.preventDefault();
  var $ = function(id){ return document.getElementById(id); };
  if(!$("sl-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }
  var isStore = !$("sl-item");
  /* ⚠️⚠️ **업종 · 지역은 반드시 받습니다.** 딱지에 `*` 만 붙여 두고
     안 막으면 둘 다 빈 채로 들어옵니다 — 그 매물은 거르개에서 빠지고
     (checkMarketData 가 빌드를 멈춥니다) 지역 없는 매물은 아무에게도
     안 보입니다. 지역은 매칭의 첫 번째 조건입니다. */
  var need = isStore
    ? [["sl-title","제목"],["sl-ind","업종"],["sl-reg","지역"],["sl-q","설명"],["sl-name","성함"],["sl-tel","연락처"]]
    /* 2026-11-27 — 집기는 넷 + 상태 (업종 · 설명은 '추가 정보(선택)') · 서버도 같은 규칙 */
    : [["sl-item","집기 이름"],["sl-state","상태"],["sl-reg","거래 지역"],["sl-name","이름"],["sl-tel","휴대폰"]];
  for(var i=0;i<need.length;i++){
    if(!$(need[i][0]).value.trim()){
      toast(need[i][1]+"을(를) 적어 주세요"); $(need[i][0]).focus(); return false; }
  }
  var v = function(id){ var e = $(id); return e ? e.value.trim() : ""; };
  var tdig = v("sl-tel").replace(/[^0-9]/g, "");
  if(tdig.length < 9 || tdig.length > 11){ toast("휴대폰 번호를 다시 확인해 주세요"); $("sl-tel").focus(); return false; }
  var ind = v("sl-ind"), reg = v("sl-reg");
  var detail = isStore
    ? { "제목": v("sl-title").slice(0, 80), "거래 방식": $("sl-kind").value === "lease" ? "임대" : "매장 양도",
        "업종": ind ? amIndustryName(ind) : "", "시군구": v("sl-gu"),
        "평수": v("sl-py"), "보증금": v("sl-dep"), "월세": v("sl-rent"),
        "권리금": v("sl-pm"), "시설 인수비": v("sl-eqc"),
        "시설 포함": $("sl-eq").checked ? "그대로 두고 갑니다" : "",
        "문 연 해": v("sl-since"), "넘기고 싶은 시점": v("sl-want"),
        "월 매출(사장님이 적으신 값)": v("sl-sales"), "사진 주소": v("sl-img") }
    : { "품목": v("sl-item"), "상태": v("sl-state"), "희망가": v("sl-price"),
        "업종": ind ? amIndustryName(ind) : "", "시군구": v("sl-gu"),
        "제조사": v("sl-brand"), "모델명": v("sl-model"), "사용 기간": v("sl-age"),
        "크기": v("sl-size"), "반출 조건": v("sl-out") };
  /* 빈 칸은 보내지 않습니다 — 받아 보는 사람이 빈 줄을 세지 않게 */
  /* ⚠️⚠️ 빈 칸을 떨어내는 규칙은 `amDropEmpty()` **한 곳**입니다
     (`js/components/base.js`). 여기 따로 적혀 있던 것을 옮겼습니다 —
     그쪽은 `!detail[k]` 라 **숫자 0 이면 사라집니다.** 지금은 값이
     전부 문자열이라 "0" 이 살아남지만, 숫자를 담는 날 조용히
     깨지는 꼴이었습니다 (권리금 "무권리" 에서 겪은 자리). */
  detail = amDropEmpty(detail);

  /* ⚠️⚠️ **`cat` 과 `idem` 을 같이 보냅니다** (2026-10-26 · 보고서 §2-A).
     전에는 둘 다 안 보내서 **중복 방지가 한 번도 안 걸렸습니다** —
     `api/_intake.js` 의 `intakeDup()` 은
     `sameWhat = (offerId 둘 다 있으면) : (cat 둘 다 있으면) : false`
     라, 둘 다 비면 10분 창 검사에 **한 줄도 안 걸립니다.** 그러면
     신호가 약해 20초에 끊긴 것처럼 보여 다시 누르신 사장님의 매물이
     **두 건** 접수되고 직원이 두 번 전화합니다.
     ⚠️ `cat` 은 `catalog.js` 의 **진짜 분류 key** 입니다 (`kind:"listing"`) —
     매장은 `transfer`(매장 양도) · 시설 장비는 `asset`(시설 · 집기 처분).
     두 탭이 **다른 key** 라야 매장을 내놓고 이어서 장비를 내놓는 것이
     중복으로 안 걸립니다 (다른 상품이면 중복이 아닙니다).
     ⚠️⚠️ `idem` 의 `ns` 가 `/quote` 와 **달라야** 합니다 — 같으면 견적을
     보낸 뒤 매물을 내놓으러 오신 분이 같은 열쇠를 들고 가서, 서버가
     먼저 받은 접수번호를 돌려주고 끝냅니다.
     ⚠️ `detail` 칸 수는 그대로입니다 (매장 13 · 시설 10 · 상한 스물) —
     `cat` 과 `idem` 은 **맨 위 칸**이고 `detail` 안이 아닙니다. */
  var ns = isStore ? "sell-store" : "sell-asset";
  return amSend("sl-fail", {
    kind: "quote",
    form: "sell",   /* W01 — 서버 게이트가 견적과 매물 등록을 따로 엽니다 (api/_gate.js) */
    cat:  isStore ? "transfer" : "asset",
    idem: amIdem(ns),
    name:  v("sl-name"),
    tel:   v("sl-tel"),
    region: reg ? amRegionName(reg) : "",
    service: "", serviceName: isStore ? "매장 내놓기" : "시설 · 장비 내놓기",
    q: v("sl-q") || (isStore ? "" : "집기 내놓기 — " + v("sl-item") + (v("sl-state") ? " (" + v("sl-state") + ")" : "")),
    budget: "",
    detail: detail,
    agree: true
  }, "sellSend", function(){
    /* ⚠️⚠️ **성공한 뒤에만** 비웁니다. 실패했을 때 비우면 다시
       누르신 것이 **새 신청**이 되어 두 건이 됩니다 (적으신 것은
       `amSend()` 가 그대로 남겨 둡니다). */
    amIdemClear(ns);
  });
};

var SELL_PREP = {
  store:["임대차 계약서 — 보증금 · 월세 · 남은 계약 기간을 볼 수 있게",
         "사업자등록증 — 업종 · 문 연 해를 확인합니다",
         "매장 사진 몇 장 — 홀 · 주방 · 외관 (사진 첨부로 받습니다)",
         "넘길 시설 · 장비 목록 — 두고 가실 것과 가져가실 것",
         "(선택) 최근 매출 자료 — 적으시면 '사장님이 적으신 값' 으로 밝혀 올립니다"],
  asset:["품목 · 제조사 · 연식 — 명판 사진이 있으면 가장 정확합니다",
         "수량과 상태 — 정상 작동 여부 · 수리 이력",
         "사진 몇 장 — 앞면 · 명판 · 놓인 자리 (사진 첨부로 받습니다)",
         "희망가 — 정하지 않으셨으면 비워 두셔도 됩니다",
         "떼어 가는 날 — 철거 · 원상복구 일정과 겹치는지"]
};
function sellPrep(t){
  var L = SELL_PREP[t] || SELL_PREP.store;
  /* 2026-12-02 2차 — 접어 둡니다. 첫 화면에서 바로 적기 시작하실 수 있게 (필요하신 분만 펼쳐 봅니다) */
  return '<details class="sl-prep"><summary class="sl-prep-h">'+icon("listck",18)+'<b>'+(t === "asset" ? "시설 · 장비" : "매장 · 점포")+' — 미리 챙겨 두시면 빠릅니다</b>'+icon("chev",16)+'</summary>'+
    '<ul>'+L.map(function(x){ return '<li>'+icon("check",14)+'<span>'+esc(x)+'</span></li>'; }).join("")+'</ul></details>';
}


/* ══════════════════════════════════════════════════════════════════
   공개 매물 (2026-12-03 · DRAFT-0089) — /sell 접수를 본사가 확인하고 '공개하기' 한 것
   ══════════════════════════════════════════════════════════════════
   ⚠️⚠️ 정적 목록(js/data/market.js 의 AM_STORES · AM_ASSETS)은 그대로 두고, /api/listing 이
   돌려준 공개 매물을 **같은 꼴로 바꿔** 그 목록 뒤에 붙입니다 — 카드 · 거르개 · 0건 문구가
   전부 같은 코드를 지납니다 (두 벌로 그리지 않습니다).
   ⚠️ 주소는 /listing?id=<공개 번호> 입니다 (정적 매물은 /s/:id · /a/:id 그대로).
   ⚠️ 서버가 표를 모르면(ready:false · 운영 점검본 503) **아무것도 안 붙이고 다시 그리지도 않습니다**
   — 오늘 화면과 글자 하나 다르지 않습니다.
   ⚠️ 연락처 · 성함 · 상세 주소는 서버가 애초에 안 보냅니다 (api/listing.js 의 PUB). */
function mkHref(x, kind){ return x.live ? "/listing?id=" + encodeURIComponent(x.id) : "/" + kind + "/" + encodeURIComponent(x.id); }
function mkFromLive(L){
  var at = L.published_at ? String(L.published_at).slice(0, 10) : "";
  if(L.kind === "asset") return { id:L.slug, live:true, cat:"asset", sub:L.item || "", industry:L.industry || "",
    region:L.region || "", gu:L.gu || "", title:L.title, brand:L.brand || "", year:L.year || null, count:L.qty || null,
    price:L.price != null ? L.price : null, deal:L.deal || "", state:L.cond || "", text:L.body || "", images:L.images || [], at:at };
  return { id:L.slug, live:true, kind:L.deal || "", industry:L.industry || "", region:L.region || "", gu:L.gu || "",
    pyeong:L.pyeong != null ? Number(L.pyeong) : null, deposit:L.deposit, rent:L.rent, premium:L.premium,
    equipCost:L.equip_cost, since:L.since || null, wantAt:L.want_at || "", withEquip:!!L.with_equip,
    sales:L.sales != null ? L.sales : null, title:L.title, text:L.body || "", images:L.images || [], at:at };
}
window.AM_LIVE = window.AM_LIVE || {};
window.mkLiveLoad = function(kind){
  if(window.AM_LIVE[kind]) return;
  window.AM_LIVE[kind] = "wait";
  var arr = kind === "asset" ? "AM_ASSETS" : "AM_STORES";
  var path = nowPath();
  /* 2026-12-03 대표 결정 — 둘을 가릅니다.
       ① 공개 데이터 주소가 **없는 배포** (운영 main · 정적 검사 · /api/session 이 listing:true 가 아님)
          → 404 · JSON 아님 = 정적 목록만. 0건이면 0건이 사실입니다.
       ② **설정된 주소**(/api/session listing:true)의 실제 조회 실패
          → 404 · JSON 아님 · 5xx · 끊김 · 10초 넘음 전부 '불러오지 못함' — 0건으로 말하지 않습니다.
       서버가 ready:false(설정 없음 · 초안 표 없음)라고 **답한** 것은 실패가 아니라 '공개 기능 꺼짐' 입니다
       (서버는 DB 조회 실패를 ready:false 로 숨기지 않고 502 로 답합니다 — api/listing.js).
     ⚠️ 기다리는 동안은 '확인하는 중' 이고(0건을 먼저 띄우지 않습니다), 끝나면 반드시 다시 그립니다. */
  var redraw = function(){ if(nowPath() === path && typeof window.rerender === "function") window.rerender(true); };
  var sess = (typeof window.amAuthAsk === "function") ? window.amAuthAsk().catch(function(){ return {}; }) : Promise.resolve({});
  sess.then(function(a){
    var expect = !!(a && a.listing === true);
    var ctl = (typeof AbortController === "function") ? new AbortController() : null;
    var tm = setTimeout(function(){ if(ctl) ctl.abort(); }, 10000);
    return fetch("/api/listing?kind=" + kind, { headers:{ "accept":"application/json" }, signal: ctl ? ctl.signal : undefined })
      .then(function(r){
        clearTimeout(tm);
        var json = /json/i.test(r.headers.get("content-type") || "");
        if(r.status === 404 || (r.ok && !json)){
          if(expect) throw new Error("listing address missing " + r.status);
          return null;
        }
        if(!r.ok) throw new Error("http " + r.status);
        return r.json();
      }, function(e){ clearTimeout(tm); throw e; });
  })
  .then(function(d){
    if(d && d.ready!==false && (d.ready!==true || !Array.isArray(d.listings)))throw new Error("invalid listing response");
    window.AM_LIVE[kind] = "done";
    if(d && d.ready && Array.isArray(d.listings) && Array.isArray(window[arr])){
      var kept = window[arr].filter(function(x){return !x.live;});
      var have = new Set(kept.map(function(x){return x.id;}));
      var add = d.listings.filter(function(x){return x && /^L[0-9a-f]{12}$/.test(x.slug) && x.kind===kind;}).map(mkFromLive).filter(function(x){if(have.has(x.id))return false;have.add(x.id);return true;});
      window[arr].splice.apply(window[arr],[0,window[arr].length].concat(kept,add));
    }
    redraw();
  })
  .catch(function(e){ window.AM_LIVE[kind] = "fail";
    try{ console.warn("[listing] " + kind + " — " + (e && e.message)); }catch(_){}
    redraw(); });
};
/* 기다리는 동안 0건 대신 내는 한 줄 */
function mkLiveWait(kind){
  return (window.AM_LIVE || {})[kind] === "wait"
    ? '<p class="note mk-live-wait" role="status">공개 매물을 확인하고 있습니다…</p>' : "";
}
/* 공개 매물을 못 읽었을 때 한 줄 + 다시 불러오기 (목록이 있어도 '전부가 아닐 수 있다' 고 밝힙니다) */
function mkLiveFail(kind){
  if((window.AM_LIVE || {})[kind] !== "fail") return "";
  return '<p class="notice-bad mk-live-fail" role="status">공개 매물을 불러오지 못했습니다. 지금 보이는 목록이 전부가 아닐 수 있습니다.'+
    ' <button class="btn btn-o" type="button" onclick="mkLiveRetry(\''+kind+'\')">다시 불러오기</button></p>';
}
window.mkLiveRetry = function(kind){ window.AM_LIVE[kind] = ""; mkLiveLoad(kind); if(typeof window.rerender === "function") window.rerender(true); };

/* /listing?id=… — 공개 매물 하나 */
window.AM_LISTING = window.AM_LISTING || {};
function PageListing(){
  var id = String(nowQS("id") || "").trim();
  if(!/^L[0-9a-f]{12}$/.test(id))return mkListingUnavailable(false);
  var got = window.AM_LISTING[id];
  if(got && got.item) return got.item.cat === "asset" ? PageAssetOne(got.item) : PageStoreOne(got.item);
  if(got && (got.gone||got.fail))return mkListingUnavailable(!!got.fail,id);
  if(!got){
    window.AM_LISTING[id] = { wait:true };
    var current = nowPath() + location.search;
    var ctl = new AbortController(),tm=setTimeout(function(){ctl.abort();},10000);
    fetch("/api/listing?id=" + encodeURIComponent(id), { headers:{ "accept":"application/json" },signal:ctl.signal })
      .then(function(r){
        if(r.status===404)return {gone:true};
        if(!r.ok)throw Error("listing fetch");
        return r.json().then(function(d){
          if(d && d.ready===false)return {gone:true};
          if(!d||d.ready!==true||!d.listing||d.listing.slug!==id||!["store","asset"].includes(d.listing.kind))throw Error("invalid listing");
          return {item:mkFromLive(d.listing)};
        });
      }).then(function(result){window.AM_LISTING[id]=result;})
      .catch(function(){window.AM_LISTING[id]={fail:true};})
      .finally(function(){clearTimeout(tm);if(nowPath()+location.search===current && typeof window.rerender==="function")window.rerender(true);});
  }
  return PgHero({crumb:Crumb([["매장 매물","/stores"],["매물"]]),h1:"매물 정보 확인",tight:true})+
    '<section class="sec sec-white"><div class="w"><p class="note" id="lst-wait" role="status">매물을 불러오는 중입니다.</p></div></section>';
}
function mkListingUnavailable(fail,id){
 return PgHero({crumb:Crumb([["매장 매물","/stores"],["매물"]]),h1:fail?"매물을 불러오지 못했습니다":"이 매물은 지금 볼 수 없습니다",tight:true})+
  '<section class="sec sec-white"><div class="w"><p class="note" id="lst-gone">'+(fail?"통신 상태를 확인하고 다시 불러와 주세요. 매물이 내려갔다는 뜻은 아닙니다.":"내려갔거나 아직 공개 전인 매물입니다. 다른 매물을 찾아보세요.")+'</p>'+
  '<div class="btn-row">'+(fail?'<button type="button" class="btn btn-b" id="listing-retry" onclick="mkListingRetry()">다시 불러오기</button>':'')+
  '<a class="btn btn-o" href="/stores">매장 매물 보기</a><a class="btn btn-o" href="/assets">시설 · 집기 보기</a></div></div></section>';
}
window.mkListingRetry=function(){var id=String(nowQS("id")||"");if(/^L[0-9a-f]{12}$/.test(id)){delete window.AM_LISTING[id];rerender(true);}};
/* Saved listings are public metadata, in this browser only. No personal or transaction data. */
var MK_SAVED_KEY="am.listing.saved.v1";
function mkSavedListings(){
 var v=amGet(MK_SAVED_KEY,[]);
 return Array.isArray(v)?v.filter(function(x){return x&&typeof x.id==="string"&&/^[A-Za-z0-9_-]{1,80}$/.test(x.id)&&["s","a"].includes(x.kind)&&typeof x.title==="string"&&x.title.length<=120;}).slice(0,100):[];
}
function mkListingTools(x,kind){
 var saved=mkSavedListings().some(function(s){return s.id===x.id&&s.kind===kind;});
 var region=amRegionName(x.region,x.gu);
 return '<div class="listing-tools"><button type="button" class="btn btn-o" data-listing-id="'+esc(x.id)+'" data-listing-kind="'+kind+'" aria-pressed="'+saved+'" onclick="mkToggleListing(this)">'+icon("star",18)+' <span>'+(saved?"찜 해제":"매물 찜하기")+'</span></button>'+
    '<a class="btn btn-o" href="/my?v=records#saved-listings">찜한 매물</a>'+
    (region?'<a class="btn btn-o" target="_blank" rel="noopener noreferrer" href="https://map.kakao.com/link/search/'+encodeURIComponent(region)+'">'+icon("pin",16)+' 지역 지도 보기</a>':'')+
    (x.live?'<button type="button" class="btn btn-o" onclick="mkOpenReport()">매물 신고</button>':'')+'</div>'+
    (region?'<p class="note">공개된 시·군·구의 지역 지도입니다. 실제 매장 위치가 아닙니다.</p>':'')+
    '<p id="listing-save-status" class="note" role="status"></p>'+
    (x.live?mkListingReportForm(x.id):"");
}
window.mkToggleListing=function(btn){
 var id=btn.dataset.listingId,kind=btn.dataset.listingKind;
 var x=kind==="s"?amStore(id):amAsset(id);
 if(!x&&window.AM_LISTING[id])x=window.AM_LISTING[id].item;
 if(!x)return;
 var list=mkSavedListings(),idx=list.findIndex(function(e){return e.id===id&&e.kind===kind;});
 var adding=idx<0;
 if(adding)list.unshift({id:id,kind:kind,title:String(x.title||"매물").slice(0,120),live:!!x.live});
 else list.splice(idx,1);
 amSet(MK_SAVED_KEY,list.slice(0,100));
 var success=mkSavedListings().some(function(e){return e.id===id&&e.kind===kind;})===adding;
 var status=document.getElementById("listing-save-status");if(status)status.textContent=success?(adding?"이 브라우저에 저장했습니다.":"찜 목록에서 지웠습니다."):"저장하지 못했습니다. 브라우저 설정을 확인해 주세요.";
 if(success){btn.setAttribute("aria-pressed",String(adding));btn.querySelector("span").textContent=adding?"찜 해제":"매물 찜하기";}
};
function mkSavedListingBand(){
 var list=mkSavedListings();
 return '<div class="my-next" id="saved-listings"><h2>찜한 매물</h2><p class="note">이 브라우저에만 저장됩니다. 공개 여부와 조건은 상세 화면에서 다시 확인하세요.</p>'+
  (list.length?'<ul class="listing-saved-list">'+list.map(function(x){return '<li><a href="'+esc(mkHref(x,x.kind))+'">'+esc(x.title)+icon("chev",15)+'</a><button type="button" class="btn btn-o" data-listing-id="'+esc(x.id)+'" data-listing-kind="'+x.kind+'" onclick="mkRemoveSaved(this)">삭제</button></li>';}).join("")+'</ul>':'<p>아직 찜한 매물이 없습니다.</p>')+
  '<div class="row-cta"><a class="btn btn-o" href="/stores">매장 찾기</a><a class="btn btn-o" href="/assets">집기 찾기</a></div></div>';
}
window.mkRemoveSaved=function(btn){amSet(MK_SAVED_KEY,mkSavedListings().filter(function(x){return x.id!==btn.dataset.listingId||x.kind!==btn.dataset.listingKind;}));rerender(true);};

/* Feedback is an authenticated database record, not a pretend toast or mail.
   Ownership is checked at the RPC; displaying the form grants no authority. */
var MK_REASONS={outdated:"이미 거래됐거나 오래된 매물",false:"사실과 다른 조건",spam:"광고 · 부적절한 내용",other:"기타",modify:"공개 정보 수정",withdraw:"매물 내리기"};
function mkListingReportForm(id){
 return '<details class="listing-feedback" id="listing-feedback"><summary>매물 신고</summary>'+
    '<form data-feedback-kind="report" data-feedback-slug="'+esc(id)+'" onsubmit="return mkSubmitListingFeedback(event)">'+
    '<label>신고 사유<select name="reason" required><option value="">선택해 주세요</option>'+["outdated","false","spam","other"].map(function(k){return '<option value="'+k+'">'+esc(MK_REASONS[k])+'</option>';}).join("")+'</select></label>'+
    '<label>추가 설명 (선택, 500자 이내)<textarea name="note" maxlength="500" rows="3" placeholder="확인할 내용만 적어 주세요"></textarea></label>'+
    '<p class="note">신고 내용은 공개되지 않습니다. 연락처나 이메일 등 개인정보는 적지 마세요. 신고 접수와 검수 결과는 내 계정에서 확인할 수 있습니다.</p>'+
    '<button type="submit" class="btn btn-b">신고 접수</button> <a href="/my">내 계정</a><p class="note" role="status"></p></form></details>';
}
window.mkOpenReport=function(){var e=document.getElementById("listing-feedback");if(e){e.open=true;e.scrollIntoView({block:"start",behavior:"smooth"});}};
async function mkFeedbackCall(action,payload){
 if(!amAuthToken())return {error:"로그인 후 이용해 주세요",status:401};
 try{
  var reply=await fetch("/api/listing",{method:"POST",headers:Object.assign({"Content-Type":"application/json"},window.amAuthHeaders()),body:JSON.stringify({op:"feedback",action:action,payload:payload||{}}),signal:AbortSignal.timeout(10000)});
  var json=await reply.json().catch(function(){return {};});
  return reply.ok?json:{error:json.error||"지금은 처리하지 못했습니다",status:reply.status};
 }catch(e){return {error:"연결하지 못했습니다. 다시 시도해 주세요",status:0};}
}
window.mkSubmitListingFeedback=async function(e){
 e.preventDefault();var form=e.currentTarget,button=form.querySelector('[type="submit"]'),status=form.querySelector('[role="status"]');
 if(button.disabled)return false;
 if(!amAuthToken()){status.textContent="로그인 후 이용해 주세요. 내 계정에서 카카오 로그인을 할 수 있습니다.";return false;}
 button.disabled=true;status.textContent="접수 중…";
 var d=await mkFeedbackCall("submit",{kind:form.dataset.feedbackKind,slug:form.dataset.feedbackSlug,reason:form.elements.reason.value,note:form.elements.note.value});
 button.disabled=false;
 if(d.ok){status.textContent=d.duplicate?"이미 검수 대기 중인 요청이 있습니다.":"접수했습니다. 운영자가 확인한 뒤 처리합니다.";form.reset();}
 else status.textContent=d.error||"처리하지 못했습니다.";
 return false;
};
function mkFeedbackPanel(mode){
 return '<div class="my-next listing-feedback-panel" id="listing-review-'+mode+'"><h2>'+(mode==="queue"?"매물 신고 · 수정 검수":"내 매물 및 신고 내역")+'</h2>'+
  '<p class="note">'+(mode==="queue"?"신고 및 수정 요청을 검토하고 기존 매물 공개 관리에서 필요한 변경을 한 뒤 처리해 주세요.":"본인 계정으로 등록한 공개 매물의 변경을 요청하고 신고·수정 상태를 확인합니다.")+'</p>'+
  '<button type="button" class="btn btn-o" data-mode="'+mode+'" onclick="mkLoadFeedback(this.dataset.mode)">내역 불러오기</button><div class="listing-feedback-results" role="region" aria-label="매물 검수 내역"><p class="note" role="status"></p></div></div>';
}
function mkFeedbackResult(mode,data){
 var stateLabel={open:"검수 대기",reviewed:"검수 완료",dismissed:"처리하지 않음"};
 var items=Array.isArray(data.items)?data.items:[];
 var owned=Array.isArray(data.owned)?data.owned:[];
 var html='';
 if(mode==="mine"){
  html+='<h3>내가 등록한 매물</h3>'+(owned.length?'<ul class="listing-feedback-list">'+owned.map(function(l){
   return '<li><b>'+esc(l.title)+'</b><span class="note">'+(l.state==="live"?"공개 중":"숨김 상태")+'</span>'+
      (l.state==="live"?'<a href="/listing?id='+encodeURIComponent(l.slug)+'">공개 화면</a>':'')+
      '<details><summary>정보 수정 · 내리기 요청</summary><form data-feedback-kind="edit" data-feedback-slug="'+esc(l.slug)+'" onsubmit="return mkSubmitListingFeedback(event)">'+
      '<label>요청 종류<select name="reason" required><option value="modify">공개 정보 수정</option><option value="withdraw">매물 내리기</option></select></label>'+
      '<label>수정할 내용<textarea name="note" maxlength="500" rows="3" placeholder="예: 월세를 100만원으로 수정 바랍니다"></textarea></label>'+
      '<p class="note">개인 연락처를 적지 마세요. 공개 내용은 담당자가 확인 후 변경합니다.</p><button type="submit" class="btn btn-b">변경 요청</button><p role="status" class="note"></p></form></details></li>';
  }).join("")+'</ul>':'<p class="note">이 계정으로 등록된 매물이 없습니다.</p>');
 }
 html+='<h3>'+(mode==="queue"?"검수 대기 목록":"신고 · 수정 요청 내역")+'</h3>';
 if(!items.length)return html+'<p class="note">해당 내역이 없습니다.</p>';
 return html+'<ul class="listing-feedback-list">'+items.map(function(i){
  return '<li><b>'+esc(i.title)+'</b><p>'+esc(MK_REASONS[i.reason]||"검수 요청")+' · '+esc(stateLabel[i.state]||"검수 대기")+'</p>'+
   '<span class="note">'+esc(String(i.created_at||"").slice(0,10))+'</span>'+
   (mode==="queue"?'<p>'+esc(i.note||"추가 설명 없음")+'</p><p class="note">매물 '+esc(i.slug)+(i.request_no?' · 접수 '+esc(i.request_no):'')+'</p>'+
    (i.listing_state==="live"?'<a href="/listing?id='+encodeURIComponent(i.slug)+'">공개 매물 보기</a>':'')+
    '<div class="listing-review-buttons"><a class="btn btn-o" href="/admin">접수 관리</a><button type="button" class="btn btn-b" data-id="'+esc(i.id)+'" data-resolution="reviewed" onclick="mkResolveFeedback(this)">검수 완료</button><button type="button" class="btn btn-o" data-id="'+esc(i.id)+'" data-resolution="dismissed" onclick="mkResolveFeedback(this)">처리하지 않음</button></div><p role="status" class="note"></p>':'')+'</li>';
 }).join("")+'</ul>';
}
window.mkLoadFeedback=async function(mode){
 if(!["mine","queue"].includes(mode))return;
 var panel=document.getElementById("listing-review-"+mode),o=panel&&panel.querySelector(".listing-feedback-results");if(!o)return;
 o.innerHTML='<p class="note" role="status">불러오는 중…</p>';
 var d=await mkFeedbackCall(mode,{});
 if(!o.isConnected)return;
 o.innerHTML=d.error?'<p class="notice-bad" role="status">'+esc(d.error)+'</p>':mkFeedbackResult(mode,d);
};
window.mkResolveFeedback=async function(btn){
 if(btn.disabled)return;
 if(!confirm(btn.dataset.resolution==="reviewed"?"실제 검수를 완료했습니까? 이 버튼은 매물 문구를 자동으로 바꾸지 않습니다.":"이 요청을 처리하지 않기로 기록하시겠습니까?"))return;
 btn.disabled=true;
 var d=await mkFeedbackCall("resolve",{id:btn.dataset.id,state:btn.dataset.resolution});
 if(d.ok)await mkLoadFeedback("queue");
 else{btn.disabled=false;var status=btn.closest("li").querySelector('[role="status"]');if(status)status.textContent=d.error||"이미 처리됐거나 변경하지 못했습니다.";}
};
