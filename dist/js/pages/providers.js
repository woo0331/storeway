

function pvCats(){
  return (window.AM_CATS||[]).filter(function(c){ return c.kind === "provider"; });
}

function pvQOf(c){
  var subs = (amCatItems(c, "") || []).map(function(i){ return i.name; }).join(" ");
  return (c.name+" "+(c.lead||"")+" "+(c.kw||"")+" "+subs)
    .toLowerCase().replace(/\s+/g, "");
}

function pvUrl(i, r, j, v){
  var q = [];
  if(i) q.push("i="+encodeURIComponent(i));
  if(r) q.push("r="+encodeURIComponent(r));
  if(j) q.push("j="+encodeURIComponent(j));
  if(v) q.push(v === "f" ? "f=1" : "v=1");
  return "/providers"+(q.length ? "?"+q.join("&") : "");
}

window.pvFind = function(q){
  q = String(q || "").trim().toLowerCase().replace(/\s+/g, "");
  var rows = [].slice.call(document.querySelectorAll("#pv-g > li[data-pv-q]"));
  var hit = 0;
  rows.forEach(function(el){
    var on = !q || (el.getAttribute("data-pv-q") || "").indexOf(q) >= 0;
    el.hidden = !on;
    if(on) hit++;
  });
  var n = document.getElementById("pv-n");
  if(n) n.textContent = hit + "개 분야";
  var r = document.getElementById("pv-r");
  if(r){
    r.hidden = !q;
    r.textContent = hit ? (hit + "개 분야를 찾았습니다")
      : "찾으시는 말로는 나오지 않습니다 — 아래 거르개에서 골라 보세요.";
    r.className = "pkf-r" + (q && !hit ? " is-zero" : "");
  }
};

window.pvGo = function(){
  var i = $("pv-i"), r = $("pv-r2"), j = $("pv-j"), v = $("pv-v");
  go(pvUrl(i && i.value, r && r.value, j && j.value, v && v.value));
};

window.pvSvcGo = function(sel){
  if(!sel || !sel.value) return;
  var i = $("pv-i"), r = $("pv-r2"), v = $("pv-v");
  var q = [];
  if(i && i.value) q.push("i="+encodeURIComponent(i.value));
  if(r && r.value) q.push("r="+encodeURIComponent(r.value));
  if(v && v.value) q.push(v.value === "f" ? "f=1" : "v=1");
  go("/providers/"+sel.value+(q.length ? "?"+q.join("&") : ""));
};

function PageProviders(){
  var ind = nowQS("i"), reg = nowQS("r"), jy = nowQS("j");
  var v   = nowQS("v") === "1" ? "v" : (nowQS("f") === "1" ? "f" : "");
  var JY  = (window.AM_JOURNEYS || []);
  var all = pvCats();

  var jys = JY.filter(function(x){
    return all.some(function(c){ return amJourneyOfCat(c.key) === x.key; });
  });
  if(jy && !jys.some(function(x){ return x.key === jy; })) jy = "";

  var list = jy ? all.filter(function(c){ return amJourneyOfCat(c.key) === jy; }) : all;

  var carry = [];
  if(reg) carry.push("r="+encodeURIComponent(reg));
  if(v)   carry.push(v === "f" ? "f=1" : "v=1");
  var qs = carry.join("&");

  return PgHero({
    kicker:"업체찾기",
    h1raw:"원하는 조건으로<br class=\"br-m\"> 업체를 찾아보세요.",

    leadRaw:true,
    lead:esc("지역과 업종을 고르시면 그 조건이 분야 화면까지 그대로 따라갑니다. ")+
         ctaPair("quote", "한 번 적으신 내용으로 여러 곳에 견적을 요청하실 수 있습니다.",
           "지금은 견적 접수를 받지 않아, 분야별 설명과 준비 글을 먼저 보실 수 있습니다."),
    cta:'<a class="btn btn-b btn-lg" href="'+esc(quoteTo({industry:ind, region:reg}))+'">'+
        '견적부터 요청하기'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-b btn-lg" href="#pv-g" data-cta="off" data-cta-form="quote">분야 먼저 보기'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-o btn-lg" href="/join">업체 입점하기</a>',
    tight:true
  })+
  '<section class="sec sec-white"><div class="w">'+

    '<div class="pkf pv-find">'+
      '<label class="pkf-l" for="pv-q">어떤 일을 맡기시나요?</label>'+
      '<span class="pkf-w">'+icon("search",18)+
        '<input class="pkf-i" id="pv-q" type="search" autocomplete="off"'+
          ' placeholder="서비스 검색 (예: 인테리어, 철거, POS)"'+
          ' oninput="pvFind(this.value)">'+
      '</span>'+
      '<p class="pkf-r" id="pv-r" hidden></p>'+
    '</div>'+

    '<div class="fil pv-fil">'+
      '<span class="fil-ic" aria-hidden="true">'+icon("sliders",18)+'</span>'+
      RegionSelect("pv-r2", reg, "pvGo()")+
      IndustrySelect("pv-i", ind, "pvGo()")+
      '<select class="sel" id="pv-s" aria-label="서비스" onchange="pvSvcGo(this)">'+
        '<option value="">서비스 전체</option>'+
        all.map(function(c){
          return '<option value="'+esc(c.key)+'">'+esc(c.name)+'</option>';
        }).join("")+
      '</select>'+
      '<select class="sel" id="pv-j" aria-label="분야" onchange="pvGo()">'+
        '<option value="">분야 전체</option>'+
        jys.map(function(x){
          return '<option value="'+esc(x.key)+'"'+(jy===x.key?" selected":"")+'>'+
            esc(x.name)+'</option>';
        }).join("")+
      '</select>'+

      '<select class="sel" id="pv-v" aria-label="확인 상태" onchange="pvGo()">'+
        '<option value="">확인 상태 전체</option>'+
        '<option value="v"'+(v==="v"?" selected":"")+'>확인된 곳만</option>'+
        '<option value="f"'+(v==="f"?" selected":"")+'>포트폴리오 있는 곳만</option>'+
      '</select>'+
      '<span class="fil-n" id="pv-n">'+list.length+'개 분야</span>'+
    '</div>'+

    '<ul class="cat-g cat-g4 pvc-g" id="pv-g">'+
      list.map(function(c){
        return '<li data-pv-q="'+esc(pvQOf(c))+'">'+CatCard(c, ind, qs)+'</li>';
      }).join("")+
    '</ul>'+

    '<p class="note note-mid">분야는 정해진 차례로 냅니다. '+
      '광고로 위에 올린 자리는 없습니다.</p>'+
  '</div></section>'+
  PvZeroBand()+
  SampleBand();
}

