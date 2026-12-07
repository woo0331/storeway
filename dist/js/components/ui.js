

window.tn = function(tone){ return tone ? (" tn-" + tone) : ""; };

window.PgHero = function(o){
  o = o || {};
  var ph = o.photo && typeof hasPhoto === "function" && hasPhoto(o.photo);
  return '<section class="pgh'+(o.tight?" pgh-tight":"")+(ph?" pgh-im-on":"")+(o.cls ? " "+esc(o.cls) : "")+'">'+

    (ph ? '<span class="pgh-im pgh-im-'+esc(o.photo)+'">'+
          photoBox(o.photo, "", true)+'</span>' : '')+
    '<div class="w">'+
    (o.crumb ? '<nav class="crumb" aria-label="현재 위치">'+o.crumb+'</nav>' : '')+
    (o.kicker ? '<p class="eyebrow">'+esc(o.kicker)+'</p>' : '')+
    '<h1 class="pg-h1">'+(o.h1raw || esc(o.h1||""))+'</h1>'+
    (o.lead ? '<p class="pg-lead">'+(o.leadRaw ? o.lead : esc(o.lead))+'</p>' : '')+
    (o.cta ? '<div class="row-cta">'+o.cta+'</div>' : '')+
  '</div></section>';
};

window.Crumb = function(items){
  return items.map(function(it, i){
    var last = (i === items.length - 1);
    return (i ? '<span aria-hidden="true">'+icon("chev",14)+'</span>' : '')+
      (last || !it[1] ? '<b>'+esc(it[0])+'</b>'
                      : '<a href="'+esc(it[1])+'">'+esc(it[0])+'</a>');
  }).join("");
};

window.EmptyGuide = function(o){
  o = o || {};
  var reads = (o.reads || []).filter(Boolean).slice(0, 4);
  return '<div class="emg">'+
    '<div class="emg-h">'+
      '<span class="emg-ic" aria-hidden="true">'+icon(o.icon||"search",26)+'</span>'+
      '<div>'+
        '<b>'+esc(o.title)+'</b>'+
        '<p>'+esc(o.text || "좋은 업체를 고르려면 가격보다 먼저 확인해야 할 것이 있습니다.")+'</p>'+
      '</div>'+
    '</div>'+
    (reads.length ? '<ul class="emg-l">'+reads.map(function(c){
      return '<li><a href="/content/'+esc(c.slug)+'">'+icon("book",16)+
        '<span>'+esc(c.title)+'</span>'+icon("arrow",15)+'</a></li>';
    }).join("")+'</ul>' : '')+
    '<div class="emg-f">'+

      '<p class="emg-n">'+esc(o.note || "")+'</p>'+
      (o.cta ? '<div class="emg-cta">'+o.cta+'</div>' : '')+
    '</div>'+
  '</div>';
};

window.Empty = function(o){
  o = o || {};

  var reads = (o.reads || []).filter(Boolean).slice(0, 3);
  return '<div class="empty'+(o.sm ? " empty-sm" : "")+(reads.length ? " empty-rd" : "")+'">'+
    '<span class="empty-ic" aria-hidden="true">'+icon(o.icon||"search",26)+'</span>'+
    '<b>'+esc(o.title||"아직 등록된 것이 없습니다")+'</b>'+
    (o.text ? '<p>'+esc(o.text)+'</p>' : '')+
    (reads.length
      ? '<div class="empty-rl">'+
          '<p class="empty-rh">'+esc(o.readTitle || "기다리시는 동안 먼저 보셔도 됩니다")+'</p>'+
          '<ul>'+reads.map(function(c){
            return '<li><a href="/content/'+esc(c.slug)+'">'+
              icon("book",15)+'<span>'+esc(c.title)+'</span></a></li>'; }).join("")+
        '</ul></div>'
      : '')+
    (o.cta ? '<div class="row-cta row-mid">'+o.cta+'</div>' : '')+
  '</div>';
};

window.IndustryGroupChips = function(baseTo, g){
  var G = (window.amIndGroups ? window.amIndGroups() : []);
  if(G.length < 2) return "";
  function url(k){ return baseTo + (k ? "?g=" + encodeURIComponent(k) : ""); }
  return '<ul class="chip-g chip-g-fil">'+
    '<li><a class="chip'+(g?"":" on")+'" href="'+esc(url(""))+'">업종 전체</a></li>'+
    G.map(function(x){
      return '<li><a class="chip'+(g===x.key?" on":"")+'" href="'+esc(url(x.key))+'">'+

        esc(x.name)+' '+x.inds.length+'</a></li>';
    }).join("")+'</ul>';
};

window.IndustryGrid = function(baseTo, current, g){
  var list = (window.AM_INDUSTRIES||[]);

  if(g && window.amIndGroups){
    var grp = window.amIndGroups().filter(function(x){ return x.key === g; })[0];
    if(grp) list = grp.inds;
  }
  return '<ul class="ind-g">'+list.map(function(i){
    var on = (i.key === current);
    return '<li><a class="ind'+tn(i.tone)+(on?" on":"")+'" href="'+esc(baseTo+"/"+i.key)+'"'+
      (on?' aria-current="page"':'')+'>'+

      '<span class="ind-ph" aria-hidden="true">'+(typeof picBox === "function" ? picBox(picKey("ind", i.key), i.icon, "(max-width:640px) 46vw, (max-width:1100px) 30vw, 300px") : "")+'</span>'+
      '<span class="ind-ic">'+icon(i.icon,24)+'</span>'+
      '<b>'+esc(i.name)+'</b>'+
      '<span class="ind-l">'+esc(i.lead)+'</span></a></li>';
  }).join("")+'</ul>';
};

window.RegionSelect = function(id, val, onchange, ph, req){
  return '<select class="sel" id="'+esc(id)+'"'+
    (onchange ? ' onchange="'+esc(onchange)+'"' : '')+ (req ? " required" : "")+
    ' aria-label="지역"><option value="">'+esc(ph || "지역 전체")+'</option>'+
    (window.AM_REGIONS||[]).map(function(r){
      return '<option value="'+esc(r.key)+'"'+(r.key===val?" selected":"")+'>'+
        esc(r.name)+'</option>';
    }).join("")+'</select>';
};
window.IndustrySelect = function(id, val, onchange, ph){
  return '<select class="sel" id="'+esc(id)+'"'+
    (onchange ? ' onchange="'+esc(onchange)+'"' : '')+
    ' aria-label="업종"><option value="">'+esc(ph || "업종 전체")+'</option>'+
    (window.AM_INDUSTRIES||[]).map(function(i){
      return '<option value="'+esc(i.key)+'"'+(i.key===val?" selected":"")+'>'+
        esc(i.name)+'</option>';
    }).join("")+'</select>';
};

window.catTo = function(c){
  if(c.to) return c.to;
  return (c.kind === "provider") ? ("/providers/" + c.key) : ("/c/" + c.key);
};
window.CatCard = function(c, industryKey, qs){
  var items = amCatItems(c, industryKey).slice(0, 5);
  var more  = amCatItems(c, industryKey).length - items.length;

  var base = catTo(c), qa = [];
  if(industryKey) qa.push('i='+encodeURIComponent(industryKey));
  if(qs) qa.push(qs);
  var href = base + (qa.length ? (base.indexOf("?") >= 0 ? "&" : "?")+qa.join("&") : "");

  return '<a class="cat cat-pc'+tn(c.tone)+'" href="'+esc(href)+'" data-rv>'+
    '<span class="cat-ph" aria-hidden="true">'+picBox(picKey("cat", c.key), c.icon || "grid", "(max-width:640px) 92vw, (max-width:1100px) 46vw, 300px")+'</span>'+

    '<span class="cat-ic'+(hasIconArt(c.key) ? " cat-ic-a" : "")+'">'+
      (hasIconArt(c.key) ? iconArt(c.key, 34) : icon(c.icon,22))+'</span>'+
    '<b>'+esc(c.name)+'</b>'+
    '<span class="cat-l">'+esc(c.lead)+'</span>'+
    (items.length ? '<span class="cat-s">'+items.map(function(i){
        return '<em>'+esc(i.name)+'</em>'; }).join("")+
      (more > 0 ? '<em class="cat-s-more">외 '+more+'</em>' : '')+'</span>' : '')+
    '<span class="cat-go" aria-hidden="true">'+icon("arrow",16)+'</span>'+
  '</a>';
};

