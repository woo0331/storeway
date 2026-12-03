/* ════════════════════════════════════════════════════════════════════
   로그인 (Supabase Auth · 매직링크)

   ⚠️⚠️ **로그인이 설정되기 전에는 화면에 아무것도 내지 않습니다.**
   `/api/session` 이 `auth:false` 면 단추도 · 안내도 · "준비 중" 도
   안 그립니다 (§30-7 "클릭해도 작동하지 않는 버튼" · 절대 규칙 2).
   CLAUDE.md 가 헤더에서 "로그인" 을 뺀 까닭 그대로입니다.

   ⚠️⚠️ **비밀번호를 받지 않습니다.** 매직링크(한 번 쓰는 주소)만
   씁니다 — 비밀번호를 받으면 그 순간 저장 · 재설정 · 유출 대비가
   전부 따라옵니다. 손님이 40~60대 사장님이라 "메일로 온 링크를
   누르면 끝" 이 제일 적게 막힙니다.

   ⚠️⚠️ **공개 키만 씁니다.** `/api/session` 이 내려주는 `conf` 에는
   주소와 `SUPABASE_ANON_KEY` 둘뿐입니다. 그 키는 새도 괜찮게 설계된
   것이고 무엇을 볼 수 있는지는 전부 RLS 가 정합니다 —
   **`SUPABASE_SERVICE_KEY` 는 화면에 내려오지 않습니다.**

   ⚠️ **토큰은 이 브라우저에만** 남습니다 (`am.auth.v1`). 성함 ·
   연락처는 안 담습니다 — 가게 컴퓨터는 여러 사람이 씁니다.
   나가기를 누르면 바로 지웁니다.

   ⚠️⚠️ **`nowPath()` 를 건드리지 않습니다.** 이 저장소는 주소가 진짜
   경로이고 `location.hash` 를 안 읽습니다. 매직링크가 돌아올 때만
   해시에 토큰이 실려 오는데, **딱 한 번 읽고 바로 지웁니다**
   (`history.replaceState`). 그 뒤로는 라우터가 보던 주소 그대로입니다.
   ════════════════════════════════════════════════════════════════════ */

var AM_AUTH_KEY = "am.auth.v1";

/* 설정 · 상태 — `/api/session` 에 **한 번만** 묻고 들고 있습니다
   ⚠️⚠️ `flying` 은 **돌고 있는 물음**입니다. `asked` 만으로는 모자랍니다 —
   그 깃발은 답이 온 뒤(`.then`)에 켜지는데, 부르는 쪽이 셋(헤더
   `chrome.js` · 메모장 `state.js` · `/my`)이라 **같은 틱에 셋이 다
   그물을 빠져나갑니다.** 재 보니 화면마다 2번(`/my` 는 3번) 나가고
   있었습니다 — 지금은 돌고 있는 것을 그대로 돌려줍니다. */
var AM_AUTH = { asked:false, on:false, signedIn:false, role:"", name:"",
                provider:null, conf:null, quoteOpen:false, kakao:false };
var AM_AUTH_FLY = null;

/* ── 저장 ────────────────────────────────────────────────────────
   ⚠️ 사파리 비공개 모드 등에서 localStorage 가 **던집니다.** 감싸지
   않으면 화면이 통째로 안 그려집니다.
   ⚠️⚠️ **`amGet`/`amSet` 을 쓰지 않고 제 것을 들고 있습니다.** 그 셋은
   `js/components/ui.js` 에 있는데 **`admin.html` 은 ui.js 를 안
   읽습니다** — 거기서는 `typeof amSet === "function"` 이 거짓이 되어
   토큰이 **에러 없이 조용히 저장 안 되는** 꼴이 됩니다. 이 저장소가
   "있는 줄 알았는데 안 불리는 칸" 으로 여러 번 겪은 자리라, 여기는
   의존을 끊습니다. */
function amAuthSave(t){
  try{ localStorage.setItem(AM_AUTH_KEY, JSON.stringify(t)); }catch(e){}
  /* 새 토큰을 받았으면 '로그인이 풀렸다' 표시를 걷습니다 */
  amAuthLostClear();
}
/* ── 로그인이 풀렸다 (2026-11-28 · SW-F65J-ZKVY 에서 찾은 자리) ─────────
   ⚠️⚠️ 토큰 갱신이 실패하면 저장된 토큰을 지우는데, **화면은 그 사실을 모른 채**
   '내 계정' 을 그대로 보여 주고 신청은 **계정 없이** 들어갔습니다.
   갱신 실패만 표시합니다 — 스스로 나가기(amAuthOut)는 표시하지 않습니다.
   ⚠️ 이 탭 안에만 둡니다(sessionStorage) — 다음 방문까지 끌고 가지 않습니다. */