function PvZeroBand(){
  if((window.AM_PROVIDERS||[]).length) return "";
  var c = function(to, ic, b, d, attr){
    return '<li'+(attr || "")+'><a href="'+esc(to)+'"><span class="pvz-i" aria-hidden="true">'+icon(ic,22)+'</span>'+
      '<b>'+esc(b)+'</b><span>'+esc(d)+'</span></a></li>'; };
  return '<section class="sec sec-white pvz"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">지금 할 수 있는 것</p>'+
      '<h2>등록된 업체는 아직 0곳입니다</h2>'+
      '<p>분야를 눌러 무엇을 하는 곳인지, 비용이 무엇으로 갈리는지 먼저 보실 수 있습니다.</p></div>'+
    '<ul class="pvz-g">'+
      c("/content", "book", "이용 가이드", "업체를 부르기 전에 알아 두면 좋은 것") +
      c("/tools", "calc", "계산도구", "창업비 · 손익분기 · 권리금 · 폐업비용") +
      c(quoteTo({}), "doc", "조건 남기기", "적어 두시면 맞는 업체를 찾아 드립니다", ' data-cta="on" data-cta-form="quote" hidden') +
      c("/intake", "info", "접수 안내", "지금은 견적 접수를 받지 않습니다 — 접수 방법 보기", ' data-cta="off" data-cta-form="quote"') +
    '</ul>'+
  '</div></section>';
}

function SampleBand(){
  var p = amSample("provider");
  if(!p || (window.AM_PROVIDERS||[]).length) return "";
  return '<section class="sec sec-gray"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">SAMPLE</p>'+
      '<h2>업체 카드는 이렇게 보입니다</h2>'+
      '<p>아직 등록된 업체가 없습니다. 지어내지 않고, 대신 '+
        '<b>입점하면 어떻게 나가는지</b>를 예시로 보여 드립니다.</p></div>'+
    '<div class="smp-card">'+ProviderCard(p)+'</div>'+
    '<p class="row-cta">'+
      '<a class="btn btn-b btn-lg" href="/sample">업체 상세 예시 보기'+icon("arrow",18)+'</a>'+
      '<a class="btn btn-o btn-lg" href="/join">업체로 입점하기</a>'+
    '</p>'+
  '</div></section>';
}

function SvcPageBands(cat, items){
  var d = (typeof amSvcPage === "function") ? amSvcPage(cat.key) : null;
  if(!d) return "";
  var out = "";

  var isPv = (cat.kind === "provider");

  if(d.when && d.when.length){
    out += '<section class="sec sec-ivory"><div class="w">'+
      '<div class="sec-hd"><p class="eyebrow">WHEN</p>'+
        '<h2>'+(isPv ? esc(cat.name)+' 업체를 이런 때 찾으십니다'
                     : '이런 때 보시면 됩니다')+'</h2></div>'+
      '<ul class="svp-when">'+ d.when.map(function(w){
        return '<li>'+icon("check",18)+'<span>'+esc(w)+'</span></li>';
      }).join("")+'</ul>'+
    '</div></section>';
  }

  if(d.flow && d.flow.length){
    out += '<section class="sec sec-white"><div class="w">'+
      '<div class="sec-hd"><p class="eyebrow">HOW</p>'+
        '<h2>어떻게 진행되나요</h2>'+

        (items && items.length
          ? '<p>'+esc(cat.name)+' 안에서 '+items.length+'가지를 '+
            (isPv ? '맡는 업체를 찾으실 수 있습니다.' : '다룹니다.')+'</p>'
          : '')+
      '</div>'+
      '<ol class="svp-flow">'+ d.flow.map(function(s, i){
        return '<li><b class="svp-n">'+(i + 1 < 10 ? "0" : "")+(i + 1)+'</b>'+
          '<b class="svp-fn">'+esc(s.n)+'</b>'+
          '<i class="svp-fd">'+esc(s.d)+'</i></li>';
      }).join("")+'</ol>'+
    '</div></section>';
  }

  if(d.cost && d.cost.length){
    out += '<section class="sec sec-blue"><div class="w">'+
      '<div class="sec-hd"><p class="eyebrow">COST</p>'+
        '<h2>비용은 무엇으로 갈리나요</h2>'+
        '<p>같은 평수라도 아래 조건에 따라 크게 달라집니다. '+
          '그래서 금액을 미리 적어 두지 않고, 조건을 남기시면 업체가 '+
          '그 조건으로 견적을 냅니다.</p></div>'+
      '<ul class="svp-cost">'+ d.cost.map(function(x){
        return '<li><b>'+esc(x.n)+'</b><i>'+esc(x.d)+'</i></li>';
      }).join("")+'</ul>'+
    '</div></section>';
  }

  if(d.faq && d.faq.length){
    out += '<section class="sec sec-white"><div class="w">'+
      '<div class="sec-hd"><p class="eyebrow">FAQ</p>'+
        '<h2>자주 묻는 것</h2></div>'+
      '<ul class="faq-l">'+ d.faq.map(function(x){
        return '<li class="faq-i"><b class="faq-q">'+esc(x.q)+'</b>'+
          '<p class="faq-a">'+esc(x.a)+'</p></li>';
      }).join("")+'</ul>'+
    '</div></section>';
  }
  return out;
}