window.ProviderCard = function(p){
  var s = amProviderStats(p) || {};

  var badges = amProviderBadges(p);
  var subs   = (p.subs||[]).map(amSubName).filter(Boolean);
  var inds   = (p.industries||[]).map(amIndustryName).filter(Boolean);
  var regs   = (p.regions||[]).map(amRegionName).filter(Boolean);
  var folio  = (p.portfolio||[]);
  var cover  = p.cover || (folio[0] && folio[0].after) || "";

  var ex = !!p.sample;
  var to = ex ? "/sample" : ("/p/" + encodeURIComponent(p.id));
  var A  = function(cls, label, extra){
    return '<a class="'+cls+'" href="'+esc(to)+'"'+(extra||"")+'>'+label+'</a>';
  };

  var marks = [];
  if((p.price||[]).length)  marks.push(["won","가격 안내 있음"]);
  if(folio.length)          marks.push(["camera","포트폴리오 "+folio.length+"건"]);
  if(p.as && (p.as.period || p.as.what)) marks.push(["shield","A/S 안내 있음"]);

  var ph = cover
    ? '<img class="ph" src="'+esc(cover)+'" alt="'+esc(p.name)+' 작업 사진" loading="lazy" decoding="async">'
    : "";
  return '<div class="pv'+(ex ? " pv-ex" : "")+(ph ? "" : " nph")+'">'+
    (!ph ? ""
      : ex ? '<span class="pv-ph">'+ph+'</span>'
           : A("pv-ph", ph, ' tabindex="-1" aria-hidden="true"'))+
    '<div class="pv-b">'+
      '<p class="pv-t">'+
        (ex ? '<b>'+esc(p.name)+'</b>' : A("pv-nm", '<b>'+esc(p.name)+'</b>'))+
        (ex ? '<em class="pv-smp">SAMPLE</em>' : '')+
        badges.map(function(bd){
          return '<em class="pv-vf">'+icon("check",13)+esc(bd)+'</em>'; }).join("")+
      '</p>'+

      (subs.length ? '<p class="pv-sv"><small class="pv-lb">가능한 작업</small>'+subs.slice(0,4).map(function(n){
          return '<span>'+esc(n)+'</span>'; }).join("")+
          (subs.length > 4 ? '<em>외 '+(subs.length-4)+'</em>' : '')+'</p>' : '')+
      '<p class="pv-m"><small class="pv-lb">활동 지역</small>'+
        esc(regs.join(" · ") || "지역 미등록")+
        (inds.length ? ' · '+esc(inds.join(" · ")) : '')+
      '</p>'+
      (s.rating !== null && s.rating !== undefined
        ? '<p class="pv-r">'+icon("star",14)+'<b>'+esc(String(s.rating))+'</b>'+
          '<em>후기 '+s.reviews+'</em>'+(s.jobs ? '<em>작업 '+s.jobs+'</em>' : '')+'</p>'
        : '<p class="pv-r pv-r-none">아직 후기가 없습니다</p>')+
      (p.intro ? '<p class="pv-i">'+esc(p.intro)+'</p>' : '')+
      (marks.length ? '<p class="pv-mk">'+marks.map(function(m){
          return '<span>'+icon(m[0],14)+esc(m[1])+'</span>'; }).join("")+'</p>' : '')+
      '<p class="pv-act">'+
        (ex
          ? '<span class="btn btn-o btn-sm pv-act-x">예시 화면입니다</span>'
          : A("btn btn-b btn-sm", '상세보기')+
            '<a class="btn btn-o btn-sm" href="'+esc(quoteTo({
              sub:(p.subs||[])[0]||"", industry:(p.industries||[])[0]||"",
              region:(p.regions||[])[0]||"" }))+'">견적 요청</a>')+
      '</p>'+
    '</div>'+
  '</div>';
};

window.AM_CMP_MAX = 3;

window.amCmpIds = function(){
  return String(nowQS("cmp") || "").split(",")
    .map(function(x){ return x.trim(); })
    .filter(Boolean).slice(0, AM_CMP_MAX);
};

window.cmpToggle = function(id){
  var ids = amCmpIds(), i = ids.indexOf(id);
  if(i >= 0) ids.splice(i, 1);
  else {

    if(ids.length >= AM_CMP_MAX){
      toast(AM_CMP_MAX + "곳까지 나란히 놓을 수 있습니다. 하나를 빼고 담아 주세요.");

      render();
      return;
    }
    ids.push(id);
  }
  var qs = new URLSearchParams(location.search);
  if(ids.length) qs.set("cmp", ids.join(","));
  else qs.delete("cmp");
  var q = qs.toString();
  go(nowPath() + (q ? "?" + q : ""), { keepScroll:true });
};

window.ProviderPickCard = function(p){
  var ids = amCmpIds(), on = ids.indexOf(p.id) >= 0;
  return '<div class="pv-w'+(on ? " on" : "")+'">'+
    ProviderCard(p)+
    '<label class="pv-ck">'+
      '<input type="checkbox"'+(on ? " checked" : "")+
        ' onchange="cmpToggle(\''+esc(p.id)+'\')"'+
        ' aria-label="'+esc(p.name)+' 비교에 담기">'+
      '<span>비교</span>'+
    '</label>'+
  '</div>';
};

window.CmpBar = function(){
  var ids = amCmpIds();
  if(!ids.length) return "";
  var names = ids.map(function(id){
    var p = amProvider(id); return p ? p.name : null; }).filter(Boolean);
  if(!names.length) return "";
  return '<div class="cmp-bar" role="status"><div class="w cmp-bar-in">'+
    '<span class="cmp-bar-n"><b>'+names.length+'곳</b> 담았습니다</span>'+
    '<span class="cmp-bar-l">'+esc(names.join(" · "))+'</span>'+
    '<a class="btn btn-b" href="/compare?ids='+esc(ids.join(","))+'">'+
      '업체 비교하기'+icon("arrow",16)+'</a>'+
  '</div></div>';
};

window.AM_SAVE_KEY = "am.saved.v1";

window.amSaved = function(){
  var v = amGet(AM_SAVE_KEY, []);
  return Array.isArray(v) ? v : [];
};
window.amIsSaved = function(id){ return amSaved().indexOf(id) >= 0; };
window.saveToggle = function(id){
  var l = amSaved(), i = l.indexOf(id);
  if(i >= 0){ l.splice(i, 1); toast("관심 업체에서 뺐습니다"); }
  else { l.push(id); toast("관심 업체에 담았습니다 — MY 에서 보실 수 있습니다"); }
  amSet(AM_SAVE_KEY, l);
  rerender(true);
};

var CAT_BAR = {
  start:    { f:"quote", on:"창업 견적 · 상담 신청", tOn:"창업 준비 견적 접수 중" },
  ops:      { f:"quote", on:"운영 견적 · 상담 신청", tOn:"매장 운영 견적 접수 중" },
  transfer: { f:"quote", on:"양도양수 상담 신청",   tOn:"양도양수 상담 접수 중" },
  close:    { f:"close", on:"무료 상담 신청",       tOn:"폐업 · 철거 상담 접수 중" }
};
var CAT_BAR_OFF = { quote:"지금은 일반 견적 접수를 받지 않습니다", close:"지금은 폐업 · 철거 상담을 받지 않습니다" };
window.CatBar = function(side, o){
  var B = CAT_BAR[side]; if(!B) return "";
  o = o || {};
  var to = B.f === "close" ? "/quote?mode=close&from=bar-" + (o.from || "closure")
                           : quoteTo({ side:side, industry:o.industry });
  var off = typeof amIntakeHref === "function" ? amIntakeHref(B.f) : "/intake";
  return '<div class="cat-bar" data-catbar="'+esc(side)+'">'+
    '<p class="cat-bar-t"><span data-go-form="'+B.f+'">'+esc(B.tOn)+'</span>'+
      '<span data-go-off="'+B.f+'">'+esc(CAT_BAR_OFF[B.f])+'</span></p>'+
    '<a class="btn btn-b" href="'+esc(to)+'" data-go-form="'+B.f+'" data-category-quote="'+esc(to)+'">'+esc(B.on)+'</a>'+
    '<a class="btn btn-o" href="'+esc(off)+'" data-go-off="'+B.f+'" data-category-quote="'+esc(to)+'">상담 신청서 보기</a>'+
    '<button type="button" class="btn btn-b category-quote-resume" data-category-quote="'+esc(to)+'">신청 창 다시 열기</button>'+
  '</div>';
};