var AM_AUTH_LOST_KEY = "am.auth.lost";
function amAuthLostMark(){
  AM_AUTH.lost = true; AM_AUTH.signedIn = false;
  try{ sessionStorage.setItem(AM_AUTH_LOST_KEY, "1"); }catch(e){}
}
function amAuthLostClear(){
  if(typeof AM_AUTH === "object") AM_AUTH.lost = false;
  try{ sessionStorage.removeItem(AM_AUTH_LOST_KEY); }catch(e){}
}
function amAuthLostNow(){
  if(AM_AUTH.lost) return true;
  try{ return sessionStorage.getItem(AM_AUTH_LOST_KEY) === "1"; }catch(e){ return false; }
}
function amAuthLoad(){
  var t = null;
  try{ var v = localStorage.getItem(AM_AUTH_KEY); t = v ? JSON.parse(v) : null; }
  catch(e){ return null; }
  if(!t || !t.access_token) return null;
  return t;
}
function amAuthClear(){
  try{ localStorage.removeItem(AM_AUTH_KEY); }catch(e){}
}

/* ── 매직링크가 돌아왔을 때 ───────────────────────────────────────
   ⚠️⚠️ **해시를 한 번만 읽고 바로 지웁니다.** 안 지우면 주소창에
   토큰이 남아 어깨너머로 보이고, 공유하면 그대로 넘어갑니다. */
/* 2026-11-18 카카오 — 동의 화면에서 **취소**하거나 실패하면 Supabase 가
   ?error=access_denied … 또는 #error=… 로 돌려보냅니다. 받아서 사람 말로 알리고
   주소창을 치웁니다 (오류 글이 주소에 남아 공유되지 않게). */
var AM_AUTH_ERR = "";
var AM_AUTH_WHY = "";
function amAuthKkResume(){
  var sp; try{ sp = new URLSearchParams(window.location.search); }catch(e){ return; }
  if(sp.get("kk") !== "1") return;
  sp.delete("kk");
  var p = window.location.pathname + (sp.toString() ? "?" + sp.toString() : "");
  try{ window.history.replaceState({}, "", p); }catch(e){}
  if(AM_AUTH.kakao && !AM_AUTH.signedIn) window.amAuthKakao(p);
}
/* 2026-12-01 시험 전용 단계 표시 — 아이폰에서 어디서 끊겼는지를 시험 Supabase 접근 로그로 남깁니다.
   ⚠️⚠️ *.vercel.app(시험 배포)에서만 보냅니다 — 운영(storeway.co.kr)에서는 요청 0.
   ⚠️⚠️ 단계 이름과 이 탭의 임의 번호만 — 토큰 · 쿠키 · 이름 · 연락처 · 파일 이름을 싣지 않습니다. */
window.amTraceId = function(){
  var id = "";
  try{ id = sessionStorage.getItem("am.tr") || ""; }catch(e){}
  if(!/^[A-Za-z0-9]{6}$/.test(id)){
    id = Math.random().toString(36).replace(/[^a-z0-9]/g, "").slice(2, 8);
    while(id.length < 6) id += "0";
    try{ sessionStorage.setItem("am.tr", id); }catch(e){}
  }
  return id;
};
/* 2026-12-02 — 화면이 열릴 때 **어디서 왔는지**를 한 번 남깁니다 (시험 전용 · 위와 같은 규칙).
   12-02 03:52 UTC 시도에서 '시작' 다음에 콜백 기록 없이 **새 탭**으로 돌아온 것이 보여, 카카오에서 왔는지 ·
   vercel.com(보호 단계)에서 왔는지 · 직접 연 것인지를 가르려는 것입니다. 주소 · 질의문자 값은 싣지 않고
   종류만 (kakao · vercel · self · none · other) · 화면 종류(my · quote · home · etc) · 오류 꼬리표가 있는지만. */