function pvCta(form, on, off){
  return '<span data-cta="on" data-cta-form="'+form+'" hidden>'+esc(on)+'</span>'+
         '<span data-cta="off" data-cta-form="'+form+'">'+esc(off)+'</span>';
}
function pvClosedNote(form){
  return '<p class="emg-off" data-cta="off" data-cta-form="'+form+'">현재 견적 접수를 받지 않습니다.</p>'+
         '<a class="btn btn-b" href="/intake" data-cta="off" data-cta-form="'+form+'">접수 안내 보기'+icon("arrow",16)+'</a>';
}
function PageProviderCat(cat){
  var sub = nowQS("s"), ind = nowQS("i"), reg = nowQS("r");

  var vf = nowQS("v") === "1", fo = nowQS("f") === "1";
  var side = amCatSide(cat.key);
  var items = amCatItems(cat, ind);

  var pvForm = (side === "close" &&
    ((window.AM_CLOSE_SCOPE && AM_CLOSE_SCOPE.cats) || []).indexOf(cat.key) >= 0) ? "close" : "quote";

  var list = amProviders({ cat:cat.key, sub:sub || null,
                           industry:ind || null, region:reg || null,
                           verified:vf, folio:fo });

  var all  = amProviders({ cat:cat.key, sub:sub || null,
                           industry:ind || null, region:reg || null });

  var subHit = items.filter(function(i){ return i.key === sub; })[0] || null;
  var FRONT = 5, frontL = items.slice(0, FRONT), restL = items.slice(FRONT);
  var restOpen = !!(subHit && restL.indexOf(subHit) >= 0);
  var chip = function(i){ return '<li><a class="chip'+(sub===i.key?" on":"")+'" href="'+esc(pcUrl(cat,i.key,ind,reg))+'" data-keep'+
    (sub===i.key ? ' aria-current="true"' : '')+'>'+(sub===i.key ? icon("check",14)+" " : "")+esc(i.name)+'</a></li>'; };
  var regName = (reg && typeof amRegionName === "function") ? amRegionName(reg) : "";
  var indName = (ind && typeof amIndustryName === "function") ? amIndustryName(ind) : "";
  var fail = !Array.isArray(window.AM_PROVIDERS);
  var total = fail ? 0 : amProviders({ cat:cat.key }).length;
  var conds = [subHit ? [subHit.name, pcUrl(cat,"",ind,reg)] : null,
               regName ? [regName, pcUrl(cat,sub,ind,"")] : null,
               indName ? [indName, pcUrl(cat,sub,"",reg)] : null,
               vf ? ["확인된 곳만", ""] : null, fo ? ["포트폴리오 있는 곳만", ""] : null];
  var qHref = quoteTo({cat:cat.key,sub:sub,industry:ind,region:reg,side:side});

  return PgHero({
    crumb: Crumb([["업체찾기","/providers"],[cat.name]]),
    kicker:(side === "start" ? "START" : "CLOSE") + " · 업체찾기",
    h1:cat.name,
    lead:cat.desc,
    tight:true
  })+
  '<section class="sec sec-white pvs"><div class="w">'+

    (items.length ? '<p class="pvs-stp"><i>1</i>어떤 일이 필요하세요?</p>'+
      '<ul class="chip-g chip-g-fil">'+
      '<li><a class="chip'+(sub?"":" on")+'" href="'+esc(pcUrl(cat,"",ind,reg))+'" data-keep>전체</a></li>'+
      frontL.map(chip).join("")+
      (restL.length ? '<li class="pvs-rest-w"><button class="pvs-more" type="button" aria-expanded="'+(restOpen?"true":"false")+'" aria-controls="pvs-rest" '+
        'onclick="var r=document.getElementById(\'pvs-rest\');r.hidden=!r.hidden;this.setAttribute(\'aria-expanded\',r.hidden?\'false\':\'true\');this.firstChild.textContent=r.hidden?\'더 보기 (\'+'+restL.length+'+\')\':\'접기\';">'+
        (restOpen ? "접기" : "더 보기 ("+restL.length+")")+'</button></li>' : '')+
      '</ul>'+
      (restL.length ? '<ul class="chip-g chip-g-fil pvs-rest" id="pvs-rest"'+(restOpen ? '' : ' hidden')+'>'+restL.map(chip).join("")+'</ul>' : '')
      : '')+

    '<p class="pvs-stp"><i>'+(items.length ? 2 : 1)+'</i>어느 지역이세요?</p>'+
    '<div class="fil">'+
      '<span class="fil-ic" aria-hidden="true">'+icon("sliders",18)+'</span>'+
      RegionSelect("fil-r", reg, "pcGo('"+esc(cat.key)+"')")+
      IndustrySelect("fil-i", ind, "pcGo('"+esc(cat.key)+"')")+
      '<input type="hidden" id="fil-s" value="'+esc(sub)+'">'+

      '<label class="fil-ck'+(vf?" on":"")+'">'+
        '<input type="checkbox" id="fil-v"'+(vf?" checked":"")+
        ' onchange="pcGo(\''+esc(cat.key)+'\')">'+
        '<span>확인된 곳만</span></label>'+
      '<label class="fil-ck'+(fo?" on":"")+'">'+
        '<input type="checkbox" id="fil-f"'+(fo?" checked":"")+
        ' onchange="pcGo(\''+esc(cat.key)+'\')">'+
        '<span>포트폴리오 있는 곳만</span></label>'+

      ((vf || fo) && all.length > list.length
        ? '<span class="fil-n"><em class="fil-off">거르개로 '+(all.length - list.length)+'곳 숨김</em></span>' : '')+
    '</div>'+

    '<p class="pvs-stp"><i>'+(items.length ? 3 : 2)+'</i>결과</p>'+
    ListHead({ id:"pvs-h", total:fail ? null : total, n:list.length, unit:"곳", fail:fail, conds:conds, reset:"/providers/"+cat.key })+
    '<div class="pvs-go">'+
      '<a class="btn btn-b btn-lg" href="'+esc(qHref)+'">'+esc(subHit ? subHit.name + " 견적 신청하기" : cat.name + " 견적 신청하기")+icon("arrow",18)+'</a>'+
      pvClosedNote(pvForm)+
    '</div>'+
    (subHit ? '' : '<p class="note pvs-nosub">'+icon("info",14)+' 세부 서비스를 고르지 않으셨으면 신청서 첫 칸에서 고르실 수 있습니다.</p>')+
    (fail ? ListState({ fail:true }) :
     (!list.length && total ? ListState({ total:total, n:0, what:"업체", reset:"/providers/"+cat.key }) : ''))+

    (fail ? '' : list.length

      ? '<div class="pv-g">'+list.slice(0, amShown(list.length)).map(ProviderPickCard).join("")+'</div>'+

        '<p class="note">등록된 차례로 냅니다. 광고로 위에 올린 자리는 없습니다.</p>'+
        MoreBtn(list.length)

      : (total ? '' : EmptyGuide({
          icon:cat.icon,
          title:cat.name+" 업체를 찾고 계신가요?",
          text:"좋은 업체를 고르려면 가격보다 먼저 확인해야 할 것이 있습니다.",

          reads: amContentsFor({ cat:cat.key, side:side, industry:ind, limit:4 }),

          note:"이 분야에 등록된 "+amBrand()+" 파트너 업체는 지금 "+
               all.length+"곳입니다. 업체가 등록되면 이 목록에 나옵니다.",

          cta:pvZeroTool(cat, side)+
              '<a class="btn btn-o" href="/join">'+esc(cat.name)+' 업체라면 입점하기</a>'+

              ''
        })))+
  '</div></section>'+

  SvcPageBands(cat, items)+

  '<section class="sec"'+(list.length ? '' : ' data-cta="on" data-cta-form="'+pvForm+'" hidden')+'><div class="w band-cta">'+
    '<div><p class="eyebrow">'+pvCta(pvForm, "한 번만 적으세요", "접수 안내")+'</p>'+
      '<h2>'+pvCta(pvForm, "같은 내용을 업체마다 다시 적지 않으셔도 됩니다", "현재 견적 접수를 받지 않습니다")+'</h2>'+
      '<p class="lead">'+pvCta(pvForm, "업종 · 지역 · 평수 · 예산 · 일정만 적으시면 조건에 맞는 "+
        "곳에 같이 전달하고, 받으신 제안을 한 화면에서 비교하실 수 있습니다.",
        "업체 정보와 준비 글은 그대로 보실 수 있습니다. 접수 방법과 지금 쓰실 수 있는 길은 접수 안내에서 확인하실 수 있습니다.")+'</p></div>'+
    '<a class="btn btn-b btn-lg" href="'+esc(quoteTo({cat:cat.key,sub:sub,industry:ind,region:reg,side:side}))+'">'+
      '견적 요청하기'+icon("arrow",18)+'</a>'+
    '<a class="btn btn-b btn-lg" href="/intake" data-cta="off" data-cta-form="'+pvForm+'">'+
      '접수 안내 보기'+icon("arrow",18)+'</a>'+
  '</div></section>'+
  CmpBar()+

  ReadBand({ cat:cat.key, side:side, industry:ind,
             title:"업체를 부르기 전에 알아 두면" });
}

