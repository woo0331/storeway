

var QKEY = "am.quotes.v1";

function askList(cat, mode){
  return (typeof amReqAsk === "function") ? amReqAsk(cat, mode)
       : ((typeof amReqForm === "function") ? amReqForm(cat) : []);
}
function askGroups(list, mode){
  var seen = {}, out = [];
  list.forEach(function(s){
    if(!s || !s.cat || !askList(s.cat, mode).length) return;
    if(seen[s.cat]){ seen[s.cat].push(s); return; }
    seen[s.cat] = [s];
    out.push(s.cat);
  });
  return out.map(function(cat){ return { cat:cat, svs:seen[cat] }; });
}

var Q_ASK_SAME = {};
function SvcAskBand(list, mode){
  var G = askGroups(list, mode), seenK = {};
  Q_ASK_SAME = {};
  if(!G.length) return "";
  return '<div class="rqf-all">'+G.map(function(g){ return ReqFormBand(g, mode, seenK); }).join("")+'</div>';
}

function ReqFormBand(g, mode, seenK){
  var L = askList(g.cat, mode);
  if(!L.length) return "";
  seenK = seenK || {};
  var names = g.svs.map(amPickLabel).join(" · ");

  Q_ASK_SUB = g.svs.map(amPickLabel);
  var rows = L.map(function(f, i){
    var key = g.cat + ":" + i;
    if(seenK[f.k]){ Q_ASK_SAME[key] = seenK[f.k]; return ""; }
    seenK[f.k] = key;
    return ReqFormRow(g.cat, f, i);
  }).join("");
  if(!rows) return "";
  return '<div class="rqf" data-svc="'+esc(g.cat)+'">'+
    '<p class="rqf-h">'+esc(names)+
      ' <i>— 이것만 더 알려 주시면 견적이 훨씬 정확해집니다</i></p>'+rows+
  '</div>';
}

var Q_ASK_MEMO = {}, Q_ASK_SUB = [];
function askMemo(){
  [].slice.call(document.querySelectorAll("[data-rq]")).forEach(function(el){
    var k = el.getAttribute("data-rq");
    if(el.hasAttribute("data-auto")) return;
    if(el.type === "checkbox"){ var m = Q_ASK_MEMO[k] || {}; m[el.value] = el.checked; Q_ASK_MEMO[k] = m; }
    else Q_ASK_MEMO[k] = el.value;
  });
}
function askRestore(box){
  [].slice.call(box.querySelectorAll("[data-rq]")).forEach(function(el){
    var v = Q_ASK_MEMO[el.getAttribute("data-rq")];
    if(v === undefined) return;
    if(el.type === "checkbox"){ if(el.hasAttribute("data-auto") && !(v && el.value in v)) return; el.checked = !!(v && v[el.value]); }
    else el.value = v;
  });
}

function qOneSv(pfx){
  var pk = qPicked(pfx + "-s");
  return { sv: pk.ids.map(amPickOne).filter(Boolean).slice(0, 1), unsure: pk.unsure };
}
function qSvHasDate(sv, mode){
  return !!(sv && askList(sv.cat, mode).some(function(f){ return f.t === "date"; }));
}
window.quoteAskPaint = function(){
  var close = !!document.getElementById("cq-f");
  var pfx = close ? "cq" : "q", mode = close ? "close" : "";
  var box = document.getElementById(pfx + "-ask"); if(!box) return;
  var wrap = document.getElementById("qs-" + pfx + "-ask");
  var o = qOneSv(pfx);
  askMemo();
  var html = SvcAskBand(o.sv, mode);
  box.innerHTML = html;
  askRestore(box);
  var wr = document.getElementById(pfx + "-when-r");
  if(wr){ if(qSvHasDate(o.sv[0], mode)) wr.setAttribute("hidden", ""); else wr.removeAttribute("hidden"); }
  if(wrap){ if(o.sv.length || o.unsure) wrap.removeAttribute("hidden"); else wrap.setAttribute("hidden", ""); }

  var gl = document.getElementById(pfx + "-got-n");
  if(gl) gl.textContent = o.sv.length ? amPickLabel(o.sv[0]) : (o.unsure ? "잘 모르겠어요 — 상담 후 정하기" : "아직 안 고르셨어요");
};
if(!window.__qAskWired){ window.__qAskWired = true;
  document.addEventListener("change", function(e){
    var n = e.target && e.target.getAttribute && e.target.getAttribute("name");
    if(e.target.hasAttribute && e.target.hasAttribute("data-auto")) e.target.removeAttribute("data-auto");
    if(n === "q-s" || n === "cq-s") window.quoteAskPaint();
  });
}

function QAskStep(pfx, sv, mode, whenRow){
  var html = sv ? SvcAskBand([sv], mode) : "";
  var hasDate = qSvHasDate(sv, mode);
  return '<div class="qs qs-ask" id="qs-'+pfx+'-ask"'+(sv ? '' : ' hidden')+'>'+
    QStepHd("2", "고르신 서비스에 대해", "아는 만큼만 적어 주세요. 비워 두셔도 신청할 수 있습니다.")+
    '<div id="'+pfx+'-ask">'+html+'</div>'+
    '<div class="f-r q-when-r" id="'+pfx+'-when-r"'+(hasDate ? ' hidden' : '')+'>'+whenRow+'</div>'+
  '</div>';
}

function QSvcOne(pfx, opts, pre, more, hint, back){
  var got = null;
  opts.forEach(function(sv){ if(!got && sv.id === pre) got = sv; });
  var grid = '<div class="cq-svc q-chs q-one" id="'+pfx+'-svc" role="radiogroup" aria-label="필요한 서비스"'+(got && !(more > 1) ? ' hidden' : '')+'>'+
    opts.map(function(sv){
      var id = pfx + "-s-" + sv.id.replace(/[^a-z0-9]/gi, "-");
      var ph = (pfx === "cq") ? (CQ_PH[sv.id] || CQ_PH[sv.id.split("/")[0]] || "") : "";
      var th = ph && typeof hasPhoto === "function" && hasPhoto(ph);
      return '<label class="cq-k'+(th ? ' cq-k-ph' : '')+'" for="'+id+'"><input type="radio" id="'+id+'" name="'+pfx+'-s" value="'+esc(sv.id)+'"'+
        (got && got.id === sv.id ? " checked" : "")+'>'+(th ? '<span class="cq-kp" aria-hidden="true">'+photoBox(ph, "", false, "96px")+'</span>' : '')+
        '<span>'+esc(amPickLabel(sv))+'</span></label>';
    }).join("")+
    '<label class="cq-k cq-k-un" for="'+pfx+'-s-un"><input type="radio" id="'+pfx+'-s-un" name="'+pfx+'-s" value="unsure"><span>잘 모르겠어요</span></label>'+
  '</div>';
  var moreNote = more > 1
    ? '<p class="qs-grp" id="'+pfx+'-more">'+icon("info",14)+' <span>한 신청에는 서비스 <b>하나</b>만 담깁니다. 담아 두신 '+more+
      '개 가운데 이번에 신청할 것을 골라 주세요 — 나머지는 보내신 뒤 이어서 신청하실 수 있습니다.</span></p>'
    : '';
  return '<div class="qs" id="qs-svc">'+
    (got
      ? QStepHd("1", "선택하신 서비스", "")+
        '<div class="cq-got"><ul class="cq-got-l"><li>'+icon("check",15)+'<span id="'+pfx+'-got-n">'+esc(amPickLabel(got))+'</span></li></ul>'+
        (more > 1 ? '</div>' : '<button type="button" class="btn btn-o btn-sm cq-got-x" aria-expanded="false" aria-controls="'+pfx+'-svc" onclick="qSvcOpen(this,\''+pfx+'\')">바꾸기</button></div>')
      : QStepHd("1", "필요한 서비스", "한 신청에 서비스 하나를 고릅니다.")+(hint || ""))+
    moreNote+grid+

    (back ? '<p class="qs-go"><a class="btn btn-o btn-sm" href="'+esc(back)+'">다른 서비스 찾아보기'+icon("arrow",14)+'</a></p>' : '')+
  '</div>';
}
window.qSvcOpen = function(b, pfx){
  var g = document.getElementById((pfx || "cq") + "-svc"); if(!g) return;
  var open = g.hasAttribute("hidden");
  if(open) g.removeAttribute("hidden"); else g.setAttribute("hidden","");
  b.setAttribute("aria-expanded", open ? "true" : "false");
  b.textContent = open ? "접기" : "바꾸기";
};

function qSentDrop(id){
  if(!id || typeof amPickGet !== "function" || typeof amPickSet !== "function") return;
  amPickSet(amPickGet().filter(function(x){ return x !== id; }));
  if(typeof pickPaint === "function") pickPaint();
}

function ReqFormRow(svId, f, i){
  var key = svId + ":" + i;
  var id  = "rq-" + svId.replace(/[^a-z0-9]/gi, "-") + "-" + i;
  var lab = esc(f.k) + (f.unit ? ' <i>('+esc(f.unit)+')</i>' : "");
  if(f.t === "chk")
    return '<div class="f-r"><span class="rqf-l">'+lab+'</span>'+
      '<div class="rqf-c">'+(f.opts || []).map(function(o, j){
        var auto = Q_ASK_SUB.indexOf(o) >= 0;
        return '<label class="rqf-k" for="'+id+'-'+j+'"><input type="checkbox" id="'+id+'-'+j+'" '+
          'value="'+esc(o)+'" data-rq="'+esc(key)+'"'+(auto ? ' checked data-auto="1"' : '')+'><span>'+esc(o)+'</span></label>';
      }).join("")+'</div></div>';
  if(f.t === "sel")
    return '<div class="f-r"><label for="'+id+'" class="rqf-l">'+lab+'</label>'+
      '<select class="sel" id="'+id+'" data-rq="'+esc(key)+'">'+
        '<option value="">골라 주세요</option>'+
        (f.opts || []).map(function(o){
          return '<option value="'+esc(o)+'">'+esc(o)+'</option>'; }).join("")+
      '</select></div>';

  var type = f.t === "date" ? ' type="date"' : (f.t === "num" ? ' inputmode="numeric"' : "");
  var pv = (typeof Q_ASK_MEMO[key] === "string") ? Q_ASK_MEMO[key] : "";
  return '<div class="f-r"><label for="'+id+'" class="rqf-l">'+lab+'</label>'+
    '<input id="'+id+'"'+type+' data-rq="'+esc(key)+'"'+(pv ? ' value="'+esc(pv)+'"' : '')+
      (f.ph ? ' placeholder="'+esc(f.ph)+'"' : "")+'></div>';
}