window.amTraceLand = function(){
  try{
    if(window.__amLand) return; window.__amLand = 1;
    var ref = "", h = "";
    try{ ref = document.referrer ? new URL(document.referrer).hostname : ""; }catch(e){}
    h = window.location.hostname;
    var from = !ref ? "none" : /kakao\.com$/.test(ref) ? "kakao" : /vercel\.com$/.test(ref) ? "vercel" : ref === h ? "self" : "other";
    var pth = window.location.pathname;
    var pg = /^\/my/.test(pth) ? "my" : /^\/quote/.test(pth) ? "quote" : pth === "/" ? "home" : "etc";
    var q = String(window.location.search || "");
    var mark = /kk_why=|error=/.test(q) ? "_err" : /[?&]kk=1/.test(q) ? "_kk" : "";
    var nav = ""; try{ var n = performance.getEntriesByType("navigation")[0]; nav = n && n.type ? "_" + n.type.replace(/[^a-z]/g,"").slice(0,8) : ""; }catch(e){}
    window.amTrace("land_" + from + "_" + pg + mark + nav + (window.history.length <= 1 ? "_newtab" : ""));
  }catch(e){}
};
window.amTrace = function(step){
  try{
    if(!/\.vercel\.app$/.test(window.location.hostname)) return;
    fetch("/api/auth", { method:"POST", keepalive:true, headers:{ "content-type":"application/json" },
      body: JSON.stringify({ op:"trace", s:String(step || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 36), id:window.amTraceId() }) })
      .catch(function(){});
  }catch(e){}
};
function amAuthTakeError(){
  var src = "";
  try{ src = String(window.location.hash || "").replace(/^#/, "") + "&" +
             String(window.location.search || "").replace(/^\?/, ""); }catch(e){ return; }
  if(src.indexOf("error=") < 0 && src.indexOf("error_description=") < 0) return;
  var q = {};
  src.split("&").forEach(function(kv){
    var i = kv.indexOf("=");
    if(i > 0) try{ q[decodeURIComponent(kv.slice(0,i))] = decodeURIComponent(kv.slice(i+1).replace(/\+/g, " ")); }catch(e){}
  });
  if(!q.error && !q.error_description) return;
  AM_AUTH_ERR = (q.error === "access_denied") ? "cancel" : "fail";
  /* 어디서 끊겼는지 — 서버가 붙인 꼬리표(영문 · 숫자만)를 그대로 보여 드립니다 */
  AM_AUTH_WHY = /^[a-z0-9]{2,16}$/.test(q.kk_why || "") ? q.kk_why : "";
  window.amTrace("ret_err_" + (AM_AUTH_WHY || AM_AUTH_ERR));
  try{
    var keep = String(window.location.search || "").replace(/^\?/, "").split("&").filter(function(kv){
      return kv && !/^(error|error_code|error_description|kk_why)=/.test(kv); }).join("&");
    window.history.replaceState({}, "", window.location.pathname + (keep ? "?" + keep : ""));
  }catch(e){}
}
window.amAuthErrClear = function(){ AM_AUTH_ERR = ""; AM_AUTH_WHY = ""; };
window.amAuthErrSay = function(){
  amAuthTakeError();   /* 화면이 먼저 물을 수 있어 여기서도 주소를 읽습니다 (읽은 뒤에는 주소가 비어 아무 일 안 함) */
  /* ⚠️ 읽어도 안 비웁니다 — 헤더(알림)와 /my(로그인 칸 아래)가 둘 다 말해야 합니다. 다시 누를 때 amAuthErrClear */
  var e = AM_AUTH_ERR, w = AM_AUTH_WHY;
  return e === "cancel" ? "카카오 로그인을 취소하셨습니다."
       : e === "fail"   ? "로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요." + (w ? " (확인 코드: " + w + ")" : "") : "";
};
/* 로그인 뒤 돌아갈 자리 — ?next= 가 **우리 사이트 안 경로**일 때만 씁니다 */
window.amAuthNext = function(){
  var n = "";
  try{ n = new URLSearchParams(window.location.search).get("next") || ""; }catch(e){}
  if(n.charAt(0) !== "/" || n.charAt(1) === "/" || n.indexOf("\\") >= 0) return "";
  return n.split("#")[0].slice(0, 200);
};
/* 카카오로 시작하기 — 서버가 만든 Supabase 주소로 갑니다 (키는 서버에만).
   ⚠️ 처음이면 그 자리에서 가입되고, 같은 카카오 계정이면 같은 회원으로 돌아옵니다
   (Supabase 가 카카오 계정 id 로 묶습니다 — 저희가 따로 잇지 않습니다). */
window.amAuthKakao = function(path){
  /* 2026-11-28 — 질의문자까지 들고 돌아옵니다 (/my?claim=SW-… · /my?no=SW-… 가 로그인 뒤에도 그 자리) */
  var p = path || window.amAuthNext() || (window.location.pathname + window.location.search);
  window.amTrace("k_click");
  return fetch("/api/auth", { method:"POST", headers:{ "content-type":"application/json" },
    body: JSON.stringify({ op:"oauth", provider:"kakao", path:p, tid:window.amTraceId() }) })
    .then(function(r){ return r.json().catch(function(){ return {}; }).then(function(d){ return { ok:r.ok, d:d }; }); })
    .then(function(x){
      if(x.ok && x.d && x.d.url){ window.location.assign(x.d.url);
        return { ok:true, say: x.d.move ? "로그인할 수 있는 주소로 옮겨 갑니다…" : "카카오로 이동합니다…" }; }
      return { ok:false, say:(x.d && x.d.error) || "지금은 카카오로 로그인할 수 없습니다." };
    })
    .catch(function(){ return { ok:false, say:"연결이 끊겼습니다. 잠시 뒤 다시 눌러 주세요." }; });
};

function amAuthTakeHash(){
  amAuthTakeError();
  var h = "";
  try{ h = String(window.location.hash || ""); }catch(e){ return false; }
  if(h.indexOf("access_token=") < 0) return false;
  var q = {}, i;
  h.replace(/^#/, "").split("&").forEach(function(kv){
    i = kv.indexOf("=");
    if(i > 0) q[decodeURIComponent(kv.slice(0,i))] = decodeURIComponent(kv.slice(i+1));
  });
  if(!q.access_token) return false;
  amAuthSave({
    access_token:  q.access_token,
    refresh_token: q.refresh_token || "",
    /* 서버가 준 유효기간을 시각으로 바꿔 둡니다 — 숫자로 들고 있으면
       새로고침할 때마다 다시 세야 합니다 */
    at: Date.now() + (parseInt(q.expires_in, 10) || 3600) * 1000
  });
  try{
    window.history.replaceState({}, "",
      window.location.pathname + window.location.search);
  }catch(e){}
  return true;
}

