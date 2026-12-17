

window.AM_GNB = [

  { to:"/startup",   name:"창업 준비", sub:[
      { to:"/startup",      name:"창업 준비 한눈에" },
      { to:"/g/startup",    name:"아이템 · 행정 · 자금" },
      { to:"/g/location",   name:"상권 · 입지" },
      { to:"/g/build",      name:"인테리어 · 설비" },
      { to:"/tools/cost",   name:"창업 비용 계산" },
      { to:"/franchise",    name:"프랜차이즈" } ] },
  { to:"/stores", name:"매장 매물", sub:[
      { to:"/stores",          name:"매장 매물 찾기" },
      { to:"/assets",          name:"시설 · 장비 매물" },
      { to:"/sell",            name:"매물 등록", form:"sell", off:"/stores?t=out#store-guide", offName:"매장 넘기는 순서" },
      { to:"/stores?t=in#store-guide", name:"매장 인수 순서" },
      { to:"/tools/premium",   name:"권리금 계산" } ] },
  { to:"/closure",   name:"폐업·철거", sub:[
      { to:"/closure",              name:"정리 방법 찾기" },
      { to:"/quote?mode=close&from=gnb", name:"매장 정리 상담", form:"close", off:"/closure#pick", offName:"정리 서비스 고르기" },
      { to:"/providers/demolish",   name:"철거" },
      { to:"/providers/restore",    name:"원상복구" },
      { to:"/c/process",            name:"폐업 절차" },
      { to:"/tools/closecost",      name:"폐업 예상비용" } ] },
  { to:"/providers", name:"전문가 상담", sub:[
      { to:"/providers",  name:"분야별 업체 찾기" },
      { to:"/quote",      name:"견적 · 상담 신청", form:"quote", off:"/intake", offName:"접수 안내" },
      { to:"/join",       name:"파트너 입점 안내" } ] },
  { to:"/square",    name:"사장님 커뮤니티", sub:[
      { to:"/operation?daily=1", name:"장사노트" },
      { to:"/square", name:"사장님 광장" },
      { to:"/square?tab=diary", name:"장사 일기" },
      { to:"/operation?daily=1&tab=magazine", name:"사장님 매거진" },
      { to:"/operation?daily=1&tab=saved", name:"저장 · 내 일정" } ] },
  { to:"/content",   name:"정보·가이드", sub:[
      { to:"/content",  name:"이용 가이드" },
      { to:"/tools",    name:"계산도구 13개" },
      { to:"/support",  name:"지원사업 찾는 곳" },
      { to:"/faq",      name:"자주 묻는 질문" },
      { to:"/about",    name:"플랫폼 소개" } ] }
];

var MNAV = [
  { to:"/",          name:"홈",       icon:"home" },
  { to:"/providers", name:"서비스",    icon:"grid" },
  { to:"/tools",     name:"계산도구",  icon:"calc" },
  { to:"/content",   name:"가이드",    icon:"book" },
  { to:"/my",        name:"내 기록",   icon:"user" }
];

function brandName(){ return (window.AM_BRAND || {}).name || ""; }
function brandSub(){  return (window.AM_BRAND || {}).sub  || ""; }

function logoSub(){
  var B = window.AM_BRAND || {}, sb = B.sub || "";
  return (sb && sb !== (B.name || "")) ? sb : "";
}