window.quoteTo = function(o){
  o = o || {};
  var q = [];
  if(o.cat)      q.push("c="+encodeURIComponent(o.cat));
  if(o.sub)      q.push("s="+encodeURIComponent(o.sub));
  if(o.industry) q.push("i="+encodeURIComponent(o.industry));
  if(o.region)   q.push("r="+encodeURIComponent(o.region));
  if(o.side)     q.push("side="+encodeURIComponent(o.side));

  if(o.bud)      q.push("bud="+encodeURIComponent(o.bud));
  if(o.when)     q.push("when="+encodeURIComponent(o.when));

  if(o.py)       q.push("py="+encodeURIComponent(o.py));

  if(o.offers && o.offers.length)
    q.push("o="+encodeURIComponent([].concat(o.offers).join(",")));
  if(o.pack)     q.push("pk="+encodeURIComponent(o.pack));

  if(o.lst)      q.push("lst="+encodeURIComponent(o.lst));
  if(o.lt)       q.push("lt="+encodeURIComponent(String(o.lt).slice(0, 80)));

  if(o.pv)       q.push("pv="+encodeURIComponent(o.pv));
  if(o.pvn)      q.push("pvn="+encodeURIComponent(String(o.pvn).slice(0, 60)));
  return "/quote" + (q.length ? "?" + q.join("&") : "");
};

window.amGet = function(key, dflt){
  try{ var v = localStorage.getItem(key); return v ? JSON.parse(v) : dflt; }
  catch(e){ return dflt; }
};
window.amSet = function(key, val){
  try{ localStorage.setItem(key, JSON.stringify(val)); }catch(e){}
};
window.amDel = function(key){ try{ localStorage.removeItem(key); }catch(e){} };

window.ReadBand = function(o){
  o = o || {};
  var list = (window.amContentsFor ? amContentsFor(o) : []);
  if(!list.length) return "";
  return '<section class="sec"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">먼저 읽어 두시면</p>'+
      '<h2>'+esc(o.title || "여기서 자주 막히는 것")+'</h2>'+
    '</div>'+
    '<ul class="rd-l">'+list.map(function(c){
      return '<li><a href="/content/'+esc(c.slug)+'">'+
        '<span class="rd-m">'+esc(c.side === "close" ? "폐업" : "창업")+
          (c.read ? ' · '+esc(String(c.read))+'분' : '')+'</span>'+
        '<b>'+esc(c.title)+'</b>'+
        '<span class="rd-p">'+esc(c.lead)+'</span>'+
        '<span class="rd-go" aria-hidden="true">'+icon("arrow",16)+'</span>'+
      '</a></li>';
    }).join("")+'</ul>'+
    '<div class="row-cta"><a class="btn btn-o" href="/content">'+
      '창업 · 폐업 정보 전부 보기'+icon("arrow",16)+'</a></div>'+
  '</div></section>';
};

window.AM_PAGE = 24;

window.amShown = function(total){
  var n = parseInt(nowQS("n"), 10);
  if(!(n > 0)) n = AM_PAGE;
  return Math.min(Math.max(n, AM_PAGE), total);
};

function amPageHref(n){
  var qs = (location.search || "").replace(/^\?/, "")
    .split("&").filter(function(kv){ return kv && kv.indexOf("n=") !== 0; });
  qs.push("n=" + n);
  return nowPath() + "?" + qs.join("&");
};

window.MoreBtn = function(total){
  var n = amShown(total);
  if(n >= total) return "";
  var rest = total - n;
  var step = Math.min(AM_PAGE, rest);

  return '<p class="row-cta row-mid"><a class="btn btn-o" rel="nofollow" data-keep href="'+
    esc(amPageHref(n + step))+'">'+step+'건 더 보기'+icon("arrow",16)+
    '<em class="more-n">'+n+' / '+total+'</em></a></p>';
};

window.FitCard = function(c, industryKey){
  var all  = (window.amCatItems ? amCatItems(c, industryKey) : []);
  var some = all.slice(0, 3).map(function(i){ return i.name; });
  return '<a class="fit'+tn(c.tone)+'" href="'+esc(catTo(c))+
    (industryKey ? '?i='+encodeURIComponent(industryKey) : '')+'">'+
    '<span class="fit-ic">'+icon(c.icon,24)+'</span>'+
    '<span class="fit-b">'+

      '<b><span class="fit-nm">'+esc(c.name)+'</span>'+
        (all.length ? '<em class="fit-n">'+all.length+'</em>' : '')+'</b>'+

      (some.length ? '<i>'+esc(some.join(" · "))+
        (all.length > some.length ? ' 외 '+(all.length-some.length) : '')+'</i>'
        : (c.lead ? '<i>'+esc(c.lead)+'</i>' : ''))+
    '</span>'+
  '</a>';
};

window.FoldBtn = function(id, shut, open){
  return '<button class="fld-b" type="button" aria-expanded="false" '+
      'aria-controls="'+esc(id)+'" '+
      'data-shut="'+esc(shut)+'" data-open="'+esc(open || "접기")+'" '+
      'onclick="foldToggle(\''+esc(id)+'\',this)">'+
    '<span>'+esc(shut)+'</span>'+ icon("chevd", 16) +'</button>';
};

window.FoldAll = function(id, shut, open, cls, opened){
  cls = cls || "is-fold-all";

  return '<button class="fld-b fld-all'+(opened ? " is-open" : "")+'" type="button" aria-expanded="'+(opened ? "true" : "false")+'" '+
      'aria-controls="'+esc(id)+'" '+
      'data-shut="'+esc(shut)+'" data-open="'+esc(open || "접기")+'" '+
      'onclick="foldToggle(\''+esc(id)+'\',this,\''+esc(cls)+'\')">'+
    '<span>'+esc(opened ? (open || "접기") : shut)+'</span>'+ icon("chevd", 16) +'</button>';
};

window.foldToggle = function(id, btn, cls){
  cls = cls || "is-fold";
  var el = document.getElementById(id);
  if(!el || !btn) return;
  var shut = el.classList.toggle(cls);
  btn.setAttribute("aria-expanded", shut ? "false" : "true");
  var t = btn.querySelector("span");
  if(t) t.textContent = shut ? (btn.getAttribute("data-shut") || "더 보기")
                             : (btn.getAttribute("data-open") || "접기");
  btn.classList.toggle("is-open", !shut);
};

window.PackBand = function(side, tone){
  var L = (typeof amPackagesFor === "function") ? amPackagesFor(side) : [];
  if(!L.length) return "";
  return '<section class="sec '+esc(tone || "sec-gray")+' pkg"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">ONE REQUEST</p>'+
      '<h2>여러 개가 필요하시면<br class="br-m"> 묶어서 한 번에 신청하세요</h2>'+
      '<p>일정이 서로 물려 있는 것들입니다. 따로 알아보시면 공사가 끝나고도 '+
        '며칠을 더 기다리게 됩니다.</p>'+
    '</div>'+
    '<ul class="pkg-g">'+L.map(PackCard).join("")+'</ul>'+

    '<p class="sec-note">'+icon("info",15)+
      ' 묶어서 신청하셔도 <b>상품마다 업체와 계약은 따로</b>입니다. '+
      '한 번만 적으시면 저희가 서비스마다 나눠서 확인합니다.</p>'+
  '</div></section>';
};

