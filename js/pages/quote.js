/* ════════════════════════════════════════════════════════════════════
   견적 요청 · 받은 제안 비교 (§38)

   **같은 내용을 업체마다 다시 적지 않게 하는 것**이 이 화면의 전부입니다.
   한 번 적으시면 조건에 맞는 곳에 같이 전달하고, 받으신 제안은 한
   화면에서 나란히 놓고 보십니다.

   ⚠️ **접수는 `api/quote.js` 가 받습니다.** 화면이 보내는 칸과 서버가
   읽는 칸이 어긋나면 **에러도 없이 조용히 사라집니다.** 고칠 때는
   `node tools/test-api.js` 를 같이 돌리세요.
   ⚠️ **동의 없이 보내지 않습니다.** 화면에서 한 번, 서버
   (`agree !== true`)에서 한 번 막습니다.
   ⚠️ **업체에 연락처를 넘기는 것은 이 동의에 포함되지 않습니다**
   (개인정보보호법 제17조). 업체가 정해지면 상호를 알리고 다시 받습니다.
   ⚠️ **첨부 칸을 만들지 마세요.** 지금 파일을 받아 둘 곳이 없습니다.
   고르게 해 놓고 조용히 버리면 그게 거짓말입니다. 사진은 주소를
   적어 주시게 합니다.
   ════════════════════════════════════════════════════════════════════ */

var QKEY = "am.quotes.v1";

/* ── 서비스별 질문 (§6 · 2026-10-17 §5-3) ───────────────────────
   ⚠️⚠️ **같은 것을 두 번 묻지 않습니다.** 면적 · 업종 · 지역 · 예산은
   공통 칸이고, 여기는 그 서비스에서만 쓰는 것입니다 (`reqforms.js`).
   ⚠️ 칸이 없는 서비스면 **그 묶음째 빠집니다** — 빈 머리말을 찍지
   않습니다 (절대 규칙 2).

   ⚠️⚠️ **2026-10-17 — 서비스 여러 개를 한 번에 받습니다** (§5-4).
   전에는 주소의 `?c=` 하나만 보고 칸 이름이 `rq0` · `rq1` 이었습니다 —
   서비스가 둘이면 **id 가 겹쳐서** 뒤엣것이 앞엣것의 값을 덮어씁니다
   (에러도 안 나고 화면도 멀쩡합니다). 지금은 서비스 id 를 앞에 붙여
   `rq-interior-0` 꼴입니다.
   ⚠️⚠️ **답을 `detail` 에 담지 않습니다.** `api/quote.js` 가 `detail` 을
   **스물까지** 읽는데, 서비스 다섯에 질문 다섯이면 스물다섯입니다 —
   뒤쪽이 에러 없이 사라집니다. 서비스별 답은 `items[].detail` 로
   **따로** 갑니다 (§6 QuoteRequestItem). */
/* ⚠️⚠️ **분류로 묶습니다** (2026-10-18 운영 §7-4). 운영 쪽은 하위를
   고르셔서 `repair/aircon-fix` 와 `repair/fridge-fix` 가 같이 올 수
   있는데, 질문은 **분류 단위**(`reqforms.js`)라 서비스마다 그리면
   **같은 질문이 두 번** 나옵니다 — §7-4 가 "공통 정보는 한 번만
   입력한다" 고 적은 그 자리이고, `/quote` 가 없애려는 헷갈림입니다.
   ⚠️ 머리말에는 그 분류에서 고르신 것을 **전부** 적습니다 — 안 적으면
   "에어컨 수리 질문인가 냉장고 질문인가" 가 안 보입니다. */
/* 2026-12-01 — 폐업 견적도 같은 틀을 씁니다(mode "close" · reqforms.js 의 AM_REQ_FORMS_CLOSE).
   ⚠️ 칸이 없는 분류는 묶음째 빠집니다 (빈 머리말을 안 그립니다). */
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

/* ⚠️⚠️ **다른 분류에서 같은 질문(같은 딱지)이 나오면 한 번만** 그립니다 (2026-12-01).
   뒤 분류의 그 칸은 앞 칸의 열쇠를 가리키고(Q_ASK_SAME), 답은 두 항목에 같이 담깁니다. */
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
  /* 2026-12-02 1차 — 고르신 작업이 이 칸의 보기에 그대로 있으면 **미리 체크**합니다
     ("바닥" 을 고르고 들어왔는데 공사 범위에서 바닥을 또 고르게 하지 않습니다). */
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

/* 고르신 작업이 바뀌면 질문 칸만 다시 그립니다 (2026-12-01).
   ⚠️ 적어 두신 답은 **화면 안에서만** 기억합니다 — 해제했다 다시 고르셔도 남아 있지만,
   해제된 서비스의 답은 DOM 에서 빠져 **보내지 않습니다** (quoteItems · closeSend 가 DOM 을 읽습니다). */