function brandMark(where){
  var B = window.AM_BRAND || {};
  if(!B.mark) return "";
  var id = "bmg-" + (where || "hd");
  var st = where === "ft"
    ? '<stop offset="0" stop-color="#DCCBB5"/><stop offset="1" stop-color="#B8956D"/>'
    : '<stop offset="0" stop-color="#B8956D"/><stop offset=".55" stop-color="#7A5633"/><stop offset="1" stop-color="#6A4B3B"/>';
  return '<svg class="bmark" viewBox="'+esc(B.markBox || "0 0 500 420")+'" aria-hidden="true" focusable="false">'+
    '<defs><linearGradient id="'+id+'" x1="0" y1="0" x2="1" y2="1">'+st+'</linearGradient></defs>'+
    '<path fill="url(#'+id+')" fill-rule="evenodd" d="'+esc(B.mark)+'"/></svg>';
}
function Logo(where){
  var B = window.AM_BRAND || {}, nm = brandName();
  var mark = B.logo
    ? '<img class="lg-img" src="'+esc(B.logo)+'" alt="'+esc(nm)+'" '+
      'width="120" height="28">'
    : "";
  if(where === "ft"){
    return '<a class="lg lg-ft" href="/" aria-label="'+esc(nm)+' 홈">'+
      (mark || '<span class="lg-ft-i" aria-hidden="true">'+brandMark("ft")+'</span><b>'+esc(nm)+'</b><i>'+esc(brandSub())+'</i>')+'</a>';
  }

  return '<a class="lg hd-lg" href="/" aria-label="'+esc(nm)+' 홈">'+
    (mark ? mark :
      '<span class="hd-lg-i" aria-hidden="true">'+(brandMark("hd") || icon("store",20))+'</span>'+
      '<span class="hd-lg-t"><b>'+esc(nm)+'</b>'+
        (logoSub() ? '<i>'+esc(logoSub())+'</i>' : '')+'</span>')+
  '</a>';
}

function Header(){

  return '<header class="hd"><div class="w-wide hd-in">'+
    Logo() +
    '<nav class="gnb" id="gnb" aria-label="주요 메뉴">'+
      AM_GNB.map(function(m, i){
        return '<div class="gnb-i">'+
          '<a class="gnb-a" href="'+esc(m.to)+'" data-to="'+esc(m.to)+'">'+esc(m.name)+'</a>'+
          (m.sub && m.sub.length
            ? '<button class="gnb-x" type="button" aria-expanded="false" aria-controls="gnb-m-'+i+'" '+
                'aria-label="'+esc(m.name)+' 하위 메뉴" onclick="gnbOpen('+i+')">'+icon("chevd",16)+'</button>'+
              '<div class="gnb-m" id="gnb-m-'+i+'" role="group" aria-label="'+esc(m.name)+'">'+gnbSub(m.sub)+'</div>'
            : '')+
        '</div>';
      }).join("")+
    '</nav>'+
    '<div class="hd-r">'+

      '<form class="hd-s" role="search" onsubmit="return hdSearch(event)">'+
        '<span class="hd-s-i" aria-hidden="true">'+icon("search",18)+'</span>'+
        '<input type="search" id="hdQ" name="q" autocomplete="off" '+
          'aria-label="통합 검색" placeholder="서비스 · 매장 · 정보 검색">'+
      '</form>'+
      '<a class="hd-ic hd-ic-s" href="/search" aria-label="검색">'+icon("search",20)+'</a>'+

      '<a class="hd-lgn" id="hdU" href="/my" hidden>'+icon("user",16)+'<span class="hd-lgn-t">로그인 및 회원가입</span></a>'+
      '<span class="hd-sep" aria-hidden="true"></span>'+

      '<span class="hd-auth" id="hdAuth" hidden></span>'+

      '<a class="hd-txt" href="/my">'+icon("user",18)+'<span>내 기록</span></a>'+

      '<a class="btn btn-nv hd-cta hd-cta-off" href="/intake" data-cta="off">'+
        '접수 안내'+icon("arrow",16)+'</a>'+
      '<a class="btn btn-nv hd-cta hd-cta-on" href="/quote" data-to="/quote" data-cta="on" hidden>'+
        '<span class="hd-cta-w">무료 </span>견적 신청'+icon("arrow",16)+'</a>'+

      '<button class="hd-ic hd-mb" type="button" id="hdMb" aria-label="메뉴"'+
        ' aria-expanded="false" aria-controls="hdMenu" onclick="hdMenu()">'+
        icon("menu",22)+'</button>'+
    '</div>'+
    HeaderDrawer()+
  '</div></header>';
}