function reqFormValues(sv, mode){
  var L = askList(sv.cat, mode), out = {};
  L.forEach(function(f, i){

    var key = sv.cat + ":" + i, v = "";
    if(Q_ASK_SAME[key]) key = Q_ASK_SAME[key];
    var els = document.querySelectorAll('[data-rq="'+key+'"]');
    if(f.t === "chk"){
      var on = [];
      [].slice.call(els).forEach(function(el){ if(el.checked) on.push(el.value); });
      v = on.join(" · ");
    }else if(els[0]){
      v = String(els[0].value || "").trim();
    }
    if(v) out[f.k] = v;
  });
  return out;
}

function quoteItems(list, mode){
  return list.map(function(sv){
    var d = askList(sv.cat, mode).length ? reqFormValues(sv, mode) : {};
    return { id: sv.id, detail: d };
  });
}

function quoteOffers(){
  var raw = nowQS("o");
  if(!raw) return [];
  return raw.split(",").map(function(id){
    return (typeof amOffer === "function") ? amOffer(id.trim()) : null;
  }).filter(Boolean);
}

function quoteOfferNames(){
  return quoteOffers().map(function(o){ return o.name; }).join(" · ");
}

function QuoteOfferBand(){
  var L = quoteOffers();
  if(!L.length) return "";
  var pk = (typeof amPackage === "function") ? amPackage(nowQS("pk")) : null;
  return '<div class="qof">'+
    '<p class="qof-k">'+icon("listck",15)+
      (pk ? esc(pk.name)+" — " : "")+'고르신 상품 '+L.length+'개</p>'+
    '<ul class="qof-l">'+L.map(function(o){
      return '<li>'+icon(o.icon || "check", 15)+esc(o.name)+'</li>'; }).join("")+'</ul>'+

    '<p class="qof-n">'+icon("info",14)+
      '<span>한 번만 적으시면 저희가 서비스마다 나눠서 확인합니다 — '+
      '<b>상품마다 업체와 계약은 따로</b>입니다.</span></p>'+
  '</div>';
}

function quoteServices(){
  var raw = nowQS("sv"), ids = [];
  if(raw) ids = raw.split(",").map(function(x){ return x.trim(); }).filter(Boolean);
  else if(typeof amPickGet === "function") ids = amPickGet();

  var one = nowQS("c");

  var oneSub = nowQS("s");
  if(!ids.length && one && oneSub && typeof amPickOne === "function" && amPickOne(one + "/" + oneSub))
    ids = [one + "/" + oneSub];
  if(!ids.length && one) ids = [one];

  window.__qThisCat = "";
  if(!raw && one && ids.length && typeof amPickOne === "function"){
    var t1 = (oneSub && amPickOne(one + "/" + oneSub)) ? one + "/" + oneSub : one;
    var had = ids.some(function(x){ return x === t1 || x.split("/")[0] === one; });
    if(!had && amPickOne(t1)) ids = [t1].concat(ids);
    window.__qThisCat = one;
  }

  var seen = {}, out = [];
  ids.forEach(function(id){
    if(seen[id]) return;
    var sv = (typeof amPickOne === "function") ? amPickOne(id) : null;
    if(!sv) return;
    seen[id] = 1; out.push(sv);
  });
  if(raw && typeof amPickSet === "function")
    amPickSet(out.map(function(s){ return s.id; }));
  return out;
}

function quotePickBack(side){
  var s = (typeof amSide === "function") ? amSide(side) : null;
  return (s && s.pick) ? s.pick : "/startup#pick";
}

function QuoteSvcStep(list, side){
  return '<div class="qs" id="qs-svc">'+
    QStepHd("01", "어떤 서비스가 필요하신가요?",
      list.length ? "고르신 서비스입니다. 빼실 수 있고, 더 고르실 수도 있습니다."
                  : "아직 안 고르셨어도 됩니다. 아래에 상황만 적어 주시면 저희가 찾아 드립니다.")+
    (list.length
      ? (function(){

          var tc = window.__qThisCat || "";
          var isNow = function(sv){ return !!tc && sv.id.split("/")[0] === tc; };
          var both = !!tc && list.some(isNow) && list.some(function(sv){ return !isNow(sv); });
          var L = both ? list.filter(isNow).concat(list.filter(function(sv){ return !isNow(sv); })) : list;
          return (both ? '<p class="qs-grp">'+icon("info",14)+' 이번 분야에서 고르신 것과 전에 담아 두신 것을 같이 보냅니다. 빼실 것만 빼 주세요.</p>' : '')+
            '<ul class="qs-l" id="q-svl">'+L.map(function(sv){
            return '<li>'+(both ? '<em class="qs-tag'+(isNow(sv) ? '' : ' qs-tag-prev')+'">'+(isNow(sv) ? '이번 분야' : '전에 담음')+'</em>' : '')+
              '<span class="qs-n">'+esc(amPickLabel(sv))+'</span>'+
              '<button class="qs-x" type="button" onclick="quoteSvcDel(\''+esc(sv.id)+'\')" '+
                'aria-label="'+esc(amPickLabel(sv))+' 빼기">'+icon("x",15)+'</button></li>';
          }).join("")+'</ul>';
        })()
      : '<p class="qs-zero">'+icon("info",16)+
        ' 고르신 서비스가 없습니다. 그대로 보내셔도 됩니다.</p>')+
    '<p class="qs-go"><a class="btn btn-o" href="'+esc(quotePickBack(side))+'">'+
      (list.length ? "서비스 더 고르기" : "서비스 고르러 가기")+icon("arrow",16)+'</a></p>'+
  '</div>';
}

window.quoteSvcDel = function(id){

  if(typeof pickDel === "function") pickDel(id);
  var left = (typeof amPickGet === "function") ? amPickGet() : [];
  var q = ["side=" + encodeURIComponent($("q-side") ? $("q-side").value : "start")];
  if(left.length) q.push("sv=" + encodeURIComponent(left.join(",")));
  go("/quote?" + q.join("&"));
};

function QStepHd(no, t, lead){
  return '<div class="qs-h">'+(no ? '<span class="qs-no">'+esc(no)+'</span>' : '')+
    '<div><b>'+esc(t)+'</b>'+(lead ? '<i>'+esc(lead)+'</i>' : "")+'</div></div>';
}

var DKEY = "am.draft.v1";
var DRAFT_FIELDS = [["q-side","상황"],["q-what","필요한 일"],["q-ind","업종"],
  ["q-reg","지역"],["q-gu","시 · 군 · 구"],["q-py","평수"],
  ["q-bud","예산"],["q-when","희망 일정"]];

window.quoteDraftSave = function(){
  var d = {};
  DRAFT_FIELDS.forEach(function(f){ var el = $(f[0]); if(el) d[f[0]] = el.value; });

  amSet(DKEY, { f:d, at:Date.now() });

  if(typeof amStateTouch === "function") amStateTouch("draft");
  quoteDraftPaint();

  toast("적으신 조건을 이 브라우저에 저장했습니다");
};

window.quoteDraftLoad = function(){
  var d = amGet(DKEY, null);
  if(!d || !d.f){ toast("저장해 두신 것이 없습니다"); return; }
  DRAFT_FIELDS.forEach(function(f){
    var el = $(f[0]);
    if(el && d.f[f[0]] != null && d.f[f[0]] !== "") el.value = d.f[f[0]];
  });
  toast("저장해 두신 조건을 불러왔습니다");
};

window.quoteDraftDel = function(){
  if(!confirm("저장해 두신 조건을 지웁니다. 되돌릴 수 없습니다.")) return;
  amDel(DKEY);

  if(typeof amStateDrop === "function") amStateDrop("draft");
  quoteDraftPaint(); toast("지웠습니다");
};

function quoteDraftWhen(){
  var d = amGet(DKEY, null);
  if(!d || !d.at) return "";
  var t = new Date(d.at);
  function p(n){ return (n < 10 ? "0" : "") + n; }
  return t.getFullYear()+". "+p(t.getMonth()+1)+". "+p(t.getDate())+
         " "+p(t.getHours())+":"+p(t.getMinutes());
}

window.quoteDraftPaint = function(){
  var el = $("q-draft-when");
  if(!el) return;
  var w = quoteDraftWhen();

  var acct = (typeof amStateOn === "function" && amStateOn())
    ? " \u00b7 로그인한 계정에도 저장됨" : "";
  el.textContent = w ? ("마지막 저장 " + w + acct) : "아직 저장해 두신 것이 없습니다";
  var del = $("q-draft-del"); if(del) del.hidden = !w;
  var ld  = $("q-draft-load"); if(ld) ld.hidden = !w;
};

function QuoteDraftBox(){
  return '<div class="q-draft">'+

    '<p class="q-draft-t" data-cta="on" data-cta-form="quote" hidden>'+icon("save",16)+
      '<span><b>지금 적은 조건을 저장해 두실 수 있습니다.</b> '+
      '저장만 해서는 <b>접수되지 않습니다</b> — 아래 신청하기를 '+
      '누르셔야 저희에게 옵니다.</span></p>'+
    '<p class="q-draft-t q-draft-off" data-cta="off" data-cta-form="quote">'+icon("save",16)+
      '<span><b>지금은 견적 접수가 중단되어 신청하기를 누르실 수 없습니다.</b> '+
      '적으신 조건은 <b>이 브라우저에 저장</b>해 두셨다가 접수가 열리면 불러와 이어서 신청하실 수 있습니다. '+
      '저장은 접수가 아닙니다.</span></p>'+
    '<div class="q-draft-b">'+
      '<button class="btn btn-o" type="button" onclick="quoteDraftSave()">'+
        '조건 저장'+icon("save",16)+'</button>'+
      '<button class="btn btn-o" type="button" id="q-draft-load" hidden '+
        'onclick="quoteDraftLoad()">저장한 조건 불러오기</button>'+
      '<button class="btn btn-o" type="button" id="q-draft-del" hidden '+
        'onclick="quoteDraftDel()">저장한 것 지우기</button>'+
    '</div>'+
    '<p class="q-draft-w" id="q-draft-when"></p>'+

    '<p class="note">저장되는 것은 <b>상황 · 필요한 일 · 업종 · 지역 · '+
      '시군구 · 평수 · 예산 · 일정</b>까지입니다. '+
      '<b>성함 · 연락처 · 자세한 내용 · 사진 주소는 저장하지 않습니다.</b> '+
      '이 브라우저에 남고, <b>로그인하신 경우에만</b> 같은 여덟 칸이 '+
      '계정에도 올라가 다른 기기에서 이어집니다. 위 단추로 지우시거나 '+
      '브라우저 기록을 지우시면 함께 사라집니다.</p>'+
  '</div>';
}