/* ── 지금 토큰 (만료되었으면 조용히 새로 받습니다) ──────────────── */
function amAuthToken(){
  var t = amAuthLoad();
  if(!t) return "";
  /* 60초 여유 — 딱 맞춰 두면 네트워크가 느릴 때 만료된 채로 나갑니다 */
  if(t.at && Date.now() > t.at - 60000) return "";
  /* WARN 꼴이 아니면 **없는 것으로** 봅니다. 토큰은 JWT 라
     `A-Za-z0-9._-` 뿐인데, 저장된 값이 망가져 한글 · 공백 같은 것이
     섞이면 `Authorization` 머리를 만드는 자리에서 **fetch 가
     던집니다** — HTTP 머리는 ASCII 만 담습니다. 그러면 `/my` 의
     `.my-db` 와 `/admin` 의 `#rq` 가 **구간째 안 그려지고** 에러도
     화면에 안 납니다 (실제로 눌러 보고 알았습니다 — `#rq` 가 통째로
     빈 칸이었습니다). 없는 것으로 보면 로그인 칸이 다시 서서 손님이
     빠져나올 수 있습니다.
     ⚠️ `realm` 에 한글을 넣으면 응답이 터지는 것과 같은 자리입니다
     (`middleware.js`). */
  var tk = String(t.access_token);
  if(!/^[A-Za-z0-9._-]+$/.test(tk)) return "";
  return tk;
}