function gnbSub(L){
  return L.map(function(x){
    if(!x.form)
      return '<a href="'+esc(x.to)+'" data-to="'+esc(x.to)+'">'+esc(x.name)+'</a>';
    return '<a href="'+esc(x.to)+'" data-to="'+esc(x.to.split("?")[0] === "/quote" && x.form === "quote" ? "/quote" : x.to)+'" '+
        'data-cta="on" data-cta-form="'+esc(x.form)+'" hidden>'+esc(x.name)+'</a>'+
      '<a href="'+esc(x.off)+'" data-cta="off" data-cta-form="'+esc(x.form)+'">'+esc(x.offName || x.name)+'</a>';
  }).join("");
}

window.gnbOpen = function(i, on){
  els(".gnb-i").forEach(function(g, k){
    var b = g.querySelector(".gnb-x"); if(!b) return;
    var want = (k === i) ? (on === undefined ? b.getAttribute("aria-expanded") !== "true" : !!on) : false;
    b.setAttribute("aria-expanded", want ? "true" : "false");
    g.classList.toggle("open", want);
  });
};
if(!window.__gnbWired){
  window.__gnbWired = true;
  document.addEventListener("keydown", function(e){ if(e.key === "Escape") window.gnbOpen(-1, false); });
  document.addEventListener("click", function(e){
    if(!(e.target && e.target.closest && e.target.closest(".gnb-i"))) window.gnbOpen(-1, false);
  });
}

function HeaderDrawer(){

  return '<div class="hd-dw" id="hdMenu" hidden>'+
    '<nav class="hd-dw-g" aria-label="전체 메뉴">'+
      AM_GNB.map(function(m, i){
        if(!(m.sub && m.sub.length))
          return '<a href="'+esc(m.to)+'" data-to="'+esc(m.to)+'">'+esc(m.name)+icon("arrow",16)+'</a>';
        return '<div class="hd-dw-sec">'+
          '<div class="hd-dw-h"><a href="'+esc(m.to)+'" data-to="'+esc(m.to)+'">'+esc(m.name)+'</a>'+
            '<button type="button" class="hd-dw-x" aria-expanded="false" aria-controls="hd-dw-m-'+i+'" '+
              'aria-label="'+esc(m.name)+' 하위 메뉴 펼치기" onclick="hdDwOpen(this)">'+icon("chevd",18)+'</button></div>'+
          '<div class="hd-dw-m" id="hd-dw-m-'+i+'" hidden>'+gnbSub(m.sub)+'</div>'+
        '</div>';
      }).join("")+
      '<a href="/my" id="hdDwMy">'+esc("내 기록")+icon("arrow",16)+'</a>'+
      '<a href="/join">'+esc("파트너 입점")+icon("arrow",16)+'</a>'+

      '<a href="/search">'+esc("통합검색")+icon("arrow",16)+'</a>'+
    '</nav>'+
  '</div>';
}

window.hdDwOpen = function(b){
  var m = document.getElementById(b.getAttribute("aria-controls")); if(!m) return;
  var on = b.getAttribute("aria-expanded") !== "true";
  b.setAttribute("aria-expanded", on ? "true" : "false");
  if(on) m.removeAttribute("hidden"); else m.setAttribute("hidden","");
  b.closest(".hd-dw-sec").classList.toggle("open", on);
};
window.hdMenu = function(open){
  var dw = document.getElementById("hdMenu"),
      bt = document.getElementById("hdMb");
  if(!dw || !bt) return;
  var on = (open === undefined) ? dw.hasAttribute("hidden") : !!open;
  if(on) dw.removeAttribute("hidden"); else dw.setAttribute("hidden","");
  bt.setAttribute("aria-expanded", on ? "true" : "false");
};