function QuoteStage(){

  return '<div data-cta="on" data-cta-form="quote" hidden>'+QuoteStageIn()+'</div>';
}
function QuoteStageIn(){
  var n = (window.AM_PROVIDERS || []).length;
  if(n > 0)
    return '<p class="note-box qt-stage">지금 제휴업체 <b>'+n+'곳</b>이 '+
      '등록되어 있습니다. 적어 주신 분야 · 지역 · 업종에 맞는 곳이 있는지 '+
      '운영자가 확인합니다 — 연결할 업체가 정해지면 어느 업체인지 알려 드리고, '+
      '그때 연락처 전달 동의를 다시 받습니다.</p>';
  return '<p class="note-box qt-stage"><b>지금 등록된 제휴업체는 없습니다.</b> '+
    '요청을 받아 그 분야 업체를 찾아 드리는 단계입니다 — 접수는 실제로 '+
    '저희에게 오고, 업체가 정해지면 어느 업체인지 알려 드린 뒤 연락처 '+
    '전달 동의를 다시 받습니다. 언제까지 연결된다고 약속드리지는 '+
    '않습니다.</p>';
}

var Q_ANY = ["interior","equip","it","admin","marketing","demolish","restore","clean"];
function quoteChoices(c, ind){

  var L = [];
  if(c && typeof amCatItems === "function"){
    L = amCatItems(c, ind).slice(0, 8).map(function(x){ return amPickOne(c.key + "/" + x.key); });
    if(!L.filter(Boolean).length) L = [amPickOne(c.key)];
  }
  if(!L.filter(Boolean).length) L = Q_ANY.map(function(k){ return amPickOne(k); });
  return L.filter(Boolean);
}
function QChoiceGrid(name, opts, pre, unsureLab){
  return '<div class="cq-svc q-chs" role="group" aria-label="필요한 서비스">'+
    opts.map(function(sv){
      var id = name + "-" + sv.id.replace(/[^a-z0-9]/gi, "-");
      return '<label class="cq-k" for="'+id+'"><input type="checkbox" id="'+id+'" name="'+name+'" value="'+esc(sv.id)+'"'+
        (pre && pre[sv.id] ? " checked" : "")+'><span>'+esc(amPickLabel(sv))+'</span></label>';
    }).join("")+
    '<label class="cq-k cq-k-un" for="'+name+'-un"><input type="checkbox" id="'+name+'-un" name="'+name+'" value="unsure"><span>'+esc(unsureLab || "잘 모르겠어요")+'</span></label>'+
  '</div>';
}

function qPicked(name){
  var v = [].slice.call(document.querySelectorAll('input[name="'+name+'"]:checked')).map(function(x){ return x.value; });
  return { ids: v.filter(function(x){ return x !== "unsure"; }), unsure: v.indexOf("unsure") >= 0 };
}
function QMore(id, inner){
  return '<details class="q-more" id="'+id+'"><summary><b>추가 정보</b> <i>(선택)</i>'+icon("chevd",16)+'</summary>'+
    '<div class="q-more-b">'+inner+'</div></details>';
}

function PageQuote(){
  if(nowQS("mode") === "close") return PageQuoteClose();
  var list = quoteServices();
  var cat  = nowQS("c");
  var ind  = nowQS("i"), reg = nowQS("r");
  var side = nowQS("side") || "start";
  var bud  = nowQS("bud"), when = nowQS("when");
  var py   = (nowQS("py") || "").replace(/[^0-9]/g, "").slice(0, 5);
  var c    = cat ? amCat(cat) : null;
  var offNames = (typeof quoteOfferNames === "function") ? quoteOfferNames() : "";

  var pre  = list.length ? list[0].id : "";
  if(cat){
    var sub0 = nowQS("s"), hit = null;
    list.forEach(function(sv){ if(!hit && sub0 && sv.id === cat + "/" + sub0) hit = sv; });
    list.forEach(function(sv){ if(!hit && sv.id.split("/")[0] === cat) hit = sv; });
    if(hit){ pre = hit.id; list = [hit].concat(list.filter(function(sv){ return sv !== hit; })); }
  }
  var seen = {}, opts = [];
  list.concat(quoteChoices(c, ind)).forEach(function(sv){ if(sv && !seen[sv.id]){ seen[sv.id] = 1; opts.push(sv); } });
  var what = (list[0] ? amPickLabel(list[0]) : "") || offNames;

  return PgHero({
    kicker:"견적 요청",
    h1raw:"견적 신청",
    lead:"필요한 서비스와 지역, 연락처만 적어 주세요. 무료입니다.",
    cls:"pgh-form",
    tight:true
  })+
  '<section class="sec sec-white sec-form"><div class="w form-wrap qf">'+

    '<div class="notice-bad q-off" data-cta="off" data-cta-form="quote" id="q-off"><b>지금은 견적 접수가 중단되어 보내실 수 없습니다.</b>'+
      '<p>적으신 조건은 <b>이 브라우저에 임시저장</b>해 두셨다가 접수가 열리면 이어서 신청하실 수 있습니다 (성함 · 연락처는 저장하지 않으며, 저장은 접수가 아닙니다).</p>'+
      '<p class="btn-row"><button class="btn btn-o" type="button" onclick="quoteDraftJump()">임시저장 칸으로 가기</button></p></div>'+
    QuoteOfferBand()+
    QuoteListingNote()+
    '<form id="q-f" onsubmit="return quoteSend(event)">'+
      '<input type="hidden" id="q-side" value="'+esc(side)+'">'+
      '<input type="hidden" id="q-what" value="'+esc(what)+'">'+

      QSvcOne("q", opts, pre, list.length, "", quotePickBack(side))+
      QAskStep("q", list[0] || null, "",
        '<label for="q-when">희망 일정 <i>(선택)</i></label>'+
        '<input id="q-when" value="'+esc(when||"")+'" placeholder="예: 다음 달 말">')+
      '<div class="qs" id="qs-where">'+QStepHd("3", "매장 지역", "")+
        '<div class="f-2">'+
          '<div class="f-r"><label for="q-reg">시 · 도 <b>*</b></label>'+
            RegionSelect("q-reg", reg, "", "지역을 골라 주세요", true)+'</div>'+
          '<div class="f-r"><label for="q-gu">시 · 군 · 구 <i>(선택)</i></label>'+
            '<input id="q-gu" autocomplete="address-level2" placeholder="예: 안양시"></div>'+
        '</div>'+
      '</div>'+

      '<div class="qs">'+QStepHd("4", "이름 · 휴대폰", "")+
        '<div class="f-2">'+
          '<div class="f-r"><label for="q-name">이름 <b>*</b></label>'+
            '<input id="q-name" required autocomplete="name"></div>'+
          '<div class="f-r"><label for="q-tel">휴대폰 <b>*</b></label>'+
            '<input id="q-tel" type="tel" required autocomplete="tel" inputmode="tel" placeholder="010-0000-0000"></div>'+
        '</div>'+
      '</div>'+

      PhotoPick("q", { say:"현장 사진이 있으면 견적이 정확해집니다. 없어도 신청할 수 있습니다." })+

      QMore("q-more",
        '<div class="f-2">'+
          '<div class="f-r"><label for="q-py">평수</label>'+
            '<input id="q-py" inputmode="numeric" value="'+esc(py||"")+'" placeholder="예: 30"></div>'+
          '<div class="f-r"><label for="q-bud">예산</label>'+
            '<input id="q-bud" value="'+esc(bud||"")+'" placeholder="예: 5,000만원 / 아직 모름"></div>'+
        '</div>'+
        '<div class="f-r"><label for="q-ind">업종</label>'+IndustrySelect("q-ind", ind)+'</div>'+
        '<div class="f-r"><label for="q-q">추가 요청</label>'+
          '<textarea id="q-q" rows="4" placeholder="지금 상황이나 꼭 전하실 것이 있으면 적어 주세요."></textarea></div>'+
        QuoteDraftBox())+

      AgreeBox("q-ag","이름 · 휴대폰 · 지역 · 고르신 서비스 · 적어 주신 추가 정보(선택)",
               "견적 요청 접수와 상담 안내","접수일로부터 1년")+
      QNotifyBox()+
      '<div id="q-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" type="submit" disabled data-gate="quote">'+
        '<span id="q-go-t">'+(categoryQuoteEmbedded(nowPath()) ? "신청 완료" : "견적 신청하기")+'</span>'+icon("arrow",18)+'</button>'+
      QuoteStage()+
    '</form>'+
  '</div></section>'+
  CompareBand();
}

function CompareBand(){
  var qs = amGet(QKEY, []);
  return '<section class="sec"><div class="w">'+

    '<div class="sec-hd"><p class="eyebrow">직접 적어 둔 제안 · 이 브라우저에만</p>'+
      '<h2>다른 곳에서 받은 제안을 나란히 놓고 보세요</h2>'+
      '<p>금액만 보면 틀립니다. <b>무엇이 포함됐는지</b>가 같아야 비교가 뜻을 가집니다.</p>'+
      '<p class="note">저희를 통해 업체가 낸 견적은 내 신청에서 금액 · 부가세 · 포함 범위 · 일정 순서로 저절로 보입니다 — 여기에 옮겨 적지 않으셔도 됩니다.</p>'+
      '<p class="row-cta"><a class="btn btn-o" href="/my">내 신청에서 받은 견적 보기'+icon("arrow",16)+'</a></p></div>'+
    (qs.length ? QcTable(qs) : Empty({
      icon:"scale",
      title:"아직 적어 두신 제안이 없습니다",
      text:"업체에서 견적을 받으시면 여기에 적어 두세요. 금액 · 기간 · 포함 범위 · "+
           "A/S 를 나란히 놓고 보실 수 있습니다. 이 브라우저에만 남고 서버로 보내지 않습니다.",
      cta:'<button class="btn btn-o" type="button" onclick="qcAdd()">'+
          '제안 직접 적어두기'+icon("plus",16)+'</button>'
    }))+
  '</div></section>';
}
function QcTable(qs){
  var rows = [["company","업체명"],["price","금액"],["days","기간"],
              ["scope","포함 범위"],["as","A/S"],["note","메모"]];
  return '<div class="qc-wrap"><table class="qc-t"><thead><tr><th>항목</th>'+
    qs.map(function(q,i){
      return '<th>'+esc(q.company || ("제안 "+(i+1)))+
        '<button class="qc-x" type="button" onclick="qcDel('+i+')" aria-label="지우기">'+
        icon("x",14)+'</button></th>';
    }).join("")+'</tr></thead><tbody>'+
    rows.map(function(r){
      return '<tr><th scope="row">'+esc(r[1])+'</th>'+
        qs.map(function(q,i){
          return '<td><input value="'+esc(q[r[0]]||"")+'" '+
            'oninput="qcSet('+i+',\''+r[0]+'\',this.value)" '+
            'aria-label="'+esc(r[1])+'"></td>';
        }).join("")+'</tr>';
    }).join("")+
    '</tbody></table></div>'+
    '<div class="row-cta"><button class="btn btn-o" type="button" onclick="qcAdd()">'+
      '제안 추가'+icon("plus",16)+'</button>'+
      '<button class="btn btn-o" type="button" onclick="qcClear()">전부 지우기</button></div>'+
    '<p class="note">어느 것이 낫다고 표시하지 않습니다. 저희는 그 현장을 보지 않았습니다.</p>';
}
window.qcAdd = function(){
  var qs = amGet(QKEY, []); qs.push({}); amSet(QKEY, qs); rerender(true);
};