var Q_ASK_MEMO = {}, Q_ASK_SUB = [];
function askMemo(){
  [].slice.call(document.querySelectorAll("[data-rq]")).forEach(function(el){
    var k = el.getAttribute("data-rq");
    if(el.hasAttribute("data-auto")) return;   /* 손님이 안 건드린 미리 체크는 기억하지 않습니다 */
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
/* ⚠️⚠️ 2026-12-02 대표 지시 — **한 신청에 서비스 하나**입니다 (일반 · 폐업 둘 다).
   고르신 **그 서비스의 질문과 일정 칸만** 그립니다. 서비스가 자기 날짜 질문(희망 착공일 ·
   철거 예정일 …)을 들고 있으면 공통 일정 칸은 접습니다 — 같은 날짜를 두 번 묻지 않습니다. */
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
  /* 접혀 있는 '선택하신 서비스' 줄도 고르신 것으로 맞춥니다 */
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
/* 질문 칸의 자리 — 서비스 단계 바로 아래 (2026-12-01) · 일정 칸이 같이 있습니다 (2026-12-02).
   ⚠️ 일정 칸은 다시 그리는 상자(#pfx-ask) **밖**에 둡니다 — 안에 두면 서비스를 바꿀 때 적으신 날짜가 지워집니다. */
function QAskStep(pfx, sv, mode, whenRow){
  var html = sv ? SvcAskBand([sv], mode) : "";
  var hasDate = qSvHasDate(sv, mode);
  return '<div class="qs qs-ask" id="qs-'+pfx+'-ask"'+(sv ? '' : ' hidden')+'>'+
    QStepHd("2", "고르신 서비스에 대해", "아는 만큼만 적어 주세요. 비워 두셔도 신청할 수 있습니다.")+
    '<div id="'+pfx+'-ask">'+html+'</div>'+
    '<div class="f-r q-when-r" id="'+pfx+'-when-r"'+(hasDate ? ' hidden' : '')+'>'+whenRow+'</div>'+
  '</div>';
}

/* 서비스 고르기 — **하나만** (2026-12-02). ⚠️ 라디오입니다: 둘을 고를 길이 화면에 없습니다.
   pre — 서비스 상세 · 분야에서 들어오셨으면 그 서비스가 골라진 채로 시작합니다 (접힌 줄 + '바꾸기').
   more — 전문관에서 여러 개를 담아 오셨으면 그 수. 이번에 하나를 보내고 나머지는 이어서 신청하십니다. */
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
    /* 목록에 없는 서비스는 전문관에서 찾아 오십니다 — 쪽(side)을 보고 그 전문관으로 */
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
/* 보낸 서비스만 바구니에서 뺍니다 — 담아 두신 나머지는 다음 신청을 위해 그대로 둡니다 */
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
  /* ⚠️ 날짜는 date 입니다 — 손으로 적게 하면 "다음달 초" 가 들어오고
     그건 일정이 아닙니다 */
  var type = f.t === "date" ? ' type="date"' : (f.t === "num" ? ' inputmode="numeric"' : "");
  var pv = (typeof Q_ASK_MEMO[key] === "string") ? Q_ASK_MEMO[key] : "";
  return '<div class="f-r"><label for="'+id+'" class="rqf-l">'+lab+'</label>'+
    '<input id="'+id+'"'+type+' data-rq="'+esc(key)+'"'+(pv ? ' value="'+esc(pv)+'"' : '')+
      (f.ph ? ' placeholder="'+esc(f.ph)+'"' : "")+'></div>';
}

/* 그 서비스에 적으신 것 — ⚠️ **빈 칸은 안 담습니다** (절대 규칙 2 ·
   받아 보는 사람이 빈 줄을 읽지 않게). */
function reqFormValues(sv, mode){
  var L = askList(sv.cat, mode), out = {};
  L.forEach(function(f, i){
    /* ⚠️ 칸 이름이 **분류**로 묶여 있습니다 (`askGroups()`) — 여기서
       `sv.id` 로 찾으면 하위를 고르신 분의 답을 **한 글자도 못
       읽습니다** (에러도 안 나고 접수는 성공합니다). */
    var key = sv.cat + ":" + i, v = "";
    if(Q_ASK_SAME[key]) key = Q_ASK_SAME[key];   /* 앞 분류에서 같은 질문을 받았으면 그 답 */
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

/* 접수에 실을 **항목들** (§6 QuoteRequestItem).
   ⚠️⚠️ 서비스 id 는 `catalog.js` 의 분류 key 입니다 — 이름이 아닙니다.
   관리자가 분류 이름을 바꿔도 지난 신청이 따라옵니다 (§6 "서비스명을
   문자열로만 저장하여 이름 변경 시 데이터 관계가 깨지는 설계는 피한다"). */
function quoteItems(list, mode){
  return list.map(function(sv){
    var d = askList(sv.cat, mode).length ? reqFormValues(sv, mode) : {};
    return { id: sv.id, detail: d };
  });
}

/* ═════════════════════════════════════════════════════════════════
   복수 상품 신청 (2026-10-09 최종 통합 지시서 §4-4)
   ═════════════════════════════════════════════════════════════════
   ⚠️ 주소의 `?o=` 가 상품 id 목록입니다. **없는 id 는 조용히
   빠집니다** — 밖으로 나간 링크가 옛 id 를 들고 있을 수 있어서,
   거기서 에러를 내면 손님은 아무 잘못도 안 하시고 깨진 화면을 봅니다.
   ⚠️ `/closure` · `/transfer` 의 패키지가 아직 이 길로 옵니다 —
   창업 쪽은 2026-10-17 로 `?sv=`(서비스 고르개)가 받습니다. */
function quoteOffers(){
  var raw = nowQS("o");
  if(!raw) return [];
  return raw.split(",").map(function(id){
    return (typeof amOffer === "function") ? amOffer(id.trim()) : null;
  }).filter(Boolean);
}

/* 접수에 실을 한 줄 — ⚠️ 이름은 `offers.js` 에서 옵니다 */
function quoteOfferNames(){
  return quoteOffers().map(function(o){ return o.name; }).join(" · ");
}

/* 화면 맨 위에 고르신 것을 되읽어 드립니다.
   ⚠️⚠️ **패키지 하나가 계약 하나가 아닙니다** (§4-4) — 그 줄을
   지우지 마세요. 지금은 제휴사가 0곳이라 상품별로 **찾아서 연결**해
   드리는 단계까지입니다. */
function QuoteOfferBand(){
  var L = quoteOffers();
  if(!L.length) return "";
  var pk = (typeof amPackage === "function") ? amPackage(nowQS("pk")) : null;
  return '<div class="qof">'+
    '<p class="qof-k">'+icon("listck",15)+
      (pk ? esc(pk.name)+" — " : "")+'고르신 상품 '+L.length+'개</p>'+
    '<ul class="qof-l">'+L.map(function(o){
      return '<li>'+icon(o.icon || "check", 15)+esc(o.name)+'</li>'; }).join("")+'</ul>'+
    /* ⚠️ 바깥 칸이 `display:flex` · `gap` 이라 **맨글과 `<b>` 가 제각각
       flex 칸**이 됩니다 — "따로 입니다" 처럼 벌어졌습니다 (찍어 보고
       알았습니다). 문장을 한 칸에 둡니다. */
    '<p class="qof-n">'+icon("info",14)+
      '<span>한 번만 적으시면 저희가 서비스마다 나눠서 확인합니다 — '+
      '<b>상품마다 업체와 계약은 따로</b>입니다.</span></p>'+
  '</div>';
}

/* ═════════════════════════════════════════════════════════════════
   고르신 서비스 (2026-10-17 창업 준비 전문관 §5-4)
   ═════════════════════════════════════════════════════════════════
   ⚠️⚠️ **읽는 자리가 셋입니다** — ① 주소의 `?sv=` ② 이 브라우저에
   저장된 선택 ③ 옛 링크의 `?c=`(분류 하나). 셋을 다 받는 까닭은,
   링크로 받으신 분에게는 저장된 것이 없고, 밖으로 퍼진 옛 링크는
   `?c=` 만 들고 있기 때문입니다.
   ⚠️ 주소에 실려 오면 **저장된 선택을 그것으로 맞춥니다** — 그래야
   화면 위에 적힌 것과 바구니가 같은 말을 합니다. */
function quoteServices(){
  var raw = nowQS("sv"), ids = [];
  if(raw) ids = raw.split(",").map(function(x){ return x.trim(); }).filter(Boolean);
  else if(typeof amPickGet === "function") ids = amPickGet();

  var one = nowQS("c");
  /* 2026-11-26 — 업체 분야 화면에서 세부 서비스까지 고르고 오셨으면(?c=분류&s=하위) **그 하위**가
     체크돼야 합니다. 분류만 넣으면 "인테리어 · 간판" 을 고르셨는데 "인테리어 전체" 로 들어갑니다. */
  var oneSub = nowQS("s");
  if(!ids.length && one && oneSub && typeof amPickOne === "function" && amPickOne(one + "/" + oneSub))
    ids = [one + "/" + oneSub];
  if(!ids.length && one) ids = [one];
  /* 2026-11-26 모바일 시안 §3 공통 — 이미 담아 두신 서비스가 있을 때 **이번 분야(?c=)** 가 빠지던 자리.
     이번 분야를 앞에 더하고(바구니는 건드리지 않습니다 · 기존 선택 삭제 없음) 화면에서 둘을 갈라 보여 드립니다. */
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
    if(!sv) return;                     /* 없는 서비스는 조용히 거릅니다 */
    seen[id] = 1; out.push(sv);
  });
  if(raw && typeof amPickSet === "function")
    amPickSet(out.map(function(s){ return s.id; }));
  return out;
}

/* STEP 01 — 고르신 서비스 (§5-1 1단계 · §9-4 "항상 확인 가능")
   ⚠️⚠️ 하나도 안 고르셔도 **막지 않습니다.** 무엇이 필요한지 모르셔서
   오신 분이 있고, 그분께 "먼저 고르고 오세요" 라고 하면 거기서
   닫습니다 — 상황만 적으시면 저희가 찾아 드립니다. */
/* ⚠⚠ **돌아가는 길이 `/startup` 으로 박혀 있었습니다.** 2026-10-18
   로 운영 쪽(`side=ops`)도 같은 고르개를 쓰게 되면서, 운영 중인
   사장님이 "서비스 더 고르기" 를 누르면 **창업 준비 화면**으로
   갔습니다 — 고르던 자리를 잃습니다. 쪽을 보고 보냅니다. */
/* ⚠️⚠️ **네 쪽의 이름과 돌아갈 자리는 `js/data/deal.js` 한 곳입니다**
   (`AM_SIDES`). 전에 여기서 손으로 적고 있었고 `transfer` 가
   빠져 있어서, 양도양수에서 고르고 오신 분이 "서비스 더 고르기" 를
   누르면 **창업 고르개**로 갔습니다 — 고르신 것은 그대로 있는데
   화면이 다른 전문관이라 자기가 어디 있는지를 잃습니다. */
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
          /* 이번 분야와 이전 선택이 둘 다 있을 때만 줄마다 딱지를 붙여 갈라 보여 드립니다 (보내는 것은 둘 다 · 한 목록) */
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

/* ⚠️ 빼면 **주소도 같이 고칩니다** — 안 그러면 새로고침했을 때
   주소에 남은 옛 목록이 되살아납니다 (고친 것과 보이는 것이 달라지는
   자리입니다). */
window.quoteSvcDel = function(id){
  /* ⚠️⚠️ **`amPickDel` 이라는 함수는 없습니다.** 처음에 그 이름으로
     막아 두었다가 조건이 **영영 false** 라 빼기가 아무 일도 안
     했습니다 — 주소만 다시 만들어서 지운 것이 **되살아났습니다.**
     에러도 안 나고 화면도 멀쩡했습니다 (검사가 3 → 3 으로 잡았습니다). */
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

/* ═════════════════════════════════════════════════════════════════
   임시저장 (§4) — ⚠️⚠️ **접수가 아닙니다**
   ═════════════════════════════════════════════════════════════════
   > §4 — "임시저장과 실제 견적 신청은 반드시 구분한다. 저장만 했는데
   >  실제 신청이 접수된 것처럼 표시하면 안 된다."

   ⚠️⚠️ **담는 것은 조건 칸 여덟뿐입니다** — 상황 · 필요한 일 · 업종 ·
   지역 · 시군구 · 평수 · 예산 · 일정. **성함 · 연락처 · 자세한 내용 ·
   사진 주소는 담지 않습니다.** §4-1 이 "개인정보와 민감한 신청 정보는
   보안 위험을 고려하여 브라우저에 무분별하게 저장하지 않는다" 고
   적었고, 이 저장소도 "가게 컴퓨터는 여러 사람이 씁니다" 로 같은
   규칙입니다. 자세한 내용은 자유 입력이라 성함 · 번호 · 주소가 그대로
   들어오는 칸이어서 뺐습니다.
   ⚠️ 무엇이 남고 무엇이 안 남는지 **화면에 그대로 적습니다** (§4-1
   "브라우저 저장 정보의 유지 범위와 삭제 조건을 안내한다").
   ⚠️⚠️ 서버 임시저장(§4-2)은 **로그인이 서야** 됩니다 — `/api/session`
   이 `auth:false` 인 지금은 그 길이 없고, 있는 척하지 않습니다
   (절대 규칙 5). */
var DKEY = "am.draft.v1";
var DRAFT_FIELDS = [["q-side","상황"],["q-what","필요한 일"],["q-ind","업종"],
  ["q-reg","지역"],["q-gu","시 · 군 · 구"],["q-py","평수"],
  ["q-bud","예산"],["q-when","희망 일정"]];

window.quoteDraftSave = function(){
  var d = {};
  DRAFT_FIELDS.forEach(function(f){ var el = $(f[0]); if(el) d[f[0]] = el.value; });
  /* 고르신 서비스는 이미 `am.pick.v1` 에 있습니다 — 여기 또 담지
     않습니다 (두 곳에 있으면 어긋납니다). */
  amSet(DKEY, { f:d, at:Date.now() });
  /* §6-2 — 로그인하고 들어와 계시면 **계정에도** 남깁니다. 꺼져 있으면
     `amStateTouch()` 가 아무 일도 안 합니다 (js/state.js 머리말).
     ⚠️⚠️ 올라가는 것은 **이 여덟 칸까지**이고 0010 의 트리거가 그 밖의
     칸을 거절합니다 — 성함 · 연락처는 화면 버그로도 안 올라갑니다. */
  if(typeof amStateTouch === "function") amStateTouch("draft");
  quoteDraftPaint();
  /* ⚠️⚠️ **"계정에 저장했습니다" 라고 먼저 말하지 않습니다** (§15 ·
     절대 규칙 5). 서버 왕복은 뒤에 끝나고 실패할 수도 있어서, 지금
     확실한 것(이 브라우저)만 말합니다 — 계정에 올라간 것은
     `quoteDraftPaint()` 가 **올라간 뒤에** 적습니다. */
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
  /* ⚠️⚠️ **계정 쪽도 같이 지웁니다.** 한쪽만 지우면 다음에 열 때
     서버 것이 내려와 **지운 것이 되살아납니다.**
     ⚠️ `amStateClear()` 가 아니라 `amStateDrop("draft")` 입니다 —
     통째로 지우면 **고르신 서비스까지** 계정에서 날아갑니다. */
  if(typeof amStateDrop === "function") amStateDrop("draft");
  quoteDraftPaint(); toast("지웠습니다");
};

/* ⚠️ 마지막 저장 시각을 **절대 표기**로 냅니다 (§4-3). "3분 전" 같은
   상대 표기는 캐시된 화면에서 틀린 날부터 거짓말이 됩니다. */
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
  /* §6-2 — 계정에도 올라갔으면 그렇게 적습니다. ⚠️ `amStateOn()` 은
     **실제로 올린 적이 있을 때만** 참입니다 (절대 규칙 5). */
  var acct = (typeof amStateOn === "function" && amStateOn())
    ? " \u00b7 로그인한 계정에도 저장됨" : "";
  el.textContent = w ? ("마지막 저장 " + w + acct) : "아직 저장해 두신 것이 없습니다";
  var del = $("q-draft-del"); if(del) del.hidden = !w;
  var ld  = $("q-draft-load"); if(ld) ld.hidden = !w;
};

function QuoteDraftBox(){
  return '<div class="q-draft">'+
    /* 2026-12-03 — 열림 · 닫힘에 따라 **다른 말**을 합니다. 닫혔을 때 "신청하기를 누르셔야 저희에게
       옵니다" 를 내면 맨 위의 "지금은 접수하지 못합니다" 와 정면으로 어긋납니다 (운영에서 재현). */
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
    /* §4-1 — 유지 범위와 삭제 조건을 그대로 적습니다 */
    '<p class="note">저장되는 것은 <b>상황 · 필요한 일 · 업종 · 지역 · '+
      '시군구 · 평수 · 예산 · 일정</b>까지입니다. '+
      '<b>성함 · 연락처 · 자세한 내용 · 사진 주소는 저장하지 않습니다.</b> '+
      '이 브라우저에 남고, <b>로그인하신 경우에만</b> 같은 여덟 칸이 '+
      '계정에도 올라가 다른 기기에서 이어집니다. 위 단추로 지우시거나 '+
      '브라우저 기록을 지우시면 함께 사라집니다.</p>'+
  '</div>';
}

/* ── 지금 어느 단계인가 (§10) ─────────────────────────────────────
   ⚠️⚠️ **지어내지 않습니다** — `AM_PROVIDERS` 를 그 자리에서 셉니다
   (절대 규칙 1). 0곳이면 0곳이라고 말하고, 그게 지금 사실입니다.
   ⚠️ **"검증된 업체" 라고 쓰지 마세요** — 검증 기능이 없습니다
   (표시 · 광고의 공정화에 관한 법률 제3조 · 금지 문구 표).
   ⚠️ 회신 시점을 약속하지 않습니다 (약관 제8조). */
function QuoteStage(){
  /* 2026-12-01 — ⚠️⚠️ **접수가 열렸을 때만** 냅니다 (data-cta="on"). 닫혀 있을 때 "접수는 실제로 저희에게
     옵니다" 를 보여 드리면 위의 "지금은 접수하지 못합니다" 와 정면으로 어긋납니다. 열림 · 닫힘은
     서버의 접수 게이트(/api/session 의 intake)가 정하고 hdCtaPaint 가 이 표시를 켭니다. */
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

/* ═════════════════════════════════════════════════════════════════
   2026-11-27 대표 지시 — **간단한 견적 신청** (세 화면 시안의 첫째)

   순서  필요한 서비스 → 매장 지역 → 이름 · 휴대폰 → 사진(선택)
         → 추가 정보(선택 · 접힘) → 개인정보 동의 → 견적 신청하기

   ⚠️⚠️ **앞 화면에서 고르신 것을 다시 묻지 않습니다** — 서비스(?sv · 바구니) ·
   지역(?r) · 업종(?i) · 쪽(?side) 은 그대로 실려 옵니다. 쪽은 손님이 고르는
   칸이 아니라 들어오신 길이라 숨은 칸입니다.
   ⚠️⚠️ **칸 이름(q-*)을 바꾸지 않았습니다** — 접수 API · 임시저장 · 검사가 그
   이름을 봅니다. `q-what` 은 고르신 서비스 이름이 저절로 들어가는 숨은 칸이고,
   `q-q` 는 '추가 요청' 으로 접힌 칸 안에 있습니다 (선택).
   ⚠️ 서버(api/quote.js)도 같은 규칙입니다 — 서비스 · 지역 · 이름 · 연락처가
   필수이고 내용은 선택입니다 (비면 고르신 것으로 채웁니다). */
var Q_ANY = ["interior","equip","it","admin","marketing","demolish","restore","clean"];
function quoteChoices(c, ind){
  /* 일반 견적 — 들어오신 분야(?c=)가 있으면 그 분야의 세부 서비스, 없으면 대표 여덟 */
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
/* 고르신 것 · '잘 모르겠어요' 를 읽습니다 — ⚠️ 화면이 고른 것과 보내는 것이 한 곳에서 나옵니다 */
function qPicked(name){
  var v = [].slice.call(document.querySelectorAll('input[name="'+name+'"]:checked')).map(function(x){ return x.value; });
  return { ids: v.filter(function(x){ return x !== "unsure"; }), unsure: v.indexOf("unsure") >= 0 };
}
function QMore(id, inner){
  return '<details class="q-more" id="'+id+'"><summary><b>추가 정보</b> <i>(선택)</i>'+icon("chevd",16)+'</summary>'+
    '<div class="q-more-b">'+inner+'</div></details>';
}

function QuoteProjectOptions(){
  return [
    {key:"close", title:"가게 정리", description:"철거 · 원상복구 · 집기 처분", href:"/quote?mode=close&project=close"},
    {key:"interior", title:"인테리어", description:"매장 공사 범위 · 일정 · 견적", href:"/quote?side=start&sv=interior&project=interior"},
    {key:"startup", title:"창업 준비", description:"주방 설비 · 집기 · 매장 운영 장비", href:"/quote?side=start&sv=equip&project=startup"}
  ];
}

function QuoteProjectBand(){
  return '<section class="w launch-resources quote-projects" aria-labelledby="quote-project-title">'+
    '<h2 id="quote-project-title">업체 견적 요청하기</h2><p><a href="/quote?view=bids">입찰 센터 미리보기 →</a></p>'+
    '<div class="quote-project-grid">'+QuoteProjectOptions().map(function(project){
      return '<a href="'+esc(project.href)+'"><b>'+esc(project.title)+'</b><span>'+esc(project.description)+'</span>'+icon("arrow",18)+'</a>';
    }).join("")+'</div></section>';
}

function QuoteProjectIntro(key){
  var project=QuoteProjectOptions().find(function(option){ return option.key===key; });
  if(!project) return "";
  return '<div class="note-box quote-project-intro"><b>'+esc(project.title)+' 견적 요청</b>'+
    '<p>서비스 한 가지를 골라 신청해 주세요. 운영팀이 접수 내용을 확인합니다.'+
    ' 로그인해서 신청하면 등록된 견적을 <a href="/my">내 기록</a>에서 확인할 수 있어요.</p></div>';
}

function BidPreviewCategories(){
  return [
    {key:"property", title:"상가 찾기", detail:"중개업체 매물 제안", href:"/stores"},
    ...QuoteProjectOptions().map(function(project){
      return {...project, detail:project.description};
    }),
    {key:"equipment", title:"집기 판매", detail:"업체 매입가 · 직접 판매", href:"/sell?t=asset"}
  ];
}

function BidPreviewOffers(category){
  var offers={
    property:[["상가 제안 A","보증금 2,000만 원","월세 165만 원 · 27평","덕트와 가스 배관 확인 필요"],["상가 제안 B","보증금 2,500만 원","월세 150만 원 · 30평","기존 덕트 있음 · 입주일 협의"]],
    close:[["철거 제안 A","280만 원","폐기물 처리 포함","바닥 원상복구 별도 · 24일 가능"],["철거 제안 B","320만 원","폐기물 · 바닥 원상복구 포함","부가세 포함 · 26일 가능"]],
    interior:[["시공 제안 A","1,850만 원","바닥 · 조명 · 도장","전기 증설 별도 · 18일 소요"],["시공 제안 B","2,070만 원","바닥 · 조명 · 도장 · 전기 증설","부가세 포함 · 21일 소요"]],
    startup:[["장비 제안 A","470만 원","냉장고 · 작업대 · 싱크대","중고 혼합 · 배송 설치 포함"],["장비 제안 B","630만 원","냉장고 · 작업대 · 싱크대","전 품목 신품 · 설치 및 보증 포함"]],
    equipment:[["매입 제안 A","85만 원 받기","냉장고 · 작업대 일괄 매입","무료 수거 · 23일 가능"],["매입 제안 B","100만 원 받기","냉장고 · 작업대 일괄 매입","수거비 10만 원 별도 · 26일 가능"]]
  };
  return offers[category.key];
}

function PageBidPreview(){
  var categories=BidPreviewCategories();
  var category=categories.find(function(item){ return item.key===nowQS("kind"); }) || categories[2];
  var offers=BidPreviewOffers(category);
  var chosen=nowQS("choice");
  var selected=chosen==="1" ? offers[0] : chosen==="2" ? offers[1] : null;
  var slug="/quote?view=bids&amp;kind="+esc(category.key);
  return '<section class="bid-hero"><div class="w bid-hero-inner">'+
    '<div class="bid-hero-content"><span class="bid-kicker">인수인계 / 입찰 센터 미리보기</span>'+
    '<h1>내 가게에 맞는<br>제안을 받으세요.</h1>'+
    '<p>상가부터 철거까지. 필요한 일을 올리고 가격과 조건을 한곳에서 비교하세요.</p>'+
    '<a class="bid-gold" href="#bid-categories">견적 분야 고르기 '+icon("arrow",18)+'</a></div></div></section>'+
    '<div class="w bid-shell"><nav id="bid-categories" class="bid-tabs" aria-label="입찰 분야">'+
      categories.map(function(item){
        return '<a '+(item.key===category.key?'aria-current="page" ':'')+'href="/quote?view=bids&amp;kind='+esc(item.key)+'#bid-summary"><b>'+esc(item.title)+'</b><small>'+esc(item.detail)+'</small></a>';
      }).join("")+'</nav>'+
    '<section id="bid-summary" class="bid-panel"><div class="bid-panel-head"><div>'+
      '<p class="bid-kicker">견적 비교 체험 · 예시 데이터</p><h2>'+esc(category.title)+' 제안 2건</h2>'+
      '<p>안양 음식점 · 아래 금액과 조건은 화면 시연용입니다.</p></div>'+
      '<a class="btn btn-o" href="'+esc(category.href)+'">'+(category.key==="property"?"매장 매물 보기":category.key==="equipment"?"집기 등록 열기":"실제 견적 신청서 열기")+'</a></div>'+
      (category.key==="equipment"?'<div class="bid-market"><a href="/assets">중고 집기 장터 보기 →</a></div>':"")+
      (selected?'<div class="bid-confirm" role="status"><b>'+esc(selected[0])+' 선택</b><p>체험 화면에서만 선택됐어요.</p><a href="'+slug+'#bid-summary">다시 비교하기</a></div>':"")+
      '<div class="bid-offers">'+offers.map(function(offer,index){
        return '<article class="bid-offer"><h3>'+esc(offer[0])+'</h3><strong>'+esc(offer[1])+'</strong>'+
        '<p>'+esc(offer[2])+'</p><small>'+esc(offer[3])+'</small>'+
        '<a class="bid-offer-action" href="'+slug+'&amp;choice='+(index+1)+'#bid-summary">'+(selected===offer?"선택됨":"이 제안 선택하기")+'</a></article>';
      }).join("")+'</div></section></div>';
}

function PageQuote(){
  if(nowQS("view") === "bids") return PageBidPreview();
  if(nowQS("mode") === "close") return PageQuoteClose();
  var list = quoteServices();
  var cat  = nowQS("c");
  var ind  = nowQS("i"), reg = nowQS("r");
  var packageMemo = startupPackageMemo(ind);
  var side = nowQS("side") || "start";
  var bud  = nowQS("bud"), when = nowQS("when");
  var py   = (nowQS("py") || "").replace(/[^0-9]/g, "").slice(0, 5);
  var c    = cat ? amCat(cat) : null;
  var offNames = (typeof quoteOfferNames === "function") ? quoteOfferNames() : "";
  /* 2026-12-02 — 한 신청에 서비스 하나. 들어오신 서비스(서비스 상세 · 분야 · 담아 두신 것)를 고르개 앞에 두고,
     **첫 번째가 골라진 채로** 시작합니다. 그 분야(또는 대표 여덟)의 다른 서비스로 바꾸실 수 있습니다. */
  var pre  = list.length ? list[0].id : "";
  if(cat){   /* 서비스 상세에서 오셨으면 **그 서비스**가 골라진 채로 */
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
    /* 2026-12-03 — 닫힘이면 **접수 중단**과 **임시저장은 된다**는 것을 맨 위에서 함께 말합니다
       (저장 칸은 아래 '추가 정보' 안에 접혀 있어서, 여기서 말하지 않으면 모르고 지나갑니다). */
    /* 2026-12-03 — 짧게: 첫 입력칸이 첫 화면에서 멀어지지 않게 두 줄 + 단추 하나 */
    '<div class="notice-bad q-off" data-cta="off" data-cta-form="quote" id="q-off"><b>지금은 견적 접수가 중단되어 보내실 수 없습니다.</b>'+
      '<p>적으신 조건은 <b>이 브라우저에 임시저장</b>해 두셨다가 접수가 열리면 이어서 신청하실 수 있습니다 (성함 · 연락처는 저장하지 않으며, 저장은 접수가 아닙니다).</p>'+
      '<p class="btn-row"><button class="btn btn-o" type="button" onclick="quoteDraftJump()">임시저장 칸으로 가기</button></p></div>'+
    QuoteProjectIntro(["startup","interior"].includes(nowQS("project")) ? nowQS("project") : "")+
    QuoteOfferBand()+
    QuoteListingNote()+
    '<form id="q-f" onsubmit="return quoteSend(event)">'+
      '<input type="hidden" id="q-side" value="'+esc(side)+'">'+
      '<input type="hidden" id="q-what" value="'+esc(what)+'">'+

      QSvcOne("q", opts, pre, list.length, "", quotePickBack(side))+
      QAskStep("q", list[0] || null, "",
        '<label for="q-when">희망 일정 <i>(선택)</i></label>'+
        '<input id="q-when" value="'+esc(when||"")+'" placeholder="예: 다음 달 말">')+
      '<div class="qs" id="qs-where">'+QStepHd("2", "매장 위치", "")+
        '<div class="f-2">'+
          '<div class="f-r"><label for="q-reg">시 · 도 <b>*</b></label>'+
            RegionSelect("q-reg", reg, "", "지역을 골라 주세요", true)+'</div>'+
          '<div class="f-r"><label for="q-gu">시 · 군 · 구 <i>(선택)</i></label>'+
            '<input id="q-gu" autocomplete="address-level2" placeholder="예: 안양시"></div>'+
        '</div>'+
      '</div>'+

      '<div class="qs">'+QStepHd("3", "이름 · 휴대폰", "")+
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
          '<textarea id="q-q" rows="4" placeholder="지금 상황이나 꼭 전하실 것이 있으면 적어 주세요.">'+esc(packageMemo)+'</textarea></div>'+
        QuoteDraftBox()).replace('id="q-more"', packageMemo ? 'id="q-more" open' : 'id="q-more"')+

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

/* ── 받은 제안 비교 (§38) ───────────────────────────────────────
   ⚠️ 저장할 곳이 없어서 **이 브라우저에만** 남습니다. 서버로 보내지
   않습니다 — 화면에도 그렇게 적혀 있습니다.
   ⚠️ **"이게 제일 좋습니다" 라고 하지 마세요.** 우리는 그 공사를 보지
   않았고, 제일 싼 것이 제일 좋은 것도 아닙니다. 포함 범위가 다르면
   금액 비교 자체가 뜻이 없습니다. */
function CompareBand(){
  var qs = amGet(QKEY, []);
  return '<section class="sec"><div class="w">'+
    /* 2026-12-03 — 출처를 밝힙니다: 여기는 **직접 적어 둔 제안**(이 브라우저에만)이고,
       저희를 거쳐 업체가 낸 견적은 '내 신청' 에서 저절로 나란히 보입니다 (옮겨 적을 필요 없음). */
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
/* ⚠️ 적는 중에 화면을 다시 그리지 마세요 — 커서가 날아가고 적던 것이
   사라집니다. 저장만 합니다. */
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

/* ── 보내기 ─────────────────────────────────────────────────────
   ⚠️ **화면이 보내는 칸 = `api/quote.js` 가 읽는 칸.** 어긋나면
   조용히 사라집니다. `node tools/test-api.js` 로 같이 확인하세요. */
/* ── 진행 안내 받기 (2026-10-22 오픈 전 전수검사 P2 ⑱) ───────────
   > 감사 보고서 §5 ⑱ — "고객에게 **상태 변경 알림**. 광고성이 섞이기
   >  쉬워 제50조 사전 수신동의를 받는 자리부터 필요합니다."

   ⚠️⚠️ **필수가 아닙니다.** 접수 동의(제15조)와 **다른 칸**이고, 안
   고르셔도 접수는 그대로 됩니다 — 한 상자에 묶으면 "이것도 켜야
   접수되나" 가 되고, 그렇게 받은 동의는 받은 것이 아닙니다.
   ⚠️⚠️ **광고를 섞지 않습니다.** 배정 · 견적 도착까지이고, 권유를 한
   줄이라도 넣으면 그때부터 광고성 정보입니다 (정보통신망법 제50조).
   ⚠️ 끄는 길을 **메일 안에** 적습니다 — 로그인 없이 들어오는 접수라
   수신거부 토큰이 없고, 지금 규모에서는 회신이 가장 정직합니다.
   ⚠️⚠️ **"몇 시간 안에" 를 적지 마세요** — 업체 회신 시점은 우리가
   지킬 수 있는 약속이 아닙니다 (약관 제8조). */
function QNotifyBox(){
  /* ⚠️⚠️ W01 ⑥ (2026-11-18) — 그리지 않습니다. 이 양식에는 **이메일 칸이
     없어서** 체크해도 보낼 주소가 없고, 서버의 발송 설정
     (RESEND_API_KEY · CUSTOMER_EMAIL_FROM)도 확인되지 않았습니다.
     약속만 하고 안 보내는 칸이 됩니다 (절대 규칙 5). 수신 주소를 받는
     칸과 발송이 실제로 확인되는 날 아래 return 을 되살리세요. */
  if(!(window.WOW_BIZ && WOW_BIZ.mailNotifyReady === true)) return "";
  return '<label class="agree-l q-nt" for="q-nt">'+
    '<input type="checkbox" id="q-nt">'+
    '<span><b>진행 상황을 메일로 알려 주세요</b> (선택) — '+
      '업체가 정해졌을 때와 견적이 도착했을 때만 보냅니다. '+
      '광고는 보내지 않고, 받지 않으시려면 그 메일에 회신해 주시면 '+
      '바로 멈춥니다.</span>'+
  '</label>';
}

/* 일정 — 고르신 서비스가 자기 날짜 질문을 들고 있으면 **그 답**, 아니면 공통 일정 칸 (2026-12-02) */
function qWhen(pfx, sv, mode){
  if(qSvHasDate(sv, mode)){
    var L = askList(sv.cat, mode), d = reqFormValues(sv, mode);
    for(var i = 0; i < L.length; i++) if(L[i].t === "date" && d[L[i].k]) return d[L[i].k];
    /* 날짜 질문을 비워 두셨으면 앞 화면(창업 진단 ?when=)에서 실어 온 일정이라도 */
  }
  var e = document.getElementById(pfx + "-when");
  return e ? String(e.value || "").trim() : "";
}

window.quoteSend = function(ev){
  ev.preventDefault();
  if(!$("q-ag").checked){ toast("개인정보 수집 · 이용 동의가 필요합니다"); return false; }
  /* ⚠️ **화면에서도 막습니다.** `required` 는 폼 제출을 막아 주지만
     이 함수를 직접 부르면 그냥 지나갑니다 — 서버가 400 을 돌려줘도
     그때는 이미 보낸 것입니다.
     ⚠️ **지역**은 딱지에 `*` 가 붙어 있는데 전에 안 막고 있었습니다.
     빈 채로 들어오면 어느 지역 업체에 돌릴지를 못 정합니다 — 지역이
     매칭의 첫 번째 조건입니다. */
  /* 2026-11-27 — 필수는 넷입니다 (서비스 · 지역 · 이름 · 휴대폰). 서버도 같은 넷을 봅니다. */
  /* 2026-12-02 — **고르신 하나**만 보냅니다 (라디오 · 서버도 둘 이상이면 받지 않습니다) */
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
    /* ⚠️ `service` 는 옛 칸입니다 — 서버가 `cat` 을 먼저 봅니다 */
    service: "", serviceName: $("q-what").value.trim(),
    side:  $("q-side").value,
    cat:   list.length ? list[0].id : (nowQS("c") || ""),
    industry: ind,
    gu:    $("q-gu").value.trim(),
    q:      $("q-q").value.trim(),
    budget: $("q-bud").value.trim(),
    wantAt: qWhen("q", list[0], ""),
    /* ⚠️⚠️ **서비스 항목** (§6 QuoteRequestItem). 공통 칸은 한 번만
       적고, 서비스마다 다른 답은 여기 `detail` 로 따로 갑니다 —
       `detail`(공통)은 스물까지라 여기에 섞으면 뒤쪽이 조용히
       사라집니다. 관리자는 항목마다 다른 업체를 배정합니다. */
    items: quoteItems(list),
    /* §8 "재시도 요청의 중복 접수를 방지하기 위한 멱등성 처리"
       ⚠️⚠️ **한 번 적은 신청서에 하나**입니다 — 다시 보내기를 눌러도
       같은 값이라 서버가 같은 접수로 알아봅니다. 보내기가 성공하면
       비웁니다 (다음 신청은 새 값이라야 합니다).
       ⚠️ `Math.random()` 을 쓰지 않습니다 — 예측됩니다. */
    idem: quoteIdem(),
    /* ⚠️⚠️ 공통 여섯 + 신청 상품. `api/quote.js` 가 **스물까지** 읽습니다. */
    detail: amDropEmpty({
      /* ⚠️⚠️ **둘로 가르지 마세요.** 전에 "close 가 아니면 창업" 이라
         적혀 있어서, 운영 · 양도양수 접수가 슬랙 글에 **"창업 · 시작"**
         으로 나갔습니다 — 받아 보는 직원이 그것을 보고 창업 업체를
         찾습니다. 이름은 `AM_SIDES` 한 곳입니다. */
      "상황":  amSideName($("q-side").value),
      "업종":  ind ? amIndustryName(ind) : "",
      "시군구": $("q-gu").value.trim(),
      "평수":  $("q-py").value.trim(),
      "일정":  qWhen("q", list[0], ""),
      /* ⚠️⚠️ 고르신 서비스는 **이름으로 한 줄** 더 적습니다. 받아 보는
         사람이 슬랙 글만 보고 바로 알아야 해서입니다 — 기계가 읽는
         것은 위의 `items` 이고 둘은 같은 것을 가리킵니다. */
      "신청 서비스": list.map(amPickLabel).join(" · "),
      "신청 상품": quoteOfferNames(),
      "문의 매물": quoteListingRef(),
      "보고 오신 업체": quoteProviderRef()
    }),
    agree: true,
    /* ⑱ 진행 안내 (2026-10-22 P2) — ⚠️⚠️ **선택**입니다. 안 고르시면
       `false` 가 그대로 가고 서버가 꺼진 채로 저장합니다 (fail-closed).
       ⚠️ 칸이 없는 화면에서도 터지지 않게 `$()` 를 바로 안 믿습니다. */
    notify: !!(document.getElementById("q-nt") &&
               document.getElementById("q-nt").checked)
  };
  return amSend("q-fail", body, "quoteSend", quoteAfterSend);
};

/* 멱등 열쇠 — 만드는 규칙은 `amIdem()` **한 곳**입니다
   (`js/components/base.js`). ⚠️⚠️ **여기 또 적지 마세요** — 2026-10-26 에
   `/sell` 도 열쇠가 필요해지면서 같은 열다섯 줄이 두 벌이 될 자리였고,
   이 저장소는 같은 규칙을 두 곳에 적어 어긋난 사고를 여러 번 겪었습니다.
   ⚠️ `ns` 가 `"quote"` 인 까닭 — `/sell` 과 **다른 열쇠**라야 합니다.
   하나로 쓰면 견적을 보내고 매물을 내놓으러 가신 분이 같은 열쇠를 들고
   가서, 서버가 "같은 신청서를 다시 보냈다" 로 보고 **먼저 받은
   접수번호를 돌려주고 끝냅니다** (매물이 접수되지 않는데 화면은
   성공으로 보입니다). */
function quoteIdem(){ return amIdem("quote"); }
/* 접수가 끝나면 열쇠를 비웁니다 — 다음 신청은 **다른 신청**입니다 */
window.quoteIdemClear = function(){ amIdemClear("quote"); };

/* 접수가 **성공한 뒤에만** 치웁니다 (§4-3 "최종 제출 후 중복 임시
   신청 정리").
   ⚠️⚠️ 실패했을 때는 **하나도 안 치웁니다** — 적으신 것과 고르신 것을
   들고 다시 누르실 수 있어야 합니다 (§8 "실패 시 기존 입력값 보존").
   ⚠️ 화면을 다시 그리지 않습니다 — 성공 안내와 접수번호가 그 자리에
   떠 있어야 합니다. 대신 고르신 것이 비었음을 띠에만 알립니다. */
window.quoteAfterSend = function(){
  quoteIdemClear();
  amDel(DKEY);
  /* 2026-12-02 — 보낸 **그 서비스**만 바구니에서 뺍니다. 담아 두신 나머지는 다음 신청에서 이어 고르십니다. */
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
  /* 2026-12-03 — 서비스 가능 지역은 필수(*)입니다 — 화면에서도 막습니다 (required 는 직접 부르면 안 막습니다) */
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

/* 공통 보내기 — ⚠️ **실패했을 때가 더 중요합니다.** 길게 적으신 글을
   들고 막다른 길에 서게 하지 않습니다. 적으신 것을 화면에 그대로 두고,
   복사해 두실 수 있게 하고, 다시 시도를 줍니다.
   ⚠️ **화면을 다시 그리지 마세요** — 다시 그리면 적으신 글이 날아갑니다. */
/* ── 보내기 전에 로그인부터 (2026-11-28 · SW-F65J-ZKVY 에서 찾은 자리) ──────────
   ⚠️⚠️ 로그인했었는데 토큰이 풀린 채로 보내면 **조용히 비회원 접수**가 되어 내 기록에
   안 보였습니다. 이제 보내기 전에 한 번 보고, 풀렸으면 **보내지 않고** 고르시게 합니다 —
   다시 로그인하고 보내기(적은 것은 이 탭에 잠시 맡겨 두었다가 돌아오면 되살립니다)
   · 로그인 없이 그대로 보내기(나중에 접수번호 + 휴대폰으로 가져올 수 있습니다).
   ⚠️ 처음부터 로그인 안 하신 분께는 아무것도 묻지 않습니다 (예전과 같습니다). */
window.amSend = function(failId, body, again, done, anonOk){
  var btn = document.querySelector("#"+failId+" ~ button") ||
            document.querySelector("form button[type=submit]");
  if(btn){ btn.disabled = true; btn.textContent = "보내는 중…"; }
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
/* 다시 로그인하는 동안 **이 탭에만** 맡겨 둡니다 (sessionStorage · 15분 · 되살리면 바로 지웁니다).
   ⚠️ localStorage 에 두지 않습니다 — 가게 컴퓨터는 여러 사람이 씁니다.
   ⚠️ 파일은 맡길 수 없습니다 (브라우저가 막습니다) — 사진은 다시 고르시라고 안내합니다. */
var AM_RL_KEY = "am.relogin.v1";
function amReloginKeep(f){
  if(!f) return;
  var keep = [];
  [].slice.call(f.querySelectorAll("input, select, textarea")).forEach(function(e){
    if(e.type === "file" || e.type === "password" || e.type === "submit" || e.type === "button") return;
    var k = e.id ? "#" + e.id : (e.name ? "@" + e.name + "=" + e.value : "");
    if(!k) return;
    keep.push([k, (e.type === "checkbox" || e.type === "radio") ? (e.checked ? 1 : 0) : String(e.value)]);
  });
  var ph = 0;
  [].slice.call(f.querySelectorAll('input[type=file]')).forEach(function(e){ ph += (e.files && e.files.length) || 0; });
  try{ if(f.__ph && f.__ph.items) ph = Math.max(ph, f.__ph.items.length); }catch(e){}
  [].slice.call(f.querySelectorAll(".phup, [data-ph]")).forEach(function(w){ try{ if(w.__ph && w.__ph.items) ph = Math.max(ph, w.__ph.items.length); }catch(e){} });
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
    if(!e) return;
    if(e.type === "checkbox" || e.type === "radio"){ if(e.checked !== !!v){ e.checked = !!v; n++; } }
    else if(e.value !== v){ e.value = v; n++; }
    if(n){ var dt = e.closest && e.closest("details"); while(dt && v){ dt.open = true; dt = dt.parentElement.closest("details"); } }
    try{ e.dispatchEvent(new Event("change", { bubbles:true })); }catch(_){}
  });
  var f = d.f ? document.getElementById(d.f) : null;
  /* 사진은 되살릴 수 없습니다 — 고르셨던 수만큼 그 자리에서 다시 고르시라고 남깁니다 (토스트만으로는 놓칩니다) */
  if(f && Number.isSafeInteger(d.ph) && d.ph > 0){
    var pp = f.querySelector(".phup, [data-ph]") ;
    for(var wrap=pp && pp.closest("details"); wrap; wrap=wrap.parentElement.closest("details")) wrap.open=true;
    var nt = document.createElement("p");
    nt.className = "note-box q-rl-ph"; nt.setAttribute("role", "status");
    nt.innerHTML = "다시 로그인하기 전에 고르셨던 <b>사진 " + d.ph + "장</b>은 브라우저가 들고 올 수 없어 비어 있습니다. 아래에서 다시 골라 주세요.";
    if(pp && pp.parentNode) pp.parentNode.insertBefore(nt, pp); else f.insertBefore(nt, f.firstChild);
  }
  /* 작성하던 자리로 — 보내기 단추 근처 */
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

  /* ⚠️⚠️ **시간 제한이 없으면 영원히 "보내는 중…" 입니다.** 지하 상가나
     신호가 약한 곳에서 요청이 멈추면 `fetch` 는 돌아오지 않고, 단추는
     비활성인 채로 남고, 애써 만들어 둔 실패 처리(적은 글 보존 · 복사
     단추 · 다시 시도)가 **영영 안 나옵니다.** 길게 적어 주신 사장님이
     아무것도 못 하고 막다른 길에 섭니다.

     ⚠️ 20초입니다. 더 짧으면 Vercel 함수가 처음 깨어나는 동안(콜드
     스타트) 멀쩡한 요청을 끊고, 더 길면 손님이 먼저 포기하십니다.
     ⚠️ 끊어도 **서버에는 이미 닿았을 수 있습니다** — 그래서 실패 글이
     "접수되지 않았습니다" 가 아니라 "지금은 접수되지 않았습니다" 이고,
     다시 보내시면 운영자에게 두 번 올 뿐 잃는 것은 없습니다. */
  var ctl = (typeof AbortController === "function") ? new AbortController() : null;
  var late = setTimeout(function(){ if(ctl) ctl.abort(); }, 20000);
  /* ⚠️⚠️ 2026-11-26 — **로그인한 채로 보내면 토큰을 같이 보냅니다.** 서버(api/quote.js)는
     토큰을 Supabase 에 물어 나온 계정에 신청을 잇는데, 여기서 머리를 안 붙여서
     로그인한 손님의 신청이 **전부 비회원 접수**로 들어갔습니다 (/my 에 안 보임).
     서버 검사(test-api)만 그 길을 보고 있어서 몰랐습니다 — 시험 Preview 의 실제 접수
     SW-4JXB-W1TY 에서 찾았습니다. 토큰이 없으면 amAuthHeaders() 는 빈 객체입니다. */
  var hd = { "content-type":"application/json" };
  try{ if(typeof window.amAuthHeaders === "function") Object.assign(hd, window.amAuthHeaders()); }catch(e){}
  var opt = { method:"POST", headers:hd, body: JSON.stringify(body) };
  if(ctl) opt.signal = ctl.signal;

  fetch("/api/quote", opt)
    .then(function(r){ clearTimeout(late);
      return r.json().then(function(j){ return { ok:r.ok, j:j }; }); })
    .then(function(x){
      if(!x.ok){
        /* ⚠️ 서버가 **사람 말로** 적어 준 것은 그대로 보여 줍니다
           ("성함과 연락처를 적어 주세요"). 아래 catch 가 기술 문구와
           가르려고 표시를 답니다 (2026-10-25 §4). */
        const err = new Error((x.j && x.j.error) || "보내지 못했습니다");
        err.fromServer = true;
        /* 2026-11-28 — 서버가 토큰을 거절했으면(저장 안 함) 재로그인을 묻습니다 */
        if(x.j && x.j.relogin === true) err.relogin = true;
        throw err;
      }
      var box = $(failId);
      /* §6 "모든 신청에 고유 신청번호를 발급한다"
         ⚠️⚠️ **번호가 없으면 줄째 뺍니다** (절대 규칙 2 · 5). 서버는
         실제로 저장됐을 때만 번호를 돌려줍니다 — 없는 번호를 보여
         주면 손님이 그 번호로 물어봤을 때 아무것도 없습니다.
         ⚠️ `esc()` 를 거칩니다 (절대 규칙 4). */
      var no = (x.j && x.j.no) ? String(x.j.no) : "";
      var dup = !!(x.j && x.j.dup);
      var frm = box && box.closest("form");
      /* 2026-11-28 대표 지시 — 견적 · 폐업 견적은 **완료 화면**을 따로 그립니다
         (제목 → 접수번호 · 복사 → 현재 상태 → 사진 결과 → 다음 단계 → 주요 단추).
         ⚠️ 매물 내놓기 · 입점은 예전 안내 그대로입니다 (견적 상태 · 문구를 섞지 않습니다). */
      var isQuote = !!(body && body.kind === "quote" && body.form !== "sell");
      if(isQuote && box){
        box.innerHTML = QuoteDone({ no:no, dup:dup, state:(x.j && x.j.state) || "", linked:!!(x.j && x.j.linked),
                                    service:dup ? "" : (body.serviceName || ""), left:qLeftAfter(body) });
        var phBox = box.querySelector("[data-qd-ph]");
        var phOn = (typeof amPhotoSubmit === "function") ? amPhotoSubmit(frm, phBox, no, (body && body.tel) || "") : false;
        /* 사진 없이 내셨으면 사진 자리째 뺍니다 (빈 칸 · 오류를 안 띄웁니다) */
        if(!phOn && phBox) phBox.remove();
      }else{
      /* 2026-12-03 대표 결정 — 매물 내놓기(매장 · 집기) 완료 제목은 '등록 신청 완료 · 검수 대기'.
         ⚠️ '등록 완료' · '공개' 로 적지 않습니다 — 검수 전에는 목록에 안 나갑니다 (절대 규칙 5). */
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
      /* 2026-11-27 대표 지시 — 접수가 끝나면 **작성 폼과 동의 칸을 접고** 접수번호 · 사진 저장 결과를
         맨 위에 둡니다. ⚠️ 지우지 않습니다 — 폼은 숨기기만 하고 '새로 작성하기' 로 다시 엽니다.
         ⚠️ 결과 상자(id 그대로)를 폼 앞으로 옮기므로 사진 '다시 올리기' 도 같이 옮겨 갑니다. */
      if(f && box && f.parentNode){
        box.classList.add("q-done");
        f.parentNode.insertBefore(box, f);
        f.hidden = true;
        /* 견적 완료 화면은 제 단추('새로 작성하기')를 들고 있습니다 — 매물 쪽만 여기서 붙입니다 */
        if(!isQuote){
          var again2 = document.createElement("p");
          again2.className = "q-done-again";
          again2.innerHTML = '<button type="button" class="btn btn-o">새로 작성하기</button>';
          again2.firstChild.onclick = function(){ f.hidden = false; again2.remove(); f.scrollIntoView({ block:"start" }); };
          box.appendChild(again2);
        }
        /* 위의 안내 · 머리말을 지나 완료 영역이 바로 보이게 — 그리고 제목에 초점 (화면 읽기 · 키보드) */
        try{ box.scrollIntoView({ block:"start" }); }catch(e){}
        var hh = box.querySelector("[data-qd-h]"); if(hh){ try{ hh.focus({ preventScroll:true }); }catch(e){ hh.focus(); } }
      }
      /* §4-3 "최종 제출 후 중복 임시 신청 정리" — 보낸 뒤에 치웁니다.
         ⚠️ **보내기 전에 치우면 안 됩니다** — 실패했을 때 적으신 것과
         고르신 것이 같이 날아갑니다. */
      if(typeof done === "function"){ try{ done(); }catch(e){} }
      if(btn){ btn.disabled = false; btn.textContent = "다시 보내기"; }
    })
    .catch(function(e){
      clearTimeout(late);
      /* 끊긴 것인지 서버가 거절한 것인지를 갈라서 말합니다 — 손님이
         무엇을 하셔야 하는지가 다릅니다.
         ⚠️⚠️ **기술 문구를 손님 화면에 찍지 않습니다** (2026-10-25 §4 ·
         절대 규칙 3). `fetch` 가 던지는 것은 "Failed to fetch" · "Load
         failed" 처럼 영어이고, 그걸 그대로 내면 사장님은 무엇을 하셔야
         하는지 알 수 없습니다 — 서버가 **사람 말로** 적어 준 것만
         그대로 내고, 나머지는 쉬운 한 줄로 바꿉니다. */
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

  /* ── 대체 연락 수단 (2026-10-25 §4) ────────────────────────────
     ⚠️⚠️ **전에는 "복사" 단추만 있고 보낼 곳이 없었습니다.** 길게
     적어 주신 사장님이 복사만 하고 막다른 길에 서는 자리였습니다.
     ⚠️⚠️ **등록된 연락처가 있을 때만 냅니다** — 없는 번호를 지어내면
     그게 더 나쁩니다 (절대 규칙 1 · 2 · §4 "등록되지 않은 연락처를
     임의로 생성하지 않는다"). 지금 `js/data/site.js` 의 `phone` ·
     `email` 이 비어 있어서 **이 줄이 아예 안 나옵니다** — 대표님이
     채우시는 날 코드를 한 줄도 안 고치고 나옵니다.
     ⚠️ `tel:` 에는 **숫자만** 넣습니다 (하이픈이 들어가면 기기에 따라
     안 걸립니다 · `/admin` 과 같은 규칙). */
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

/* ⚠️ `navigator.clipboard` 는 https 가 아니거나 오래된 브라우저에
   없습니다. 옛 방법으로 떨어지게 해 둡니다. */
/* ── 견적 완료 화면 (2026-11-28) ──────────────────────────────────
   ⚠️⚠️ 상태는 **서버가 돌려준 실제 값**만 씁니다 (amCustView · deal.js). 못 읽었으면 그 줄째 뺍니다.
   ⚠️⚠️ '업체가 확인 중' · 회신 시간 · 업체 수를 말하지 않습니다 (아직 배정 전입니다).
   ⚠️ 주요 단추는 하나 — 로그인해서 계정에 이어진 접수면 '내 신청 보기', 아니면 '접수번호 복사'.
   작동하지 않는 조회 단추는 내지 않습니다. */
function QuoteDone(o){
  var cv = (o.state && typeof amCustView === "function") ? amCustView(o.state, 0) : null;
  var a = (typeof amAuthNow === "function") ? amAuthNow() : {};
  var mine = !!(o.linked && a && a.signedIn);
  var copyBtn = function(cls){ return '<button type="button" class="btn '+cls+'" data-copy="'+esc(o.no)+'" onclick="amCopy(this)">'+icon("files",16)+' 접수번호 복사</button>'; };
  return '<section class="qd" aria-labelledby="qd-h">'+
    '<h2 class="qd-h" id="qd-h" tabindex="-1" data-qd-h>'+icon("check",22)+
      (o.dup ? '이미 접수된 신청입니다' : '견적 신청이 접수됐습니다')+'</h2>'+
    (o.no ? '<div class="qd-no"><span>접수번호</span><b>'+esc(o.no)+'</b>'+(mine ? copyBtn("btn-o btn-sm") : '')+'</div>' : '')+
    (o.service ? '<div class="qd-st"><span>신청 서비스</span><b>'+esc(o.service)+'</b></div>' : '')+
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
/* 새로 작성하기 — ⚠️ 이전 접수번호 · 사진 결과를 새 신청에 쓰지 않게 **화면을 새로 그립니다**
   (폼을 다시 펴면 옮겨 간 사진 칸 · 결과가 남습니다). 고르신 서비스 바구니는 접수 때 이미 비웠습니다. */
/* 보낸 뒤 바구니에 남는 수 — 보낸 서비스 하나를 뺀 것 (2026-12-02) */
function qLeftAfter(body){
  var sent = body && body.items && body.items[0] ? body.items[0].id : "";
  var L = (typeof amPickGet === "function") ? amPickGet() : [];
  return L.filter(function(x){ return x !== sent; }).length;
}
window.quoteNew = function(){
  var close = nowQS("mode") === "close";
  var left = (typeof amPickGet === "function") ? amPickGet() : [];
  /* 남은 서비스가 있으면 그것을 들고 갑니다 (첫 번째가 골라진 채로 · 쪽은 그대로) */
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

/* ════════════════════════════════════════════════════════════════════
   /intake — 접수 안내 (2026-11-18 · 헤더 공통 CTA)

   견적 접수가 닫혀 있을 때 헤더의 "접수 안내" 가 오는 곳입니다.
   ⚠️⚠️ 잠긴 신청 양식까지 내려가야 중단 사실을 알게 되는 흐름을 피하려고
   **맨 위에서 상태부터** 말하고, 그 아래에 지금 쓸 수 있는 기능을 냅니다.
   ⚠️ 상태는 헤더와 **같은 함수**(amQuoteOpen)로 고릅니다 — 둘이 다른 말을
   하면 안 됩니다. 기본은 닫힘이고, 열림이 확인될 때만 바꿉니다.
   ⚠️ 재개일을 적지 않습니다 (정해지지 않았습니다 · 절대 규칙 5).
   ⚠️ 견적 접수 기준입니다 — 매물 등록 · 입점과 섞지 않습니다.
   ════════════════════════════════════════════════════════════════════ */
var INTAKE_USE = [
  ["/providers", "grid",   "서비스 둘러보기",  "분야별로 어떤 업체가 무엇을 하는지 봅니다"],
  ["/tools",     "calc",   "계산도구",         "창업비 · 손익분기 · 권리금 · 폐업비용을 미리 계산합니다"],
  ["/content",   "book",   "이용 가이드",      "창업 · 운영 · 양도양수 · 폐업에서 자주 막히는 것을 정리했습니다"],
  ["/startup",   "check",  "창업 준비 순서",   "업종을 고르면 무엇부터 할지 순서대로 봅니다"],
  ["/stores",    "store",  "매장 매물 보기",   "올라온 매물이 있으면 조건으로 걸러 봅니다"],
  ["/faq",       "info",   "자주 묻는 질문",   "비용 · 연락처 전달 · 진행 방법에 대한 답"]
];
/* 2026-12-03 — /intake?f=<양식> : 매물 등록(sell) · 업체 입점(join) · 매장 정리 상담(close) 은
   **그 양식의 접수 상태**를 보여 줍니다 (전에는 어느 단추로 오든 견적 기준이라, 매물 등록 안내를 누른
   분이 "견적 접수를 받지 않습니다" 를 봤습니다). 열려 있으면 그 양식으로 바로 갑니다. */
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
    /* 2026-12-07 — 폐업·철거 상담(close)은 일반 견적과 **따로** 엽니다. 이 화면이 견적 기준
       닫힘만 말하고 있어서, close 가 열려 있는데도 손님이 폐업·철거 신청서를 못 찾았습니다.
       열려 있으면 **맨 위에** 그 길을 냅니다 (intakePaint 가 amIntakeOpen("close") 로 켭니다).
       ⚠️ 기본은 숨김 — 못 읽으면 없는 길을 내지 않습니다. */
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
  /* 공통 접수 안내(견적 기준)에서만 — 폐업·철거 상담이 열려 있으면 그 길을 맨 위에 냅니다 */
  if(F.f === "quote") window.amIntakeOpen("close").then(function(open){
    els('[data-intake-close]').forEach(function(e){
      if(open) e.removeAttribute("hidden"); else e.setAttribute("hidden","");
    });
  });
};

/* ════════════════════════════════════════════════════════════════════
   매장 정리 상담 — /quote?mode=close (2026-11-18 STOREWAY 1차)

   집기 처분 · 철거 · 원상복구를 **한 번에** 견적 요청하는 짧은 양식입니다.
   ⚠️⚠️ 매장 양도 검토를 거치지 않아도 됩니다 — 일정이 급한 분이 양도
   화면을 돌아 나올 까닭이 없습니다 (양도도 같이 고르실 수는 있습니다).
   ⚠️⚠️ 일반 견적(quote)과 **따로 엽니다** — 서버 게이트의 close 만 봅니다.
   ⚠️ 받는 지역은 api/_scope.js (화면은 js/data/closescope.js — 빌드가 맞춰
   봅니다). 그 밖의 지역은 **접수하지 않고 그 사실을 그대로** 말합니다.
   ⚠️ 처음 묻는 것은 여섯뿐입니다 — 지역 · 업종 · 정리 희망일 · 필요한
   서비스 · 연락처 · 필수 동의. 상황 설명과 사진은 선택입니다 (사진은
   접수 뒤에 붙습니다 · 접수번호가 있어야 자리를 줍니다).
   ════════════════════════════════════════════════════════════════════ */
var CLOSE_OPTS = ["asset/kitchen-eq","asset/fridge","asset/furniture",
                  "demolish/full","demolish/partial","demolish/sign",
                  "restore/shop-restore","waste/biz-waste","transfer/store-transfer"];

function closeSrc(){
  /* 유입 경로 — ⚠️ 경로 글자만 (연락처 · 원문 없음 · 서버가 한 번 더 거릅니다) */
  var from = String(nowQS("from") || "").replace(/[^a-z0-9\-]/gi, "").slice(0, 40);
  var path = "";
  try{
    var r = document.referrer ? new URL(document.referrer) : null;
    if(r && r.origin === location.origin) path = r.pathname.replace(/[^A-Za-z0-9/_\-]/g, "").slice(0, 80);
  }catch(e){}
  return ["close", from, path].filter(Boolean).join("|");
}

/* 2026-11-26 — 분야만 열고 서비스는 안 고르고 오셨을 때(?sv=demolish 처럼 분류 하나) 무엇을 골라야
   하는지 그 자리에서 말합니다. ⚠️ 대신 골라 드리지 않습니다 — 전체철거인지 부분철거인지는 사장님이 고르십니다. */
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
  var planMemo = nowQS("from") === "closure-plan" ? closePlanSummary(closePlanData()).map(function(row){
    return row.join(" · ");
  }).join("\n") : "";
  var SC = window.AM_CLOSE_SCOPE || { gu:[], cats:[] };
  var pre = {};
  String(nowQS("sv") || "").split(",").forEach(function(x){ x = x.trim(); if(x) pre[x] = 1; });
  /* 2026-11-27 대표 지시 — 버튼 넷(전체 철거 · 부분 철거 · 원상복구 · 집기 처분) + '잘 모르겠어요'.
     ⚠️ 앞 화면에서 다른 정리 서비스(냉장고 · 간판 · 폐기물 · 매장 양도 …)를 고르고 오셨으면
     그것도 같이 버튼으로 냅니다 — 고르신 것이 조용히 빠지면 안 됩니다. */
  var MAIN = ["demolish/full","demolish/partial","restore/shop-restore","asset"];
  var ids = MAIN.slice();
  Object.keys(pre).forEach(function(k){ if(ids.indexOf(k) < 0 && CLOSE_OPTS.indexOf(k) >= 0) ids.push(k); });
  var opts = ids.map(function(id){ return amPickOne(id); }).filter(Boolean);
  /* 2026-12-01 — 분야로만 오셨는데(?sv=restore) 그 분야의 버튼이 **하나뿐**이면 그것을 바로 고릅니다.
     둘 이상이면(철거 → 전체 · 부분) 아래 cqHint 가 고르시게 안내합니다 — 찍어서 고르지 않습니다. */
  Object.keys(pre).forEach(function(k){
    if(k.indexOf("/") >= 0) return;
    var under = opts.filter(function(sv){ return sv.id.split("/")[0] === k; });
    /* ⚠️ 분류와 서비스 id 가 같은 것(asset — 집기 처분)은 그대로 둡니다. 전에는 넣자마자 지워서
       ?sv=asset 으로 오면 아무것도 안 골라진 채 열렸습니다 (2026-12-02 찾음) */
    if(under.length === 1 && under[0].id !== k){ pre[under[0].id] = 1; delete pre[k]; }
  });
  if(opts[3] && opts[3].id === "asset") opts[3] = Object.assign({}, opts[3], { easy:"집기 처분" });
  var ind = nowQS("i");
  var today = new Date(); var iso = today.toISOString().slice(0, 10);
  /* 2026-12-02 — '집기 팔기' 품목 카드에서 오셨으면(?eq=) 고르신 품목을 집기 처분의 '품목 · 수량' 칸에 미리 적습니다.
     ⚠️ 서비스는 집기 처분 하나이고 품목은 그 상세입니다. 고치실 수 있게 적어만 둡니다 (수량은 사장님이 덧붙이십니다).
     ⚠️ 모르는 품목 key 는 버립니다 (주소는 누구나 고쳐 보낼 수 있습니다). */
  Q_ASK_MEMO = {};
  var eqN = String(nowQS("eq") || "").split(",").map(function(k){ return typeof aspName === "function" ? aspName(k.trim()) : ""; }).filter(Boolean);
  if(eqN.length){
    var aL = askList("asset", "close"), ai = -1;
    aL.forEach(function(f, i){ if(ai < 0 && f.k === "품목 · 수량") ai = i; });
    if(ai >= 0) Q_ASK_MEMO["asset:" + ai] = eqN.join(", ");
  }
  /* 2026-12-02 — 한 신청에 서비스 하나. 들어오신 것 가운데 **첫 번째**가 골라진 채로 시작합니다. */
  var preIds = Object.keys(pre).filter(function(k){ return opts.some(function(sv){ return sv.id === k; }); });
  var pre1 = preIds[0] || "";
  return '<header class="demolition-banner"><div><h1>폐업 · 철거 견적 신청</h1>'+
    '<p>철거부터 집기 처분까지, 필요한 작업을 골라 주세요.</p></div></header>'+
  '<section class="sec sec-white sec-form demolition-layout"><div class="w form-wrap cq qf">'+
    '<div class="notice-bad" data-cta="off" data-cta-form="close" role="status"><b>지금은 매장 정리 상담을 받지 않습니다.</b>'+
      '<p>적으셔도 보내지지 않습니다. 그동안 <a href="/closure">폐업·철거 순서</a>와 '+
      '<a href="/tools/closecost">폐업 예상비용 계산</a>을 먼저 보실 수 있습니다.</p></div>'+
    '<p class="note-box cq-area">'+icon("mappin",16)+'<span>지금은 <b>'+esc(SC.gu.join(" · "))+'</b>의 매장을 연결해 드립니다.</span></p>'+
    QuoteProjectIntro(nowQS("project") === "close" ? "close" : "")+
    '<form id="cq-f" onsubmit="return closeSend(event)" novalidate>'+
      QSvcOne("cq", opts, pre1, preIds.length, pre1 ? "" : cqHint(pre, opts))+
      '<div class="qs" id="qs-where">'+QStepHd("2", "매장 위치", "")+
        '<div class="f-r"><label for="cq-gu">시 · 군 <b>*</b></label>'+
          '<select class="sel" id="cq-gu" onchange="closeAreaPaint()"><option value="">골라 주세요</option>'+
            SC.gu.map(function(g){ return '<option value="'+esc(g)+'"'+(nowQS("gu") === g ? " selected" : "")+'>경기 '+esc(g)+'</option>'; }).join("")+
            '<option value="out">그 밖의 지역</option></select></div>'+
        '<div class="f-r"><label for="cq-address">도로명 · 지번 주소 <i>(선택)</i></label>'+
          '<input id="cq-address" maxlength="160" autocomplete="off" placeholder="예: 매장 도로명과 건물 번호">'+
          '<button type="button" class="btn btn-o" aria-controls="cq-postcode" aria-expanded="false" onclick="closeAddressSearch(this)">주소 검색</button>'+
          '<div id="cq-postcode" hidden style="width:100%;min-width:0"></div>'+
          '<p class="note" id="cq-address-status" role="status"></p></div>'+
        '<div class="f-r"><label for="cq-address-detail">상세주소 <i>(선택)</i></label>'+
          '<input id="cq-address-detail" maxlength="100" autocomplete="off" placeholder="예: 2층 203호"></div>'+
        '<div class="notice-bad cq-out" id="cq-out" hidden role="status"><b>'+esc(window.AM_CLOSE_OUT_SAY || "")+'</b>'+
          '<p><a href="/closure">폐업·철거 순서</a>와 <a href="/tools/closecost">예상비용 계산</a>은 지역과 상관없이 쓰실 수 있습니다.</p></div>'+
      '</div>'+
      '<div class="qs">'+QStepHd("3", "이름 · 휴대폰", "")+
        '<div class="f-2">'+
          '<div class="f-r"><label for="cq-name">이름 <b>*</b></label><input id="cq-name" autocomplete="name"></div>'+
          '<div class="f-r"><label for="cq-tel">휴대폰 <b>*</b></label><input id="cq-tel" type="tel" autocomplete="tel" inputmode="tel" placeholder="010-0000-0000"></div>'+
        '</div>'+
      '</div>'+
      '<details class="simple-start-fold"><summary>사진 · 추가 요청 (선택)'+icon("chevd",18)+'</summary>'+
      QAskStep("cq", pre1 ? amPickOne(pre1) : null, "close",
        '<label for="cq-when">정리 희망일 <i>(선택)</i></label><input id="cq-when" type="date" min="'+iso+'">')+
      PhotoPick("cq", { say:"철거 · 원상복구할 자리나 처분할 집기 사진이 있으면 견적이 정확해집니다. 없어도 신청할 수 있습니다." })+
      QMore("cq-more",
        '<div class="f-r"><label for="cq-ind">업종</label>'+IndustrySelect("cq-ind", ind, "", "골라 주세요")+'</div>'+
        '<div class="f-r"><label for="cq-q">추가 요청</label>'+
          '<textarea id="cq-q" rows="4" placeholder="예: 30평 음식점, 다음 달 말 계약 만료. 주방 기기는 팔고 싶습니다.">'+esc(planMemo)+'</textarea></div>')+
      '</details>'+
      AgreeBox("cq-ag","이름 · 휴대폰 · 지역 · 필요한 서비스 · 현장 주소(선택) · 기타 추가 정보(선택)",
               "매장 정리 상담 접수와 업체 연결 안내","접수일로부터 1년")+
      '<div id="cq-fail"></div>'+
      '<button class="btn btn-b btn-lg btn-full" id="cq-go" type="submit" disabled data-gate="close">'+
        "동의하고 신청하기"+icon("arrow",18)+'</button>'+
      '<p class="note note-mid">회신 시점과 업체 연결을 약속드리지는 않습니다. 결제는 이 화면에서 하지 않습니다.</p>'+
    '</form>'+
  '</div></section>';
}

window.closeAddressSearch = function(button){
  var address = $("cq-address");
  var status = $("cq-address-status");
  var detail = $("cq-address-detail");
  var region = $("cq-gu");

  var panel = $("cq-postcode");

  function closeSearch(){
    panel.hidden = true;
    panel.replaceChildren();
    button.setAttribute("aria-expanded", "false");
    button.textContent = "주소 검색";
  }

  if(!panel.hidden){
    closeSearch();
    return;
  }

  function unavailable(){
    closeSearch();
    status.textContent = "주소 검색을 열지 못했습니다. 주소를 직접 입력해 주세요.";
  }

  function openSearch(){
    if(!address.isConnected) return;
    if(!window.kakao || !window.kakao.Postcode){ unavailable(); return; }
    try{
      panel.hidden = false;
      button.setAttribute("aria-expanded", "true");
      button.textContent = "주소 검색 닫기";
      new window.kakao.Postcode({ width:"100%", height:400, oncomplete:function(result){
        if(!address.isConnected) return;
        closeSearch();
        address.value = String(result.address || "").slice(0, address.maxLength);
        var city = String(result.sigungu || "").split(" ")[0];
        var inScope = result.sido === "경기" && window.AM_CLOSE_SCOPE.gu.indexOf(city) >= 0;
        region.value = inScope ? city : "out";
        closeAreaPaint();
        if(inScope) detail.focus();
        else region.focus();
      } }).embed(panel, {autoClose:false});
    }catch(err){ unavailable(); }
  }

  status.textContent = "";
  if(window.kakao && window.kakao.Postcode){ openSearch(); return; }
  button.disabled = true;
  var script = document.createElement("script");
  script.src = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";
  script.onload = function(){ button.disabled = false; openSearch(); };
  script.onerror = function(){ button.disabled = false; script.remove(); unavailable(); };
  document.head.appendChild(script);
};

/* 고르신 서비스 '수정' — 목록을 엽니다 */
window.cqSvcOpen = function(b){ window.qSvcOpen(b, "cq"); };
/* 지역 밖이면 그 자리에서 말하고 단추를 잠급니다 — ⚠️ 서버도 422 로 막습니다 */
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
  /* 2026-11-27 — 필수는 넷입니다 (서비스 또는 '잘 모르겠어요' · 시군 · 이름 · 휴대폰). 서버도 같은 넷을 봅니다. */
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
    /* 2026-12-01 — 고르신 작업마다 적어 주신 답을 **그 항목에** 담습니다 (전에는 늘 빈 칸이었습니다) */
    items:quoteItems(list, "close"),
    idem:amIdem("close"),
    detail:amDropEmpty({ "상황":"폐업·철거", "업종":ind ? amIndustryName(ind) : "",
                         "시군구":gu, "현장 주소":$("cq-address").value.trim().slice(0, 160),
                         "상세주소":$("cq-address-detail").value.trim().slice(0, 100), "정리 희망일":qWhen("cq", list[0], "close"),
                         "신청 서비스":names.join(" · ") }),
    src:closeSrc(),
    agree:true
  };
  return amSend("cq-fail", body, "closeSend", function(){ amIdemClear("close"); qSentDrop(ids[0] || ""); });
};

/* 2026-11-26 모바일 시안 §11 — 고르신 **서비스 · 지역 · 업종**을 맨 위에서 한눈에 · 칸마다 '수정' 으로 그 자리로.
   ⚠️ 저장하지 않습니다 — 아래 칸의 값을 그대로 읽어 보여 줄 뿐이고, 바꾸면 같이 바뀝니다. */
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


/* 2026-12-03 — 매물 상세에서 오신 문의: **어느 매물인지** (번호 · 제목).
   ⚠️ 주소에서 읽은 값이라 손님이 고칠 수 있습니다 — 운영자가 접수에서 번호로 다시 찾습니다.
   ⚠️ 번호 꼴(정적 매물 id · 공개 매물 L+12)만 받고, 제목은 80자까지 · esc() 를 거칩니다. */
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

/* 2026-12-03 — 닫힘 안내의 '임시저장 칸으로 가기' : 접힌 '추가 정보' 를 펼치고 그 자리로 */
window.quoteDraftJump = function(){
  var box = document.querySelector("#q-f .q-draft"); if(!box) return;
  var d = box.closest("details"); if(d) d.open = true;
  box.scrollIntoView({ block:"center" });
  var b = box.querySelector("button"); if(b) try{ b.focus({ preventScroll:true }); }catch(e){}
};