window.PackCard = function(p){
  var items = (typeof amPackageItems === "function") ? amPackageItems(p.key) : [];
  if(!items.length) return "";
  return '<li class="tn-'+esc(p.tone || "t7")+'"><div class="pkg-c" data-pk="'+esc(p.key)+'">'+
    '<div class="pkg-h">'+
      '<span class="ic-t">'+icon(p.icon, 24)+'</span>'+
      '<div class="pkg-ht"><b>'+esc(p.name)+'</b><i>'+esc(p.lead)+'</i></div>'+
    '</div>'+
    '<p class="pkg-d">'+esc(p.desc || "")+'</p>'+

    FoldBtn("pkg-l-"+p.key, "상품 " + items.length + "개 보기", "상품 접기")+
    '<ul class="pkg-l is-fold" id="pkg-l-'+esc(p.key)+'">'+items.map(function(o){
      var id = "pk-"+p.key+"-"+o.id;
      return '<li><label class="pkg-ck" for="'+esc(id)+'">'+
        '<input type="checkbox" id="'+esc(id)+'" checked '+
          'data-pkg="'+esc(p.key)+'" value="'+esc(o.id)+'" '+
          'onchange="packSync(\'' + esc(p.key) + '\')">'+
        '<span class="pkg-nm">'+esc(o.name)+'</span>'+
      '</label></li>'; }).join("")+'</ul>'+
    '<p class="pkg-go">'+
      '<a class="btn btn-b" id="pkg-go-'+esc(p.key)+'" '+
        'href="'+esc(quoteTo({ pack:p.key, offers:items.map(function(o){ return o.id; }),
                               side:(p.side === "both" ? "" : p.side) }))+'">'+

        '<span id="pkg-n-'+esc(p.key)+'">'+items.length+'개 묶어서 상담 신청</span>'+
        icon("arrow",17)+'</a></p>'+
  '</div></li>';
};

window.packSync = function(key){
  var box = document.querySelector('.pkg-c[data-pk="'+key+'"]');
  var go  = document.getElementById("pkg-go-"+key);
  var n   = document.getElementById("pkg-n-"+key);
  if(!box || !go) return;
  var on = [].slice.call(box.querySelectorAll('input[type="checkbox"]'))
    .filter(function(c){ return c.checked; }).map(function(c){ return c.value; });
  var p = (typeof amPackage === "function") ? amPackage(key) : null;
  if(n) n.textContent = on.length + "개 묶어서 상담 신청";
  if(!on.length){
    go.setAttribute("aria-disabled", "true");
    go.removeAttribute("href");
  }else{
    go.removeAttribute("aria-disabled");
    go.setAttribute("href", quoteTo({ pack:key, offers:on,
      side:(p && p.side !== "both") ? p.side : "" }));
  }
};

window.HallCalcBand = function(o){
  o = o || {};
  var by = {}; (window.AM_TOOLS || []).forEach(function(t){ by[t.key] = t; });
  var L = (o.keys || []).map(function(k){ return by[k]; }).filter(Boolean);
  if(!L.length) return "";
  var tones = o.tones || {};
  return '<section class="sec sec-calc'+(o.cls ? " "+esc(o.cls) : "")+'"><div class="w">'+
    '<div class="sec-hd sec-hd-c">'+
      '<p class="eyebrow">'+esc(o.kicker || "무료 계산도구")+'</p>'+
      '<h2>'+esc(o.title || "숫자를 먼저 보고 정하세요")+'</h2>'+
      '<p>'+esc(o.lead ||
        "가입 없이 바로 쓰실 수 있습니다. 적으신 값은 저장하지 않습니다.")+'</p>'+
    '</div>'+
    '<ul class="mcal-g">'+L.map(function(t){
      var art = (typeof hasIconArt === "function" && hasIconArt(t.icon));
      return '<li class="tn-'+esc(tones[t.key] || "sv1")+'">'+
        '<a href="/tools/'+esc(t.key)+'">'+
        '<span class="mcal-i ia-t" aria-hidden="true">'+
          (art ? iconArt(t.icon, 44) : icon(t.icon, 28))+'</span>'+
        '<b class="mcal-n">'+esc(t.name)+'</b>'+

        ((window.AM_TOOL_IN || {})[t.key] ? '<span class="mcal-io"><span><em>넣는 값</em>'+esc(AM_TOOL_IN[t.key])+'</span>'+
          (t.out ? '<span><em>얻는 결과</em>'+esc(t.out)+'</span>' : '')+'</span>' :
          (t.out ? '<i class="mcal-o">'+esc(t.out)+'</i>' : ''))+
        '<span class="mcal-go" aria-hidden="true">'+icon("arrow",16)+'</span>'+
      '</a></li>'; }).join("")+'</ul>'+
    '<div class="row-cta">'+
      '<a class="btn btn-o" href="/tools">계산도구 전부 보기'+icon("arrow",16)+'</a>'+
      '<a class="btn btn-o" href="/faq">자주 묻는 질문</a>'+
    '</div>'+
  '</div></section>';
};

function ctaF(o){ return (o && o.ctaForm) ? ' data-cta-form="'+esc(o.ctaForm)+'"' : ""; }

window.ctaPair = function(form, on, off){
  var f = ' data-cta-form="'+esc(form || "quote")+'"';
  return '<span data-cta="on"'+f+' hidden>'+esc(on)+'</span><span data-cta="off"'+f+'>'+esc(off)+'</span>';
};

window.hhFlowArt = function(a, la, b, lb){
  var ia = function(n){ return (typeof hasIconArt === "function" && hasIconArt(n)) ? iconArt(n, 96) : icon(n, 56); };
  return '<span class="wp-pa">'+
    '<span class="wp-pa-c">'+ia(a)+'<i>'+esc(la)+'</i></span>'+
    '<span class="wp-pa-x">'+icon("arrow",28)+'</span>'+
    '<span class="wp-pa-c">'+ia(b)+'<i>'+esc(lb)+'</i></span>'+
  '</span>';
};

window.hhJump = function(id){
  var sec = document.getElementById(id);
  if(!sec) return true;
  sec.scrollIntoView({ behavior:"auto", block:"start" });
  var h = sec.querySelector("h2"); if(h){ h.setAttribute("tabindex","-1"); try{ h.focus({preventScroll:true}); }catch(e){} }
  return false;
};

window.hhGoJump = function(path, id){
  if(typeof go !== "function") return true;
  go(path);
  setTimeout(function(){ hhJump(id); }, 0);
  return false;
};
window.HallHero = function(o){
  o = o || {};
  var ph = o.photo && typeof hasPhoto === "function" && hasPhoto(o.photo);
  var checks = (o.checks || []).map(function(c){
    return '<li><span class="hh-ci" aria-hidden="true">'+icon(c[0] || "check", 20)+'</span>'+
      '<span>'+esc(c[1])+'</span></li>';
  }).join("");

  var art = !ph && o.art ? o.art : "";
  return '<section class="pgh hh hh-'+esc(o.side || "start")+(ph ? ' hh-im-on' : '')+(art ? ' hh-art-on' : '')+
    (o.qfirst && o.quick && o.quick.length ? ' hh-qfirst' : '')+(o.sit ? ' hh-sit' : '')+'">'+
    (ph ? '<span class="hh-ph pgh-im-'+esc(o.photo)+'">'+
          photoBox(o.photo, "", true, "(max-width:900px) 100vw, 62vw")+'</span>' : '')+
    (art ? '<span class="hh-ph hh-art" aria-hidden="true">'+art+'</span>' : '')+
    '<div class="w hh-in">'+
      '<div class="hh-tx">'+
        (o.crumb ? '<nav class="crumb" aria-label="현재 위치">'+o.crumb+'</nav>' : '')+
        (o.kicker ? '<p class="hh-k">'+esc(o.kicker)+'</p>' : '')+
        '<h1 class="pg-h1 hh-h1">'+(o.h1raw || esc(o.h1 || ""))+'</h1>'+

        (o.leadHtml ? '<p class="pg-lead hh-lead">'+o.leadHtml+'</p>' : '')+
        (!o.leadHtml && o.lead ? '<p class="pg-lead hh-lead">'+(o.leadM
          ? '<span class="hh-lead-l">'+esc(o.lead)+'</span><span class="hh-lead-m">'+esc(o.leadM)+'</span>'
          : esc(o.lead))+'</p>' : '')+
        '<div class="row-cta hh-cta">'+
          '<a class="btn btn-lg hh-go" href="/intake" data-cta="off"'+ctaF(o)+'>'+
            '접수 안내 보기'+icon("arrow",18)+'</a>'+
          '<a class="btn btn-lg hh-go" href="'+esc(o.quote || "/quote")+'" data-cta="on"'+ctaF(o)+' hidden>'+
            esc(o.goName || "상담 신청하기")+icon("arrow",18)+'</a>'+
          (o.second ? o.second : '')+
        '</div>'+
      '</div>'+

      (o.quick && o.quick.length
        ? '<div class="hh-card hh-quick"><p class="hh-card-t">'+esc(o.cardTitle || "바로 가기")+'</p>'+
          '<ul class="hh-ql">'+o.quick.map(function(q){
            function a(href, go, attr){

              var jump = href.charAt(0) === "#" ? ' onclick="return hhJump(\''+esc(href.slice(1))+'\')"' : "";
              return '<a class="hh-qa" href="'+esc(href)+'"'+jump+(attr || "")+'>'+
                '<span class="hh-ci" aria-hidden="true">'+icon(q.ic || "arrow", 20)+'</span>'+
                '<span class="hh-qt"><b>'+esc(q.b)+'</b>'+
                  (q.d ? '<small class="hh-qd">'+esc(q.d)+'</small>' : '')+
                  '<i>'+esc(go)+'</i></span>'+icon("chev",16)+'</a>';
            }
            return '<li>'+(q.on
              ? a(q.on, q.goOn || q.go, ' data-cta="on" data-cta-form="'+esc(q.form || "close")+'" hidden')+
                a(q.href, q.go, ' data-cta="off" data-cta-form="'+esc(q.form || "close")+'"')
              : a(q.href, q.go))+'</li>';
          }).join("")+'</ul></div>'
        : (checks ? '<div class="hh-card"><p class="hh-card-t">'+esc(o.cardTitle || "이 화면에서 하실 수 있는 것")+'</p>'+
        '<ul class="hh-cl">'+checks+'</ul></div>' : ''))+
    '</div>'+
  '</section>';
};