/* ── 내 계정 uuid (화면에 보여 주기만) ─────────────────────────────
   ⚠️⚠️ **권한을 가르는 데 쓰지 마세요.** 누구인지와 무슨 역할인지는
   언제나 **서버가 토큰을 Supabase 에 물어서** 알아냅니다
   (`api/_auth.js` — 요청이 보낸 값을 안 믿습니다). 이 함수는 첫
   관리자 SQL 한 줄에 **사장님 자신의 id** 를 그대로 적어 드리기
   위한 것이고, 그러지 않으면 Supabase → Authentication → Users 에서
   찾아 손으로 옮겨 적어야 합니다 (옮겨 적다 틀리면 그 SQL 은 아무
   줄도 안 고치고 조용히 "0 rows" 입니다).

   ⚠️ 새로 보이는 것이 없습니다 — 이 브라우저가 **이미 들고 있는 제
   토큰** 안의 값이고, 남의 id 는 어디에도 없습니다.
   ⚠️ 꼴이 uuid 가 아니면 **빈 문자열**을 돌려줍니다 — 화면은 그때
   예전처럼 "<내 user id>" 를 적습니다 (틀린 값을 적어 드리는 것이
   제일 나쁩니다). */
window.amAuthUid = function(){
  try{
    var tk = amAuthToken();
    if(!tk) return "";
    var part = String(tk).split(".")[1];
    if(!part) return "";
    /* base64url → base64 (= 를 채워야 atob 가 받습니다) */
    var b = part.replace(/-/g, "+").replace(/_/g, "/");
    while(b.length % 4) b += "=";
    var o = JSON.parse(decodeURIComponent(escape(atob(b))));
    var id = o && o.sub ? String(o.sub) : "";
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(id) ? id : "";
  }catch(e){ return ""; }
};

/* 보낼 때 붙이는 머리 — 토큰이 없으면 **빈 객체**입니다.
   ⚠️ 빈 문자열로 `Authorization: Bearer ` 를 보내면 서버가 쓰레기를
   파싱하게 됩니다 (`bearer()` 가 거르긴 합니다). */
window.amAuthHeaders = function(){
  var tk = amAuthToken();
  return tk ? { authorization: "Bearer " + tk } : {};
};

/* ── 만료된 토큰 새로 받기 ──────────────────────────────────────── */
function amAuthRefresh(){
  var t = amAuthLoad(), c = AM_AUTH.conf;
  if(!t || !t.refresh_token || !c) return Promise.resolve(false);
  /* W03 — 같은 출처의 /api/auth 를 지납니다 (CSP connect-src 'self' · api/auth.js) */
  return fetch("/api/auth", {
    method:"POST",
    headers:{ "content-type":"application/json" },
    body: JSON.stringify({ op:"refresh", refresh_token: t.refresh_token })
  }).then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){
      if(!d || !d.access_token){ amAuthClear(); amAuthLostMark(); return false; }
      amAuthSave({ access_token:d.access_token,
                   refresh_token:d.refresh_token || t.refresh_token,
                   at: Date.now() + (d.expires_in || 3600) * 1000 });
      return true;
    })
    .catch(function(){ return false; });
}

/* ── 지금 누구인가 ───────────────────────────────────────────────
   `/api/session` 한 번. ⚠️ 역할은 **서버가 토큰으로 DB 에서** 읽은
   값입니다 — 화면이 고르는 것이 아닙니다 (`api/_auth.js` 머리말). */
/* 카카오 콜백이 남긴 "받아 갈 것이 있다" 표시(sw_kt)가 있을 때만 한 번 묻습니다.
   ⚠️ 표시가 없으면 요청 0 — 평소 화면에서 왕복을 늘리지 않습니다. */