function pcUrl(cat, sub, ind, reg){
  var q = [];
  if(sub) q.push("s="+encodeURIComponent(sub));
  if(ind) q.push("i="+encodeURIComponent(ind));
  if(reg) q.push("r="+encodeURIComponent(reg));

  if(nowQS("v") === "1") q.push("v=1");
  if(nowQS("f") === "1") q.push("f=1");
  return "/providers/"+cat.key+(q.length ? "?"+q.join("&") : "");
}

window.pcGo = function(catKey){
  var i = $("fil-i"), r = $("fil-r"), s = $("fil-s");
  var v = $("fil-v"), f = $("fil-f");
  var q = [];
  if(s && s.value) q.push("s="+encodeURIComponent(s.value));
  if(i && i.value) q.push("i="+encodeURIComponent(i.value));
  if(r && r.value) q.push("r="+encodeURIComponent(r.value));
  if(v && v.checked) q.push("v=1");
  if(f && f.checked) q.push("f=1");
  go("/providers/"+catKey+(q.length ? "?"+q.join("&") : ""));
};

function PageProviderOne(p){
  var s = amProviderStats(p) || {};
  var subs = (p.subs||[]).map(amSubName).filter(Boolean);
  var inds = (p.industries||[]).map(amIndustryName).filter(Boolean);

  var pvQ = quoteTo({
    sub:      (p.subs || [])[0] || "",
    industry: (p.industries || [])[0] || "",
    region:   (p.regions || [])[0] || ""
  });
  return PgHero({
    crumb: Crumb([["업체찾기","/providers"],[p.name]]),
    kicker:(p.regions||[]).map(function(k){ return amRegionName(k); }).join(" · "),
    h1:p.name,
    lead:p.intro || "",
    tight:true
  })+
  '<section class="sec sec-white"><div class="w pv-one">'+

    (amProviderBadges(p).length
      ? '<ul class="pv-vf-l">'+amProviderBadges(p).map(function(bd){
          return '<li><em class="pv-vf">'+icon("check",13)+esc(bd)+'</em></li>'; }).join("")+
        '</ul>'
      : '')+
    '<div class="pv-one-m">'+

      (s.rating != null
        ? '<div class="pv-stat"><span class="pv-stat-v">'+icon("star",18)+
            '<b>'+esc(String(s.rating))+'</b></span>'+
            '<span class="pv-stat-l">후기 '+s.reviews+'건</span></div>'
        : '')+
      (s.jobs ? '<div class="pv-stat"><span class="pv-stat-v"><b>'+s.jobs+'</b></span>'+
            '<span class="pv-stat-l">등록된 작업</span></div>' : '')+
      (p.since ? '<div class="pv-stat"><span class="pv-stat-v"><b>'+esc(String(p.since))+'</b></span>'+
            '<span class="pv-stat-l">시작한 해</span></div>' : '')+
    '</div>'+

    ((p.gu||[]).length ? '<div class="pv-sec"><h2>일하는 지역</h2>'+
      '<ul class="chip-g">'+p.gu.map(function(g){
        return '<li><span class="chip chip-flat">'+esc(g)+'</span></li>'; }).join("")+
      '</ul><p class="note">업체가 적어 준 범위입니다.</p></div>' : '')+

    (subs.length ? '<div class="pv-sec"><h2>이런 일을 합니다</h2>'+
      '<ul class="chip-g">'+subs.map(function(n){
        return '<li><span class="chip chip-flat">'+esc(n)+'</span></li>'; }).join("")+
      '</ul></div>' : '')+

    (inds.length ? '<div class="pv-sec"><h2>전문 업종</h2>'+
      '<ul class="chip-g">'+inds.map(function(n){
        return '<li><span class="chip chip-flat">'+esc(n)+'</span></li>'; }).join("")+
      '</ul></div>' : '')+

    ((p.price||[]).length ? '<div class="pv-sec"><h2>가격</h2>'+
      '<ul class="price-l">'+p.price.map(function(x){
        return '<li><b>'+esc(x.name)+'</b><span>'+
          (x.from ? esc(won(x.from))+'원'+(x.unit?' / '+esc(x.unit):'') : '상담')+'</span>'+
          (x.note ? '<em>'+esc(x.note)+'</em>' : '')+'</li>'; }).join("")+'</ul>'+
      '<p class="note">업체가 등록한 값입니다. 현장 조건에 따라 달라집니다.</p></div>' : '')+

    ((p.portfolio||[]).length ? '<div class="pv-sec"><h2>포트폴리오</h2>'+
      '<div class="pf-g">'+p.portfolio.map(function(f){
        return '<div class="pf">'+
          (f.after ? '<img class="ph" src="'+esc(f.after)+'" alt="'+esc(f.title)+' 완료 사진" loading="lazy" decoding="async">' : '')+
          '<b>'+esc(f.title)+'</b>'+

          '<span>'+esc([amIndustryName(f.industry), amRegionName(f.region), f.year]
            .filter(Boolean).join(" · "))+'</span>'+
        '</div>'; }).join("")+'</div></div>' : '')+

    ((p.as && (p.as.period || p.as.what))
      ? '<div class="pv-sec"><h2>A/S</h2>'+
        '<ul class="pv-as">'+
          (p.as.period ? '<li><b>기간</b><span>'+esc(p.as.period)+'</span></li>' : '')+
          (p.as.what   ? '<li><b>범위</b><span>'+esc(p.as.what)+'</span></li>' : '')+
        '</ul>'+
        '<p class="note">업체가 적어 준 내용입니다. 계약서로 다시 확인하세요.</p></div>'
      : '')+

    ((p.faq||[]).length ? '<div class="pv-sec"><h2>자주 묻는 것</h2>'+
      '<ul class="pv-faq">'+p.faq.map(function(f){
        return '<li><b>'+esc(f.q)+'</b><p>'+esc(f.a)+'</p></li>'; }).join("")+
      '</ul>'+
      '<p class="note">업체가 적어 준 내용입니다.</p></div>' : '')+

    ((p.reviews||[]).length ? ReviewBlock(p) : '')+

    Empty({
      icon:"chat",
      title:"상담과 견적으로 시작하세요",
      text:"연락처를 바로 드리지 않습니다. 필요한 내용을 적어 주시면 그대로 전달하고, "+
           "업체 연락처는 사장님이 동의하신 뒤에만 오갑니다.",

      cta:'<a class="btn btn-b" href="'+esc(pvQ)+'">무료 견적받기'+icon("arrow",16)+'</a>'+
          SaveBtn(p)
    })+
  '</div></section>'+

  '<div class="sticky-cta">'+
    '<a class="btn btn-b" href="'+esc(pvQ)+'">무료 견적받기</a>'+
    '<a class="btn btn-o" href="'+esc(pvQ)+'">상담 요청</a>'+
    SaveBtn(p)+
  '</div>';
}