window.amQuoteOpen = function(){
  if(!(window.WOW_BIZ && WOW_BIZ.sosReady)) return Promise.resolve(false);
  if(typeof window.amAuthAsk !== "function") return Promise.resolve(false);
  return window.amAuthAsk().then(function(a){ return !!(a && a.quoteOpen); },
                                 function(){ return false; });
};

window.amIntakeOpen = function(form){
  form = form || "quote";
  if(!(window.WOW_BIZ && WOW_BIZ.sosReady)) return Promise.resolve(false);
  if(typeof window.amAuthAsk !== "function") return Promise.resolve(false);
  return window.amAuthAsk().then(function(a){
    return !!(a && a.intake && a.intake[form] === true); }, function(){ return false; });
};

window.amIntakeHref = function(f, href){
  f = f || "quote";
  if(f === "quote") return "/intake";
  var asset = f === "sell" && (/[?&]t=asset/.test(String(href || "")) ||
              (typeof nowPath === "function" && nowPath() === "/assets"));
  return "/intake?f=" + f + (asset ? "&t=asset" : "");
};
function intakeLinksFix(){
  els('#view a[href="/intake"], #pk-bar a[href="/intake"]').forEach(function(a){
    var c = a.closest("[data-cta-form],[data-go-form],[data-go-off]");
    var f = c ? (c.getAttribute("data-cta-form") || c.getAttribute("data-go-form") || c.getAttribute("data-go-off")) : "quote";
    if(f !== "quote") a.setAttribute("href", amIntakeHref(f));
  });
}
function ctaTagLinks(){
  var cats = (window.AM_CLOSE_SCOPE && AM_CLOSE_SCOPE.cats) || [];
  els('#view a.btn[href^="/quote"], #view a.btn[href^="/sell"], #view a.btn[href^="/join"]').forEach(function(a){
    if(a.hasAttribute("data-cta") || a.hasAttribute("data-go-form")) return;
    var h = a.getAttribute("href") || "", f = "quote";
    if(h.indexOf("/sell") === 0) f = "sell";
    else if(h.indexOf("/join") === 0) f = "join";
    else {
      var q = {};
      (h.split("?")[1] || "").split("#")[0].split("&").forEach(function(kv){
        var p = kv.split("="); if(p[0]) q[p[0]] = decodeURIComponent(p[1] || ""); });
      if(q.mode === "close") f = "close";
      else if(q.side === "close" && q.c && cats.indexOf(String(q.c).split("/")[0]) >= 0){
        a.setAttribute("href", "/quote?mode=close&from=cat-" + String(q.c).replace(/[^a-z0-9]/gi, "-") +
          "&sv=" + encodeURIComponent(q.s ? q.c + "/" + q.s : q.c));
        f = "close";
      }
    }
    a.setAttribute("data-go-form", f);

    var nx = a.nextElementSibling;

    var box = a.parentNode, box2 = box && box.parentNode;
    var has = function(n){ return n && n.querySelector && n.querySelector('a[href^="/intake"]:not([data-go-off])'); };
    if(!(nx && nx.getAttribute("data-go-off") === f) && !has(box) && !has(box2)){
      var o = document.createElement("a");

      o.className = "btn btn-o go-off" + (/\bbtn-lg\b/.test(a.className) ? " btn-lg" : "");
      o.setAttribute("href", amIntakeHref(f, h));
      o.setAttribute("data-go-off", f);
      o.textContent = (GO_OFF_SAY[f] || GO_OFF_SAY.quote) + " · 안내 보기";
      a.parentNode.insertBefore(o, a.nextSibling);
    }
  });
}
var GO_OFF_SAY = { quote:"견적 접수 중단", close:"상담 접수 중단", sell:"매물 등록 중단", join:"입점 접수 중단" };
window.hdCtaPaint = hdCtaPaint;
function hdCtaPaint(){
  ctaTagLinks();
  intakeLinksFix();

  var forms = { quote:1, close:1, sell:1, join:1 };
  els('[data-cta],[data-gate]').forEach(function(a){
    forms[a.getAttribute("data-cta-form") || a.getAttribute("data-gate") || "quote"] = 1; });
  Object.keys(forms).forEach(function(f){
    window.amIntakeOpen(f).then(function(open){
      els('[data-cta]').forEach(function(a){
        if((a.getAttribute("data-cta-form") || "quote") !== f) return;
        var mine = a.getAttribute("data-cta") === (open ? "on" : "off");
        if(mine) a.removeAttribute("hidden"); else a.setAttribute("hidden","");
      });
      els('[data-gate="'+f+'"]').forEach(function(b){

        b.disabled = !open || (b.id === "cq-go" && !!document.getElementById("cq-gu") &&
                                document.getElementById("cq-gu").value === "out");
      });
      document.documentElement.classList.toggle("iq-" + f, !!open);
    });
  });
}

