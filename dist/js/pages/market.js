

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

      : MkZero({ path:"/stores", loaded:loaded && lvS !== "fail", live:"store", total:total, what:"매물", icon:"key",
          note:"매물에 적힌 값은 올리신 사장님이 적으신 값입니다.",
          reads: amContentsFor({ cat:"store", side:"start", industry:ind, limit:3 }),
          readTitle:"자리를 보러 가시기 전에",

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

  var meta = [amRegionName(s.region, s.gu), amIndustryName(s.industry)].filter(Boolean);
  var m = [];
  if(s.pyeong)  m.push("면적 "+s.pyeong+"평");
  if(s.deposit != null) m.push("보증금 "+won(s.deposit)+"만원");
  if(s.rent    != null) m.push("월세 "+won(s.rent)+"만원");
  if(s.premium != null) m.push("권리금 "+won(s.premium)+"만원");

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

    return photoBox(L.ph, "", false, L.ph.indexOf("as-") === 0 ? "" : "(max-width:600px) 46vw, (max-width:900px) 47vw, (max-width:1100px) 30vw, 420px");
  var art = (L.ia && typeof hasIconArt === "function" && hasIconArt(L.ia))
    ? iconArt(L.ia, 72) : icon(L.ic || "box", 56);
  return '<span class="asp-ic" aria-hidden="true">'+art+'</span>';
}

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

  var pickTop = nowQS("p") === "pick";

  return (pickTop ? AssetPickBand(true) : PgHero({
    kicker:"시설 · 집기 · 재고",
    h1raw:"시설 · 집기",
    lead:"카페 · 식당 · 매장에서 쓰던 시설 · 집기를 둘러보세요. 파실 때는 아래 단추 하나로 등록 화면에 갑니다.",
    tight:true,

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

      '<input type="hidden" id="fil-c" value="'+esc(cat)+'">'+
      '<input type="hidden" id="fil-s" value="'+esc(sub)+'">'+
      IndustrySelect("fil-i", ind, "mkGo('/assets')")+
      RegionSelect("fil-r", reg, "mkGo('/assets')")+
      '<select class="sel" id="fil-dl" aria-label="거래 단위" onchange="mkGo(\'/assets\')">'+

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

function mkKeep(base, over){
  var q = [];
  MK_KEYS.forEach(function(k){
    var v = (over && Object.prototype.hasOwnProperty.call(over, k))
      ? over[k] : nowQS(k);
    if(v) q.push(k + "=" + encodeURIComponent(v));
  });
  return base + (q.length ? "?" + q.join("&") : "");
}

function mkRangeSel(g, val, base){
  return '<select class="sel" id="fil-'+esc(g.key)+'" aria-label="'+esc(g.name)+'" '+
    'onchange="mkGo(\''+esc(base)+'\')">'+
    '<option value="">'+esc(g.name)+' 전체</option>'+
    (g.opts||[]).map(function(o){
      return '<option value="'+esc(o.k)+'"'+(val===o.k?" selected":"")+'>'+
        esc(o.name)+'</option>';
    }).join("")+'</select>';
}

function mkCk(id, name, on, base){
  return '<label class="fil-ck'+(on?" on":"")+'">'+
    '<input type="checkbox" id="fil-'+esc(id)+'"'+(on?" checked":"")+
    ' onchange="mkGo(\''+esc(base)+'\')">'+
    '<span>'+esc(name)+'</span></label>';
}

function mkHead(shown, total, loaded, what){
  if(!loaded) return "";
  var t = !total ? "지금 올라온 "+what+" 전체 0건"
    : (shown === total ? what+" "+total+"건" : "조건에 맞는 "+what+" "+shown+"건 · 전체 "+total+"건");
  return '<p class="mk-head" role="status">'+icon("search",16)+'<b>'+esc(t)+'</b></p>';
}
function mkCount(shown, all, live){

  var lv = live ? (window.AM_LIVE || {})[live] : "";
  if(!shown && (lv === "wait" || lv === "fail")) return '<span class="fil-n">—</span>';
  return '<span class="fil-n">'+shown+'건'+
    (all > shown ? '<em class="fil-off">거르개로 '+(all - shown)+'건 숨김</em>' : '')+
  '</span>';
}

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

  var reset0 = on.length ? '<a class="btn btn-b" data-keep href="'+esc(mkJoinQ(o.path, o.keepQ))+'">조건 초기화'+icon("arrow",16)+'</a>' : "";
  return '<div class="mkz">'+Empty({ icon:o.icon || "key", title:"현재 등록된 "+J("이가")+" 없습니다",
      text:(on.length ? "걸어 두신 조건 때문이 아니라, 지금 올라온 "+J("이가")+" 전체 0건입니다. " : "")+
           "없는 매물을 지어내지 않습니다. 올라오면 이 목록에 나옵니다 (따로 알려 드리는 기능은 아직 없습니다).",
      reads:o.reads, readTitle:o.readTitle,
      cta:reset0+(o.buy || "")+

          (!o.sell ? '<a class="btn btn-o" href="/transfer?t=out">양도 준비 안내 보기</a>' :
          '<p class="mkz-sell">'+icon("store",16)+'<span>'+
            ctaPair("sell", "매장 · 시설을 내놓으시려면 아래에서 등록을 신청하실 수 있습니다. 넘기기 전에 맞출 것은 양도 준비 안내에 있습니다.",
                            "지금은 매물 등록 접수를 받지 않습니다. 내놓으시려는 분은 접수 안내와 양도 준비 안내를 먼저 보세요.")+'</span></p>'+
          '<a class="btn btn-o" href="'+esc(o.sell)+'">'+esc(o.sellName)+'</a>'+
          '<a class="btn btn-o" href="/intake" data-cta="off" data-cta-form="sell">접수 안내 보기</a>'+
          '<a class="btn btn-o" href="/transfer?t=out">양도 준비 안내 보기</a>') })+'</div>';
};

function BridgeNote(){
  return '<section class="sec sec-note"><div class="w">'+
    '<p class="note note-box">여기 적힌 평수 · 보증금 · 월세 · 권리금 · 매출은 '+
      '<b>올리신 사장님이 적은 값</b>이고, 저희가 확인하거나 보증하는 값이 아닙니다. '+
      '저희는 통신판매중개자이며 거래 당사자가 아닙니다 — 계약 전에 반드시 '+
      '현장과 서류를 직접 확인하세요.</p>'+
  '</div></section>';
}

function mkSpecs(rows){
  var on = rows.filter(function(r){ return r[1] !== null && r[1] !== undefined && r[1] !== ""; });
  if(!on.length) return "";
  return '<ul class="mk-sp">'+on.map(function(r){
    return '<li><span class="mk-sp-l">'+esc(r[0])+'</span>'+
      '<span class="mk-sp-v">'+esc(String(r[1]))+'</span></li>';
  }).join("")+'</ul>';
}

function mkGallery(images, alt){
  var L = (images||[]).filter(Boolean);
  if(!L.length) return "";
  return '<div class="pv-sec"><h2>사진</h2><div class="mk-gal">'+
    L.slice(0, 8).map(function(src){
      return '<img class="ph" src="'+esc(src)+'" alt="'+esc(alt)+'" loading="lazy" decoding="async">';
    }).join("")+'</div>'+
    '<p class="note">올리신 사장님이 올린 사진입니다.</p></div>';
}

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

    mkSpecs([
      ["면적",      s.pyeong  != null ? s.pyeong + "평" : null],
      ["보증금",    s.deposit != null ? won(s.deposit) + "만원" : null],
      ["월세",      s.rent    != null ? won(s.rent) + "만원" : null],
      ["권리금",    s.premium != null ? won(s.premium) + "만원" : null],
      ["시설 인수비", s.equipCost != null ? won(s.equipCost) + "만원" : null],
      ["운영 기간",  s.since ? s.since + "년부터" : (s.months ? s.months + "개월" : null)],
      ["넘기고 싶은 시점", s.wantAt || null]
    ])+

    (s.sales != null ? '<div class="pv-sec"><h2>매출</h2>'+
      '<p class="mk-sales">월 '+esc(won(s.sales))+'만원</p>'+
      '<p class="note">사장님이 적으신 값입니다. 저희가 확인한 값이 아닙니다 — '+
      '계약 전에 카드 매출 자료 · 부가세 신고서로 직접 확인하세요.</p></div>' : '')+

    (s.text ? '<div class="pv-sec"><h2>사장님 설명</h2>'+
      '<p class="mk-text">'+esc(s.text)+'</p></div>' : '')+

    mkGallery(s.images, s.title + " 매장 사진")+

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
'';
}

function PageAssetOne(a){
  var meta = [amIndustryName(a.industry), amRegionName(a.region, a.gu)].filter(Boolean);
  var deal = (window.AM_DEAL_KINDS||[]).filter(function(d){ return d.key === a.deal; })[0];
  var tags = [];
  if(deal) tags.push(deal.name);
  if(a.cat === "stock") tags.push("재고");

  var subName = (typeof amEquipName === "function") ? amEquipName(a.sub) : "";
  if(subName) tags.push(subName);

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
'';
}

var SELL_TABS = [
  { k:"store", name:"매장 · 점포", lead:"가게를 통째로 넘기거나 임대 놓습니다" },
  { k:"asset", name:"시설 · 장비", lead:"쓰던 장비 · 집기 · 남은 재고를 넘깁니다" }
];

var SELL_PH = { store:"kp-tr-svc-sell", asset:"as-fridge" };
function sellTabs(t){
  return upTabs(t === "store" ? "store" : "asset");
}

window.upTabs = function(k){

  var T = [["store","매장","/sell","insu-transfer"],["asset","집기","/sell?t=asset","as-espresso"],["product","상품","/my?v=product","service-inventory"]];
  return '<nav class="up-tab" aria-label="무엇을 올리시나요">'+T.map(function(x){
    var on = x[0] === k, ph = typeof hasPhoto === "function" && hasPhoto(x[3]);
    return '<a class="up-tc'+(on ? " on" : "")+'" href="'+x[2]+'"'+(on ? ' aria-current="page"' : '')+'>'+
      (ph ? '<span class="up-tp" aria-hidden="true">'+photoBox(x[3], "", true, "120px")+'</span>' : '')+
      '<b>'+x[1]+'</b>'+(on ? '<em class="up-on" aria-hidden="true">'+icon("check",14)+'</em>' : '')+'</a>'; }).join("")+'</nav>';
};

window.sellProg = function(){
  var f = document.getElementById("sl-f"), out = document.getElementById("sl-prog");
  if(!f || !out) return;

  var req = ["sl-title", "sl-ind", "sl-reg", document.getElementById("sl-item") ? "sl-item" : "sl-kind", "sl-q", "sl-name", "sl-tel"]
    .map(function(id){ return document.getElementById(id); }).filter(Boolean);
  var done = req.filter(function(el){ return String(el.value || "").trim() !== ""; }).length;
  var b = out.querySelector("b"); if(b) b.textContent = done + " / " + req.length;
  var bar = out.querySelector("i"); if(bar) bar.style.width = (req.length ? Math.round(done / req.length * 100) : 0) + "%";
  out.classList.toggle("is-done", done === req.length);
  var t = out.querySelector("em"); if(t) t.textContent = done === req.length ? "필수 항목을 모두 적으셨습니다" : "* 표시 항목을 적어 주세요";
};

var SL_STATE = ["거의 새것", "사용감 조금", "사용감 많음", "고장 · 부품용"];
function PageSellAsset(){
  var ind = nowQS("i"), reg = nowQS("r");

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

    kicker:"매장 매물",
    h1raw:"매장 매물 글쓰기",
    lead:"매장 정보와 사진을 보내 주시면 본사가 확인한 뒤 공개합니다. 보내신 직후에는 '검수 대기'이고 아직 공개되지 않습니다. 무료입니다.",
    cls:"pgh-form",
    tight:true
  })+
  '<section class="sec sec-white sec-form"><div class="w form-wrap">'+
    sellTabs(t)+

    (
      '<div class="notice-bad" data-cta="off" data-cta-form="sell"><b>지금은 매물 등록을 받지 않습니다.</b>'+
        '<p>보내셔도 접수되지 않습니다. 재개 일정은 정해지지 않았습니다. 그동안에는 '+
        '<a href="/stores">지금 나와 있는 매장</a>이나 '+
        '<a href="/closure">폐업·철거에 필요한 것</a>을 먼저 '+
        '보실 수 있습니다.</p></div>')+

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

window.sellSend = function(ev){
  ev.preventDefault();
  var $ = function(id){ return document.getElementById(id); };
  if(!$("sl-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }
  var isStore = !$("sl-item");

  var need = isStore
    ? [["sl-title","제목"],["sl-ind","업종"],["sl-reg","지역"],["sl-q","설명"],["sl-name","성함"],["sl-tel","연락처"]]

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

  detail = amDropEmpty(detail);

  var ns = isStore ? "sell-store" : "sell-asset";
  return amSend("sl-fail", {
    kind: "quote",
    form: "sell",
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

  return '<details class="sl-prep"><summary class="sl-prep-h">'+icon("listck",18)+'<b>'+(t === "asset" ? "시설 · 장비" : "매장 · 점포")+' — 미리 챙겨 두시면 빠릅니다</b>'+icon("chev",16)+'</summary>'+
    '<ul>'+L.map(function(x){ return '<li>'+icon("check",14)+'<span>'+esc(x)+'</span></li>'; }).join("")+'</ul></details>';
}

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

function mkLiveWait(kind){
  return (window.AM_LIVE || {})[kind] === "wait"
    ? '<p class="note mk-live-wait" role="status">공개 매물을 확인하고 있습니다…</p>' : "";
}

function mkLiveFail(kind){
  if((window.AM_LIVE || {})[kind] !== "fail") return "";
  return '<p class="notice-bad mk-live-fail" role="status">공개 매물을 불러오지 못했습니다. 지금 보이는 목록이 전부가 아닐 수 있습니다.'+
    ' <button class="btn btn-o" type="button" onclick="mkLiveRetry(\''+kind+'\')">다시 불러오기</button></p>';
}
window.mkLiveRetry = function(kind){ window.AM_LIVE[kind] = ""; mkLiveLoad(kind); if(typeof window.rerender === "function") window.rerender(true); };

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
    '</div>'+
    (region?'<p class="note">공개된 시·군·구의 지역 지도입니다. 실제 매장 위치가 아닙니다.</p>':'')+
    '<p id="listing-save-status" class="note" role="status"></p>';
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