function SaveBtn(p){
  var on = (typeof amIsSaved === "function") && amIsSaved(p.id);
  return '<button class="btn btn-o btn-ic" type="button"'+
    ' onclick="saveToggle(\''+esc(p.id)+'\')"'+
    ' aria-pressed="'+(on ? "true" : "false")+'">'+
    icon(on ? "check" : "plus", 16)+
    '<span>'+(on ? "저장됨" : "관심 업체")+'</span></button>';
}

function rvWho(r){
  var who = r.by ? amMaskName(r.by) + " 사장님" : "사장님";
  var what = [r.industry ? amIndustryName(r.industry) : "", amSubName(r.sub)]
             .filter(Boolean).join(" · ");
  return esc(who) + (what ? " · " + esc(what) : "");
}

function ReviewBlock(p){
  return '<div class="pv-sec"><h2>후기</h2><ul class="rv-l">'+
    p.reviews.map(function(r){
      var sc = r.score || {};
      return '<li class="rv">'+
        '<div class="rv-t">'+
          '<b>'+icon("star",14)+esc(String(sc.total||"-"))+'</b>'+
          (r.badge && AM_REVIEW_BADGES[r.badge]
            ? '<em class="rv-bd">'+icon("check",12)+esc(AM_REVIEW_BADGES[r.badge])+'</em>' : '')+
          '<span class="rv-at">'+esc(r.at||"")+'</span>'+
        '</div>'+

        '<p class="rv-who">'+ rvWho(r) +'</p>'+
        (r.text ? '<p>'+esc(r.text)+'</p>' : '')+
        '<ul class="rv-ax">'+(window.AM_REVIEW_AXES||[]).filter(function(a){
            return a.key !== "total" && sc[a.key];
          }).map(function(a){
            return '<li>'+esc(a.name)+' <b>'+esc(String(sc[a.key]))+'</b></li>';
          }).join("")+'</ul>'+
      '</li>';
    }).join("")+'</ul>'+
    '<p class="note">플랫폼을 통해 상담 · 계약하신 분의 후기를 먼저 보여 드립니다.</p></div>';
}

var SAMPLE_SLOTS = [
  { t:"가격 정보",  d:"시공 단가 · 기본 공사비 · 추가 비용 기준" },
  { t:"자주 묻는 것", d:"공사 기간 · 계약금 · 자재 변경 같은 업체별 답" },
  { t:"A/S 정책",   d:"보증 기간과 범위, 하자 접수 방법" }
];
function SampleNote(where){
  return '<div class="smp-note smp-'+esc(where)+'">'+icon("info",18)+
    '<span><b>예시 화면입니다. 실제 업체가 아닙니다.</b> '+
    esc(amBrand())+'에 입점하시면 업체 정보가 이런 짜임새로 나갑니다 — '+
    '상호 · 후기 · 평점 · 사진은 전부 업체와 손님이 올린 것만 올라갑니다.</span></div>';
}
function PageSample(){
  var p = amSample("provider");

  if(!p) return PgHero({ kicker:"예시", h1:"예시 화면이 꺼져 있습니다",
    lead:"관리자가 예시 프로필을 꺼 두었습니다.", tight:true })+
    '<section class="sec sec-white"><div class="w">'+
      Empty({ icon:"users", title:"지금은 볼 수 없습니다",
        text:"실제 업체 목록은 업체찾기에서 보실 수 있습니다.",
        cta:[["/providers","업체찾기"]] })+'</div></section>';

  return '<section class="sec sec-gray smp-top"><div class="w">'+
      SampleNote("top")+'</div></section>'+
    PageProviderOne(p)+
    '<section class="sec sec-gray"><div class="w">'+
      '<div class="sec-hd"><p class="eyebrow">PARTNER</p>'+
        '<h2>입점하시면 이 자리가 채워집니다</h2>'+
        '<p>아래는 업체가 직접 적는 칸입니다. 저희가 대신 적지 않습니다.</p></div>'+
      '<ul class="smp-slot">'+SAMPLE_SLOTS.map(function(x){
        return '<li><b>'+esc(x.t)+'</b><i>'+esc(x.d)+'</i>'+
          '<em>입점 업체는 이 자리에 실제 정보가 표시됩니다.</em></li>';
      }).join("")+'</ul>'+
      '<p class="row-cta"><a class="btn btn-b btn-lg" href="/join">업체 입점 알아보기'+
        icon("arrow",18)+'</a></p>'+
    '</div></section>'+

    JoinHow()+
    '<section class="sec sec-white"><div class="w">'+SampleNote("bot")+
      '<p class="row-cta"><a class="btn btn-o" href="/join#join-how">입점 절차 자세히</a>'+

      '<a class="btn btn-b" href="/join#join-form" data-cta="on" data-cta-form="join" hidden>입점 신청서로 가기'+icon("arrow",16)+'</a></p>'+
    '</div></section>';
}

function PageJoin(){
  var subs = [];
  AM_CATS.forEach(function(c){
    if(c.kind !== "provider") return;

    var it = (window.amAllSubs ? amAllSubs(c) : (c.items||[]));
    if(!it.length) return;
    subs.push({ cat:c, items:it });
  });
  var ready = !!(window.WOW_BIZ && WOW_BIZ.sosReady);

  return PgHero({
    kicker:"업체 · 전문가 · 프랜차이즈 본사",

    h1raw: ctaPair("join", "창업과 폐업을 준비하는 사장님이 직접 찾아옵니다.", "지금은 업체 입점 신청을 받지 않습니다."),
    lead: ctaPair("join", "하시는 일과 지역만 등록해 두시면, 조건이 맞는 요청만 보내 드립니다. 기본 입점은 무료입니다.",
                  "다시 받기 시작하면 이 화면에서 바로 신청하실 수 있습니다. 아래에서 조건과 진행 방식을 미리 보실 수 있습니다."),
    leadRaw:true,

    cta:'<a class="btn btn-b btn-lg" href="#join-form" data-go-form="join">입점 신청하기'+icon("arrow",18)+'</a>'+
        '<a class="btn btn-o btn-lg" href="#join-fields">어떤 분야를 찾나요</a>'+

''
  })+
  JoinNow(subs)+

  JoinSix()+
  JoinWhat()+

  JoinShow()+
  JoinWhy()+
  JoinHow()+
  JoinFields(subs)+
  JoinFaq()+
  JoinForm(ready);
}