function amEntryCur(){
  var p = window.location.pathname, q = new URLSearchParams(window.location.search);
  if(p === "/quote"){
    var v = function(id){ var e = document.getElementById(id); return e && e.value ? e.value : ""; };
    if(q.get("mode") === "close"){
      if(v("cq-gu")) q.set("gu", v("cq-gu")); if(v("cq-ind")) q.set("i", v("cq-ind"));
    } else {
      if(v("q-reg")) q.set("r", v("q-reg")); if(v("q-ind")) q.set("i", v("q-ind"));
    }
  }
  var qs = q.toString();
  return p + (qs ? "?" + qs : "");
}
window.amEntryCur = amEntryCur;

document.addEventListener("click", function(ev){
  var a = ev.target && ev.target.closest && ev.target.closest('#hdU, #hdDwMy, #mnav a[data-to="/my"]');
  if(a && window.amAuthNow && window.AM_AUTH_ASKED_ONCE) amEntryPaint(amAuthNow());
}, true);
function amEntryPaint(a){
  var cur = amEntryCur();
  var st = (a && a.on && a.signedIn) ? "in" : ((a && a.on && a.kakao) ? "out" : "off");
  var href = st === "out" && window.location.pathname !== "/my" ? "/my?next=" + encodeURIComponent(cur) : "/my";
  var u = document.getElementById("hdU");
  if(u){ u.setAttribute("href", st === "in" ? "/my" : href); u.setAttribute("data-auth", st);
         var t = u.querySelector(".hd-lgn-t"); if(t) t.textContent = st === "in" ? "내 계정" : "로그인 및 회원가입";
         if(st === "off") u.setAttribute("hidden", ""); else u.removeAttribute("hidden"); }
  var d = document.getElementById("hdDwMy");
  if(d){ d.setAttribute("href", href);
         d.firstChild.textContent = st === "in" ? "내 계정" : st === "out" ? "로그인 및 회원가입" : "내 기록"; }
  els('#mnav a[data-to="/my"]').forEach(function(m){ m.setAttribute("href", href); });
}
window.amEntryPaint = amEntryPaint;

