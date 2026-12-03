

var AM_AUTH_KEY = "am.auth.v1";

var AM_AUTH = { asked:false, on:false, signedIn:false, role:"", name:"",
                provider:null, conf:null, quoteOpen:false, kakao:false };
var AM_AUTH_FLY = null;

function amAuthSave(t){
  try{ localStorage.setItem(AM_AUTH_KEY, JSON.stringify(t)); }catch(e){}

  amAuthLostClear();
}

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
  amAuthTakeError();

  var e = AM_AUTH_ERR, w = AM_AUTH_WHY;
  return e === "cancel" ? "카카오 로그인을 취소하셨습니다."
       : e === "fail"   ? "로그인하지 못했습니다. 잠시 뒤 다시 시도해 주세요." + (w ? " (확인 코드: " + w + ")" : "") : "";
};

window.amAuthNext = function(){
  var n = "";
  try{ n = new URLSearchParams(window.location.search).get("next") || ""; }catch(e){}
  if(n.charAt(0) !== "/" || n.charAt(1) === "/" || n.indexOf("\\") >= 0) return "";
  return n.split("#")[0].slice(0, 200);
};

window.amAuthKakao = function(path){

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

    at: Date.now() + (parseInt(q.expires_in, 10) || 3600) * 1000
  });
  try{
    window.history.replaceState({}, "",
      window.location.pathname + window.location.search);
  }catch(e){}
  return true;
}

function amAuthToken(){
  var t = amAuthLoad();
  if(!t) return "";

  if(t.at && Date.now() > t.at - 60000) return "";

  var tk = String(t.access_token);
  if(!/^[A-Za-z0-9._-]+$/.test(tk)) return "";
  return tk;
}

window.amAuthUid = function(){
  try{
    var tk = amAuthToken();
    if(!tk) return "";
    var part = String(tk).split(".")[1];
    if(!part) return "";

    var b = part.replace(/-/g, "+").replace(/_/g, "/");
    while(b.length % 4) b += "=";
    var o = JSON.parse(decodeURIComponent(escape(atob(b))));
    var id = o && o.sub ? String(o.sub) : "";
    return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(id) ? id : "";
  }catch(e){ return ""; }
};

window.amAuthHeaders = function(){
  var tk = amAuthToken();
  return tk ? { authorization: "Bearer " + tk } : {};
};

function amAuthRefresh(){
  var t = amAuthLoad(), c = AM_AUTH.conf;
  if(!t || !t.refresh_token || !c) return Promise.resolve(false);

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

  if(AM_AUTH_FLY && !force) return AM_AUTH_FLY;
  window.amTraceLand();
  amAuthTakeHash();
  function ask(){
    return fetch("/api/session", { headers: Object.assign(
      { accept:"application/json" }, window.amAuthHeaders()) })
      .then(function(r){ return r.ok ? r.json() : null; });
  }

  AM_AUTH_FLY = amAuthTakeCookie().then(ask).then(function(d){

    if(d && d.auth && !d.signedIn && amAuthLoad()){
      AM_AUTH.conf = d.conf || null;
      return amAuthRefresh().then(function(ok){ return ok ? ask() : d; });
    }
    return d;
  }).then(function(d){
    AM_AUTH.asked = true;

    AM_AUTH.quoteOpen = !!(d && d.intake && d.intake.quote === true);

    AM_AUTH.intake = {};
    ["quote","close","sell","join"].forEach(function(k){
      AM_AUTH.intake[k] = !!(d && d.intake && d.intake[k] === true); });

    AM_AUTH.lookup = !!(d && d.lookup === true);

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

    amAuthKkResume();
    return AM_AUTH;
  }).catch(function(e){

    try{ console.warn("[auth] /api/session — " + e); }catch(_){}
    AM_AUTH.asked = true; AM_AUTH.on = false; AM_AUTH.quoteOpen = false; AM_AUTH.intake = {};
    return AM_AUTH;
  });

  return AM_AUTH_FLY.then(function(a){ AM_AUTH_FLY = null; return a; },
                          function(e){ AM_AUTH_FLY = null; throw e; });
};

window.amAuthNow = function(){ return AM_AUTH; };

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

window.amAuthSend = function(email){
  var c = AM_AUTH.conf;
  if(!c) return Promise.resolve({ ok:false, say:"지금은 로그인할 수 없습니다" });
  var to = String(email || "").trim();
  if(!/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(to))
    return Promise.resolve({ ok:false, say:"메일 주소를 확인해 주세요" });

  return fetch("/api/auth", {
    method:"POST",
    headers:{ "content-type":"application/json" },
    body: JSON.stringify({ op:"otp", email: to, path: window.amAuthNext() || window.location.pathname })
  }).then(function(r){
    if(r.ok) return { ok:true, say:"메일로 로그인 링크를 보냈습니다. 받은 편지함을 확인해 주세요." };

    if(r.status === 429)
      return { ok:false, say:"조금 뒤에 다시 눌러 주세요." };
    return { ok:false, say:"지금 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요." };
  }).catch(function(){
    return { ok:false, say:"연결이 끊겼습니다. 잠시 뒤 다시 눌러 주세요." };
  });
};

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