window.HallSteps = function(o){
  o = o || {};
  var S = (window.AM_STEPS || []);
  if(!S.length) return "";
  return '<section class="sec sec-white hst"><div class="w hst-in">'+
    '<div class="hst-hd"><h2>'+esc(o.title || "상담 신청은 이렇게 진행됩니다")+'</h2>'+
      '<p>'+ctaPair(o.ctaForm || "quote",
        "서비스를 고르시고 한 번만 적어 보내시면 운영자가 확인합니다. 업체에 연락처를 전하기 전에는 따로 동의를 여쭙니다.",
        "접수가 열리면 이 순서로 진행합니다. 지금은 접수를 받지 않아, 접수 방법은 접수 안내에서 확인하실 수 있습니다.")+'</p></div>'+
    '<ol class="hst-g">'+S.map(function(s, i){
      return '<li><span class="hst-n">'+(i+1)+'</span>'+
        '<span class="hst-i" aria-hidden="true">'+icon(s.ic || "check", 26)+'</span>'+
        '<b>'+esc(s.n || "")+'</b></li>';
    }).join("")+'</ol>'+
    '<div class="hst-go">'+
      '<a class="btn btn-lg hh-go" href="/intake" data-cta="off"'+ctaF(o)+'>접수 안내 보기'+icon("arrow",18)+'</a>'+
      '<a class="btn btn-lg hh-go" href="'+esc(o.quote || "/quote")+'" data-cta="on"'+ctaF(o)+' hidden>'+
        esc(o.goName || "상담 신청하기")+icon("arrow",18)+'</a>'+
    '</div>'+
  '</div></section>';
};

function kxPh(key, sz){
  return (key && typeof hasPhoto === "function" && hasPhoto(key))
    ? photoBox(key, "", false, sz || "(max-width:900px) 92vw, 46vw") : "";
}
function kxHd(o){
  return '<div class="kx-hd">'+
    (o.kicker ? '<p class="kx-k">'+esc(o.kicker)+'</p>' : '')+
    '<h2 class="kx-h">'+esc(o.title || "")+'</h2>'+
    (o.lead ? '<p class="kx-lead">'+esc(o.lead)+'</p>' : '')+
  '</div>';
}

window.KxServices = function(o){
  o = o || {};
  var L = (o.items || []).filter(function(x){ return x && x.href; });
  if(!L.length) return "";
  return '<section class="sec '+esc(o.tone || "sec-white")+' kx kx-svc"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w">'+
    kxHd(o)+
    '<ul class="kx-svc-g">'+L.map(function(x){
      var ph = kxPh(x.ph, "(max-width:600px) 46vw, (max-width:1100px) 30vw, 300px");
      var art = (typeof hasIconArt === "function" && hasIconArt(x.ia)) ? iconArt(x.ia, 64) : icon(x.ic || "grid", 40);
      return '<li><a class="kx-svc-c'+(ph ? ' kx-on' : '')+'" href="'+esc(x.href)+'">'+
        '<span class="kx-svc-ph" aria-hidden="true">'+(ph || '<span class="kx-svc-art">'+art+'</span>')+'</span>'+
        '<span class="kx-svc-tx"><b>'+esc(x.n)+'</b>'+(x.d ? '<small>'+esc(x.d)+'</small>' : '')+
        '<i>자세히 보기'+icon("chev",14)+'</i></span></a></li>';
    }).join("")+'</ul>'+
    (o.note ? '<p class="kx-note">'+esc(o.note)+'</p>' : '')+
  '</div></section>';
};