function amAuthTakeCookie(){
  var has = false;
  try{ has = /(?:^|;\s*)sw_kt=1(?:;|$)/.test(document.cookie || ""); }catch(e){}
  if(!has) return Promise.resolve(false);
  try{ document.cookie = "sw_kt=; Path=/; Max-Age=0; Secure; SameSite=Lax"; }catch(e){}
  return fetch("/api/auth", { method:"POST", headers:{ "content-type":"application/json" },
    body: JSON.stringify({ op:"take" }) })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(d){
      window.amTrace(d && d.access_token ? "take_ok" : "take_fail");
      if(!d || !d.access_token) return false;
      amAuthSave({ access_token:d.access_token, refresh_token:d.refresh_token || "",
        at: Date.now() + (parseInt(d.expires_in, 10) || 3600) * 1000 });
      return true;
    })
    .catch(function(){ return false; });
}
window.amAuthAsk = function(force){
  if(AM_AUTH.asked && !force) return Promise.resolve(AM_AUTH);
  /* ⚠️ 이미 묻고 있으면 **그 물음을 그대로** 돌려줍니다 (요청 하나) */
  if(AM_AUTH_FLY && !force) return AM_AUTH_FLY;
  window.amTraceLand();
  amAuthTakeHash();
  function ask(){
    return fetch("/api/session", { headers: Object.assign(
      { accept:"application/json" }, window.amAuthHeaders()) })
      .then(function(r){ return r.ok ? r.json() : null; });
  }
  /* 2026-11-25 카카오(OIDC) — 콜백이 세션을 한 번만 읽히는 쿠키에 담아 두었으면 먼저 받아 갑니다.
     ⚠️ 토큰은 응답 본문으로만 오고 주소창에는 안 나옵니다 (api/_kakao.js). */
  AM_AUTH_FLY = amAuthTakeCookie().then(ask).then(function(d){
    /* 토큰이 만료되어 떨어졌으면 한 번만 새로 받아 다시 묻습니다 */
    if(d && d.auth && !d.signedIn && amAuthLoad()){
      AM_AUTH.conf = d.conf || null;
      return amAuthRefresh().then(function(ok){ return ok ? ask() : d; });
    }
    return d;
  }).then(function(d){
    AM_AUTH.asked = true;
    /* 2026-11-18 — 서버 접수 게이트(api/_gate.js)의 견적 상태. 못 읽으면 닫힘입니다. */
    AM_AUTH.quoteOpen = !!(d && d.intake && d.intake.quote === true);
    /* 2026-11-18 STOREWAY 1차 — 양식마다 따로 (quote · close · sell · join).
       ⚠️ true 인 것만 true 입니다 — 못 읽거나 모르는 양식은 닫힘입니다. */
    AM_AUTH.intake = {};
    ["quote","close","sell","join"].forEach(function(k){
      AM_AUTH.intake[k] = !!(d && d.intake && d.intake[k] === true); });
    /* W03 — 비회원 본인 조회가 열려 있는가 (못 읽으면 닫힘) */
    AM_AUTH.lookup = !!(d && d.lookup === true);
    /* 2026-12-03 — 공개 매물 주소가 설정된 배포인가 (못 읽거나 칸이 없는 옛 배포면 false = '주소 없음') */
    AM_AUTH.listing = !!(d && d.listing === true);
    if(!d){ AM_AUTH.on = false; return AM_AUTH; }
    AM_AUTH.on       = !!d.auth;
    AM_AUTH.kakao    = !!(d.auth && d.kakao === true);
    AM_AUTH.signedIn = !!d.signedIn;
    window.amTrace("sess_" + (d.signedIn ? "in" : "out") + "_" + (amAuthLoad() ? "tok" : "notok"));
    AM_AUTH.role     = d.role || "";
    AM_AUTH.name     = d.name || "";
    AM_AUTH.provider = d.provider || null;
    AM_AUTH.conf     = d.conf || AM_AUTH.conf;
    /* 2026-11-28 — 시험 배포별 주소에서 옮겨 온 길(?kk=1): 그 자리에서 카카오로 바로 이어 갑니다 */
    amAuthKkResume();
    return AM_AUTH;
  }).catch(function(e){
    /* ⚠️ 운영자에게만 남깁니다 — 손님은 아무 잘못도 안 했습니다
       (절대 규칙 3). */
    try{ console.warn("[auth] /api/session — " + e); }catch(_){}
    AM_AUTH.asked = true; AM_AUTH.on = false; AM_AUTH.quoteOpen = false; AM_AUTH.intake = {};
    return AM_AUTH;
  });
  /* ⚠️ 답이 오면 놓습니다 — `force` 로 다시 물을 수 있어야 합니다
     (토큰을 새로 받은 뒤 역할을 다시 읽는 길). */
  return AM_AUTH_FLY.then(function(a){ AM_AUTH_FLY = null; return a; },
                          function(e){ AM_AUTH_FLY = null; throw e; });
};

window.amAuthNow = function(){ return AM_AUTH; };

/* ── 보내기 직전에 로그인이 살아 있는가 (2026-11-28) ──────────────────
   돌려주는 것 — "ok"(토큰이 살아 있거나 새로 받음) · "anon"(처음부터 로그인 안 함)
                · "lost"(이 탭에서 로그인했었는데 지금은 풀림).
   ⚠️⚠️ 서버를 믿게 하는 값이 아닙니다 — 누구인지는 언제나 서버가 토큰으로 정합니다.
   여기는 **조용히 비회원 접수가 되는 것**을 손님에게 먼저 알리려는 것까지입니다.
   ⚠️ 로그인이 꺼져 있으면(AM_AUTH.on=false) 아무것도 묻지 않고 "anon" 입니다. */