var JOIN_WHERE = [
  { ic:"search",   t:"업체찾기",        p:"분야 · 지역 · 업종 · 하위 서비스로 좁혀 찾는 화면", to:"/providers" },
  { ic:"grid",     t:"분야 화면",       p:"인테리어 · 철거 · 세무처럼 분야마다 있는 화면", to:"/providers/interior" },
  { ic:"compare",  t:"업체 비교",       p:"손님이 두세 곳을 나란히 놓고 보는 화면" },
  { ic:"home",     t:"메인 업체 구간",  p:"첫 화면에서 등록된 차례로", to:"/" },
  { ic:"layers",   t:"사업 단계 화면",  p:"그 단계에 필요한 분야로 들어온 손님에게", to:"/g/build" },
  { ic:"doc",      t:"견적 요청",       p:"분야 · 지역이 맞는 요청을 나눠 받습니다", to:"/quote" }
];

function JoinSix(){
  var L = (window.AM_JOIN_SIX || []);
  if(!L.length) return "";
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">PARTNER Q&amp;A</p>'+
      '<h2>입점하면 무엇이 달라지나요?</h2>'+
      '<p>업체 사장님이 제일 먼저 묻는 여섯입니다. 지금 사실인 것만 적었습니다.</p>'+
    '</div>'+
    '<ul class="jn6">'+L.map(function(x){
      return '<li>'+
        '<p class="jn6-q">'+
          '<span class="ic-t">'+icon(x.ic,22)+'</span>'+
          '<b>'+esc(x.q)+'</b></p>'+
        '<p class="jn6-a">'+esc(x.a)+'</p>'+
        (x.to ? '<a class="jn6-go" href="'+esc(x.to)+'">'+esc(x.toN||"보기")+
          icon("arrow",15)+'</a>' : '')+
      '</li>'; }).join("")+'</ul>'+
  '</div></section>';
}

function JoinShow(){
  var sp = (typeof amSample === "function") ? amSample("provider") : null;
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">입점하면 어디에 보이나</p>'+
      '<h2>등록 한 번으로 이 자리에 같이 올라갑니다</h2>'+
      '<p>따로 신청하실 것이 없습니다. 하시는 일과 지역이 맞는 자리에 저절로 나갑니다.</p>'+
    '</div>'+
    '<ul class="ops-g">'+JOIN_WHERE.map(function(w){
      var in1 = '<span class="ops-i">'+icon(w.ic,22)+'</span>'+
        '<b>'+esc(w.t)+'</b>';

      return '<li>'+(w.to
        ? '<a class="ops" href="'+esc(w.to)+'">'+in1+
          '<span class="ops-go" aria-hidden="true">'+icon("chev",15)+'</span></a>'
        : '<span class="ops">'+in1+'</span>')+'</li>';
    }).join("")+'</ul>'+
    (sp ? '<div class="jn-ex">'+
      '<p class="jn-ex-h"><b>업체 카드는 이렇게 보입니다</b>'+
        '<em>아래는 예시입니다 — 실제 업체가 아니고, 손님 화면 어디에도 나오지 않습니다.</em></p>'+
      '<div class="jn-ex-b"><span class="jn-ex-tag">예시</span>'+
        ProviderCard(sp)+
      '</div>'+
      '<p class="jn-ex-h"><b>상세 화면에는 이만큼 들어갑니다</b>'+
        '<em>사진 · 전문분야 · 전문업종 · 활동지역 · 가격 · 포트폴리오 · 확인 · 후기 · 상담 시간.</em></p>'+
      '<ul class="jn-ex-l">'+ joinExRows(sp).map(function(r){
        return '<li><b>'+esc(r[0])+'</b><span>'+esc(r[1])+'</span></li>'; }).join("")+'</ul>'+
      '<p class="sec-note">'+icon("info",15)+

        '평점과 후기 수는 값으로 저장하지 않습니다 — 손님이 쓰신 후기에서 계산합니다. '+
        '등록하실 때 적는 칸 자체가 없습니다.</p>'+
    '</div>' : '')+
  '</div></section>';
}

function joinExRows(p){
  var st = amProviderStats(p) || {};
  var rows = [
    ["전문 서비스", (p.subs||[]).map(amSubName).join(" · ")],
    ["전문 업종",   (p.industries||[]).map(amIndustryName).join(" · ")],
    ["활동 지역",   (p.regions||[]).map(amRegionName).concat(p.gu||[]).join(" · ")],
    ["포트폴리오",  (p.portfolio||[]).length + "건 — 공사 내용 · 업종 · 지역 · 연도 · 사진"],

    ["확인",        amProviderVerified(p).join(" · ") || "확인한 것만"],
    ["상담 가능 시간", p.consultHours || ""]
  ];
  if(st.rating != null)
    rows.push(["후기", "평점 " + st.rating + " · " + st.reviews + "건 (후기에서 계산한 값입니다)"]);

  return rows.filter(function(r){ return r[1]; });
}

function JoinNow(subs){
  var n = (window.AM_PROVIDERS || []).length;
  var open = !!(window.WOW_BIZ && WOW_BIZ.sosReady);

  var empty = subs.filter(function(g){
    return window.amProvidersInCat ? amProvidersInCat(g.cat) === 0 : true; }).length;

  return '<section class="sec sec-white"><div class="w">'+
    '<div class="jn-now">'+
      '<div class="jn-now-t">'+
        '<p class="eyebrow">지금 상태</p>'+
        (n
          ? '<h2>지금 <em>'+n+'곳</em>이 등록돼 있습니다.</h2>'+
            '<p class="lead">분야와 지역이 맞는 요청을 나눠 받습니다.</p>'
          : '<h2>아직 <em>아무도</em> 등록하지 않았습니다.</h2>'+
            '<p class="lead">부풀려 말씀드리지 않겠습니다. 지금 등록된 업체는 '+
              '0곳이고, 그래서 지금 들어오시면 그 분야의 <b>첫 번째</b>입니다.</p>')+
      '</div>'+
      '<ul class="jn-now-l">'+

        '<li><b>'+esc(open ? "열려 있습니다" : "아직 열지 않았습니다")+'</b>'+
          '<span>사장님 쪽 견적 요청 접수</span></li>'+
        '<li><b>'+(empty || subs.length)+'개 분야</b>'+
          '<span>'+esc(empty ? "아직 등록된 업체가 없습니다" : "업체를 받고 있습니다")+'</span></li>'+
        '<li><b>무료</b><span>기본 입점 · 프로필 관리</span></li>'+
      '</ul>'+
    '</div>'+
  '</div></section>';
}