function hdFit(){
  var hd = document.querySelector(".hd"); if(!hd) return;
  hd.classList.remove("hd-nosub", "hd-sicon");
  var g = document.getElementById("gnb"), lg = hd.querySelector(".hd-lg"), r = hd.querySelector(".hd-r");
  if(!g || !lg || !r || !g.getClientRects().length) return;
  var it = [].slice.call(g.children).filter(function(e){ return e.getClientRects().length; });
  if(!it.length) return;
  function room(){
    var a = it[0].getBoundingClientRect(), b = it[it.length-1].getBoundingClientRect();
    return Math.min(a.left - lg.getBoundingClientRect().right, r.getBoundingClientRect().left - b.right);
  }
  if(room() >= 24) return;
  hd.classList.add("hd-nosub");
  if(room() >= 24) return;
  hd.classList.add("hd-sicon");
}
window.hdFit = hdFit;
(function(){
  var t = 0; function later(){ clearTimeout(t); t = setTimeout(hdFit, 60); }
  window.addEventListener("resize", later);
  window.addEventListener("load", hdFit);
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(hdFit);
  var p = amEntryPaint; window.amEntryPaint = amEntryPaint = function(x){ p(x); hdFit(); };
})();
function hdAuthPaint(){
  var box = document.getElementById("hdAuth");
  if(!box || typeof window.amAuthAsk !== "function") return;
  window.amAuthAsk().then(function(a){
    window.AM_AUTH_ASKED_ONCE = true;
    amEntryPaint(a);

    if(!a || !a.on || (!a.signedIn && !a.kakao)){ box.setAttribute("hidden",""); box.innerHTML = ""; return; }
    box.removeAttribute("hidden");
    box.innerHTML = a.signedIn
      ? '<a class="hd-txt" href="/my">'+icon("user",18)+
          '<span>'+esc("내 계정")+'</span></a>'
      : '<a class="hd-txt" href="/my?next='+encodeURIComponent(window.location.pathname + window.location.search)+'">'+icon("user",18)+
          '<span>'+esc("로그인")+'</span></a>';

    var es = window.amAuthErrSay ? amAuthErrSay() : "";
    if(es && typeof window.toast === "function") toast(es);
  });
}

function gnbQuoteHref(){
  if(!window.quoteTo) return "/quote";
  var p = nowPath(), seg = p.split("/").filter(Boolean), o = {};
  if(seg[0] === "providers" && seg[1]) o.cat = seg[1];
  if(seg[0] === "c" && seg[1])         o.cat = seg[1];
  if((seg[0] === "startup" || seg[0] === "closure") && seg[1]) o.industry = seg[1];
  if(seg[0] === "startup") o.side = "start";
  if(seg[0] === "closure") o.side = "close";

  if(nowQS("i")) o.industry = nowQS("i");
  if(nowQS("r")) o.region   = nowQS("r");
  if(nowQS("s")) o.sub      = nowQS("s");
  if(nowQS("c")) o.cat      = nowQS("c");
  return window.quoteTo(o);
}