/* 서버가 토큰을 거절했을 때 (api/quote.js 의 401 relogin) — 지우고 '풀림' 으로 둡니다.
   ⚠️ 지우지 않으면 '로그인 없이 보내기' 가 같은 죽은 토큰을 또 달고 가서 401 이 되풀이됩니다. */
window.amAuthDrop = function(){
  amAuthClear(); amAuthLostMark();
  if(typeof window.amEntryPaint === "function") try{ window.amEntryPaint(AM_AUTH); }catch(e){}
};
window.amAuthEnsure = function(){
  if(!AM_AUTH.on) return Promise.resolve("anon");
  if(amAuthToken()) return Promise.resolve("ok");
  var had = AM_AUTH.signedIn || amAuthLostNow();
  if(amAuthLoad()){
    return amAuthRefresh().then(function(ok){
      if(ok){ AM_AUTH.signedIn = true; return "ok"; }
      amAuthLostMark();
      if(typeof window.amEntryPaint === "function") try{ window.amEntryPaint(AM_AUTH); }catch(e){}
      return "lost";
    });
  }
  if(had){
    amAuthLostMark();
    if(typeof window.amEntryPaint === "function") try{ window.amEntryPaint(AM_AUTH); }catch(e){}
    return Promise.resolve("lost");
  }
  return Promise.resolve("anon");
};

/* ── 매직링크 보내기 ─────────────────────────────────────────────
   ⚠️⚠️ **"보냈습니다" 는 실제로 보낸 뒤에만** 말합니다 (절대 규칙 5).
   ⚠️ 메일이 있는지 없는지를 **갈라서 말하지 않습니다** — 갈라 주면
   어느 메일이 가입돼 있는지 확인해 가며 긁을 수 있습니다
   (`claim_request` 가 틀린 까닭을 안 가르는 것과 같은 규칙). */
window.amAuthSend = function(email){
  var c = AM_AUTH.conf;
  if(!c) return Promise.resolve({ ok:false, say:"지금은 로그인할 수 없습니다" });
  var to = String(email || "").trim();
  if(!/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(to))
    return Promise.resolve({ ok:false, say:"메일 주소를 확인해 주세요" });
  /* W03 — 같은 출처의 /api/auth 를 지납니다 (CSP connect-src 'self').
     돌아올 자리는 **경로만** 보내고 서버가 들어온 출처에 붙입니다 (바깥 주소로 못 보냅니다).
     ⚠️ Supabase 쪽 Redirect URLs 에 이 주소가 들어 있어야 합니다. */
  return fetch("/api/auth", {
    method:"POST",
    headers:{ "content-type":"application/json" },
    body: JSON.stringify({ op:"otp", email: to, path: window.amAuthNext() || window.location.pathname })
  }).then(function(r){
    if(r.ok) return { ok:true, say:"메일로 로그인 링크를 보냈습니다. 받은 편지함을 확인해 주세요." };
    /* 너무 자주 누르면 Supabase 가 429 를 돌려줍니다 — 그건 알려
       드려야 손님이 계속 누르지 않습니다 */
    if(r.status === 429)
      return { ok:false, say:"조금 뒤에 다시 눌러 주세요." };
    return { ok:false, say:"지금 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요." };
  }).catch(function(){
    return { ok:false, say:"연결이 끊겼습니다. 잠시 뒤 다시 눌러 주세요." };
  });
};

/* ── 나가기 ──────────────────────────────────────────────────────
   ⚠️ 서버에 알리는 것이 실패해도 **이 브라우저에서는 지웁니다** —
   지우지 않으면 "나갔다" 고 해 놓고 토큰이 남습니다 (절대 규칙 5). */
window.amAuthOut = function(){
  var c = AM_AUTH.conf, tk = amAuthToken();
  var done = function(){
    amAuthClear();
    AM_AUTH.signedIn = false; AM_AUTH.role = ""; AM_AUTH.name = "";
    AM_AUTH.provider = null;
  };
  if(!c || !tk){ done(); return Promise.resolve(); }
  return fetch("/api/auth", {
    method:"POST",
    headers:{ "content-type":"application/json", authorization:"Bearer " + tk },
    body: JSON.stringify({ op:"logout" })
  }).catch(function(){}).then(done);
};