function JoinWhat(){
  var f = (window.AM_JOIN_FIELDS || []);
  if(!f.length) return "";
  return '<section class="sec"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">무엇을 받게 되나</p>'+
      '<h2>요청은 이런 칸으로 옵니다</h2>'+
      '<p>사장님이 직접 적어 보내신 내용을 그대로 전달합니다. '+
        '받으실지 말지는 업체가 정하십니다.</p>'+
    '</div>'+
    '<div class="jn-req">'+
      '<ul class="jn-req-l">'+ f.map(function(x){
        return '<li><b>'+esc(x[0])+'</b><span>'+esc(x[1])+'</span></li>';
      }).join("")+'</ul>'+

      '<p class="jn-req-n">'+icon("lock",16)+
        '<span>성함과 연락처는 <b>여기 들어 있지 않습니다.</b> 업체가 '+
        '정해지면 사장님께 어느 업체인지 알려 드리고, 그때 다시 동의를 '+
        '받은 뒤에 전달합니다 (개인정보보호법 제17조).</span></p>'+
    '</div>'+
  '</div></section>';
}

function JoinWhy(){
  var w = (window.AM_JOIN_WHY || []);
  if(!w.length) return "";
  return '<section class="sec sec-white"><div class="w">'+
    '<div class="sec-hd">'+
      '<p class="eyebrow">약속</p>'+
      '<h2>업체에 이렇게 하겠습니다</h2>'+
      '<p>전부 <a href="/terms">이용약관</a>에 근거가 있는 말입니다. '+
        '약관과 다른 말을 화면에 적지 않습니다.</p>'+
    '</div>'+
    '<ul class="jn-why rv-stg">'+ w.map(function(x){
      return '<li data-rv><span class="jn-why-ic">'+icon(x.icon,22)+'</span>'+
        '<b>'+esc(x.t)+'</b><span class="jn-why-d">'+esc(x.d)+'</span></li>';
    }).join("")+'</ul>'+
  '</div></section>';
}

function JoinHow(){
  var st = (window.AM_JOIN_STEPS || []);
  if(!st.length) return "";
  return '<section class="sec" id="join-how"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">어떻게 진행되나</p>'+
      '<h2>세 걸음이면 됩니다</h2></div>'+
    '<ol class="how-g">'+ st.map(function(x){
      return '<li class="how-i">'+
        '<span class="how-n">'+esc(x.n)+'</span>'+
        '<b class="how-t">'+esc(x.t)+'</b>'+
        '<span class="how-d">'+esc(x.d)+'</span>'+
      '</li>';
    }).join("")+'</ol>'+
  '</div></section>';
}

function JoinFields(subs){
  if(!subs.length) return "";

  return '<section class="sec sec-white" id="join-fields"><div class="w">'+
    '<div class="sec-hd"><p class="eyebrow">이런 곳을 찾고 있습니다</p>'+
      '<h2>입점 분야</h2>'+
      '<p>여기 없는 분야도 적어 주시면 분류를 만들어 드립니다.</p></div>'+
    '<div class="join-g is-fold-chips" id="jn-fields-g">'+subs.map(function(g){
      var show = g.items.slice(0, 6), more = g.items.length - show.length;
      var n = window.amProvidersInCat ? amProvidersInCat(g.cat) : 0;
      return '<div class="join-cat"><b>'+esc(g.cat.name)+

        '<i class="join-n'+(n ? "" : " join-n0")+'">'+
          esc(n ? n + "곳" : "아직 없음")+'</i></b>'+
        '<ul class="chip-g">'+show.map(function(i){
          return '<li><span class="chip chip-flat">'+esc(i.name)+'</span></li>';
        }).join("")+
        (more > 0 ? '<li><span class="chip chip-flat chip-more">외 '+more+'</span></li>' : '')+
        '</ul></div>';
    }).join("")+'</div>'+

    '<div class="jn-fold-w">'+
      FoldAll("jn-fields-g", "분야마다 하는 일 보기", "접기", "is-fold-chips")+
    '</div>'+
  '</div></section>';
}

function JoinFaq(){
  var f = (window.amJoinFaq ? amJoinFaq() : []);
  if(!f.length) return "";
  return '<section class="sec"><div class="w w-narrow">'+
    '<div class="sec-hd"><p class="eyebrow">업체가 자주 묻는 것</p>'+
      '<h2>먼저 궁금해하시는 것들</h2></div>'+

    '<ul class="faq-l">'+ f.map(function(x, i){
      var id = "jn-faq-" + i;
      return '<li class="faq-i">'+
        '<button class="faq-q" type="button" aria-expanded="false"'+
          ' aria-controls="'+esc(id)+'" onclick="faqToggle(this)">'+
          '<span>'+esc(x.q)+'</span>'+
          '<span class="faq-x" aria-hidden="true">'+icon("chevd",18)+'</span>'+
        '</button>'+
        '<p class="faq-a" id="'+esc(id)+'" hidden>'+esc(x.a)+'</p>'+
      '</li>';
    }).join("")+'</ul>'+
  '</div></section>';
}

function JoinForm(ready){
  return '<section class="sec sec-white" id="join-form"><div class="w form-wrap">'+
    '<h2 class="pg-h2">입점 신청</h2>'+
    (

      '<div class="notice-bad" data-cta="off" data-cta-form="join"><b>지금은 이 양식으로 접수하지 못합니다.</b>'+
        '<p>접수처 설정이 끝나면 바로 열립니다. 그동안에도 '+
        '<a href="/providers">업체찾기</a>와 <a href="/content">이용 가이드</a>는 '+
        '그대로 쓰실 수 있습니다.</p></div>')+
    '<form id="join-f" onsubmit="return joinSend(event)">'+
      Field("jn-name","업체명","",true,"text","organization")+
      Field("jn-ceo","담당자 성함","",true,"text","name")+
      Field("jn-tel","연락처","010-0000-0000",true,"tel","tel")+
      Field("jn-mail","이메일","",false,"email","email")+
      '<div class="f-r"><label for="jn-svc">하시는 일 <b>*</b></label>'+
        '<input id="jn-svc" required placeholder="예: 카페 인테리어, 주방 철거"></div>'+
      '<div class="f-r"><label for="jn-reg">서비스 가능 지역 <b>*</b></label>'+
        RegionSelect("jn-reg","")+'</div>'+
      '<div class="f-r"><label for="jn-ind">전문 업종</label>'+
        IndustrySelect("jn-ind","")+'</div>'+
      '<div class="f-r"><label for="jn-note">소개 · 경력 · 포트폴리오 주소</label>'+
        '<textarea id="jn-note" rows="5" placeholder="하신 일과 자신 있는 것을 적어 주세요."></textarea></div>'+
      AgreeBox("jn-ag","업체명 · 담당자 성함 · 연락처 · 이메일 · 하시는 일 · 지역",
               "입점 심사와 안내", "입점 종료 후 1년")+
      '<div id="jn-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" type="submit"'+' disabled data-gate="join"'+'>'+
        '입점 신청하기'+icon("arrow",18)+'</button>'+
    '</form>'+
  '</div></section>';
}