window.KxProcess = function(o){
  o = o || {};
  var S = o.steps || []; if(!S.length) return "";
  var ph = kxPh(o.photo);
  return '<section class="sec '+esc(o.tone || "sec-ivory")+' kx kx-pro'+(ph ? ' kx-on' : '')+(o.cls ? ' '+esc(o.cls) : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w kx-split">'+
    (ph ? '<div class="kx-fig" aria-hidden="true">'+ph+'</div>' : '')+
    '<div class="kx-body">'+kxHd(o)+
      '<ol class="kx-pro-l">'+S.map(function(s, i){
        return '<li><span class="kx-n" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span>'+
          '<span class="kx-pro-tx"><b>'+esc(s[0])+'</b>'+(s[1] ? '<small>'+esc(s[1])+'</small>' : '')+'</span></li>';
      }).join("")+'</ol>'+
      (o.foot ? '<p class="kx-note">'+esc(o.foot)+'</p>' : '')+
      (o.more || '')+
    '</div></div></section>';
};

window.KxCalc = function(o){
  o = o || {};
  var ph = kxPh(o.photo);
  var B = (o.btns || []).filter(function(b){ return b && b.href; });
  return '<section class="sec '+esc(o.tone || "sec-white")+' kx kx-calc'+(ph ? ' kx-on' : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w kx-split kx-rev">'+
    '<div class="kx-body">'+kxHd(o)+
      (o.list && o.list.length ? '<ul class="kx-ck">'+o.list.map(function(t){
        return '<li><span aria-hidden="true">'+icon("check",18)+'</span><span>'+esc(t)+'</span></li>'; }).join("")+'</ul>' : '')+
      (B.length ? '<div class="row-cta kx-go">'+B.map(function(b, i){
        var jump = b.href.charAt(0) === "#" ? ' onclick="return hhJump(\''+esc(b.href.slice(1))+'\')"' : "";
        return '<a class="btn btn-lg '+(i ? 'btn-o' : 'btn-b')+'" href="'+esc(b.href)+'"'+jump+'>'+(b.ic ? icon(b.ic,18)+' ' : '')+esc(b.t)+'</a>'; }).join("")+'</div>' : '')+
      (o.note ? '<p class="kx-note kx-warn">'+icon("info",16)+'<span>'+esc(o.note)+'</span></p>' : '')+
    '</div>'+
    (ph ? '<div class="kx-fig" aria-hidden="true">'+ph+'</div>' : '')+
  '</div></section>';
};

window.KxCta = function(o){
  o = o || {};
  var ph = kxPh(o.photo, "(max-width:900px) 92vw, 40vw");
  return '<section class="sec '+esc(o.tone || "sec-ivory")+' kx kx-cta"><div class="w">'+
    '<div class="kx-cta-c'+(ph ? ' kx-on' : '')+'">'+
      '<div class="kx-cta-tx">'+
        (o.kicker ? '<p class="kx-k">'+esc(o.kicker)+'</p>' : '')+
        '<h2 class="kx-h">'+esc(o.title || "")+'</h2>'+
        (o.lead ? '<p class="kx-lead">'+esc(o.lead)+'</p>' : '')+
        '<div class="row-cta kx-go">'+
          '<a class="btn btn-lg btn-b" href="/intake" data-cta="off"'+ctaF(o)+'>접수 안내 보기'+icon("arrow",18)+'</a>'+
          '<a class="btn btn-lg btn-b" href="'+esc(o.quote || "/quote")+'" data-cta="on"'+ctaF(o)+' hidden>'+esc(o.goName || "무료 상담 신청하기")+icon("arrow",18)+'</a>'+
          (o.second ? '<a class="btn btn-lg btn-o" href="'+esc(o.second.href)+'">'+esc(o.second.t)+'</a>' : '')+
        '</div>'+
      '</div>'+
      (ph ? '<div class="kx-cta-ph" aria-hidden="true">'+ph+'</div>' : '')+
    '</div></div></section>';
};

window.kxSvc = function(cat, sub, n, d, ia, ph){
  var c = (window.AM_CATS || []).filter(function(x){ return x.key === cat; })[0];
  if(!c) return null;
  if(sub && !(c.items || []).some(function(i){ return i.key === sub; })) return null;
  var base = catTo(c);
  var href = sub ? base + (base.indexOf("?") >= 0 ? "&" : "?") + "s=" + encodeURIComponent(sub) : base;
  return { n:n || c.name, d:d || "", href:href, ia:ia || cat, ph:ph || "" };
};

function kpPh(key, sz){ return (key && typeof hasPhoto === "function" && hasPhoto(key)) ? photoBox(key, "", false, sz || "(max-width:600px) 46vw, 300px") : ""; }
function kpArt(ia, ic){ return '<span class="kp-art">'+((typeof hasIconArt === "function" && hasIconArt(ia)) ? iconArt(ia, 72) : icon(ic || "grid", 44))+'</span>'; }
function kpJump(href){ return href && href.charAt(0) === "#" ? ' onclick="return hhJump(\''+esc(href.slice(1))+'\')"' : ""; }
function kpKicker(t){ return t ? '<p class="kp-k">'+esc(t)+'</p>' : ""; }

window.KpServices = function(o){
  var L = (o.items || []).filter(function(x){ return x && x.href; });
  if(!L.length) return "";
  return '<section class="sec '+esc(o.tone || "sec-white")+' kp kp-svc'+(o.cls ? ' '+esc(o.cls) : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w kp-svc-in">'+
    '<div class="kp-hd">'+kpKicker(o.kicker || "SERVICE")+'<h2 class="kp-h">'+(o.titleHtml || esc(o.title))+'</h2>'+(o.lead ? '<p class="kp-lead">'+esc(o.lead)+'</p>' : '')+'</div>'+
    '<ul class="kp-svc-g">'+L.map(function(x){
      var ph = kpPh(x.ph);
      return '<li><a class="kp-c" href="'+esc(x.href)+'"'+kpJump(x.href)+'>'+
        '<span class="kp-ph" aria-hidden="true">'+(ph || kpArt(x.ia, x.ic))+'</span>'+
        '<span class="kp-tx"><b>'+esc(x.n)+'</b><small>'+esc(x.d || "")+'</small></span>'+
        '<span class="kp-go" aria-hidden="true">'+icon("arrow",16)+'</span></a></li>';
    }).join("")+'</ul>'+
  '</div></section>';
};

window.KpProcess = function(o){
  var S = o.steps || []; if(!S.length) return "";
  return '<section class="sec '+esc(o.tone || "sec-ivory")+' kp kp-pro'+(o.cls ? ' '+esc(o.cls) : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w">'+
    '<div class="kp-pro-hd"><div>'+kpKicker(o.kicker || "PROCESS")+'<h2 class="kp-h">'+esc(o.title)+'</h2></div>'+
      (o.lead ? '<p class="kp-lead">'+esc(o.lead)+'</p>' : '')+
      (o.moreHtml ? '<span class="kp-more">'+o.moreHtml+'</span>' : o.more ? '<a class="btn btn-o kp-more" href="'+esc(o.more.href)+'"'+kpJump(o.more.href)+'>'+esc(o.more.t)+icon("chev",15)+'</a>' : '')+
    '</div>'+
    '<ol class="kp-pro-g">'+S.map(function(s, i){
      var ph = kpPh(s.ph), inner =
        '<span class="kp-ph" aria-hidden="true">'+(ph || kpArt(s.ia, s.ic))+'</span>'+
        '<span class="kp-n" aria-hidden="true">'+String(i+1).padStart(2,"0")+'</span>'+
        '<span class="kp-tx"><b>'+esc(s.n)+'</b><small>'+esc(s.d || "")+'</small></span>';
      return '<li>'+(s.href ? '<a class="kp-c" href="'+esc(s.href)+'"'+kpJump(s.href)+'>'+inner+'<span class="kp-go" aria-hidden="true">'+icon("chev",16)+'</span></a>' : '<div class="kp-c">'+inner+'</div>')+'</li>';
    }).join("")+'</ol>'+(o.after || '')+
  '</div></section>';
};

window.KpBanner = function(o){
  var ph = kpPh(o.photo, "(max-width:900px) 100vw, 60vw");
  return '<section class="sec-calc kp kp-ban'+(ph ? ' kp-on' : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'>'+
    (ph ? '<span class="kp-ban-ph" aria-hidden="true">'+ph+'</span>' : '')+
    '<div class="w kp-ban-in"><div class="kp-ban-tx">'+kpKicker(o.kicker)+
      '<h2 class="kp-h">'+(o.titleHtml || esc(o.title))+'</h2>'+
      (o.lead ? '<p class="kp-lead">'+esc(o.lead)+'</p>' : '')+
      '<div class="row-cta kp-ban-go">'+(o.btns || []).map(function(b, i){
        return '<a class="btn btn-lg '+(i ? 'kp-btn-o' : 'kp-btn')+'" href="'+esc(b.href)+'"'+kpJump(b.href)+'>'+(b.ic ? icon(b.ic,18)+' ' : '')+esc(b.t)+icon("chev",16)+'</a>'; }).join("")+'</div>'+
      (o.note ? '<p class="kp-ban-n">'+icon("info",15)+'<span>'+esc(o.note)+'</span></p>' : '')+
    '</div>'+
    (o.card ? '<div class="kp-ban-card"><p>'+esc(o.card.title)+'</p><ul>'+o.card.list.map(function(t){ return '<li>'+icon("check",16)+'<span>'+esc(t)+'</span></li>'; }).join("")+'</ul></div>' : '')+
  '</div></section>';
};

window.KpCards = function(o){
  var L = (o.items || []).filter(function(x){ return x && x.href; });
  if(!L.length) return "";
  return '<section class="sec '+esc(o.tone || "sec-white")+' kp kp-cards'+(o.cls ? ' '+esc(o.cls) : '')+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="w kp-svc-in">'+
    '<div class="kp-hd">'+kpKicker(o.kicker)+'<h2 class="kp-h">'+esc(o.title)+'</h2>'+(o.lead ? '<p class="kp-lead">'+esc(o.lead)+'</p>' : '')+
      (o.more ? '<a class="btn btn-o kp-more" href="'+esc(o.more.href)+'"'+kpJump(o.more.href)+'>'+esc(o.more.t)+icon("chev",15)+'</a>' : '')+'</div>'+
    '<ul class="kp-svc-g'+(L.length === 3 ? ' kp-g3' : '')+'">'+L.map(function(x){
      var ph = kpPh(x.ph), ext = /^https?:/.test(x.href);
      return '<li><a class="kp-c" href="'+esc(x.href)+'"'+(ext ? ' target="_blank" rel="noopener"' : kpJump(x.href))+'>'+
        '<span class="kp-ph" aria-hidden="true">'+(ph || kpArt(x.ia, x.ic))+'</span>'+
        '<span class="kp-tx"><b>'+esc(x.n)+(x.tag ? ' <em class="kp-tag">'+esc(x.tag)+'</em>' : '')+'</b><small>'+esc(x.d || "")+'</small><i>'+esc(x.go || "자세히 보기")+icon("chev",14)+'</i></span></a></li>';
    }).join("")+'</ul>'+(o.after || '')+
    (o.note ? '<p class="kp-note">'+esc(o.note)+'</p>' : '')+
  '</div></section>';
};

window.KpWhy = function(o){
  var ph = kpPh(o.photo, "(max-width:900px) 100vw, 36vw");
  return '<section class="sec sec-ivory kp kp-why'+(ph ? ' kp-on' : '')+'">'+
    (ph ? '<span class="kp-why-ph" aria-hidden="true">'+ph+'</span>' : '')+
    '<div class="kp-why-in"><p class="kp-pill">WHY '+esc(typeof amBrand === "function" ? amBrand() : "")+'?</p>'+
      '<h2 class="kp-h">'+esc(o.title)+'</h2>'+
      '<ul class="kp-why-g">'+(o.items || []).map(function(x){ return '<li><span class="kp-why-i" aria-hidden="true">'+icon(x.ic || "check", 26)+'</span><span><b>'+esc(x.b)+'</b><small>'+esc(x.d)+'</small></span></li>'; }).join("")+'</ul>'+
    '</div></section>';
};

window.KpCta = function(o){
  return '<section class="kp kp-cta"><div class="w kp-cta-in"><div><h2 class="kp-h">'+esc(o.title)+'</h2>'+(o.lead ? '<p class="kp-lead">'+esc(o.lead)+'</p>' : '')+'</div>'+
    '<div class="row-cta kp-cta-go">'+
      (o.second ? '<a class="btn btn-lg kp-btn-o" href="'+esc(o.second.href)+'"'+kpJump(o.second.href)+'>'+esc(o.second.t)+icon("chev",16)+'</a>' : '')+
      '<a class="btn btn-lg kp-btn-w" href="/intake" data-cta="off"'+ctaF(o)+'>'+icon("calendar",18)+' 접수 안내 보기</a>'+
      '<a class="btn btn-lg kp-btn-w" href="'+esc(o.quote || "/quote")+'" data-cta="on"'+ctaF(o)+' hidden>'+icon("calendar",18)+' '+esc(o.goName || "무료 상담신청")+'</a>'+
    '</div></div></section>';
};

function sitQs(o, k){
  var q = [];
  var keep = o.keep || {};
  Object.keys(keep).forEach(function(n){ if(keep[n]) q.push(n + "=" + encodeURIComponent(keep[n])); });
  if(k) q.push(o.key + "=" + encodeURIComponent(k));
  return o.base + (q.length ? "?" + q.join("&") : "");
}
window.sitQs = sitQs;
function SitPickCard(s){

  return PickCard(s).replace(/(id|for)="pk-/g, '$1="sp-');
}
window.SitPickCard = SitPickCard;
window.SitFlow = function(o){
  o = o || {};
  var id = o.id || "sit", sel = o.sel || "";
  var hit = (o.opts || []).filter(function(x){ return x.k === sel; })[0];
  var R = hit && typeof o.res === "function" ? o.res(sel) : null;
  var cards = (o.opts || []).map(function(x){
    var on = hit && x.k === hit.k;
    var ph = x.ph && typeof hasPhoto === "function" && hasPhoto(x.ph)
      ? photoBox(x.ph, "", false, "(max-width:700px) 46vw, 280px") : "";
    return '<li><a class="sitf-o'+(on ? " is-on" : "")+'" href="'+esc(sitQs(o, x.k))+'" data-keep data-focus="'+esc(id)+'-res"'+
      (on ? ' aria-current="true"' : '')+'>'+
      '<span class="sitf-ph" aria-hidden="true">'+(ph || ((typeof hasIconArt === "function" && x.ia && hasIconArt(x.ia)) ? iconArt(x.ia, 56) : icon(x.ic || "grid", 34)))+'</span>'+
      '<span class="sitf-t"><b>'+esc(x.b)+'</b>'+(x.d ? '<small>'+esc(x.d)+'</small>' : '')+'</span>'+
      '<span class="sitf-ck" aria-hidden="true">'+icon(on ? "check" : "chev", 16)+'</span>'+
    '</a></li>';
  }).join("");
  return '<section class="sec '+esc(o.tone || "sec-white")+' sitf" id="'+esc(id)+'"><div class="w">'+
    '<ol class="sitf-st" aria-label="진행 순서">'+
      '<li class="'+(hit ? "is-done" : "is-now")+'"><i>1</i>내 상황</li>'+
      '<li class="'+(hit ? "is-now" : "")+'"><i>2</i>결과 확인</li>'+
      '<li><i>3</i>다음 행동</li></ol>'+
    '<div class="sitf-hd">'+(o.kicker ? '<p class="eyebrow">'+esc(o.kicker)+'</p>' : '')+
      '<h2>'+esc(o.title || "지금 어떤 상황이세요?")+'</h2>'+
      (o.lead ? '<p>'+esc(o.lead)+'</p>' : '')+'</div>'+
    '<ul class="sitf-g sitf-g'+(o.opts || []).length+'">'+cards+'</ul>'+
    (o.extra || '')+
    (R ? SitResult(o, id, hit, R)
       : '<p class="sitf-hint">'+icon("info",15)+' '+esc(o.hint || "고르시면 바로 아래에 지금 할 일과 다음 행동이 나옵니다.")+'</p>')+
  '</div></section>';
};
function SitResult(o, id, hit, R){
  var todo = (R.todo || []).map(function(t, i){
    return '<li><i>'+(i + 1)+'</i><span>'+(typeof t === "string" ? esc(t) : '<b>'+esc(t[0])+'</b> '+esc(t[1] || ""))+'</span></li>';
  }).join("");
  var pk = R.pick && R.pick.ids ? R.pick.ids.map(function(x){ return amPickOne(x); }).filter(Boolean) : [];
  var side = (R.pick && R.pick.side) || o.side || "start";
  var main = R.main;
  function mainBtn(){
    if(!main) return "";
    var inner = (main.ic ? icon(main.ic, 18) + " " : "") + esc(main.t) + icon("arrow", 18);
    if(main.gate)
      return '<a class="btn btn-b btn-lg sitf-main" href="'+esc(main.href)+'" data-cta="on" data-cta-form="'+esc(main.gate)+'" hidden>'+inner+'</a>'+

             (pk.length ? '' : '<a class="btn btn-b btn-lg sitf-main" href="/intake" data-cta="off" data-cta-form="'+esc(main.gate)+'">접수 안내 보기'+icon("arrow",18)+'</a>');
    return '<a class="btn btn-b btn-lg sitf-main" href="'+esc(main.href)+'"'+(main.js ? ' onclick="'+esc(main.js)+'"' : '')+'>'+inner+'</a>';
  }
  var NEXT = (main || (R.more && R.more.length)
      ? '<p class="sitf-sub">다음 행동</p><div class="sitf-next">'+mainBtn()+
          (R.more || []).map(function(m){
            return '<a class="btn btn-o sitf-2" href="'+esc(m.href)+'">'+(m.ic ? icon(m.ic,16) + " " : "")+esc(m.t)+'</a>';
          }).join("")+'</div>'
      : '');
  var n = amPickCount();
  return '<div class="sitf-res" id="'+esc(id)+'-res" tabindex="-1" aria-live="polite">'+
    '<div class="sitf-rh"><p class="sitf-k">'+icon("check",14)+' 고르신 상황 · '+esc(hit.b)+'</p>'+
      '<a class="sitf-re" href="'+esc(sitQs(o, ""))+'" data-keep data-focus="'+esc(id)+'">다시 고르기</a></div>'+
    '<h3>'+esc(R.title)+'</h3>'+(R.lead ? '<p class="sitf-rl">'+esc(R.lead)+'</p>' : '')+
    (todo ? '<p class="sitf-sub">지금 할 일</p><ol class="sitf-do">'+todo+'</ol>' : '')+
    (R.first || '')+
    (R.mainFirst ? NEXT : '')+
    (pk.length
      ? '<div class="sitf-pkw"><p class="sitf-sub">'+esc(R.pick.title || "맡길 서비스 고르기")+' <small>여러 개 고르실 수 있습니다</small></p>'+
          '<ul class="sitf-pk pk-g">'+pk.map(SitPickCard).join("")+'</ul>'+
          '<div class="sitf-sum">'+
            '<p class="sitf-sum-t"><span>고르신 서비스 <b data-pick-n>'+n+'</b>개</span>'+
              '<button class="sitf-clr" type="button" data-pick-row'+(n ? "" : " hidden")+' onclick="pickClear()">전부 해제</button></p>'+
            '<ul class="sitf-rows pkb-l" data-pick-rows>'+(typeof pickRows === "function" ? pickRows() : "")+'</ul>'+
            '<a class="btn btn-b btn-lg sitf-main" data-pick-go="'+esc(side)+'" data-go-form="'+esc(amPickGoForm(side))+'" href="'+esc(amPickQuoteTo(side))+'">'+
              '<span>'+(n ? "선택한 " + n + "개 서비스 견적 신청하기" : "견적 신청하기")+'</span>'+icon("arrow",18)+'</a>'+
            '<a class="btn btn-b btn-lg sitf-main pk-closed" href="/intake" data-pick-closed="'+esc(side)+'" data-go-form="'+esc(amPickGoForm(side))+'">접수 안내 보기'+icon("arrow",18)+'</a>'+
            (R.pick.note ? '<p class="sitf-note">'+esc(R.pick.note)+'</p>' : '')+
            '<p class="sitf-note">고르기만 하면 접수되지 않습니다. 신청하기를 누르셔야 접수됩니다. 고르신 것은 이 브라우저에 남습니다.</p>'+
          '</div></div>'
      : '')+
    (R.mainFirst ? '' : NEXT)+
    (R.after || '')+
  '</div>';
}
window.SitResult = SitResult;

window.ListHead = function(o){
  o = o || {};
  var chips = (o.conds || []).filter(function(c){ return c && c[0]; }).map(function(c){
    return '<li><span>'+esc(c[0])+'</span>'+(c[1] ? '<a href="'+esc(c[1])+'" data-keep aria-label="'+esc(c[0])+' 조건 빼기">'+icon("x",13)+'</a>' : '')+'</li>';
  }).join("");
  return '<div class="lsh" id="'+esc(o.id || "lsh")+'">'+
    '<p class="lsh-n"><b>'+(o.fail ? "—" : o.n)+'</b>'+esc(o.unit || "건")+
      (o.fail ? " · 목록을 불러오지 못함" : (o.total === 0 ? " · 아직 등록된 곳이 없습니다" : (chips ? " · 고른 조건에 맞는 결과" : " · 전체")))+'</p>'+
    (chips ? '<ul class="lsh-c">'+chips+'</ul><a class="lsh-x" href="'+esc(o.reset)+'" data-keep>조건 초기화</a>' : '')+
  '</div>';
};
window.ListState = function(o){

  if(o.fail) return '<div class="lst lst-fail" role="alert">'+icon("info",18)+
    '<p><b>목록을 불러오지 못했습니다.</b> 잠시 뒤 새로고침해 주세요. 아래 안내와 신청은 그대로 쓰실 수 있습니다.</p>'+
    '<a class="btn btn-o" href="'+esc(location.pathname + location.search)+'" onclick="location.reload();return false">새로고침</a></div>';
  if(o.n) return "";
  if(!o.total) return o.zeroAll || "";
  return '<div class="lst lst-cond">'+icon("sliders",18)+
    '<p><b>고르신 조건에 맞는 '+esc(o.what || "결과")+'가 없습니다.</b> 전체에는 '+o.total+'건이 있습니다. 조건을 바꾸거나 초기화해 보세요.</p>'+
    '<a class="btn btn-b" href="'+esc(o.reset)+'" data-keep>조건 초기화</a></div>';
};

function ctBtn(b, cls){
  if(!b) return "";
  var inner = '<span class="cg-bi" aria-hidden="true">'+icon(b.ic || "arrow", 20)+'</span><span class="cg-bt">'+esc(b.t)+'</span>'+icon("chev", 16);
  if(b.form){
    return '<a class="'+cls+'" data-cta="on" data-cta-form="'+esc(b.form)+'" href="'+esc(b.href)+'" hidden>'+inner+'</a>'+
      '<a class="'+cls+'" data-cta="off" data-cta-form="'+esc(b.form)+'" href="/intake">'+
        '<span class="cg-bi" aria-hidden="true">'+icon("info", 20)+'</span><span class="cg-bt">'+esc(b.off || "접수 안내 보기")+'</span>'+icon("chev", 16)+'</a>';
  }
  return '<a class="'+cls+'" href="'+esc(b.href)+'"'+(b.id ? ' id="'+esc(b.id)+'"' : '')+'>'+inner+'</a>';
}

function ctRow(r){
  var ph = r.ph && typeof hasPhoto === "function" && hasPhoto(r.ph);
  var art = (typeof hasIconArt === "function" && hasIconArt(r.ic)) ? iconArt(r.ic, 34) : icon(r.ic || "store", 26);
  return '<li><a class="cg-r'+(ph ? ' cg-r-ph' : '')+'" href="'+esc(r.href)+'">'+
    (ph ? '<span class="cg-rp" aria-hidden="true">'+photoBox(r.ph, "", false, "128px")+'</span>'
        : '<span class="cg-ri" aria-hidden="true">'+art+'</span>')+
    '<span class="cg-rt"><b>'+esc(r.t)+'</b>'+(r.d ? '<i>'+esc(r.d)+'</i>' : '')+'</span>'+
    icon("chev", 18)+'</a></li>';
}

function ctTile(t){

  var ph = t.ph && typeof hasPhoto === "function" && hasPhoto(t.ph);
  var art = (typeof hasIconArt === "function" && hasIconArt(t.ic)) ? iconArt(t.ic, 44) : icon(t.ic || "check", 30);
  var on = typeof amPickHas === "function" && amPickHas(t.id);
  var fid = "ctt-" + String(t.id).replace(/[^a-z0-9]/gi, "-");
  return '<li><label class="cg-t'+(ph ? ' cg-t-ph' : '')+'" for="'+fid+'">'+
    '<input type="checkbox" class="pk-ck cg-tc" id="'+fid+'" data-pick="'+esc(t.id)+'"'+(on ? ' checked' : '')+
      ' onchange="pickToggle(\''+esc(t.id)+'\', this)">'+
    (ph ? '<span class="cg-tp" aria-hidden="true">'+photoBox(t.ph, "", false, "128px")+'</span>'
        : '<span class="cg-ti" aria-hidden="true">'+art+'</span>')+
    '<span class="cg-tt"><b>'+esc(t.t)+'</b>'+(t.d ? '<i class="cg-td">'+esc(t.d)+'</i>' : '')+'</span>'+
    '<i class="cg-tk"><span class="cg-tk-off">담기</span><span class="cg-tk-on">담음</span></i></label></li>';
}
window.CatTop = function(o){
  o = o || {};

  var ph = o.photo && typeof hasPhoto === "function" && hasPhoto(o.photo);
  var hd = '<div class="ctop-hd"><div><h1>'+esc(o.h1)+'</h1><p class="ctop-s">'+esc(o.sub || "")+'</p></div></div>';
  return '<section class="ctop ctop-'+esc(o.side || "start")+'"'+(o.id ? ' id="'+esc(o.id)+'"' : '')+'><div class="ctop-g'+(ph ? ' ctop-g-ph' : '')+'">'+
    (ph ? '<div class="ctop-ph">'+photoBox(o.photo, "", true, "(max-width:900px) 100vw, 640px")+'<div class="w ctop-ov">'+hd+'</div></div>' : '')+
    '<div class="w ctop-in">'+(ph ? '' : hd)+
      '<div class="ctop-go">'+ctBtn(o.a1, "cg-b cg-b1")+ctBtn(o.a2, "cg-b cg-b2")+'</div>'+
      (o.body || '')+
    '</div></div></section>';
};
window.ctRows = function(L){ return '<ul class="cg-l">'+L.map(ctRow).join("")+'</ul>'; };
window.ctTiles = function(L){ return '<ul class="cg-tg">'+L.map(ctTile).join("")+'</ul>'; };