window.qcSet = function(i, k, v){
  var qs = amGet(QKEY, []); if(!qs[i]) return; qs[i][k] = v; amSet(QKEY, qs);
};
window.qcDel = function(i){
  var qs = amGet(QKEY, []); qs.splice(i,1); amSet(QKEY, qs); rerender(true);
};
window.qcClear = function(){
  if(!confirm("적어 두신 제안을 전부 지웁니다. 되돌릴 수 없습니다.")) return;
  amDel(QKEY); rerender(true);
};

function QNotifyBox(){

  if(!(window.WOW_BIZ && WOW_BIZ.mailNotifyReady === true)) return "";
  return '<label class="agree-l q-nt" for="q-nt">'+
    '<input type="checkbox" id="q-nt">'+
    '<span><b>진행 상황을 메일로 알려 주세요</b> (선택) — '+
      '업체가 정해졌을 때와 견적이 도착했을 때만 보냅니다. '+
      '광고는 보내지 않고, 받지 않으시려면 그 메일에 회신해 주시면 '+
      '바로 멈춥니다.</span>'+
  '</label>';
}

function qWhen(pfx, sv, mode){
  if(qSvHasDate(sv, mode)){
    var L = askList(sv.cat, mode), d = reqFormValues(sv, mode);
    for(var i = 0; i < L.length; i++) if(L[i].t === "date" && d[L[i].k]) return d[L[i].k];

  }
  var e = document.getElementById(pfx + "-when");
  return e ? String(e.value || "").trim() : "";
}