window.Field = function(id, label, ph, req, type, auto){
  return '<div class="f-r"><label for="'+esc(id)+'">'+esc(label)+(req?' <b>*</b>':'')+'</label>'+
    '<input id="'+esc(id)+'" type="'+esc(type||"text")+'"'+(req?" required":"")+
    (auto?' autocomplete="'+esc(auto)+'"':'')+
    (ph?' placeholder="'+esc(ph)+'"':'')+'></div>';
};

window.AgreeBox = function(id, what, why, how){
  return '<div class="agree">'+
    '<label class="agree-l"><input type="checkbox" id="'+esc(id)+'">'+
      '<span>개인정보 수집 · 이용에 동의합니다 <b>*</b></span></label>'+
    '<ul class="agree-u">'+
      '<li><b>수집 항목</b> '+esc(what)+'</li>'+
      '<li><b>이용 목적</b> '+esc(why)+'</li>'+
      '<li><b>보유 기간</b> '+esc(how)+'</li>'+
    '</ul>'+
    '<p class="agree-n">업체에 성함 · 연락처를 전달하는 것은 여기에 '+
      '포함되지 않습니다. 업체가 정해지면 <b>어느 업체인지 알려 드리고 '+
      '그때 다시</b> 동의를 받습니다. '+
      '<a href="/privacy">개인정보처리방침</a></p>'+
  '</div>';
};

function PageCompare(){

  var ids = String(nowQS("ids") || "").split(",")
    .map(function(x){ return x.trim(); }).filter(Boolean).slice(0, AM_CMP_MAX);
  var ps = ids.map(function(id){ return amProvider(id); }).filter(Boolean);

  if(!ps.length) return PgHero({
      crumb: Crumb([["업체찾기","/providers"],["업체 비교"]]),
      kicker:"COMPARE", h1:"업체 비교", tight:true })+
    '<section class="sec sec-white"><div class="w w-narrow">'+
      Empty({ icon:"compare", title:"비교할 업체를 아직 안 고르셨습니다",
        text:"업체찾기에서 카드의 ‘비교’ 를 눌러 두세요. " + AM_CMP_MAX +
             "곳까지 나란히 놓고 보실 수 있습니다.",
        reads: amContentsFor({ cat:"interior", side:"start", limit:3 }),
        readTitle:"업체를 고르기 전에 보시면",
        cta:'<a class="btn btn-b" href="/providers">업체찾기로'+icon("arrow",16)+'</a>'+
            '<a class="btn btn-o" href="'+esc(quoteTo({}))+'">견적부터 요청하기</a>' })+
    '</div></section>';

  var rows = [
    ["활동 지역", function(p){
      return (p.regions||[]).map(amRegionName).filter(Boolean)
        .concat(p.gu||[]).join(" · "); }],
    ["전문 서비스", function(p){ return (p.subs||[]).map(amSubName).join(" · "); }],
    ["전문 업종",   function(p){ return (p.industries||[]).map(amIndustryName).join(" · "); }],
    ["평점",        function(p){ var st = amProviderStats(p)||{};
      return st.rating != null ? st.rating + " (후기 " + st.reviews + "건)" : ""; }],
    ["포트폴리오",  function(p){ var n = (p.portfolio||[]).length;
      return n ? n + "건" : ""; }],

    ["확인",        function(p){ return amProviderVerified(p).join(" · "); }],
    ["가격 정보",   function(p){
      return (p.price||[]).map(function(x){
        return x.name + (x.from ? " " + x.from.toLocaleString() + "만원~" : ""); }).join(" · "); }],

    ["A/S",        function(p){
      return p.as ? [p.as.period, p.as.what].filter(Boolean).join(" · ") : ""; }],

    ["후기",        function(p){ var n = (p.reviews||[]).length;
      return n ? n + "건" : ""; }],
    ["시작한 해",   function(p){ return p.since ? String(p.since) : ""; }],
    ["상담 방법",   function(p){ return p.consultHours ? ("상담 가능 " + p.consultHours) : ""; }],

    ["평균 응답",   function(p){
      return p.responseHours != null ? p.responseHours + "시간 안" : ""; }]
  ].filter(function(r){ return ps.some(function(p){ return r[1](p); }); });

  return PgHero({
    crumb: Crumb([["업체찾기","/providers"],["업체 비교"]]),
    kicker:"COMPARE",
    h1:"업체 " + ps.length + "곳 비교",
    lead:"등록된 값만 나란히 놓습니다. 적지 않은 항목은 줄째 뺐습니다 — 빈 칸을 채워 보여 드리지 않습니다.",
    tight:true
  })+
  '<section class="sec sec-white"><div class="w">'+
    '<div class="cmp-wrap"><table class="cmp"><thead><tr><th scope="col">항목</th>'+
      ps.map(function(p){
        return '<th scope="col"><a class="cmp-nm" href="/p/'+esc(p.id)+'">'+esc(p.name)+'</a></th>';
      }).join("")+'</tr></thead><tbody>'+
      rows.map(function(r){
        return '<tr><th scope="row">'+esc(r[0])+'</th>'+
          ps.map(function(p){
            var v = r[1](p);

            return '<td>'+(v ? esc(v) : '<em class="cmp-no">—</em>')+'</td>';
          }).join("")+'</tr>';
      }).join("")+
      '<tr><th scope="row">견적</th>'+ps.map(function(p){
        return '<td><a class="btn btn-b btn-sm" href="'+esc(quoteTo({
          sub:(p.subs||[])[0]||"", industry:(p.industries||[])[0]||"",
          region:(p.regions||[])[0]||"" }))+'">견적 요청</a></td>';
      }).join("")+'</tr>'+
    '</tbody></table></div>'+

    '<p class="sec-note">'+icon("info",15)+
      '적힌 값은 업체가 등록한 것이고, 저희가 확인하거나 보증하는 값이 아닙니다. '+
      '확인 배지는 저희가 서류로 본 항목만 붙습니다.</p>'+
  '</div></section>';
}

function pvZeroTool(cat, side){
  var T = (typeof amToolsForCat === "function" ? amToolsForCat(cat.key) : []) || [];
  var t = T[0];
  if(t && t.key) return '<a class="btn btn-b" href="/tools/'+esc(t.key)+'">'+icon("calc",16)+' '+esc(t.name)+'</a>';
  return side === "close"
    ? '<a class="btn btn-b" href="/tools/close">'+icon("check",16)+' 폐업 준비 체크리스트</a>'
    : '<a class="btn btn-b" href="/tools/cost">'+icon("calc",16)+' 창업비 계산</a>';
}