function paintGnb(){
  var p = nowPath();
  var hd = document.querySelector(".hd");
  if(hd) hd.classList.toggle("is-home", p === "/");

  if(typeof window.hdMenu === "function") window.hdMenu(false);

  els('a[data-to="/quote"]', document.querySelector(".hd") || document)
    .forEach(function(a){ a.setAttribute("href", gnbQuoteHref()); });
  var g = $("gnb"); if(!g) return;
  if(typeof window.gnbOpen === "function") window.gnbOpen(-1, false);

  var best = -1, bestN = 0;
  (window.AM_GNB || []).forEach(function(m, k){
    var n = (m.sub || []).some(function(x){ return x.to.split(/[?#]/)[0] === p && x.to.split(/[?#]/)[0] !== m.to; }) ? 2
          : (p === m.to || p.indexOf(m.to + "/") === 0) ? 1 : 0;
    if(n > bestN){ bestN = n; best = k; }
  });
  els("a.gnb-a", g).forEach(function(a, k){
    var to = a.getAttribute("data-to");
    var on = k === best;
    a.classList.toggle("on", on);
    if(on) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");

    if(to === "/quote") a.setAttribute("href", gnbQuoteHref());
  });
}

function MobileNav(){
  return '<nav class="mnav" id="mnav" aria-label="아래 메뉴">'+
    MNAV.map(function(m){
      return '<a href="'+esc(m.to)+'" data-to="'+esc(m.to)+'">'+

        '<span class="mnav-i" data-ic="'+esc(m.icon)+'" aria-hidden="true">'+icon(m.icon,24)+'</span><span class="mnav-t">'+esc(m.name)+'</span></a>';
    }).join("")+
  '</nav>';
}

var MNAV_NEAR = [
  [/^\/tools/,                                   "/tools"],
  [/^\/(content|faq|about|support)/,             "/content"],

  [/^\/my/,                                      "/my"],
  [/^\/(search|compare|providers|p\/|c\/|g\/|quote|join|franchise|sell|stores|assets|s\/|a\/|startup|operation|transfer|closure)/, "/providers"]
];
function paintMnav(){
  var n = $("mnav"); if(!n) return;
  var p = nowPath(), want = null;
  for(var i=0;i<MNAV_NEAR.length;i++){ if(MNAV_NEAR[i][0].test(p)){ want = MNAV_NEAR[i][1]; break; } }
  if(p === "/") want = "/";
  els("a", n).forEach(function(a){
    var on = a.getAttribute("data-to") === want;
    a.classList.toggle("on", on);
    if(on) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  });
}

function ftWith(w, pair){
  if(typeof koWith === "function") return koWith(w, pair);
  var t = String(w || ""), c = t.charCodeAt(t.length - 1) - 0xAC00;
  return t + ((c >= 0 && c < 11172 && c % 28) ? pair.charAt(0) : pair.charAt(1));
}
function Footer(){

  var stages = (window.AM_STAGES || []).map(function(st){
    return ["/g/" + st.key, st.name];
  });

  var journeys = (window.AM_JOURNEYS || []).map(function(j){
    return [j.to, j.name];
  });

  var cols = [

    [brandName(), [["/about","서비스 소개"]].concat(journeys)],
    ["사업 단계", stages],
    ["서비스",   [["/providers","업체 찾기"],["/content","정보센터"],
                  ["/tools","사장님 도구"],["/stores","매장 찾기"],

                  ["/sell","매장 내놓기"],
                  ["/assets","시설 · 집기"],["/franchise","프랜차이즈"],
                  ["/support","창업 · 폐업 지원"],["/quote","견적 요청"]]],
    ["파트너",   [["/join","파트너 입점"],["/sales-team","재택 영업팀"]]],
    ["고객지원", [["/faq","자주 묻는 질문"],["/terms","이용약관"],
                  ["/privacy","개인정보처리방침"]]]
  ];

  var tail = [["/search","통합검색"],["/my","내 기록"]];

  var telNo = (typeof bizVal === "function") ? String(bizVal("phone") || "") : "";
  var band = '<div class="ft-band"><div class="w ft-bw">'+

    '<p class="ft-bb"><span class="ft-bb-i" aria-hidden="true">'+brandMark("ft")+'</span><span class="ft-bb-t"><b>'+esc(brandName())+'</b><span>'+esc(brandSub())+'</span></span></p>'+
    [["layers","필요한 서비스 고르기","고른 서비스를 하나씩 이어서 신청"],
     ["calc","계산도구 · 가이드","비용과 준비 순서를 미리 확인"],
     ["users","창업부터 폐업까지","단계마다 필요한 서비스를 한곳에서"]].map(function(x){
      return '<p class="ft-bi">'+icon(x[0],26)+'<span><b>'+esc(x[1])+'</b><i>'+esc(x[2])+'</i></span></p>';
    }).join("")+
    (telNo ? '<a class="ft-bi ft-bc" href="tel:'+esc(telNo.replace(/[^0-9]/g,""))+'">'+icon("phone",26)+'<span><b>고객센터 '+esc(telNo)+'</b><i>전화로 문의하기</i></span></a>'
        : '<a class="ft-bi ft-bc" href="/faq">'+icon("chat",26)+'<span><b>문의 · 도움말</b><i>자주 묻는 질문 보기</i></span></a>')+
  '</div></div>';

  return '<footer class="ft">'+band+'<div class="w">'+
    '<div class="ft-g">'+
      '<div class="ft-b">'+
        Logo("ft") +
        '<p>'+esc((window.AM_BRAND||{}).slogan || "")+'<br> '+
          '창업에 필요한 모든 것, 폐업에 필요한 모든 것.</p>'+
        '<a class="btn btn-nv" href="/join" data-go-form="join">업체 입점하기'+icon("arrow",16)+'</a>'+
      '</div>'+

      cols.map(function(c){
        return '<div class="ft-col"><h2><button type="button" class="ft-fold" '+
          'aria-expanded="true" onclick="ftFold(this)">'+
          '<span>'+esc(c[0])+'</span>'+icon("chevd",16)+'</button></h2><ul>'+
          c[1].map(function(l){
            return '<li><a href="'+esc(l[0])+'">'+esc(l[1])+'</a></li>';
          }).join("")+'</ul></div>';
      }).join("")+
    '</div>'+

    '<div class="ft-end">'+
      '<ul class="ft-tail">'+tail.map(function(l){
        return '<li><a href="'+esc(l[0])+'">'+esc(l[1])+'</a></li>'; }).join("")+'</ul>'+

      '<p class="ft-role">'+esc(ftWith(brandName(),"은는"))+' 통신판매중개자이며 '+
        '입점 업체와 이용자 사이의 거래 당사자가 아닙니다. '+
        '상품 · 서비스 · 거래 조건에 대한 책임은 각 업체에 있습니다.</p>'+
      '<div class="ft-biz" id="ft-biz"></div>'+
    '</div>'+
  '</div></footer>';
}

function paintBiz(){
  var box = $("ft-biz"); if(!box) return;
  var B = window.WOW_BIZ || {};

  var rows = [
    ["상호", B.company], ["대표", B.ceo], ["사업자등록번호", B.brn],
    ["통신판매업신고", B.mailOrder], ["주소", B.address],
    ["문의", B.email], ["전화", B.phone]
  ].filter(function(r){ return r[1]; });

  if(!rows.length){
    box.innerHTML = '<span class="ft-cp">© '+new Date().getFullYear()+' '+
      esc(brandName())+'</span>';
    if(!window.__bizWarned){
      window.__bizWarned = true;
      console.warn("[site] 사업자 정보가 비어 있습니다. js/data/site.js 의 WOW_BIZ 를 채우세요 (전자상거래법 제10조).");
    }
    return;
  }
  box.innerHTML = rows.map(function(r){
    return '<span>'+esc(r[0])+' '+esc(r[1])+'</span>';
  }).join("") + '<span class="ft-cp">© '+new Date().getFullYear()+' '+esc(brandName())+'</span>';
}

window.paintChrome = function(){ paintGnb(); paintMnav(); paintBiz(); hdFit();

  if(window.amAuthNow && window.AM_AUTH_ASKED_ONCE) amEntryPaint(amAuthNow()); };

window.ftFold = function(btn){
  var col = btn.closest(".ft-col"); if(!col) return;
  var shut = col.classList.toggle("is-fold");
  btn.setAttribute("aria-expanded", shut ? "false" : "true");
};

window.mountChrome = function(){
  var t = $("chrome-t"), b = $("chrome-b");
  if(t) t.innerHTML = Header();
  if(b) b.innerHTML = Footer() + MobileNav();

  if(b && window.innerWidth <= 900)
    els(".ft-col", b).forEach(function(c){
      c.classList.add("is-fold");
      var f = c.querySelector(".ft-fold");
      if(f) f.setAttribute("aria-expanded", "false");
    });
  paintChrome();

  hdAuthPaint();
  hdCtaPaint();
};

window.hdSearch = function(e){
  e.preventDefault();
  var el = $("hdQ"), v = ((el && el.value) || "").trim();
  if(!v){ toast("찾으실 것을 적어 주세요"); if(el) el.focus(); return false; }
  if(!/[0-9A-Za-zㄱ-ㆎ가-힣]/.test(v)){ toast("글자나 숫자로 적어 주세요"); el.focus(); return false; }
  go("/search?q=" + encodeURIComponent(v));
  if(el) el.blur();
  return false;
};