window.quoteSend = function(ev){
  ev.preventDefault();
  if(!$("q-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }

  var one = qOneSv("q"), pk = { unsure: one.unsure };
  var list = one.sv;
  $("q-what").value = list.length ? amPickLabel(list[0]) : (pk.unsure ? "잘 모르겠어요 — 상담 후 정하기" : (quoteOfferNames() || ""));
  if(!list.length && !pk.unsure && !$("q-what").value.trim()){
    toast("필요한 서비스를 하나 골라 주세요");
    var g0 = $("q-svc"); if(g0 && g0.hasAttribute("hidden")) g0.removeAttribute("hidden");
    var c0 = document.querySelector('#qs-svc input'); if(c0){ c0.focus(); c0.scrollIntoView({ block:"center" }); }
    return false;
  }
  var need = [["q-reg","지역"],["q-name","이름"],["q-tel","휴대폰"]];
  for(var i=0;i<need.length;i++){
    if(!$(need[i][0]).value.trim()){
      toast(need[i][1]+"을(를) 적어 주세요");
      $(need[i][0]).focus();
      $(need[i][0]).scrollIntoView({ block:"center" });
      return false; }
  }
  var tel = $("q-tel").value.replace(/[^0-9]/g, "");
  if(tel.length < 9 || tel.length > 11){
    toast("휴대폰 번호를 다시 확인해 주세요");
    $("q-tel").focus(); $("q-tel").scrollIntoView({ block:"center" });
    return false;
  }

  var ind = $("q-ind").value, reg = $("q-reg").value;
  var body = {
    kind: "quote",
    name:  $("q-name").value.trim(),
    tel:   $("q-tel").value.trim(),
    region: reg ? amRegionName(reg) : "",

    service: "", serviceName: $("q-what").value.trim(),
    side:  $("q-side").value,
    cat:   list.length ? list[0].id : (nowQS("c") || ""),
    industry: ind,
    gu:    $("q-gu").value.trim(),
    q:      $("q-q").value.trim(),
    budget: $("q-bud").value.trim(),
    wantAt: qWhen("q", list[0], ""),

    items: quoteItems(list),

    idem: quoteIdem(),

    detail: amDropEmpty({

      "상황":  amSideName($("q-side").value),
      "업종":  ind ? amIndustryName(ind) : "",
      "시군구": $("q-gu").value.trim(),
      "평수":  $("q-py").value.trim(),
      "일정":  qWhen("q", list[0], ""),

      "신청 서비스": list.map(amPickLabel).join(" · "),
      "신청 상품": quoteOfferNames(),
      "문의 매물": quoteListingRef(),
      "보고 오신 업체": quoteProviderRef()
    }),
    agree: true,

    notify: !!(document.getElementById("q-nt") &&
               document.getElementById("q-nt").checked)
  };
  return amSend("q-fail", body, "quoteSend", quoteAfterSend);
};

function quoteIdem(){ return amIdem("quote"); }

window.quoteIdemClear = function(){ amIdemClear("quote"); };

window.quoteAfterSend = function(){
  quoteIdemClear();
  amDel(DKEY);

  var sent = qOneSv("q").sv[0];
  qSentDrop(sent ? sent.id : "");
  if(typeof window.quoteDraftPaint === "function") window.quoteDraftPaint();
};

window.joinSend = function(ev){
  ev.preventDefault();
  if(!$("jn-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }
  var jneed = [["jn-name","업체명"],["jn-ceo","담당자 성함"],
               ["jn-tel","연락처"],["jn-svc","하시는 일"]];
  for(var j=0;j<jneed.length;j++){
    if(!$(jneed[j][0]).value.trim()){
      toast(jneed[j][1]+"을(를) 적어 주세요"); $(jneed[j][0]).focus(); return false; }
  }
  var reg = $("jn-reg").value, ind = $("jn-ind").value;

  if(!reg){ toast("서비스 가능 지역을 골라 주세요"); $("jn-reg").focus(); return false; }
  var body = {
    kind: "partner",
    name:  $("jn-ceo").value.trim(),
    tel:   $("jn-tel").value.trim(),
    email: $("jn-mail").value.trim(),
    region: reg ? amRegionName(reg) : "",
    company: $("jn-name").value.trim(),
    exp:  ind ? amIndustryName(ind) : "",
    note: $("jn-note").value.trim(),
    serviceNames: [$("jn-svc").value.trim()].filter(Boolean),
    agree: true
  };
  return amSend("jn-fail", body, "joinSend");
};

window.amSend = function(failId, body, again, done, anonOk){
  var btn = document.querySelector("#"+failId+" ~ button") ||
            document.querySelector("form button[type=submit]");
  if(btn){ btn.disabled = true; btn.textContent = "보내는 중…"; btn.dataset.sending = "1"; }
  panelQuotePaint();
  if(anonOk || typeof window.amAuthEnsure !== "function" || !body || body.kind !== "quote")
    return amSendNow(failId, body, again, done);
  window.amAuthEnsure().then(function(st){
    if(st !== "lost") return amSendNow(failId, body, again, done);
    amReloginAsk(failId, body, again, done, btn);
  }, function(){ amSendNow(failId, body, again, done); });
  return false;
};
function amReloginAsk(failId, body, again, done, btn){
  var box = $(failId); if(!box){ amSendNow(failId, body, again, done); return; }
  if(btn){ btn.disabled = false; btn.textContent = "보내기"; }
  box.innerHTML = '<div class="notice-bad q-relogin" role="alert"><b>로그인이 풀려 아직 보내지 않았습니다.</b>'+
    '<p>이대로 보내면 <b>내 기록에 자동으로 연결되지 않습니다.</b> 적어 주신 내용은 그대로 남아 있습니다.</p>'+
    '<div class="row-cta">'+
      '<button type="button" class="btn btn-b" data-rl-in>'+icon("user",16)+' 다시 로그인하고 계속하기</button>'+
      '<button type="button" class="btn btn-o" data-rl-anon>로그인 없이 보내기</button>'+
    '</div>'+
    '<p class="note">다시 로그인하면 이 화면 이 자리로 돌아와 고르신 서비스 · 지역 · 적어 두신 내용을 되살립니다. '+
      '사진은 브라우저가 들고 갈 수 없어 <b>다시 골라 주셔야 합니다.</b> '+
      '로그인 없이 보내셔도 나중에 접수번호와 휴대폰 번호로 내 기록에 가져오실 수 있습니다.</p></div>';
  try{ box.scrollIntoView({ block:"center" }); }catch(e){}
  var bi = box.querySelector("[data-rl-in]"), ba = box.querySelector("[data-rl-anon]");
  try{ bi.focus({ preventScroll:true }); }catch(e){}
  bi.onclick = function(){
    amReloginKeep(box.closest("form"));
    bi.disabled = true;
    (window.amAuthKakao ? window.amAuthKakao() : Promise.resolve({ ok:false })).then(function(x){
      if(!x || !x.ok){ bi.disabled = false; amReloginDrop(); toast((x && x.say) || "지금은 로그인할 수 없습니다"); }
    });
  };
  ba.onclick = function(){
    box.innerHTML = "";
    if(window.amAuthNow) window.amAuthNow().lost = false;
    try{ sessionStorage.removeItem("am.auth.lost"); }catch(e){}
    window.amSend(failId, body, again, done, true);
  };
}

var AM_RL_KEY = "am.relogin.v1";
function reloginFieldPrivate(e){
  return /^(?:name|tel)$/i.test(e.autocomplete || "") ||
    /(?:^|[-_])(?:name|tel|phone|email)$/i.test(e.id || e.name || "");
}
function amReloginKeep(f){
  if(!f) return;
  var keep = [];
  [].slice.call(f.querySelectorAll("input, select, textarea")).forEach(function(e){
    if(reloginFieldPrivate(e) || e.type === "file" || e.type === "password" || e.type === "submit" || e.type === "button") return;
    var k = e.id ? "#" + e.id : (e.name ? "@" + e.name + "=" + e.value : "");
    if(!k) return;
    keep.push([k, (e.type === "checkbox" || e.type === "radio") ? (e.checked ? 1 : 0) : String(e.value)]);
  });
  var ph = 0;
  [].slice.call(f.querySelectorAll('input[type=file]')).forEach(function(e){ ph += (e.files && e.files.length) || 0; });
  try{ if(f.__ph && f.__ph.items) ph = Math.max(ph, f.__ph.items.length); }catch(e){}
  [].slice.call(f.querySelectorAll("[data-ph]")).forEach(function(w){ try{ if(w.__ph && w.__ph.items) ph = Math.max(ph, w.__ph.items.length); }catch(e){} });
  try{ sessionStorage.setItem(AM_RL_KEY, JSON.stringify({ p: location.pathname + location.search, at: Date.now(), k: keep, ph: ph, f: f.id || "" })); }catch(e){}
}
function amReloginDrop(){ try{ sessionStorage.removeItem(AM_RL_KEY); }catch(e){} }
window.amReloginRestore = function(){
  var d = null;
  try{ d = JSON.parse(sessionStorage.getItem(AM_RL_KEY) || "null"); }catch(e){}
  if(!d) return false;
  amReloginDrop();
  if(d.p !== location.pathname + location.search || !(Date.now() - d.at < 15 * 60e3)) return false;
  var n = 0;
  (d.k || []).forEach(function(kv){
    var k = kv[0], v = kv[1], e = null;
    if(k.charAt(0) === "#") e = document.getElementById(k.slice(1));
    else { var i = k.indexOf("="), nm = k.slice(1, i), val = k.slice(i + 1);
      e = [].slice.call(document.getElementsByName(nm)).filter(function(x){ return x.value === val; })[0] || null; }
    if(!e || reloginFieldPrivate(e)) return;
    if(e.type === "checkbox" || e.type === "radio"){ if(e.checked !== !!v){ e.checked = !!v; n++; } }
    else if(e.value !== v){ e.value = v; n++; }
    if(n){ var dt = e.closest && e.closest("details"); if(dt && v) dt.open = true; }
    try{ e.dispatchEvent(new Event("change", { bubbles:true })); }catch(_){}
  });
  var f = d.f ? document.getElementById(d.f) : null;

  if(f && d.ph){
    var pp = f.querySelector(".phup, [data-ph]") ;
    var nt = document.createElement("p");
    nt.className = "note-box q-rl-ph"; nt.setAttribute("role", "status");
    nt.innerHTML = "다시 로그인하기 전에 고르셨던 <b>사진 " + d.ph + "장</b>은 브라우저가 들고 올 수 없어 비어 있습니다. 아래에서 다시 골라 주세요.";
    if(pp && pp.parentNode) pp.parentNode.insertBefore(nt, pp); else f.insertBefore(nt, f.firstChild);
  }

  if(f){ var go = f.querySelector("button[type=submit]") || f;
    setTimeout(function(){ try{ go.scrollIntoView({ block:"center" }); }catch(e){} }, 60); }
  if(n) toast("다시 로그인하셨습니다 — 적어 두신 내용을 되살렸습니다" + (d.ph ? " · 사진은 다시 골라 주세요" : ""));
  return n > 0;
};
window.amSendNow = amSendNow;
function amSendNow(failId, body, again, done){
  var btn = document.querySelector("#"+failId+" ~ button") ||
            document.querySelector("form button[type=submit]");
  if(btn){ btn.disabled = true; btn.textContent = "보내는 중…"; }

  var ctl = (typeof AbortController === "function") ? new AbortController() : null;
  var late = setTimeout(function(){ if(ctl) ctl.abort(); }, 20000);

  var hd = { "content-type":"application/json" };
  try{ if(typeof window.amAuthHeaders === "function") Object.assign(hd, window.amAuthHeaders()); }catch(e){}
  var opt = { method:"POST", headers:hd, body: JSON.stringify(body) };
  if(ctl) opt.signal = ctl.signal;

  fetch("/api/quote", opt)
    .then(function(r){ clearTimeout(late);
      return r.json().then(function(j){ return { ok:r.ok, j:j }; }); })
    .then(function(x){
      if(!x.ok){

        const err = new Error((x.j && x.j.error) || "보내지 못했습니다");
        err.fromServer = true;

        if(x.j && x.j.relogin === true) err.relogin = true;
        throw err;
      }
      var box = $(failId);

      var no = (x.j && x.j.no) ? String(x.j.no) : "";
      var dup = !!(x.j && x.j.dup);
      var frm = box && box.closest("form");

      var isQuote = !!(body && body.kind === "quote" && body.form !== "sell");
      if(isQuote && box){
        box.innerHTML = QuoteDone({ no:no, dup:dup, state:(x.j && x.j.state) || "", linked:!!(x.j && x.j.linked),
                                    left:qLeftAfter(body), service:body.detail && body.detail["신청 서비스"] || body.serviceName });
        var phBox = box.querySelector("[data-qd-ph]");
        var phOn = (typeof amPhotoSubmit === "function") ? amPhotoSubmit(frm, phBox, no, (body && body.tel) || "") : false;

        if(!phOn && phBox) phBox.remove();
      }else{

      var isSell = !!(body && body.form === "sell");
      if(box) box.innerHTML = '<div class="notice-ok sell-done"><b class="sell-done-h">' +
        (isSell ? (dup ? "이미 등록 신청하셨습니다 · 검수 대기" : "등록 신청 완료 · 검수 대기")
                : (dup ? "이미 접수되었습니다." : "접수되었습니다.")) + '</b>' +
        (no ? '<p>접수번호 <b>' + esc(no) + '</b> — 문의하실 때 알려 주세요.</p>' : '') +
        (body && body.form === "sell"
          ? '<p>지금 상태는 <b>검수 대기</b>입니다 — <b>아직 공개되지 않았습니다.</b> 운영자가 확인한 뒤 올립니다. 연락처는 매물에 나가지 않습니다.</p>'
          : body && body.kind === "partner"
          ? '<p>입점 심사를 거칩니다 — 심사 전에는 업체 목록에 나가지 않습니다.</p>'
          : '<p>현재 상태는 <b>접수됨</b>입니다. 운영자가 확인합니다.</p>') +
        '<p>회신 시점과 업체 연결을 약속드리지는 않습니다.</p></div>';
      var phDone = (box && (!body || body.kind !== "partner") && typeof amPhotoSubmit === "function")
        ? amPhotoSubmit(frm, box, no, (body && body.tel) || "") : false;
      if(!phDone && no && box && (!body || body.kind !== "partner") &&
         typeof amPhotoAfter === "function")
        amPhotoAfter(box, no, (body && body.tel) || "");
      }
      toast(isQuote ? (dup ? "이미 접수되었습니다" : "접수되었습니다")
                    : (body && body.form === "sell") ? "등록 신청 완료 · 검수 대기"
                    : (dup ? "이미 접수되었습니다" : "접수되었습니다"));
      var f = box && box.closest("form"); if(f) f.reset();

      if(f && box && f.parentNode){
        box.classList.add("q-done");
        f.parentNode.insertBefore(box, f);
        f.hidden = true;

        if(!isQuote){
          var again2 = document.createElement("p");
          again2.className = "q-done-again";
          again2.innerHTML = '<button type="button" class="btn btn-o">새로 작성하기</button>';
          again2.firstChild.onclick = function(){ f.hidden = false; again2.remove(); f.scrollIntoView({ block:"start" }); };
          box.appendChild(again2);
        }

        try{ box.scrollIntoView({ block:"start" }); }catch(e){}
        var hh = box.querySelector("[data-qd-h]"); if(hh){ try{ hh.focus({ preventScroll:true }); }catch(e){ hh.focus(); } }
      }

      if(typeof done === "function"){ try{ done(); }catch(e){} }
      if(btn){ delete btn.dataset.sending; btn.disabled = false; btn.textContent = "다시 보내기"; }
      panelQuotePaint();
    })
    .catch(function(e){
      clearTimeout(late);

      if(btn) delete btn.dataset.sending;
      if(e && e.relogin){
        if(typeof window.amAuthDrop === "function") window.amAuthDrop();
        amReloginAsk(failId, body, again, done, btn);
        return;
      }
      var why;
      if(e && (e.name === "AbortError" || /aborted/i.test(e.message || "")))
        why = "연결이 오래 걸려 끊었습니다. 신호가 잡히는 곳에서 다시 눌러 주세요.";
      else if(e && e.fromServer) why = e.message;
      else why = "인터넷 연결이 끊겼거나 서버에 닿지 못했습니다. " +
                 "잠시 뒤 다시 눌러 주세요.";
      sendFail(failId, again, body, why);
      panelQuotePaint();
    });
  return false;
};

function sendFail(failId, again, body, msg){
  var box = $(failId); if(!box) return;
  var txt = Object.keys(body).map(function(k){
    var v = body[k];
    if(v && typeof v === "object" && !Array.isArray(v)){
      return Object.keys(v).filter(function(kk){ return v[kk]; })
             .map(function(kk){ return kk + ": " + v[kk]; }).join("\n");
    }
    return (Array.isArray(v) ? v.join(", ") : v) ? (k + ": " + v) : "";
  }).filter(Boolean).join("\n");

  var B = window.WOW_BIZ || {};
  var ways = [];
  if(B.phone)
    ways.push('<a class="btn btn-o" href="tel:'+
      esc(String(B.phone).replace(/[^0-9+]/g, ""))+'">'+
      icon("phone",16)+esc(B.phone)+'</a>');
  if(B.email)
    ways.push('<a class="btn btn-o" href="mailto:'+esc(B.email)+'">'+
      icon("mail",16)+esc(B.email)+'</a>');

  box.innerHTML = '<div class="notice-bad"><b>지금은 접수되지 않았습니다.</b>'+
    '<p>적어 주신 내용은 <b>그대로 남아 있습니다.</b> 잠시 뒤 다시 눌러 보시거나, '+
      '아래 단추로 복사해 두셨다가 보내 주세요.</p>'+
    '<div class="row-cta">'+
      '<button class="btn btn-o" type="button" onclick="amCopy(this)" '+
        'data-copy="'+esc(txt)+'">적은 내용 복사'+icon("doc",16)+'</button>'+
    '</div>'+
    (ways.length
      ? '<p>복사한 내용을 아래로 보내 주시면 저희가 받아 처리하겠습니다.</p>'+
        '<div class="row-cta">'+ways.join("")+'</div>'
      : '')+
    (msg ? '<p class="note">'+esc(msg)+'</p>' : '')+
  '</div>';
  var btn = document.querySelector("form button[type=submit]");
  if(btn){ btn.disabled = false; btn.textContent = "다시 시도"; }
}

function QuoteDone(o){
  var cv = (o.state && typeof amCustView === "function") ? amCustView(o.state, 0) : null;
  var a = (typeof amAuthNow === "function") ? amAuthNow() : {};
  var mine = !!(o.linked && a && a.signedIn);
  var copyBtn = function(cls){ return '<button type="button" class="btn '+cls+'" data-copy="'+esc(o.no)+'" onclick="amCopy(this)">'+icon("files",16)+' 접수번호 복사</button>'; };
  return '<section class="qd" aria-labelledby="qd-h">'+
    '<h2 class="qd-h" id="qd-h" tabindex="-1" data-qd-h>'+icon("check",22)+
      (o.dup ? '이미 접수된 신청입니다' : '견적 신청이 접수됐습니다')+'</h2>'+
    (o.no ? '<div class="qd-no"><span>접수번호</span><b>'+esc(o.no)+'</b>'+(mine ? copyBtn("btn-o btn-sm") : '')+'</div>' : '')+
    (o.service ? '<div class="qd-st"><span>신청한 서비스</span><strong>'+esc(o.service)+'</strong></div>' : '')+
    (cv ? '<div class="qd-st"><span>현재 상태</span><em class="myq-st myq-'+esc(cv.tone)+'">'+esc(cv.name)+'</em></div>' : '')+
    '<div class="qd-ph" data-qd-ph></div>'+
    '<p class="qd-next">'+esc(cv ? cv.next : "운영자가 내용을 확인한 뒤 연락드립니다.")+
      ' 업체가 정해지면 어느 업체인지 알려 드리고, 그때 연락처 전달 동의를 다시 받습니다.</p>'+
    '<div class="qd-go">'+
      (mine
        ? '<a class="btn btn-b btn-lg btn-full" href="/my?no='+encodeURIComponent(o.no)+'">내 신청 보기'+icon("arrow",18)+'</a>'
        : (o.no ? copyBtn("btn-b btn-lg btn-full") : '')+
          '<p class="qd-how">'+(a && a.on
            ? '로그인하신 뒤 <b>내 기록</b>에서 접수번호와 휴대폰 번호로 이 신청을 가져오면 진행 상황과 견적을 보실 수 있습니다.'
            : '문의하실 때 접수번호를 알려 주세요.')+'</p>'+
          (a && a.on ? '<a class="btn btn-o btn-full" href="/my?claim='+encodeURIComponent(o.no)+'">로그인하고 이 신청 가져오기</a>' : ''))+
      (o.left > 0
        ? '<p class="qd-how qd-left">담아 두신 서비스가 <b>'+o.left+'개</b> 더 있습니다. 한 신청에 서비스 하나라 따로 신청해 주세요.</p>'+
          '<button type="button" class="btn btn-o btn-full qd-new" onclick="quoteNew()">남은 서비스 이어서 신청하기</button>'
        : '<button type="button" class="btn btn-o btn-full qd-new" onclick="quoteNew()">새로 작성하기</button>')+
    '</div>'+
  '</section>';
}

function qLeftAfter(body){
  var sent = body && body.items && body.items[0] ? body.items[0].id : "";
  var L = (typeof amPickGet === "function") ? amPickGet() : [];
  return L.filter(function(x){ return x !== sent; }).length;
}
window.quoteNew = function(){
  var close = nowQS("mode") === "close";
  var left = (typeof amPickGet === "function") ? amPickGet() : [];

  var u = left.length
    ? (close ? "/quote?mode=close&sv=" + encodeURIComponent(left.join(","))
             : (typeof amPickQuoteTo === "function" ? amPickQuoteTo(nowQS("side") || "start") : "/quote"))
    : location.pathname + (close ? "?mode=close" : "");
  if(typeof go === "function") go(u); else location.href = u;
  try{ window.scrollTo(0, 0); }catch(e){}
};

window.amCopy = function(btn){
  var t = btn.getAttribute("data-copy") || "";
  function done(){ toast("복사했습니다"); }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(t).then(done, fallback);
  }else fallback();
  function fallback(){
    var ta = document.createElement("textarea");
    ta.value = t; ta.style.position="fixed"; ta.style.opacity="0";
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand("copy"); done(); }catch(e){ toast("복사하지 못했습니다"); }
    document.body.removeChild(ta);
  }
};

var INTAKE_USE = [
  ["/providers", "grid",   "서비스 둘러보기",  "분야별로 어떤 업체가 무엇을 하는지 봅니다"],
  ["/tools",     "calc",   "계산도구",         "창업비 · 손익분기 · 권리금 · 폐업비용을 미리 계산합니다"],
  ["/content",   "book",   "이용 가이드",      "창업 · 운영 · 양도양수 · 폐업에서 자주 막히는 것을 정리했습니다"],
  ["/startup",   "check",  "창업 준비 순서",   "업종을 고르면 무엇부터 할지 순서대로 봅니다"],
  ["/stores",    "store",  "매장 매물 보기",   "올라온 매물이 있으면 조건으로 걸러 봅니다"],
  ["/faq",       "info",   "자주 묻는 질문",   "비용 · 연락처 전달 · 진행 방법에 대한 답"]
];

var INTAKE_FORM = {
  quote:{ h:"견적 접수 안내", what:"견적 접수", go:"/quote", btn:"견적 신청하기",
          on:"필요한 서비스와 지역을 한 번만 적어 보내시면 운영자가 확인합니다. 신청은 무료입니다." },
  close:{ h:"매장 정리 상담 접수 안내", what:"매장 정리 상담(철거 · 원상복구 · 집기 처분) 접수", go:"/quote?mode=close", btn:"정리 상담 신청하기",
          on:"철거 · 원상복구 · 집기 처분 가운데 필요한 것을 골라 보내시면 운영자가 확인합니다." },
  sell: { h:"매물 등록 접수 안내", what:"매장 매물 등록 접수", go:"/sell", btn:"매장 매물 등록하기",
          on:"조건과 사진을 보내시면 본사가 확인한 뒤 공개합니다. 보내신 직후에는 '검수 대기' 이고 아직 공개되지 않습니다." },
  sellA:{ h:"집기 팔기 접수 안내", what:"시설 · 집기 등록 접수", go:"/sell?t=asset", btn:"집기 팔기",
          on:"품목 · 상태 · 사진을 보내시면 본사가 확인한 뒤 공개합니다. 보내신 직후에는 '검수 대기' 이고 아직 공개되지 않습니다." },
  join: { h:"업체 입점 접수 안내", what:"업체 입점 신청 접수", go:"/join", btn:"입점 신청하기",
          on:"상호 · 연락처 · 하는 일을 보내시면 운영자가 확인하고 연락드립니다." }
};
function intakeForm(){
  var f = String(nowQS("f") || "quote");
  if(!INTAKE_FORM[f] || f === "sellA") f = "quote";
  return { f:f, k:(f === "sell" && nowQS("t") === "asset") ? "sellA" : f };
}
function PageIntake(){
  var F = intakeForm(), T = INTAKE_FORM[F.k];
  if(F.f !== "quote") return PageIntakeForm(F, T);
  var cards = INTAKE_USE.map(function(x){
    return '<li><a class="itk-c" href="'+esc(x[0])+'">'+
      '<span class="itk-i" aria-hidden="true">'+icon(x[1],24)+'</span>'+
      '<span class="itk-t"><b>'+esc(x[2])+'</b><i>'+esc(x[3])+'</i></span>'+
      icon("arrow",16)+'</a></li>';
  }).join("");
  return PgHero({ kicker:"접수 안내", h1:"견적 접수 안내", tight:true,
                  lead:"지금 견적 접수를 받고 있는지, 그리고 지금 바로 쓰실 수 있는 기능을 안내합니다." })+
  '<section class="sec sec-white"><div class="w w-narrow itk">'+

    '<div class="itk-st itk-on itk-close" data-intake-close role="status" hidden>'+
      '<h2>폐업 · 철거 상담 접수 중</h2>'+
      '<p>철거 · 원상복구 · 집기 처분 가운데 필요한 것을 골라 보내시면 운영자가 확인합니다. 신청은 무료입니다.</p>'+
      '<a class="btn btn-ac btn-lg" href="/quote?mode=close&amp;from=intake" data-go-form="close">무료 상담 신청'+icon("arrow",18)+'</a>'+
    '</div>'+
    '<div class="itk-st itk-off" data-intake="off" role="status">'+
      '<h2>현재 일반 견적 접수를 받지 않습니다.</h2>'+
      '<p>일반 견적(창업 · 운영 · 양도양수)은 지금 신청서를 보내셔도 접수되지 않습니다. 재개 일정은 아직 정해지지 않았습니다. '+
        '접수가 열리면 화면 위쪽 단추가 <b>견적 신청</b>으로 바뀝니다.</p>'+
      '<p class="itk-n">이 안내는 일반 견적 접수 기준입니다. 폐업 · 철거 상담 · 매물 등록 · 업체 입점은 따로 열고 닫습니다.</p>'+
    '</div>'+
    '<div class="itk-st itk-on" data-intake="on" role="status" hidden>'+
      '<h2>지금 견적 접수를 받고 있습니다.</h2>'+
      '<p>필요한 서비스와 지역을 한 번만 적어 보내시면 운영자가 확인합니다. 신청은 무료입니다.</p>'+
      '<a class="btn btn-ac btn-lg" href="/quote" data-to="/quote">견적 신청하기'+icon("arrow",18)+'</a>'+
    '</div>'+
    '<h2 class="itk-h">지금 바로 이용하실 수 있는 기능</h2>'+
    '<ul class="itk-g">'+cards+'</ul>'+
  '</div></section>';
}
function PageIntakeForm(F, T){
  return PgHero({ kicker:"접수 안내", h1:T.h, tight:true,
                  lead:T.what + "을 지금 받고 있는지 알려 드립니다. 다른 접수(견적 · 매물 · 입점)는 따로 열고 닫습니다." })+
  '<section class="sec sec-white"><div class="w w-narrow itk" data-itk-form="'+esc(F.f)+'">'+
    '<div class="itk-st itk-off" data-intake="off" role="status">'+
      '<h2>현재 '+esc(T.what)+'을 받지 않습니다.</h2>'+
      '<p>지금 양식을 보내셔도 접수되지 않습니다. 재개 일정은 아직 정해지지 않았습니다.</p>'+
      '<p class="itk-n">이 안내는 '+esc(T.what)+' 기준입니다.</p>'+
    '</div>'+
    '<div class="itk-st itk-on" data-intake="on" role="status" hidden>'+
      '<h2>지금 '+esc(T.what)+'을 받고 있습니다.</h2>'+
      '<p>'+esc(T.on)+'</p>'+
      '<a class="btn btn-ac btn-lg" id="itk-go" href="'+esc(T.go)+'" data-go-form="'+esc(F.f)+'">'+esc(T.btn)+icon("arrow",18)+'</a>'+
    '</div>'+
  '</div></section>';
}
window.intakePaint = function(){
  var F = intakeForm();
  var ask = F.f === "quote" ? window.amQuoteOpen : function(){ return window.amIntakeOpen(F.f); };
  if(typeof ask !== "function" || typeof window.amIntakeOpen !== "function") return;
  ask().then(function(open){
    els('[data-intake]').forEach(function(e){
      var mine = e.getAttribute("data-intake") === (open ? "on" : "off");
      if(mine) e.removeAttribute("hidden"); else e.setAttribute("hidden","");
    });
  });

  if(F.f === "quote") window.amIntakeOpen("close").then(function(open){
    els('[data-intake-close]').forEach(function(e){
      if(open) e.removeAttribute("hidden"); else e.setAttribute("hidden","");
    });
  });
};

var CLOSE_OPTS = ["asset/kitchen-eq","asset/fridge","asset/furniture",
                  "demolish/full","demolish/partial","demolish/sign",
                  "restore/shop-restore","waste/biz-waste","transfer/store-transfer"];

function closeSrc(){

  var from = String(nowQS("from") || "").replace(/[^a-z0-9\-]/gi, "").slice(0, 40);
  var path = "";
  try{
    var r = document.referrer ? new URL(document.referrer) : null;
    if(r && r.origin === location.origin) path = r.pathname.replace(/[^A-Za-z0-9/_\-]/g, "").slice(0, 80);
  }catch(e){}
  return ["close", from, path].filter(Boolean).join("|");
}

function cqHint(pre, opts){
  var ks = Object.keys(pre);
  var bare = ks.filter(function(k){ return k.indexOf("/") < 0; });
  var lost = ks.filter(function(k){ return k.indexOf("/") >= 0 && CLOSE_OPTS.indexOf(k) < 0; });
  if(!bare.length && !lost.length) return "";
  var cats = bare.concat(lost.map(function(k){ return k.split("/")[0]; }));
  var names = [], subs = [];
  cats.forEach(function(c){
    var cat = typeof amCat === "function" ? amCat(c) : null;
    if(cat && names.indexOf(cat.name) < 0) names.push(cat.name);
    opts.forEach(function(sv){ if(sv.id.split("/")[0] === c) subs.push(amPickLabel(sv)); });
  });
  if(!names.length) return "";
  return '<p class="qs-hint" id="cq-hint" role="status">'+icon("info",16)+'<span><b>'+esc(names.join(" · "))+
    '</b> 분야에서 오셨습니다. 아직 세부 서비스는 고르지 않으셨어요 — 바로 아래 목록에서 '+
    (subs.length ? '<b>'+esc(subs.join(" · "))+'</b> 가운데 ' : '')+'필요한 것을 골라 주세요.</span></p>';
}

var CQ_PH = { "demolish/full":"hero-close", "demolish/partial":"insu-closure", "restore/shop-restore":"kind-take", "asset":"as-fridge", "asset/furniture":"as-fridge" };
function PageQuoteClose(){
  var SC = window.AM_CLOSE_SCOPE || { gu:[], cats:[] };
  var pre = {};
  String(nowQS("sv") || "").split(",").forEach(function(x){ x = x.trim(); if(x) pre[x] = 1; });

  var MAIN = ["demolish/full","demolish/partial","restore/shop-restore","asset"];
  var ids = MAIN.slice();
  Object.keys(pre).forEach(function(k){ if(ids.indexOf(k) < 0 && CLOSE_OPTS.indexOf(k) >= 0) ids.push(k); });
  var opts = ids.map(function(id){ return amPickOne(id); }).filter(Boolean);

  Object.keys(pre).forEach(function(k){
    if(k.indexOf("/") >= 0) return;
    var under = opts.filter(function(sv){ return sv.id.split("/")[0] === k; });

    if(under.length === 1 && under[0].id !== k){ pre[under[0].id] = 1; delete pre[k]; }
  });
  if(opts[3] && opts[3].id === "asset") opts[3] = Object.assign({}, opts[3], { easy:"집기 처분" });
  var ind = nowQS("i");
  var today = new Date(); var iso = today.toISOString().slice(0, 10);

  Q_ASK_MEMO = {};
  var eqN = String(nowQS("eq") || "").split(",").map(function(k){ return typeof aspName === "function" ? aspName(k.trim()) : ""; }).filter(Boolean);
  if(eqN.length){
    var aL = askList("asset", "close"), ai = -1;
    aL.forEach(function(f, i){ if(ai < 0 && f.k === "품목 · 수량") ai = i; });
    if(ai >= 0) Q_ASK_MEMO["asset:" + ai] = eqN.join(", ");
  }

  var preIds = Object.keys(pre).filter(function(k){ return opts.some(function(sv){ return sv.id === k; }); });
  var pre1 = preIds[0] || "";
  return PgHero({
    kicker:"매장 정리 상담",
    h1raw:"폐업 · 철거 견적 신청",
    lead:"필요한 것을 고르고 연락처를 남겨 주세요. 무료입니다.",
    cls:"pgh-form",
    tight:true
  })+
  '<section class="sec sec-white sec-form"><div class="w form-wrap cq qf">'+
    '<div class="notice-bad" data-cta="off" data-cta-form="close" role="status"><b>지금은 매장 정리 상담을 받지 않습니다.</b>'+
      '<p>적으셔도 보내지지 않습니다. 그동안 <a href="/closure">폐업·철거 순서</a>와 '+
      '<a href="/tools/closecost">폐업 예상비용 계산</a>을 먼저 보실 수 있습니다.</p></div>'+
    '<p class="note-box cq-area">'+icon("mappin",16)+'<span>지금은 <b>'+esc(SC.gu.join(" · "))+'</b>의 매장을 연결해 드립니다.</span></p>'+
    '<form id="cq-f" onsubmit="return closeSend(event)" novalidate>'+
      QSvcOne("cq", opts, pre1, preIds.length, pre1 ? "" : cqHint(pre, opts))+
      QAskStep("cq", pre1 ? amPickOne(pre1) : null, "close",
        '<label for="cq-when">정리 희망일 <i>(선택)</i></label><input id="cq-when" type="date" min="'+iso+'">')+
      '<div class="qs" id="qs-where">'+QStepHd("3", "매장 지역", "")+
        '<div class="f-r"><label for="cq-gu">시 · 군 <b>*</b></label>'+
          '<select class="sel" id="cq-gu" onchange="closeAreaPaint()"><option value="">골라 주세요</option>'+
            SC.gu.map(function(g){ return '<option value="'+esc(g)+'"'+(nowQS("gu") === g ? " selected" : "")+'>경기 '+esc(g)+'</option>'; }).join("")+
            '<option value="out">그 밖의 지역</option></select></div>'+
        '<div class="notice-bad cq-out" id="cq-out" hidden role="status"><b>'+esc(window.AM_CLOSE_OUT_SAY || "")+'</b>'+
          '<p><a href="/closure">폐업·철거 순서</a>와 <a href="/tools/closecost">예상비용 계산</a>은 지역과 상관없이 쓰실 수 있습니다.</p></div>'+
      '</div>'+
      '<div class="qs">'+QStepHd("4", "이름 · 휴대폰", "")+
        '<div class="f-2">'+
          '<div class="f-r"><label for="cq-name">이름 <b>*</b></label><input id="cq-name" autocomplete="name"></div>'+
          '<div class="f-r"><label for="cq-tel">휴대폰 <b>*</b></label><input id="cq-tel" type="tel" autocomplete="tel" inputmode="tel" placeholder="010-0000-0000"></div>'+
        '</div>'+
      '</div>'+
      PhotoPick("cq", { say:"철거 · 원상복구할 자리나 처분할 집기 사진이 있으면 견적이 정확해집니다. 없어도 신청할 수 있습니다." })+
      QMore("cq-more",
        '<div class="f-r"><label for="cq-ind">업종</label>'+IndustrySelect("cq-ind", ind, "", "골라 주세요")+'</div>'+
        '<div class="f-r"><label for="cq-q">추가 요청</label>'+
          '<textarea id="cq-q" rows="4" placeholder="예: 30평 음식점, 다음 달 말 계약 만료. 주방 기기는 팔고 싶습니다."></textarea></div>')+
      AgreeBox("cq-ag","이름 · 휴대폰 · 지역 · 필요한 서비스 · 적어 주신 추가 정보(선택)",
               "매장 정리 상담 접수와 업체 연결 안내","접수일로부터 1년")+
      '<div id="cq-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" id="cq-go" type="submit" disabled data-gate="close">'+
        (categoryQuoteEmbedded(nowPath()) ? "신청 완료" : "견적 신청하기")+icon("arrow",18)+'</button>'+
      '<p class="note note-mid">회신 시점과 업체 연결을 약속드리지는 않습니다. 결제는 이 화면에서 하지 않습니다.</p>'+
    '</form>'+
  '</div></section>';
}

window.cqSvcOpen = function(b){ window.qSvcOpen(b, "cq"); };

window.closeAreaPaint = function(){
  var out = $("cq-gu") && $("cq-gu").value === "out";
  var box = $("cq-out"); if(box){ if(out) box.removeAttribute("hidden"); else box.setAttribute("hidden",""); }
  var b = $("cq-go"); if(b && out) b.disabled = true;
  else if(b && typeof hdCtaPaint === "function") hdCtaPaint();
};

window.closeSend = function(ev){
  ev.preventDefault();
  var SC = window.AM_CLOSE_SCOPE || { gu:[] };
  var one = qOneSv("cq"), pk = { unsure: one.unsure }, ids = one.sv.map(function(sv){ return sv.id; });
  var gu = $("cq-gu").value;

  if(!ids.length && !pk.unsure){ var g1 = $("cq-svc"); if(g1) g1.removeAttribute("hidden"); toast("필요한 서비스를 하나 골라 주세요"); return false; }
  if(!gu){ toast("시 · 군을 골라 주세요"); $("cq-gu").focus(); return false; }
  if(gu === "out" || SC.gu.indexOf(gu) < 0){ closeAreaPaint(); toast(window.AM_CLOSE_OUT_SAY || ""); return false; }
  var need = [["cq-name","이름"],["cq-tel","휴대폰"]];
  for(var i=0;i<need.length;i++){
    if(!$(need[i][0]).value.trim()){ toast(need[i][1]+"을(를) 적어 주세요"); $(need[i][0]).focus(); return false; }
  }
  var tel = $("cq-tel").value.replace(/[^0-9]/g, "");
  if(tel.length < 9 || tel.length > 11){ toast("휴대폰 번호를 다시 확인해 주세요"); $("cq-tel").focus(); return false; }
  if(!$("cq-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }
  var list = ids.map(amPickOne).filter(Boolean);
  var ind = $("cq-ind").value;
  var names = list.map(amPickLabel);
  if(pk.unsure) names.push("잘 모르겠어요");
  var body = {
    kind:"quote", form:"close",
    name:$("cq-name").value.trim(), tel:$("cq-tel").value.trim(),
    region:SC.regionName, regionKey:SC.region, gu:gu,
    side:"close", industry:ind, cat:list.length ? list[0].id : "",
    unsure: pk.unsure === true,
    serviceName:names.join(" · "),
    q:$("cq-q").value.trim(), wantAt:qWhen("cq", list[0], "close"),

    items:quoteItems(list, "close"),
    idem:amIdem("close"),
    detail:amDropEmpty({ "상황":"폐업·철거", "업종":ind ? amIndustryName(ind) : "",
                         "시군구":gu, "정리 희망일":qWhen("cq", list[0], "close"),
                         "신청 서비스":names.join(" · ") }),
    src:closeSrc(),
    agree:true
  };
  return amSend("cq-fail", body, "closeSend", function(){ amIdemClear("close"); qSentDrop(ids[0] || ""); });
};

function panelQuoteForm(){
  if(!categoryQuoteEmbedded(nowPath())) return null;
  return $("cq-f") || $("q-f");
}

window.panelQuoteInit = function(){
  var f = panelQuoteForm();
  if(!f) return;
  var pfx = f.id === "cq-f" ? "cq" : "q";
  var group = f.querySelector(".q-more-b");
  if(group){
    f.querySelector("summary").textContent = "더 적기";
    var ask = $("qs-"+pfx+"-ask"), photo = f.querySelector("[data-ph]");
    if(photo) group.prepend(photo);
    if(ask) group.prepend(ask);
    var notify = $("q-nt");
    if(notify && notify.closest("label")) group.appendChild(notify.closest("label"));
  }
  var side = pfx === "cq" ? "close" : (($("q-side") || {}).value || "start");
  var line = document.createElement("p");
  line.className = "panel-quote-category";
  line.textContent = amSideName(side);
  f.prepend(line);
  var status = document.createElement("p");
  status.className = "panel-quote-status";
  status.setAttribute("aria-live", "polite");
  line.after(status);
  var submit = f.querySelector("button[data-gate]");
  var reason = document.createElement("p");
  reason.className = "panel-quote-reason";
  reason.setAttribute("aria-live", "polite");
  submit.before(reason);
  submit.setAttribute("aria-describedby", "panel-quote-reason");
  reason.id = "panel-quote-reason";
  submit.textContent = "신청하기";
  panelQuotePaint();
};

function panelQuotePaint(){
  var f = panelQuoteForm();
  if(!f) return;
  var close = f.id === "cq-f", pfx = close ? "cq" : "q";
  var side = close ? "close" : (($("q-side") || {}).value || "start");
  var val = function(s){ var el = $(s); return el ? el.value.trim() : ""; };
  var selected = qOneSv(pfx), region = close ? AM_CLOSE_SCOPE.region : val("q-reg");
  var city = val(pfx+"-gu"), tel = val(pfx+"-tel").replace(/[^0-9]/g, "");
  var open = document.documentElement.classList.contains(close ? "iq-close" : "iq-quote");
  var reason = !open ? "지금은 이 상담을 받지 않습니다." :
    (!selected.sv.length && !selected.unsure && (close || !quoteOfferNames())) ? "필요한 서비스를 골라 주세요." :
    (close && city === "out") ? "폐업·철거 상담은 안양·군포·의왕만 접수합니다." :
    (close ? !city : !region) ? "지역을 골라 주세요." :
    !val(pfx+"-name") ? "이름을 적어 주세요." :
    (tel.length < 9 || tel.length > 11) ? "휴대폰 번호를 확인해 주세요." :
    !$(pfx+"-ag").checked ? "개인정보 수집·이용에 동의해 주세요." : "";
  var submit = f.querySelector("button[data-gate]");
  var pending = submit.dataset.sending === "1";
  submit.disabled = !!reason || pending;
  var note = f.querySelector(".panel-quote-reason");
  if(note && note.textContent !== reason) note.textContent = reason;
  var status = f.querySelector(".panel-quote-status");
  var statusLabel = open ? "접수 중" : "접수 중단";
  if(status && status.textContent !== statusLabel) status.textContent = statusLabel;
  var dirty = Array.prototype.some.call(f.elements, function(e){
    if(e.name === pfx+"-s" || e.type === "hidden") return false;
    if(e.type === "file") return !!(e.files && e.files.length);
    if(e.type === "radio" || e.type === "checkbox") return e.checked !== e.defaultChecked;
    if(e.tagName === "SELECT") return Array.prototype.some.call(e.options, function(opt, i){
      return opt.selected !== (opt.defaultSelected || (!e.querySelector("option[selected]") && i === 0));
    });
    return (e.tagName === "INPUT" || e.tagName === "TEXTAREA") && e.value !== e.defaultValue;
  });
  var photo = f.querySelector("[data-ph]");
  if(typeof window.parent.categoryQuoteState === "function")
    window.parent.categoryQuoteState(window, {
      label:selected.sv.length ? amPickLabel(selected.sv[0]) : amSideName(side),
      dirty:dirty || !!(photo && photo.__ph && photo.__ph.items && photo.__ph.items.length),
      done:f.hidden, pending:pending, region:region, city:city
    });
}
["input","change"].forEach(function(type){
  document.addEventListener(type, function(event){
    var f = panelQuoteForm();
    if(f && f.contains(event.target)) panelQuotePaint();
  });
});

function QSum(){
  return '<div class="qsum" id="qsum" aria-live="polite"></div>';
}
window.quoteSumPaint = function(){
  var box = document.getElementById("qsum"); if(!box) return;
  var txt = function(id){ var e = document.getElementById(id); if(!e || !e.value || e.value === "out") return e && e.value === "out" ? "그 밖의 지역" : "";
    var o = e.options ? e.options[e.selectedIndex] : null; return o ? o.textContent.trim() : e.value; };
  var close = !!document.getElementById("cq-f");
  var sv = [].slice.call(document.querySelectorAll('input[name="'+(close ? "cq-s" : "q-s")+'"]:checked'))
    .map(function(i){ var l = i.closest("label"); return l ? l.textContent.trim() : i.value; });
  var reg = close ? txt("cq-gu") : txt("q-reg");
  var ind = close ? txt("cq-ind") : txt("q-ind");
  var row = function(k, v, to, empty){
    return '<li><span class="qsum-k">'+esc(k)+'</span><span class="qsum-v'+(v ? "" : " qsum-e")+'">'+esc(v || empty)+'</span>'+
      '<a class="qsum-x" href="#'+to+'" onclick="return hhJump(\''+to+'\')">수정</a></li>';
  };
  box.innerHTML = '<p class="qsum-h">고르신 내용</p><ul>'+
    row("서비스", sv.length ? sv.join(" · ") : "", "qs-svc", "아직 안 고르셨어요")+
    row("지역", reg, "qs-where", "아직 안 고르셨어요")+
    row("업종", ind, "qs-where", "아직 안 고르셨어요")+'</ul>';
};
if(!window.__qsumWired){ window.__qsumWired = true;
  document.addEventListener("change", function(e){
    if(e.target && e.target.closest && e.target.closest("#q-f, #cq-f")) window.quoteSumPaint();
  });
}

function quoteListingId(){
  var id = String(nowQS("lst") || "").trim();
  return /^[A-Za-z0-9_-]{2,60}$/.test(id) ? id : "";
}
window.quoteListingRef = function(){
  var id = quoteListingId(); if(!id) return "";
  var t = String(nowQS("lt") || "").trim().slice(0, 80);
  return (t ? t + " " : "") + "(매물 " + id + ")";
};
window.quoteProviderRef = function(){
  var id = String(nowQS("pv") || "").trim(); if(!/^[A-Za-z0-9_-]{2,60}$/.test(id)) return "";
  var n = String(nowQS("pvn") || "").trim().slice(0, 60);
  return (n ? n + " " : "") + "(업체 " + id + ")";
};
function QuoteListingNote(){
  var pv = quoteProviderRef();
  if(pv) return '<p class="note qlst" id="q-pv"><b>보고 오신 업체</b> '+esc(pv)+
    ' <span>· 업체에 연락처를 넘기는 것은 상호를 알려 드리고 다시 동의받은 뒤입니다.</span></p>';
  var id = quoteListingId(); if(!id) return "";
  var t = String(nowQS("lt") || "").trim().slice(0, 80);
  return '<p class="note qlst" id="q-lst"><b>문의 매물</b> '+esc(t || "매물")+' <span>· 매물 번호 '+esc(id)+'</span></p>';
}

window.quoteDraftJump = function(){
  var box = document.querySelector("#q-f .q-draft"); if(!box) return;
  var d = box.closest("details"); if(d) d.open = true;
  box.scrollIntoView({ block:"center" });
  var b = box.querySelector("button"); if(b) try{ b.focus({ preventScroll:true }); }catch(e){}
};
