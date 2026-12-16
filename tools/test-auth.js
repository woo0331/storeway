#!/usr/bin/env node
/* ════════════════════════════════════════════════════════════════════
   로그인 · 세션 · 권한 서버층 (지시서 §7 · §8 · §10 · §11 · §13)

     node tools/test-auth.js

   ⚠️⚠️ **DB 없이 전부 확인합니다.** fetch 를 가로채서 "무엇을 어느
   헤더로 보냈는가" 를 봅니다 — 진짜 Supabase 가 있으면 오히려 안 보이는
   것들입니다 (키를 바꿔 쓴 것 · 역할을 요청에서 읽은 것).

   여기서 보는 것 중 제일 중요한 셋 —
     ① **역할을 요청에서 읽지 않는가** (읽으면 누구나 관리자가 됩니다)
     ② **service key 로 읽지 않는가** (읽으면 RLS 가 통째로 꺼집니다)
     ③ **키 · 토큰이 답에 섞이지 않는가**
   ════════════════════════════════════════════════════════════════════ */

const path = require("path");
const ROOT = path.join(__dirname, "..");

let bad = 0, ran = 0;
function ok(name, cond, got){
  ran++;
  if(cond) console.log("  ✅ " + name);
  else { bad++; console.log("  ❌ " + name +
    (got !== undefined ? "  →  " + String(JSON.stringify(got)).slice(0, 300) : "")); }
}

/* W03 — 로그인 · 관리자 경로는 STOREWAY_ACCOUNTS_OPEN=1 일 때만 실제로 돕니다
   (api/_open.js). 이 검사는 **켜진 쪽**을 봅니다. 꺼진 쪽은 맨 아래 "스위치" 묶음이 봅니다. */
process.env.STOREWAY_ACCOUNTS_OPEN = "1";

/* ── 가짜 환경 ───────────────────────────────────────────── */
const URL_ = "https://proj.supabase.co";
const ANON = "ANONKEY-aaaa";
const SVC  = "SERVICEKEY-zzzz";
const TOK  = "hdr.body.sig";

function setEnv(o){
  ["SUPABASE_URL","SUPABASE_ANON_KEY","SUPABASE_SERVICE_KEY"].forEach(function(k){
    if(o && Object.prototype.hasOwnProperty.call(o, k)) process.env[k] = o[k];
    else delete process.env[k];
  });
}
function envAll(){ setEnv({ SUPABASE_URL:URL_, SUPABASE_ANON_KEY:ANON, SUPABASE_SERVICE_KEY:SVC }); }

/* ── 가짜 fetch ──────────────────────────────────────────── */
function body(status, obj){
  return { ok:status >= 200 && status < 300, status:status,
           text:async function(){ return obj === undefined ? "" : JSON.stringify(obj); } };
}
let calls = [];
function mock(routes){
  calls = [];
  global.fetch = async function(url, opt){
    const u = String(url);
    calls.push({ url:u, opt:opt || {}, h:(opt && opt.headers) || {} });
    for(const r of routes) if(r[0].test(u)) return r[1](opt);
    return body(404, { message:"no route" });
  };
}
function aborter(){
  const e = new Error("aborted"); e.name = "AbortError"; return e;
}
/* rpc 호출의 본문 — ⚠️⚠️ **"마지막 호출" 로 집지 마세요.** 2차에서
   상태 변경 뒤에 **운영자 알림**(웹훅)이 한 번 더 나가면서, 마지막
   호출이 rpc 가 아닌 날이 옵니다. 주소로 집습니다. */
function rpcBody(fn){
  const c = calls.filter(function(x){ return x.url.indexOf("/rpc/" + fn) >= 0; });
  return c.length ? JSON.parse(c[c.length - 1].opt.body || "{}") : null;
}
/* 알림으로 나간 것 (웹훅) */
function hookCalls(){
  return calls.filter(function(x){ return x.url.indexOf("hooks.example") >= 0; });
}

/* 어느 호출에도 service key 가 섞이지 않았는가 */
function noSvcAnywhere(){
  return calls.every(function(c){
    const all = JSON.stringify(c.h) + String(c.opt.body || "") + c.url;
    return all.indexOf(SVC) < 0;
  });
}

/* ── 가짜 req · res ──────────────────────────────────────── */
function req(o){
  return Object.assign({ method:"GET", headers:{}, body:undefined }, o || {});
}
function res(){
  const r = { code:0, body:null, headers:{} };
  r.setHeader = function(k, v){ r.headers[String(k).toLowerCase()] = v; return r; };
  r.status = function(c){ r.code = c; return r; };
  r.json = function(b){ r.body = b; return r; };
  r.end = function(){ r.ended = true; return r; };
  return r;
}
/* 샜는가 — ⚠️⚠️ **`service key` 와 그 사람의 토큰은 어디에도** 나오면
   안 됩니다. service key 는 RLS 를 통째로 지나가고, 토큰은 그 사람
   자신입니다.
   ⚠️ **anon key 는 다릅니다.** 그 키는 새도 괜찮게 설계된 **공개 키**
   이고, 무엇을 볼 수 있는지는 전부 RLS 가 정합니다 — 화면이 매직링크를
   보내려면 그 키가 필요해서 `/api/session` 이 `conf` 로 내려줍니다.
   그래서 **`conf` 밖에 있으면 샌 것**으로 봅니다 (처음에 통째로 금지해
   두었다가 `conf` 를 더하면서 걸렸습니다 — 그때 "검사가 틀렸다" 가
   아니라 **기준이 거칠었습니다**). */
function leaks(r){
  const b = r.body || {};
  const all = JSON.stringify(b);
  if(all.indexOf(SVC) >= 0 || all.indexOf(TOK) >= 0) return true;
  /* anon key — `conf` 를 뺀 나머지에서 찾습니다 */
  const rest = Object.assign({}, b); delete rest.conf;
  return JSON.stringify(rest).indexOf(ANON) >= 0;
}

/* 운영자용 글은 console.warn 으로 갑니다 — 손님 화면에 안 찍힙니다.
   (절대 규칙 3) 검사 중에는 조용히 모아 둡니다. */
const warned = [];
const realWarn = console.warn, realErr = console.error;
console.warn = function(){ warned.push(Array.from(arguments).join(" ")); };
console.error = function(){ warned.push(Array.from(arguments).join(" ")); };

const A = require(path.join(ROOT, "api", "_auth.js"));
const D = require(path.join(ROOT, "api", "_db.js"));
const Hsession = require(path.join(ROOT, "api", "session.js"));
const Hdeal    = require(path.join(ROOT, "api", "deal.js"));
const Hme      = require(path.join(ROOT, "api", "me.js"));

const USER  = [/\/auth\/v1\/user/,  function(){ return body(200, { id:"u-1", email:"a@test" }); }];
const ACCT  = [/\/rest\/v1\/account/, function(){ return body(200, [{ role:"customer", provider_id:null, name:"갑" }]); }];

(async function(){

console.log("\n── 설정이 되어 있는가 (fail-closed)");
{
  setEnv({});
  ok("아무것도 없으면 꺼져 있다", A.authReady() === false);
  setEnv({ SUPABASE_URL:"  ", SUPABASE_ANON_KEY:"  " });
  ok("공백만 있는 값은 없는 것으로 본다", A.authReady() === false);
  setEnv({ SUPABASE_URL:URL_ });
  ok("주소만 있으면 꺼져 있다", A.authReady() === false);
  envAll();
  ok("둘이 있으면 켜진다", A.authReady() === true);
}

console.log("\n── 토큰을 헤더에서만 받는가");
{
  ok("Bearer 세 토막을 받는다", A.bearer(req({ headers:{ authorization:"Bearer " + TOK } })) === TOK);
  ok("토막이 둘이면 안 받는다", A.bearer(req({ headers:{ authorization:"Bearer a.b" } })) === "");
  ok("Basic 은 안 받는다",     A.bearer(req({ headers:{ authorization:"Basic abc" } })) === "");
  ok("헤더가 없으면 빈 값",    A.bearer(req()) === "");
  /* ⚠️ 줄바꿈이 섞인 것을 그대로 상위 서비스에 던지지 않습니다 */
  ok("줄바꿈이 섞이면 안 받는다",
     A.bearer(req({ headers:{ authorization:"Bearer a.b.c\nX-Admin: 1" } })) === "");
  /* ⚠️ 역할을 헤더로 보내도 토큰이 아닙니다 */
  ok("role 헤더는 토큰이 아니다",
     A.bearer(req({ headers:{ role:"admin" } })) === "");
}

console.log("\n── 이 토큰이 누구인가 (Supabase 에게 묻습니다)");
{
  setEnv({});
  mock([USER]);
  let r = await A.whoami(TOK);
  ok("설정 전에는 열지 않는다 (nowhere)", !r.ok && r.why === "nowhere", r);
  ok("설정 전에는 아예 묻지도 않는다", calls.length === 0, calls.length);

  envAll();
  mock([USER]);
  r = await A.whoami(TOK);
  ok("누구인지 돌려준다", r.ok && r.sub === "u-1", r);
  ok("apikey 는 공개 키로 보낸다", calls[0].h.apikey === ANON, calls[0].h);
  ok("authorization 은 그 사람의 토큰으로 보낸다",
     calls[0].h.authorization === "Bearer " + TOK, calls[0].h);
  /* ⚠️⚠️ 여기에 service key 가 섞이면 "누구인가" 가 아니라 "전부" 가 됩니다 */
  ok("service key 를 보내지 않는다", noSvcAnywhere(), calls.map(c => c.h));

  mock([[/\/auth\/v1\/user/, function(){ return body(401, { message:"bad jwt" }); }]]);
  r = await A.whoami(TOK);
  ok("거절당하면 ok 가 아니다", !r.ok, r);
  ok("까닭 글이 200자 안쪽이다", String(r.why).length <= 230, String(r.why).length);
  ok("까닭 글에 토큰이 섞이지 않는다", String(r.why).indexOf(TOK) < 0, r.why);

  global.fetch = async function(){ throw aborter(); };
  r = await A.whoami(TOK);
  ok("시간이 초과되면 끊긴 것으로 알려 준다", !r.ok && r.timeout === true, r);

  ok("토큰이 없으면 묻지 않는다", (await A.whoami("")).why === "no token");
}

console.log("\n── ⚠️⚠️ 역할을 요청이 아니라 DB 에서 읽는가");
{
  envAll();
  /* 줄이 없으면 **가장 낮은 역할** — 없는 것을 관리자로 읽으면 사고입니다 */
  mock([USER, [/\/rest\/v1\/account/, function(){ return body(200, []); }]]);
  let a = await A.roleOf(TOK, "u-1");
  ok("account 줄이 없으면 customer 다 (관리자가 아닙니다)", a.role === "customer", a);

  mock([USER, [/\/rest\/v1\/account/, function(){
    return body(200, [{ role:"admin", provider_id:null, name:"관리자" }]); }]]);
  a = await A.roleOf(TOK, "u-1");
  ok("DB 가 admin 이라고 하면 admin 이다", a.role === "admin", a);
  ok("자기 줄만 묻는다 (id=eq.)", /account\?[^ ]*id=eq\.u-1/.test(calls[0].url), calls[0].url);
  ok("역할을 읽을 때도 그 사람의 토큰으로 읽는다",
     calls[0].h.authorization === "Bearer " + TOK && calls[0].h.apikey === ANON, calls[0].h);
  ok("역할을 읽을 때 service key 를 쓰지 않는다", noSvcAnywhere(), calls.map(c => c.h));

  /* ⚠️⚠️ 화면이 보낸 역할은 **아무 힘이 없어야** 합니다 */
  mock([USER, ACCT]);
  const s = await A.session(req({
    headers:{ authorization:"Bearer " + TOK, role:"admin", "x-role":"admin" },
    body:{ role:"admin" } }));
  ok("요청에 role:admin 을 넣어도 customer 다", s.ok && s.role === "customer", s);
}

console.log("\n── 함수 이름 자물쇠 (둘째 — 글자 씻기)");
{
  ok("빈 이름은 빈 값", D.safeFn("") === "" && D.safeFn(null) === "");
  ok("세미콜론과 공백을 걷어낸다", D.safeFn("drop; select 1") === "dropselect", D.safeFn("drop; select 1"));
  ok("대문자를 내린다", D.safeFn("Move_State") === "move_state");
  ok("멀쩡한 이름은 그대로", D.safeFn("confirm_fee") === "confirm_fee");
}

console.log("\n── 읽기 · 부르기는 **그 사람의 토큰으로** (RLS 를 거쳐서)");
{
  envAll();
  mock([[/\/rest\/v1\/rpc\/move_state/, function(){ return body(200, "assigned"); }]]);
  let r = await D.dbRpc(TOK, "move_state", { p_request:"r-1", p_to:"assigned" });
  ok("rpc 주소로 부른다", r.ok && /\/rest\/v1\/rpc\/move_state$/.test(calls[0].url), calls[0] && calls[0].url);
  ok("apikey 는 공개 키 · authorization 은 그 사람의 토큰",
     calls[0].h.apikey === ANON && calls[0].h.authorization === "Bearer " + TOK, calls[0].h);
  /* ⚠️⚠️ service key 로 부르면 auth.uid() 가 비어서 **감사 기록에 변경자가
     안 남습니다** (0003 · 0004 가 그래서 스스로 거절합니다) */
  ok("service key 로 부르지 않는다", noSvcAnywhere(), calls.map(c => c.h));

  r = await D.dbRpc(TOK, "!!!", {});
  ok("씻어서 빈 이름이 되면 거절한다 (둘째 자물쇠의 그 말)",
     !r.ok && r.why === "함수 이름이 비었습니다", r);

  r = await D.dbRpc("", "move_state", {});
  ok("토큰이 없으면 부르지 않는다", !r.ok && r.why === "no token", r);

  setEnv({ SUPABASE_URL:URL_, SUPABASE_SERVICE_KEY:SVC });   /* 공개 키가 없는 상태 */
  r = await D.dbRpc(TOK, "move_state", {});
  ok("공개 키가 없으면 열지 않는다 (service key 로 대신하지 않습니다)",
     !r.ok && r.why === "nowhere", r);

  envAll();
  mock([[/\/rest\/v1\/request/, function(){ return body(200, [{ no:"SW-AAAA-0001" }]); }]]);
  const q = await D.dbSelectAs(TOK, "request", "?select=no");
  ok("읽기도 그 사람의 토큰으로", q.ok && calls[0].h.authorization === "Bearer " + TOK, calls[0].h);
  ok("읽기에 service key 를 쓰지 않는다", noSvcAnywhere(), calls.map(c => c.h));
}

console.log("\n── /api/session");
{
  envAll();
  let r = res();
  await Hsession(req({ method:"POST" }), r);
  ok("GET 만 받는다", r.code === 405, r);

  setEnv({});
  r = res(); mock([USER, ACCT]);
  await Hsession(req(), r);
  ok("설정 전에는 auth:false (에러가 아닙니다)",
     r.code === 200 && r.body.auth === false && r.body.signedIn === false, r.body);
  ok("설정 전에는 Supabase 에 묻지 않는다", calls.length === 0, calls.length);

  envAll();
  r = res();
  await Hsession(req(), r);
  ok("토큰이 없으면 signedIn:false (에러가 아닙니다)",
     r.code === 200 && r.body.auth === true && r.body.signedIn === false, r.body);

  r = res(); mock([USER, ACCT]);
  await Hsession(req({ headers:{ authorization:"Bearer " + TOK, role:"admin" } }), r);
  ok("로그인하면 역할을 돌려준다 (DB 의 값으로)",
     r.body.signedIn === true && r.body.role === "customer", r.body);
  ok("업체가 아니면 provider 가 null", r.body.provider === null, r.body);
  ok("캐시하지 않는다", r.headers["cache-control"] === "no-store", r.headers);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* 업체면 업체 주소가 같이 나갑니다 */
  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
    return body(200, [{ role:"provider", provider_id:"pv-one", name:"가나다" }]); }]]);
  await Hsession(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("업체면 업체 주소가 나간다", r.body.role === "provider" && r.body.provider === "pv-one", r.body);

  /* ── 화면에 내려주는 설정 (2026-10-11 · 1차 로그인) ──────────────
     화면이 매직링크를 보내려면 **주소와 공개 키**가 필요합니다.
     ⚠️⚠️ 내려가는 것이 그 **둘뿐**인지 칸 이름으로 봅니다 — `conf` 에
     칸이 하나 늘면 그 순간 같이 나갑니다 (`select=*` 를 안 쓰는 것과
     같은 까닭입니다). */
  r = res(); mock([USER, ACCT]);
  await Hsession(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("설정 뒤에는 화면이 쓸 주소 · 공개 키를 내려준다",
     r.body.conf && r.body.conf.url && r.body.conf.anonKey === ANON, r.body.conf);
  ok("conf 에 든 칸은 주소 · 공개 키 **둘뿐**이다",
     Object.keys(r.body.conf || {}).sort().join(",") === "anonKey,url",
     Object.keys(r.body.conf || {}));
  ok("conf 에 service key 가 없다",
     JSON.stringify(r.body.conf || {}).indexOf(SVC) < 0, r.body.conf);

  /* ⚠️ 로그인 전에도 화면이 메일을 보내야 하니 **토큰이 없어도** 옵니다 */
  r = res();
  await Hsession(req(), r);
  ok("토큰이 없어도 conf 는 온다 (로그인 메일을 보내려면 필요합니다)",
     r.body.auth === true && r.body.signedIn === false &&
     r.body.conf && r.body.conf.anonKey === ANON, r.body);

  /* ⚠️⚠️ **설정 전에는 아무것도 내려가지 않습니다.** 화면은 `auth:false`
     면 구간째 안 그립니다 — 거기에 주소가 섞여 나가면 안 됩니다. */
  setEnv({});
  r = res();
  await Hsession(req(), r);
  ok("설정 전에는 conf 도 없다", !r.body.conf, r.body);
  envAll();
}

console.log("\n── /api/deal — 상태를 바꾸는 유일한 길");
{
  envAll();
  let r = res();
  await Hdeal(req({ method:"GET" }), r);
  ok("POST 만 받는다", r.code === 405, r);

  /* 첫째 자물쇠 — 허용 목록. ⚠️ 둘째(글자 씻기)와 **다른 말**이라야
     어느 자물쇠가 걸렸는지 압니다 */
  r = res(); mock([USER, ACCT]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"drop_everything", args:{} } }), r);
  ok("목록에 없는 함수는 거절한다 (첫째 자물쇠의 그 말)",
     r.code === 400 && r.body.error === "허용되지 않은 동작입니다", r.body);
  ok("거절할 때는 Supabase 에 묻지도 않는다", calls.length === 0, calls.length);

  r = res();
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"", args:{} } }), r);
  ok("빈 함수 이름도 첫째 자물쇠가 잡는다",
     r.code === 400 && r.body.error === "허용되지 않은 동작입니다", r.body);

  setEnv({});
  r = res();
  await Hdeal(req({ method:"POST", body:{ fn:"move_state" } }), r);
  ok("설정 전에는 503", r.code === 503, r);
  ok("손님에게 설정 방법을 찍지 않는다 (절대 규칙 3)",
     String(r.body.error).indexOf("SUPABASE") < 0 &&
     String(r.body.error).indexOf("Vercel") < 0, r.body);
  ok("운영자에게는 까닭이 남는다",
     warned.some(w => w.indexOf("SUPABASE_URL") >= 0), warned.slice(-2));

  envAll();
  r = res();
  await Hdeal(req({ method:"POST", body:{ fn:"move_state" } }), r);
  ok("토큰이 없으면 401", r.code === 401, r);

  /* ⚠️⚠️ 정해 둔 인자만 넘어가야 합니다 — `p_by` 를 섞어 보내
     **남의 이름으로** 기록을 남기지 못합니다 */
  r = res();
  mock([USER, ACCT, [/\/rpc\/move_state/, function(){ return body(200, "assigned"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"move_state",
           args:{ p_request:"r-1", p_to:"assigned", p_ctx:{ agree3rd:true },
                  p_by:"55555555-5555-5555-5555-555555555555", role:"admin" } } }), r);
  const sent = rpcBody("move_state");
  ok("정해 둔 인자는 넘어간다", sent.p_request === "r-1" && sent.p_to === "assigned", sent);
  ok("p_by 를 섞어 보내도 안 넘어간다", sent.p_by === undefined, sent);
  ok("role 을 섞어 보내도 안 넘어간다", sent.role === undefined, sent);
  ok("성공하면 ok", r.code === 200 && r.body.ok === true, r.body);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* ⚠️⚠️ 2026-11-26 — 견적 줄 없이 '견적 전달'(quoted)로 바로 넘기지 않습니다
     (시험 접수 SW-EX79-WR8H 가 견적 0건인 채 계약까지 갔습니다) */
  const RQ = "11111111-2222-3333-4444-555555555555";
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/quote/, function(){ return body(200, []); }],
        [/\/rpc\/move_state/, function(){ return body(200, "quoted"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:RQ, p_to:"quoted" } } }), r);
  ok("견적이 없으면 '견적 전달' 로 안 넘긴다 (400 · 까닭)",
     r.code === 400 && /받은 견적 적기/.test(r.body.error || ""), r.body);
  ok("…그때 상태를 바꾸는 함수를 아예 안 부른다", !rpcBody("move_state"), calls.map(c => c.url));
  const qcall = calls.filter(c => /\/rest\/v1\/quote/.test(c.url))[0];
  ok("견적은 그 사람의 토큰으로 읽는다 (RLS 그대로 · 거둔 견적 빼고)",
     !!qcall && /request_id=eq\./.test(qcall.url) && /state=neq\.withdrawn/.test(qcall.url) &&
     String(qcall.h.authorization || qcall.h.Authorization || "") === "Bearer " + TOK, qcall && qcall.url);
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/quote/, function(){ return body(200, [{ id:"q-1" }]); }],
        [/\/rpc\/move_state/, function(){ return body(200, "quoted"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:RQ, p_to:"quoted" } } }), r);
  ok("견적이 있으면 그대로 넘어간다", r.code === 200 && !!rpcBody("move_state"), r.body);
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/quote/, function(){ return body(500, { message:"boom" }); }],
        [/\/rpc\/move_state/, function(){ return body(200, "quoted"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:RQ, p_to:"quoted" } } }), r);
  ok("견적을 못 읽으면 상태부터 바꾸지 않는다", r.code === 503 && !rpcBody("move_state"), r.body);
  r = res();
  mock([USER, ACCT, [/\/rpc\/move_state/, function(){ return body(200, "hold"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:RQ, p_to:"hold", p_ctx:{ why:"x" } } } }), r);
  ok("다른 상태로 가는 길은 견적을 안 묻는다", r.code === 200 &&
     calls.filter(c => /\/rest\/v1\/quote/.test(c.url)).length === 0, calls.map(c => c.url));

  /* ⚠️ DB 함수가 거절한 **그 말**이 손님에게 그대로 가야 합니다 —
     "무엇을 하면 되는지" 가 거기 적혀 있습니다 */
  r = res();
  mock([USER, ACCT, [/\/rpc\/move_state/, function(){
    return body(400, { code:"P0001", message:"갈 수 없는 길입니다 — new → done" }); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:"r-1", p_to:"done" } } }), r);
  ok("DB 가 거절한 말을 그대로 보여 준다",
     r.body.error === "갈 수 없는 길입니다 — new → done", r.body);
  ok("상태코드 · 주소를 손님 글에 섞지 않는다",
     String(r.body.error).indexOf("db 400") < 0 &&
     String(r.body.error).indexOf("supabase") < 0, r.body);

  /* ⚠️⚠️ 돈 쪽 함수의 인자가 **실제로 넘어가는가.** 처음에 OK_ARG 를
     눈대중으로 적어 두어서(p_amount · p_delta …) 수수료 확정이 인자
     없이 불릴 상태였습니다 — 빌드의 checkRpcArgs() 가 SQL 과 맞춰
     보지만, 여기서도 한 번 봅니다. */
  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"admin", provider_id:null, name:"관리자" }]); }],
        [/\/rpc\/confirm_fee/, function(){ return body(200, null); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"confirm_fee", args:{ p_deal:"d-1", p_fee:300000, p_vat:30000,
      p_total:330000, p_snap:{ type:"rate", rate:3 }, p_proof:{ kind:"계약서" },
      p_why:"증빙 확인" } } }), r);
  const fee = rpcBody("confirm_fee");
  ok("수수료 확정의 인자 일곱이 다 넘어간다",
     fee.p_deal === "d-1" && fee.p_fee === 300000 && fee.p_vat === 30000 &&
     fee.p_total === 330000 && !!fee.p_snap && !!fee.p_proof && fee.p_why === "증빙 확인", fee);

  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"admin", provider_id:null, name:"관리자" }]); }],
        [/\/rpc\/clawback_fee/, function(){ return body(200, -50000); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"clawback_fee", args:{ p_deal:"d-1", p_new_fee:250000, p_why:"부분환불" } } }), r);
  const cb = rpcBody("clawback_fee");
  ok("환수의 인자 셋이 다 넘어간다",
     cb.p_deal === "d-1" && cb.p_new_fee === 250000 && cb.p_why === "부분환불", cb);

  /* 허용 목록 여섯이 그대로 있는가 */
  const src = require("fs").readFileSync(path.join(ROOT, "api", "deal.js"), "utf8");
  ["move_state","answer_assignment","claim_request","confirm_fee","mark_paid","clawback_fee",
   /* 0007 (2차) — ⚠️ 표를 열지 않고 **문을 늘렸습니다** */
   "save_provider","approve_provider","save_fee_policy","set_fee_policy_active"]
    .forEach(function(f){ ok("허용 목록에 " + f + " 가 있다", src.indexOf(f + ":1") >= 0); });
}

console.log("\n── /api/deal — 상태가 바뀌면 운영자에게 한 줄 (2차 10)");
{
  /* ⚠️⚠️ **손님에게 보내지 않습니다.** 문자 · 카톡 · 알림톡은
     정보통신망법 제50조의 **사전 수신동의**가 먼저이고, 지금 그 동의를
     받는 자리도 받아 둔 기록도 없습니다. */
  const HOOK = "https://hooks.example/deal";
  const okHook = [/hooks\.example/, function(){ return body(200, { ok:true }); }];
  const ADMIN = [/\/rest\/v1\/account/, function(){
    return body(200, [{ role:"admin", provider_id:null, name:"관리자" }]); }];

  envAll();
  process.env.INTAKE_WEBHOOK_URL = HOOK;

  let r = res();
  mock([USER, ADMIN, [/\/rpc\/confirm_fee/, function(){ return body(200, null); }], okHook]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"confirm_fee", args:{ p_deal:"d-1", p_fee:300000, p_vat:30000,
      p_total:330000, p_snap:{ type:"rate", rate:3 },
      p_proof:{ note:"세금계산서 받음" },
      p_why:"김사장님이 다음 달에 쓰신다고 하셔서 확인했습니다" } } }), r);

  ok("상태 변경은 그대로 성공한다", r.code === 200 && r.body.ok === true, r.body);
  const hk = hookCalls();
  ok("운영자에게 한 줄 나간다", hk.length === 1, hk.length);

  const sentTxt = hk.length ? String(hk[0].opt.body || "") : "";
  /* ⚠️⚠️ **개인정보를 한 글자도 싣지 않습니다** (제3조 제1항 · 제26조).
     사유(`why`)도 안 보냅니다 — 사람이 손으로 적는 칸이라 성함이
     들어올 수 있고, 그러면 그 순간 새 수탁 범위가 됩니다. */
  ok("사유를 싣지 않는다 (손으로 적는 칸이라 성함이 들어옵니다)",
     sentTxt.indexOf("김사장") < 0 && sentTxt.indexOf("다음 달에") < 0, sentTxt.slice(0, 200));
  ok("증빙 글도 싣지 않는다",
     sentTxt.indexOf("세금계산서") < 0, sentTxt.slice(0, 200));
  /* ⚠️ 함수 이름을 그대로 내보내지 않습니다 — 읽고 무슨 일인지
     알 수 있어야 합니다 */
  ok("무슨 일인지 사람 말로 적는다",
     sentTxt.indexOf("수수료를 확정했습니다") >= 0, sentTxt.slice(0, 200));
  ok("누가 바꿨는지 역할이 간다", sentTxt.indexOf("admin") >= 0, sentTxt.slice(0, 200));
  ok("금액은 간다 (개인정보가 아닙니다)",
     sentTxt.indexOf("300000") >= 0, sentTxt.slice(0, 300));
  ok("가서 보라고 적는다",
     sentTxt.indexOf("/admin") >= 0, sentTxt.slice(-200));
  /* ⚠️ 알림에도 키가 섞이면 안 됩니다 */
  ok("알림에 키 · 토큰이 섞이지 않는다",
     sentTxt.indexOf(SVC) < 0 && sentTxt.indexOf(TOK) < 0, sentTxt.slice(0, 200));

  /* ⚠️⚠️ **거절당하면 안 보냅니다** — "바뀌었구나" 로 읽힙니다 */
  r = res();
  mock([USER, ADMIN, [/\/rpc\/move_state/, function(){
    return body(400, { code:"P0001", message:"갈 수 없는 길입니다 — new → done" }); }], okHook]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:"r-1", p_to:"done" } } }), r);
  ok("거절당하면 알림을 안 보낸다", hookCalls().length === 0, hookCalls().length);

  /* ⚠️⚠️ **알림이 실패해도 상태 변경을 되돌리지 않습니다.** 상태는
     이미 DB 에 적혔고, 여기서 에러를 돌려주면 운영자가 다시 누릅니다 —
     두 번째는 "갈 수 없는 길" 로 거절당해서 더 헷갈립니다. */
  r = res();
  mock([USER, ADMIN, [/\/rpc\/move_state/, function(){ return body(200, "hold"); }],
        [/hooks\.example/, function(){ throw new Error("webhook down"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:"r-1", p_to:"hold" } } }), r);
  ok("알림이 터져도 상태 변경은 성공이다", r.code === 200 && r.body.ok === true, r.body);

  /* ⚠️ 받을 곳이 없으면 **조용히 지나갑니다** — 알림은 거들기이고,
     그것 때문에 상태 변경을 잃으면 더 나쁩니다 */
  delete process.env.INTAKE_WEBHOOK_URL;
  r = res();
  mock([USER, ADMIN, [/\/rpc\/move_state/, function(){ return body(200, "hold"); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
                    body:{ fn:"move_state", args:{ p_request:"r-1", p_to:"hold" } } }), r);
  ok("받을 곳이 없어도 상태 변경은 성공이다", r.code === 200 && r.body.ok === true, r.body);
  ok("받을 곳이 없으면 아무 데도 안 두드린다",
     calls.every(c => c.url.indexOf("hooks.example") < 0), calls.map(c => c.url));

  /* ⚠️ 알림에 실을 것도 **허용 목록**입니다 — 인자가 하나 늘 때마다
     조용히 같이 나가지 않게 */
  const src = require("fs").readFileSync(path.join(ROOT, "api", "deal.js"), "utf8");
  ok("실을 것을 허용 목록으로 둔다", /SAY_ARG\s*=/.test(src));
  ok("사유 · 증빙은 그 목록에 없다",
     !/p_why\s*:/.test(src.slice(src.indexOf("SAY_ARG"), src.indexOf("NOTE_TIMEOUT"))) &&
     !/p_proof\s*:/.test(src.slice(src.indexOf("SAY_ARG"), src.indexOf("NOTE_TIMEOUT"))),
     src.slice(src.indexOf("SAY_ARG"), src.indexOf("NOTE_TIMEOUT")));

  /* ── 0012 (P0 \u2462\u2464) ─────────────────────────────────────────
     ⚠️⚠️ **연락처 열람은 알림을 보내지 않습니다.** 관리자가 전화를
     걸려고 열 때마다 불리는 자리라, 알림을 보내면 하루에 수십 줄이고
     정작 돈 쪽 알림이 그 더미에 묻힙니다 (save_user_state 와 같은
     까닭 — `notify()` 는 FN_SAY 에 없는 이름을 조용히 지나갑니다). */
  /* ⚠️⚠️ **선언부터 자르고 주석을 걷어냅니다.** 처음에
     `indexOf("FN_SAY")` 로 잘랐더니 **그 규칙을 설명하는 주석**(OK_FN
     위의 "FN_SAY 에 넣지 마세요")이 먼저 나와서, 멀쩡한 코드를 실패로
     잡았습니다 — 이 저장소가 "검사가 주석에 걸림" 으로 여러 번 겪은
     자리이고 틀린 것은 검사였습니다. */
  const say = src.slice(src.indexOf("const FN_SAY"), src.indexOf("const SAY_ARG"))
                 .replace(/\/\*[\s\S]*?\*\//g, " ");
  ok("연락처 열람은 알림을 안 보낸다 (FN_SAY 에 없다)",
     !/note_request_open\s*:/.test(say), say);
  /* ⚠️⚠️ 2026-10-22 P1 ⑬ — **담당자 저장도 알림을 안 보냅니다.**
     "어느 업체의 담당자가 바뀌었다" 가 운영자 채널에 쌓이면 그
     채널의 수탁 범위가 또 늘어납니다 (제26조). 작업대와 audit_log 에
     그대로 있습니다. */
  ok("업체 담당자 저장은 알림을 안 보낸다 (FN_SAY 에 없다)",
     !/save_provider_contact\s*:/.test(say), say);
  /* ⚠️ 정산은 **돈 쪽**이라 보냅니다 — 다만 "가서 보세요" 까지입니다 */
  ok("정산 집계 · 보류는 알림을 보낸다",
     /build_settlement\s*:/.test(say) && /hold_settlement\s*:/.test(say), say);
  ok("담당자 바뀜은 알림을 보낸다 (FN_SAY 에 있다)",
     /set_owner\s*:/.test(say), say);
  /* ⚠️ 담당자 계정 id 는 알림에 안 싣습니다 — "가서 보세요" 까지입니다 */
  ok("알림에 담당자 계정 id 를 안 싣는다",
     !/p_owner\s*:/.test(src.slice(src.indexOf("SAY_ARG"), src.indexOf("NOTE_TIMEOUT"))),
     src.slice(src.indexOf("SAY_ARG"), src.indexOf("NOTE_TIMEOUT")));

  /* ── ⑱ 고객 진행 안내 (2026-10-22 P2) ─────────────────────────
     ⚠️ 주석을 먼저 걷어냅니다 — 규칙을 설명하는 글에 걸려 멀쩡한
     코드를 실패로 잡은 적이 있습니다 (틀린 것은 검사였습니다). */
  const bare = src.replace(/\/\*[\s\S]*?\*\//g, " ");
  /* ⚠️⚠️ 끝을 `const PT_FN` 으로 잡습니다 — 전에는 `const NOTE_TIMEOUT`
     이었는데, 그 사이에 업체 안내(P1-5)가 들어오면서 **그 블록까지
     같이 집었습니다.** 그러면 "고객이 고른 것은 안 알린다" 가 업체 쪽의
     `choose_quote` 에 걸려 멀쩡한 코드를 실패로 잡습니다 — 틀린 것은
     코드가 아니라 검사의 경계였습니다. 사이에 또 무엇을 넣으시면
     **이 표시를 같이 옮기세요.** */
  const step = bare.slice(bare.indexOf("const STEP_FN"), bare.indexOf("const PT_FN"));
  ok("배정 · 견적 도착만 알린다",
     /assign_item\s*:\s*"assigned"/.test(step) &&
     /submit_quote\s*:\s*"quoted"/.test(step), step.slice(0, 200));
  /* ⚠️⚠️ **고객이 스스로 한 일은 안 알립니다** — 자기가 방금 누른
     것을 메일로 다시 받습니다. */
  ok("고객이 고른 것은 안 알린다", !/choose_quote\s*:/.test(step), step.slice(0, 200));
  /* ⚠️⚠️ **받으시겠다고 하신 분에게만** (fail-closed) */
  ok("notify_ok 가 true 일 때만 보낸다",
     /notify_ok\s*!==\s*true/.test(step), step);
  ok("메일 주소가 없으면 안 보낸다", /!rq\.email/.test(step), step);
  /* ⚠️⚠️ 읽은 것을 **답에 한 글자도 싣지 않습니다** */
  ok("읽은 메일 주소를 답에 안 싣는다",
     !/json\([^)]*email/.test(bare) && !/res\.status\([^)]*\)\.json\([^)]*rq\./.test(bare));
  /* ⚠️⚠️ **실패해도 상태 변경을 되돌리지 않습니다** — 상태는 이미
     DB 에 적혔고, 에러를 돌려주면 운영자가 다시 누르는데 두 번째는
     "갈 수 없는 길" 로 거절당해서 더 헷갈립니다. */
  ok("메일이 터져도 상태 변경을 되돌리지 않는다",
     /stepMail[\s\S]{0,400}?catch/.test(step) || /catch/.test(step), step.slice(-200));
  /* ⚠️⚠️ 진행 안내에 **상호 · 금액 · 광고를 싣지 않습니다** */
  const sendSrc = require("fs").readFileSync(path.join(ROOT, "api", "_send.js"), "utf8");
  const cs = sendSrc.slice(sendSrc.indexOf("const STEP_SAY"))
                    .replace(/\/\*[\s\S]*?\*\//g, " ");
  ok("진행 안내에 상호 · 금액을 안 싣는다",
     !/provider|상호|amount|금액|fee/.test(cs.slice(0, cs.indexOf("fetch"))), cs.slice(0, 300));
  ok("광고가 아니라고 적는다", /광고가 아닙니다/.test(cs), cs.slice(0, 300));
  ok("끄는 길을 적는다", /회신/.test(cs), cs.slice(0, 300));
  /* ⚠️⚠️ **한 사람에게만** 보냅니다 (쉼표를 그대로 넘기지 않습니다) */
  ok("한 사람에게만 보낸다", /to:\s*\[addr\]/.test(cs), cs.slice(0, 400));
  /* ⚠️ 보내는 주소가 없으면 **아무 일도 안 합니다** (fail-closed) */
  ok("보내는 주소가 없으면 안 보낸다",
     /!key \|\| !from/.test(cs), cs.slice(0, 400));
  /* ⚠️⚠️ **회신 시점을 약속하지 않습니다** (약관 제8조) */
  ok("회신 시점을 약속하지 않는다",
     !/시간 안에|당일|24시간|보장/.test(cs), cs.slice(0, 600));

  /* ── P1-5 업체(제휴사) 배정 안내 (2026-10-25) ────────────────────
     ⚠️ 주석을 먼저 걷어냅니다 (위와 같은 까닭). */
  const pt = bare.slice(bare.indexOf("const PT_FN"), bare.indexOf("const NOTE_TIMEOUT"));
  ok("배정 · 고객이 고름만 업체에 알린다",
     /assign_item\s*:\s*"assigned"/.test(pt) &&
     /choose_quote\s*:\s*"chosen"/.test(pt), pt.slice(0, 200));
  /* ⚠️⚠️ **업체가 스스로 한 일은 안 알립니다** — 자기가 방금 누른
     것을 메일로 다시 받습니다 (고객 쪽과 같은 규칙). */
  ok("업체가 낸 견적 · 업체의 답은 안 알린다",
     !/submit_quote\s*:/.test(pt) && !/answer_assignment\s*:/.test(pt), pt.slice(0, 200));
  /* ⚠️⚠️ **돈 쪽은 메일로 안 나갑니다** — 담당자 메일이 틀렸을 때
     금액이 그대로 유출입니다. 청구서는 /my 에서 봅니다. */
  ok("수수료 · 입금 · 환수는 업체 메일로 안 보낸다",
     !/confirm_fee\s*:/.test(pt) && !/mark_paid\s*:/.test(pt) &&
     !/clawback_fee\s*:/.test(pt), pt.slice(0, 200));
  /* ⚠️ move_state 는 **가는 상태**가 assigned 일 때만 */
  ok("move_state 는 배정으로 갈 때만 보낸다",
     /p_to[\s\S]{0,60}assigned/.test(pt), pt.slice(0, 400));
  /* ⚠️⚠️ 업체 id 가 길마다 다른 자리에 있습니다 (0004 는 ctx 안) */
  ok("move_state 는 ctx 에서 업체를 꺼낸다",
     /providerId/.test(pt), pt.slice(0, 400));
  ok("담당자 메일이 없으면 안 보낸다 (fail-closed)",
     /if\(!mail\) return/.test(pt), pt.slice(-500));
  ok("업체 담당자 메일은 provider_contact 에서 읽는다",
     /dbSelect\("provider_contact"/.test(pt), pt.slice(0, 900));
  /* ⚠️⚠️ 읽은 것을 **답에 한 글자도 싣지 않습니다** */
  ok("읽은 담당자 메일을 답에 안 싣는다",
     !/json\([^)]*mail/.test(bare), bare.slice(bare.indexOf("partnerMail"), 200));
  /* ⚠️⚠️ **실패해도 배정을 되돌리지 않습니다** */
  ok("업체 메일이 터져도 배정을 되돌리지 않는다",
     /partnerMail[\s\S]*?catch/.test(pt), pt.slice(-300));
  /* ⚠️⚠️ **만들어 놓고 안 부르면 없는 것과 같습니다.** 이 저장소가
     `api/deal.js` 자체를 아무 화면도 안 불러서 한 차수를 통째로
     놓친 자리입니다 — 성공한 뒤에 실제로 부르는지 봅니다. */
  ok("성공한 뒤에 업체 메일을 실제로 부른다",
     /await partnerMail\(fn, pickArgs/.test(bare), bare.slice(-400));

  /* 보내는 글 — ⚠️⚠️ 고객 성함 · 연락처 · 요청 내용이 한 글자도 없어야 합니다 */
  const ps = sendSrc.slice(sendSrc.indexOf("const PARTNER_SAY"))
                    .replace(/\/\*[\s\S]*?\*\//g, " ");
  /* ⚠️⚠️ **낱말로 찾지 않습니다.** 처음에 "연락처" 같은 글자를 찾게
     적었더니 **"성함과 연락처를 싣지 않습니다" 라는 그 문장**에 걸려
     멀쩡한 코드를 실패로 잡았습니다 (틀린 것은 검사였습니다 — 이
     저장소가 `select=*` 주석에서 겪은 그 자리).
     대신 **구조로** 봅니다: 받는 인자가 `(to, no, kind)` 셋뿐이면
     고객 데이터를 실을 길 자체가 없습니다. */
  ok("업체 안내가 받는 것은 메일 주소 · 접수번호 · 종류 셋뿐이다",
     /function partnerStep\(to, no, kind\)/.test(ps), ps.slice(0, 400));
  ok("업체 안내가 그 셋 말고 다른 값을 안 읽는다",
     !/\b(req|rq|row|cust|d)\./.test(ps.slice(0, ps.indexOf("fetch"))),
     ps.slice(0, ps.indexOf("fetch")).slice(0, 400));
  ok("업체 안내가 '성함과 연락처를 싣지 않는다' 고 적는다",
     /성함과 연락처를 싣지 않습니다/.test(ps), ps.slice(0, 900));
  ok("업체 안내가 광고가 아니라고 적는다", /광고가 아닙니다/.test(ps), ps.slice(0, 900));
  ok("업체 안내에 끄는 길을 적는다", /회신/.test(ps), ps.slice(0, 900));
  ok("업체 안내도 한 곳에만 보낸다", /to:\s*\[addr\]/.test(ps), ps.slice(0, 900));
  /* ⚠️⚠️ 보내는 주소가 없으면 **아무 일도 안 합니다.** 기본값
     (onboarding@resend.dev)으로 떨어뜨리면 보냈다고 생각하는데
     업체는 못 받습니다. */
  ok("업체 안내는 보내는 주소가 없으면 안 보낸다",
     /!key \|\| !from/.test(ps), ps.slice(0, 900));
  ok("업체 안내는 기본 발신 주소로 떨어지지 않는다",
     !/onboarding@resend\.dev/.test(ps), ps.slice(0, 900));
  /* ⚠️ 업체 답장은 **운영자에게 와야 맞습니다** (고객 쪽과 반대 판단) */
  ok("업체 발신 주소는 운영자 주소를 쓴다",
     /PARTNER_EMAIL_FROM[\s\S]{0,40}INTAKE_EMAIL_FROM/.test(ps), ps.slice(0, 900));
  ok("업체 안내도 회신 시점을 약속하지 않는다",
     !/시간 안에|당일|24시간|보장/.test(ps), ps.slice(0, 900));

  setEnv({});
}

console.log("\n── /api/listing · /api/session — '주소 없는 배포' 와 '조회 실패' 를 가른다 (2026-12-03)");
{
  envAll(); process.env.INTAKE_BUCKET = "intake-test";
  const Hlist = require(path.join(ROOT, "api", "listing.js"));
  /* ⚠️⚠️ 전에는 표 확인이 실패하면(DB 무응답 · 5xx) ready:false 로 떨어져 화면이 '0건' 이라고 했습니다 */
  let r = res();
  mock([[/\/rest\/v1\/storeway_listing/, function(){ return body(503, { message:"upstream down" }); }]]);
  await Hlist(req({ query:{ kind:"store" } }), r);
  ok("listing: 설정된 DB 가 503 이면 ready:false 가 아니라 502", r.code === 502 && r.body && r.body.ready === true, [r.code, r.body]);
  r = res();
  mock([[/\/rest\/v1\/storeway_listing/, function(){ return body(404, { code:"PGRST205", message:"Could not find the table" }); }]]);
  await Hlist(req({ query:{ kind:"store" } }), r);
  ok("listing: 초안 표가 없으면 ready:false (공개 기능 꺼짐 · 실패 아님)", r.code === 200 && r.body && r.body.ready === false, [r.code, r.body]);
  r = res(); mock([]);
  delete process.env.INTAKE_BUCKET;
  await Hlist(req({ query:{ kind:"store" } }), r);
  ok("listing: 버킷 설정이 없으면 ready:false (설정 없음)", r.code === 200 && r.body && r.body.ready === false, [r.code, r.body]);
  ok("listing: 설정이 없으면 DB 를 두드리지도 않는다", calls.every(c => !/\/rest\/v1\/storeway_listing/.test(c.url)), calls.map(c => c.url));
  r = res(); mock([]);
  await Hsession(req(), r);
  ok("session: 버킷이 없으면 listing:false", r.body && r.body.listing === false, r.body);
  process.env.INTAKE_BUCKET = "intake-test";
  r = res(); mock([]);
  await Hsession(req(), r);
  ok("session: 계정 · DB · 버킷이 다 있으면 listing:true (값은 true/false 만)", r.body && r.body.listing === true && JSON.stringify(r.body).indexOf("intake-test") < 0, r.body);
  delete process.env.INTAKE_BUCKET;
}

console.log("\n── /api/me — 역할마다 **어느 칸을** 가져오는가");
{
  envAll();
  /* ⚠️ 주석을 먼저 걷어냅니다. 처음에 소스 전체에서 찾았더니 **이
     규칙을 설명하는 주석**("select=* 로 두면 …")에 걸려서 멀쩡한 코드를
     실패로 잡았습니다 — 이 저장소가 "검사가 화면 글 전체에서 찾음" 으로
     여러 번 겪은 자리입니다. 틀린 것은 코드가 아니라 검사였습니다. */
  const src = require("fs").readFileSync(path.join(ROOT, "api", "me.js"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, " ").replace(/^\s*\/\/.*$/gm, " ");
  ok("select=* 를 쓰지 않는다 (칸을 손으로 적습니다)",
     src.indexOf("select=*") < 0 && src.indexOf("*") < 0, src.match(/.{0,40}\*.{0,40}/));

  /* 고객 — ⚠️ 수수료 · 정산을 **묻지도 않습니다** */
  let r = res();
  mock([USER, ACCT, [/\/rest\/v1\/request/, function(){ return body(200, [{ no:"SW-AAAA-0001" }]); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  const cust = calls.filter(c => /\/rest\/v1\/request/.test(c.url))[0].url;
  ok("고객 칸에 수수료 · 입금이 없다",
     !/fee|paid|amount/.test(decodeURIComponent(cust)), decodeURIComponent(cust));
  ok("고객에게는 계약을 묻지도 않는다",
     calls.every(c => !/\/rest\/v1\/deal/.test(c.url)), calls.map(c => c.url));
  /* ⚠️ 환수는 **감사 기록**에 남습니다 (0003 clawback_fee) — 계약을 안
     묻는 것만 보고 통과시키면 돈이 그쪽 길로 샐 수 있습니다. */
  ok("고객에게는 환수 기록도 묻지 않는다",
     calls.every(c => !/audit_log/.test(c.url)), calls.map(c => c.url));
  ok("고객 칸에 연결된 업체 상호가 있다 (제17조 재동의가 상호를 알려 드립니다)",
     /provider\(/.test(decodeURIComponent(cust)), decodeURIComponent(cust));
  /* ⚠️⚠️ 배정 고르개(업체 목록)는 **직원 · 관리자만**입니다. 거기 오는
     것은 `listed=false` 인 **아직 안 켠 업체까지**라, 고객 · 업체에게
     내려가면 공개 전인 업체가 새는 것입니다. */
  ok("고객에게는 업체 목록을 묻지 않는다",
     calls.every(c => !/\/rest\/v1\/provider\b/.test(c.url)), calls.map(c => c.url));
  /* ── 견적 (0008 · §6) ──────────────────────────────────────────
     ⚠️⚠️ **견적 금액은 수수료가 아닙니다.** 견적은 고객이 업체에 내는
     돈이라 고객이 봐야 하고, 수수료는 업체가 우리에게 내는 돈이라 고객이
     보면 안 됩니다 — 둘을 한 낱말로 묶으면 비교 화면이 통째로 막힙니다. */
  /* ⚠️⚠️ **`id` 가 없으면 견적이 통째로 안 보입니다.** 견적은
     `request_id` 로 신청에 붙는데 신청 칸에 `id` 가 없으면 화면이 짝을
     못 맞춥니다 — 에러도 안 나고 구간이 그냥 안 그려집니다. 실제로
     그렇게 적어 두었다가 **찍어 보고** 알았습니다. */
  ok("고객 칸에 신청 id 가 있다 (견적이 거기 붙습니다)",
     /(^|,|=)id(,|$)/.test(decodeURIComponent(cust).split("select=")[1] || ""), cust);
  const cq = calls.filter(c => /\/rest\/v1\/quote/.test(c.url))[0];
  ok("고객에게는 견적을 묻는다 (§6 비교)", !!cq, calls.map(c => c.url));
  const cqu = cq ? decodeURIComponent(cq.url) : "";
  ok("고객 견적 칸에 업체 상호가 있다 (누구의 견적인지)",
     /provider\(/.test(cqu), cqu);
  ok("고객 견적 칸에 비교에 쓰는 것이 다 있다",
     /amount/.test(cqu) && /scope/.test(cqu) && /warranty/.test(cqu), cqu);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* 2026-12-03 — 배정됐지만 공개(listed) 안 한 업체의 **상호** ─────────
     RLS(provider_public)가 고객에게 공개 업체만 줘서, 배정 업체가 비공개면
     상호가 null 이었습니다 (화면에는 업체 id 슬러그). 서버가 **이 고객의
     줄에 이미 적힌 업체 id 만** 이름을 채웁니다 — id · name 둘만. */
  r = res();
  mock([USER, ACCT,
        [/\/rest\/v1\/request/, function(){ return body(200, [{ id:"r1", no:"SW-AAAA-0002",
           assignment:[{ state:"pending", provider_id:"pv-hid", provider:null }] }]); }],
        [/\/rest\/v1\/quote/, function(){ return body(200, [{ id:"q1", request_id:"r1", provider_id:"pv-hid", provider:null, amount:1 }]); }],
        [/\/rest\/v1\/provider\?/, function(){ return body(200, [{ id:"pv-hid", name:"비공개 배정 업체" }]); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  const pnc = calls.filter(c => /\/rest\/v1\/provider\?/.test(c.url)).map(c => decodeURIComponent(c.url));
  ok("고객: 비공개 배정 업체의 상호가 배정 줄에 채워진다",
     r.body && r.body.requests && r.body.requests[0].assignment[0].provider &&
     r.body.requests[0].assignment[0].provider.name === "비공개 배정 업체", r.body);
  ok("고객: 같은 업체의 견적에도 상호가 채워진다",
     r.body && r.body.quotes && r.body.quotes[0].provider && r.body.quotes[0].provider.name === "비공개 배정 업체", r.body && r.body.quotes);
  ok("고객: 상호 조회는 이 고객 줄에 적힌 id 하나 · id,name 두 칸만",
     pnc.length === 1 && /select=id,name&/.test(pnc[0]) && /id=in\.\(pv-hid\)$/.test(pnc[0]), pnc);
  ok("고객: 상호를 채워도 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* 업체 — 연락처가 옵니다 (그게 배정입니다) + 계약 */
  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"provider", provider_id:"pv-one", name:"가나다" }]); }],
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/deal/,    function(){ return body(200, []); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  const pv = decodeURIComponent(calls.filter(c => /\/rest\/v1\/request/.test(c.url))[0].url);
  ok("업체 칸에 연락처가 있다", /tel/.test(pv), pv);
  ok("업체에게는 계약을 묻는다", calls.some(c => /\/rest\/v1\/deal/.test(c.url)));
  ok("업체에게는 환수 합계를 묻지 않는다 (자기 건 기록은 DB 가 보여 줍니다)",
     calls.every(c => !/audit_log/.test(c.url)), calls.map(c => c.url));
  /* ⚠️⚠️ 2026-10-22 P2 ⑳ — **자기 줄 하나는 묻습니다** (고치는 화면이
     지금 적힌 값을 되읽어야 합니다). 묻지 말아야 하는 것은 **배정
     고르개용 목록**입니다 — 그쪽은 `listed=false` 인 아직 안 켠 업체까지
     옵니다. 그래서 "안 묻는가" 가 아니라 **`id=eq.` 로 좁혔는가**를
     봅니다 (한 줄만 오는지는 `limit=1` 이 말합니다). */
  const pvCalls = calls.filter(c => /\/rest\/v1\/provider\?/.test(c.url))
                       .map(c => decodeURIComponent(c.url));
  ok("업체에게는 업체 **목록**을 안 준다 (자기 줄 하나만)",
     pvCalls.length === 1 && /id=eq\./.test(pvCalls[0]) &&
     /limit=1/.test(pvCalls[0]) && !/order=name/.test(pvCalls[0]),
     pvCalls.join(" | "));
  /* ⚠️⚠️ **확인 배지는 같이 줍니다** — 업체 화면이 "무엇이 확인됐는가" 를
     내는데 그건 **못 고치는 칸**이라고 그 자리에서 말해야 합니다. */
  ok("업체에게 확인 배지 · 공개 상태를 같이 준다",
     pvCalls.length === 1 && /verified/.test(pvCalls[0]) &&
     /listed/.test(pvCalls[0]), pvCalls.join(" | "));
  /* ⚠️ 업체도 **지금 적힌 값**이 와야 고칠 수 있습니다 — 안 주면 빈 폼에
     처음부터 다시 적습니다 (업체 상세의 quoteTo({}) 로 겪은 자리). */
  ok("업체 칸에도 신청 id 가 있다",
     /(^|,|=)id(,|$)/.test(pv.split("select=")[1] || ""), pv);
  const pq = calls.filter(c => /\/rest\/v1\/quote/.test(c.url))[0];
  ok("업체에게도 견적을 묻는다 (고치려면 지금 값이 있어야 합니다)",
     !!pq, calls.map(c => c.url));
  ok("업체 견적 칸에는 업체 상호를 붙이지 않는다 (자기 것입니다)",
     pq && !/provider\(/.test(decodeURIComponent(pq.url)),
     pq && decodeURIComponent(pq.url));

  /* 직원 · 관리자 — ⚠️ 목록에 성함 · 연락처를 깔지 않습니다 */
  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"staff", provider_id:null, name:"직원" }]); }],
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/provider\b/, function(){
          return body(200, [{ id:"pv-one", name:"가나다", listed:false }]); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  const st = decodeURIComponent(calls.filter(c => /\/rest\/v1\/request/.test(c.url))[0].url);
  ok("직원 목록에 성함 · 연락처가 없다",
     !/(^|,)name(,|$)/.test(st) && !/(^|,)tel(,|$)/.test(st), st);
  ok("직원은 계약 · 환수를 묻지 않는다",
     calls.every(c => !/\/rest\/v1\/deal|audit_log/.test(c.url)), calls.map(c => c.url));
  /* 배정 고르개 — ⚠️ 업체가 0곳이면 0곳이라고 말하고 **등록하는 길**을
     냅니다. 지어낸 업체를 끼워 넣지 않습니다 (절대 규칙 1). */
  const pvq = calls.filter(c => /\/rest\/v1\/provider\b/.test(c.url));
  ok("직원에게는 배정할 업체 목록을 준다 (§6 업체 수동 배정)",
     pvq.length === 1 && Array.isArray(r.body.providers) &&
     r.body.providers[0] && r.body.providers[0].id === "pv-one", r.body.providers);
  /* ⚠️ `verified` 는 jsonb 라 통째로 따라 나옵니다 — 배정에 쓰는 값이
     아니니 애초에 안 가져옵니다 (최소 수집). */
  ok("업체 목록에 verified 를 묻지 않는다",
     pvq.length === 1 && !/verified/.test(decodeURIComponent(pvq[0].url)),
     pvq.length ? decodeURIComponent(pvq[0].url) : "");

  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"admin", provider_id:null, name:"관리자" }]); }],
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/deal/,    function(){ return body(200, []); }],
        [/\/rest\/v1\/provider\b/, function(){ return body(200, []); }],
        [/audit_log/,            function(){ return body(200, []); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("관리자에게도 배정할 업체 목록을 준다",
     calls.some(c => /\/rest\/v1\/provider\b/.test(c.url)), calls.map(c => c.url));
  const ad = decodeURIComponent(calls.filter(c => /\/rest\/v1\/request/.test(c.url))[0].url);
  ok("관리자 목록도 성함 · 연락처 없이 본다", ad === st, [ad, st]);
  ok("관리자에게는 계약을 묻는다", calls.some(c => /\/rest\/v1\/deal/.test(c.url)));
  /* §10 미수금 · 환수액 — ⚠️⚠️ 환수는 `deal` 에 안 남습니다. 확정했던
     액을 갈아 치우지 않으려고 **차액을 감사 기록**에 적기 때문입니다. */
  const au = calls.filter(c => /audit_log/.test(c.url))[0];
  ok("관리자에게만 환수 기록을 묻는다", !!au, calls.map(c => c.url));
  ok("환수 기록도 계약(deal) 것만 묻는다",
     !!au && /obj=eq\.deal/.test(au.url), au && au.url);
  ok("환수 기록 칸에 성함 · 연락처가 없다",
     !!au && !/name|tel|email/.test(decodeURIComponent(au.url)),
     au && decodeURIComponent(au.url));

  /* 전부 그 사람의 토큰으로 */
  ok("읽기 전부 service key 를 쓰지 않는다", noSvcAnywhere(), calls.map(c => c.h));

  /* ══ 2026-10-11 2차 — 수수료 정책 · 계약 · 이력 ═══════════════════ */
  /* ⚠️⚠️ 요율은 **관리자만**입니다 — 업체에게 남의 요율이 보이면 안
     되고, 직원은 돈을 안 봅니다 (PICK 과 같은 선). */
  ok("관리자에게는 수수료 정책을 준다",
     calls.some(c => /fee_policy/.test(c.url)), calls.map(c => c.url));
  /* ⚠️ 계약 한 줄만 보면 **어느 건인지** 모릅니다 — 신청을 붙입니다.
     ⚠️⚠️ 그래도 성함 · 연락처는 안 붙입니다 (목록 하나가 곧 유출). */
  {
    const dq = decodeURIComponent(calls.filter(c => /\/rest\/v1\/deal/.test(c.url))[0].url);
    ok("계약에 어느 신청인지가 붙는다", /request\(/.test(dq), dq);
    /* ⚠️⚠️ 처음에 `request(…)` 안을 **걷어내고** 봤습니다 — 그러면
       정작 연락처가 샐 수 있는 자리를 안 보는 검사가 됩니다. 되돌려
       보니 `request(…,name,tel)` 을 그대로 통과시켰습니다
       (**검사가 틀린 자리** · 이 저장소가 여러 번 겪었습니다).
       붙인 것까지 **통째로** 봅니다. */
    ok("계약 목록에 성함 · 연락처가 없다",
       !/\bname\b|\btel\b|\bemail\b/.test(dq), dq);
  }

  /* ══ 2026-10-22 P1 ⑬⑭ — 업체 담당자 · 기간별 정산 (0013) ════════
     ⚠️⚠️ 담당자는 **별도 표**(`provider_contact`)입니다. `provider` 에
     넣으면 0001 의 `grant select on provider to authenticated` 가
     표째라, `listed=true` 인 줄을 **로그인한 손님 전부가** 읽습니다 —
     RLS 는 줄은 막아도 칸은 못 막습니다. */
  ok("관리자에게는 업체 담당자를 준다",
     calls.some(c => /provider_contact/.test(c.url)), calls.map(c => c.url));
  ok("관리자에게는 기간별 정산을 준다",
     calls.some(c => /\/rest\/v1\/settlement/.test(c.url)), calls.map(c => c.url));
  {
    const pc = calls.filter(c => /provider_contact/.test(c.url))[0];
    /* ⚠️ `select=*` 로 두면 칸이 하나 늘 때마다 조용히 같이 나갑니다 */
    ok("담당자 질의가 select=* 가 아니다",
       !!pc && !/select=\*/.test(decodeURIComponent(pc.url)), pc && pc.url);
    /* ⚠️ 화면이 안 쓰는 칸은 안 가져옵니다 (최소 수집) */
    ok("담당자 질의가 updated_by 를 안 가져온다",
       !!pc && !/updated_by/.test(decodeURIComponent(pc.url)),
       pc && decodeURIComponent(pc.url));
    const st = calls.filter(c => /\/rest\/v1\/settlement/.test(c.url))[0];
    ok("정산 질의가 select=* 가 아니다",
       !!st && !/select=\*/.test(decodeURIComponent(st.url)), st && st.url);

    /* ══ 2026-10-25 P1-7 — 업체 입점 신청 (0016) ═══════════════════
       `/join` 으로 들어온 신청입니다. ⚠️⚠️ **고객 · 업체에게는 묻지도
       않습니다** (아래 역할 돌림이 봅니다) — 0016 의 RLS 에 그 정책이
       아예 없어서 어차피 0줄이지만, 묻지 않는 쪽이 한 겹 더 안전합니다. */
    const apq = calls.filter(c => /provider_apply/.test(c.url))[0];
    ok("관리자에게는 업체 입점 신청을 준다", !!apq, calls.map(c => c.url));
    ok("입점 신청 질의가 select=* 가 아니다",
       !!apq && !/select=\*/.test(decodeURIComponent(apq.url)), apq && apq.url);
    /* ⚠️ 화면이 안 쓰는 칸은 안 가져옵니다 (최소 수집) */
    ok("입점 신청 질의가 moved_by 를 안 가져온다",
       !!apq && !/moved_by/.test(decodeURIComponent(apq.url)),
       apq && decodeURIComponent(apq.url));
    /* ⚠️⚠️ **접수번호가 빠지면 못 씁니다** — 직원이 전화하면서 제일
       먼저 묻는 값입니다 (`id` 가 없으면 상태를 바꿀 수도 없습니다 —
       고객 칸에서 `id` 를 빠뜨려 견적이 통째로 안 그려진 그 자리). */
    ok("입점 신청 질의에 id 와 접수번호가 있다",
       !!apq && /\bid\b/.test(decodeURIComponent(apq.url)) &&
       /\bno\b/.test(decodeURIComponent(apq.url)),
       apq && decodeURIComponent(apq.url));
  }

  /* 직원 · 업체 · 고객에게는 **묻지도 않습니다** */
  for(const [who, acct] of [
    ["직원",  { role:"staff",    provider_id:null,   name:"직원" }],
    ["업체",  { role:"provider", provider_id:"pv-one", name:"가나다" }],
    ["고객",  { role:"customer", provider_id:null,   name:"갑" }]
  ]){
    r = res();
    mock([USER, [/\/rest\/v1\/account/, function(){ return body(200, [acct]); }],
          [/\/rest\/v1\/request/,  function(){ return body(200, []); }],
          [/provider_contact/,       function(){ return body(200, []); }],
          [/provider_apply/,         function(){ return body(200, []); }],
          [/\/rest\/v1\/provider\b/, function(){ return body(200, []); }],
          [/\/rest\/v1\/deal/,     function(){ return body(200, []); }],
          [/\/rest\/v1\/settlement/, function(){ return body(200, []); }],
          [/fee_policy/,             function(){ return body(200, []); }]]);
    await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
    ok(who + "에게는 수수료 정책을 묻지 않는다",
       calls.every(c => !/fee_policy/.test(c.url)), calls.map(c => c.url));
    /* ⚠️⚠️ **정산은 관리자만**입니다 — 업체에게는 `settle_mine` 정책이
       자기 것만 주지만, **묻지 않는 쪽이 한 겹 더 안전합니다**
       (수수료 정책과 같은 선). */
    ok(who + "에게는 기간별 정산을 묻지 않는다",
       calls.every(c => !/\/rest\/v1\/settlement/.test(c.url)), calls.map(c => c.url));
    /* ⚠️ 담당자는 **직원에게는 줍니다** — 배정하고 전화하는 사람이
       직원입니다. 업체 · 고객에게는 묻지 않습니다. */
    if(who === "직원")
      ok("직원에게는 업체 담당자를 준다 (배정하고 전화합니다)",
         calls.some(c => /provider_contact/.test(c.url)), calls.map(c => c.url));
    else if(who === "업체"){
      /* ⚠️⚠️ 2026-10-22 P2 ⑳ — 업체는 **자기 담당자**를 고칠 수 있어야
         합니다 (사람이 바뀌면 그 자리에서). 그래서 묻기는 하는데
         **`provider_id=eq.` 로 좁혀서** 묻습니다 — 안 좁히면 RLS 가
         자기 줄만 주더라도 **질의가 전부를 달라고 하는 꼴**이고,
         정책 한 줄이 느슨해지는 날 그대로 다 옵니다. */
      const mc = calls.filter(c => /provider_contact/.test(c.url))
                      .map(c => decodeURIComponent(c.url));
      ok("업체에게는 자기 담당자만 묻는다",
         mc.length === 1 && /provider_id=eq\./.test(mc[0]) && /limit=1/.test(mc[0]),
         mc.join(" | "));
    }
    else
      ok(who + "에게는 업체 담당자를 묻지 않는다",
         calls.every(c => !/provider_contact/.test(c.url)), calls.map(c => c.url));

    /* ⚠️⚠️ 입점 신청은 **직원에게는 줍니다** (전화하는 사람이 직원입니다).
       업체 · 고객에게는 묻지 않습니다 — 남의 입점 신청이 보이면 그 자체가
       유출입니다 (상호 · 담당자 · 번호). */
    if(who === "직원")
      ok("직원에게는 업체 입점 신청을 준다 (전화하는 사람이 직원입니다)",
         calls.some(c => /provider_apply/.test(c.url)), calls.map(c => c.url));
    else
      ok(who + "에게는 업체 입점 신청을 묻지 않는다",
         calls.every(c => !/provider_apply/.test(c.url)), calls.map(c => c.url));
  }

  /* ── 신청 한 건의 이력 (§6 "신청 및 변경 이력") ──────────────────
     ⚠️⚠️ **목록에 다 붙이지 않습니다** — 사유에 사정이 적히는 글이라
     쉰 건을 통째로 내리면 화면 하나가 곧 유출입니다. */
  const RID = "11111111-2222-3333-4444-555555555555";
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/audit_log/, function(){ return body(200, [{ at:"x", to_state:"check" }]); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK }, query:{ r:RID } }), r);
  {
    const hq = calls.filter(c => /audit_log/.test(c.url))[0];
    ok("한 건을 물으면 그 건의 이력만 가져온다",
       hq && decodeURIComponent(hq.url).indexOf("obj_id=eq." + RID) >= 0,
       hq ? decodeURIComponent(hq.url) : "안 불렀습니다");
    ok("이력 질의에 성함 · 연락처가 없다",
       hq && !/name|tel/.test(decodeURIComponent(hq.url)), hq && hq.url);
    ok("이력이 답에 담긴다", Array.isArray(r.body.history), r.body.history);
  }
  /* ⚠️ 주소에서 온 글자가 그대로 질의에 들어가는 자리입니다 */
  r = res(); mock([USER, ACCT]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK },
                  query:{ r:"' or 1=1 --" } }), r);
  ok("uuid 꼴이 아니면 묻지 않고 거절한다",
     r.code === 400 && calls.every(c => !/audit_log/.test(c.url)), r.body);

  setEnv({});
  r = res();
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("설정 전에는 auth:false (에러가 아닙니다)", r.code === 200 && r.body.auth === false, r.body);
}

/* ── 회원 메모장 (0010 · 2026-10-18 §6-2 · §9) ────────────────────
   ⚠️⚠️ **`?s=1` 은 메모장만 묻습니다.** 고르신 서비스 · 조건 · 체크는
   화면을 열 때마다 맞춰 봐야 하는 값인데, 거기서 `/api/me` 를 그냥
   부르면 신청 쉰 건 · 견적 삼백 건이 같이 내려옵니다 — 쓰지도 않는
   개인정보를 화면까지 끌고 오는 것입니다 (최소 수집). */
console.log("\n── /api/me?s=1 — 메모장만 (0010)");
{
  envAll();
  let r = res();
  mock([USER, ACCT, [/\/rest\/v1\/user_state/, function(){
    return body(200, [{ pick:["interior"], draft:{ "q-ind":"cafe" },
                        checks:["sales"], updated_at:"2026-10-18T00:00:00Z" }]); }]]);
  await Hme(req({ query:{ s:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("?s=1 이 메모장을 돌려준다",
     r.code === 200 && r.body.state && r.body.state.pick[0] === "interior", r.body);
  /* ⚠️⚠️ **무거운 질의를 하나도 안 보냅니다** */
  ok("?s=1 은 신청 · 견적 · 계약을 묻지 않는다",
     calls.every(c => !/\/rest\/v1\/(request|quote|deal|provider|audit_log|fee_policy)\b/.test(c.url)),
     calls.map(c => c.url));
  ok("그 사람의 토큰으로 읽는다 (service key 가 아닙니다)",
     noSvcAnywhere(), calls.map(c => c.h));
  ok("메모장도 select=* 가 아니다",
     (calls.filter(c => /user_state/.test(c.url))[0].url || "").indexOf("*") < 0,
     calls.filter(c => /user_state/.test(c.url))[0].url);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* ⚠️ 줄이 없으면 **빈 값**입니다 — 404 가 아닙니다 (절대 규칙 2) */
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/user_state/, function(){ return body(200, []); }]]);
  await Hme(req({ query:{ s:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("아직 저장한 것이 없으면 빈 값 (에러가 아닙니다)",
     r.code === 200 && r.body.state === null, r.body);

  /* ⚠️⚠️ **못 읽어도 나머지를 막지 않습니다** — 메모장은 거들기입니다 */
  r = res();
  mock([USER, ACCT,
        [/\/rest\/v1\/user_state/, function(){ return body(500, { message:"x" }); }],
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/quote/,   function(){ return body(200, []); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("메모장을 못 읽어도 신청 내역은 나온다",
     r.code === 200 && Array.isArray(r.body.requests), r.body);

  /* 로그인 전에는 ?s=1 도 닫힙니다 */
  r = res();
  mock([]);
  await Hme(req({ query:{ s:"1" } }), r);
  ok("토큰이 없으면 ?s=1 도 signedIn:false",
     r.code === 200 && r.body.signedIn === false && r.body.state === undefined, r.body);
}

/* ── 저장하는 문 (0010) ───────────────────────────────────────────
   ⚠️⚠️ **자동저장이라 알림을 보내지 않습니다.** `FN_SAY` 에 넣으면
   체크 한 번에 슬랙 한 줄이고, 정작 돈 쪽 알림이 그 더미에 묻힙니다. */
console.log("\n── /api/deal — 회원 메모장 저장 (0010)");
{
  envAll();
  /* ⚠️⚠️ **`setEnv()` 로 웹훅을 넣지 마세요.** 그 함수는 SUPABASE_* 세
     칸만 다루고 **나머지를 지웁니다** — 넣었더니 `authReady()` 가 거짓이
     되어 "아직 처리할 수 없습니다" 가 돌아왔고, 저는 코드를 의심했습니다.
     **틀린 것은 검사였습니다** (이 저장소의 단골). 직접 넣습니다. */
  process.env.INTAKE_WEBHOOK_URL = "https://hook.test/x";
  let r = res();
  mock([USER, ACCT, [/\/rest\/v1\/rpc\/save_user_state/, function(){
    return body(200, "2026-10-18T00:00:00Z"); }],
    [/hook\.test/, function(){ return body(200, {}); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"save_user_state", args:{ p_pick:["interior"], p_by:"남의 이름",
           q_name:"홍길동" } } }), r);
  ok("메모장 저장이 허용 목록에 있다", r.code === 200 && r.body.ok === true, r.body);
  /* ⚠️ `rpcBody()` 는 **이미 파싱한 객체**를 돌려줍니다 — 또
     `JSON.parse` 하면 "[object Object]" 로 터집니다 (검사가 틀린 자리) */
  const sent = rpcBody("save_user_state") || {};
  ok("보낸 인자만 넘어간다", sent.p_pick && sent.p_pick[0] === "interior", sent);
  /* ⚠️⚠️ **변경자는 토큰에서만** 옵니다 — `p_by` 를 섞어 보내도 안 갑니다 */
  ok("허용 목록에 없는 인자는 걸러진다",
     sent.p_by === undefined && sent.q_name === undefined, sent);
  ok("저장도 그 사람의 토큰으로 부른다", noSvcAnywhere(), calls.map(c => c.h));
  /* ⚠️⚠️ 자동저장이라 운영자 알림을 **보내지 않습니다** */
  ok("메모장 저장은 운영자 알림을 보내지 않는다",
     calls.every(c => !/hook\.test/.test(c.url)), calls.map(c => c.url));
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* 지우는 길 */
  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/rpc\/clear_user_state/, function(){
    return body(200, null); }], [/hook\.test/, function(){ return body(200, {}); }]]);
  await Hdeal(req({ method:"POST", headers:{ authorization:"Bearer " + TOK },
    body:{ fn:"clear_user_state", args:{} } }), r);
  ok("지우는 문도 허용 목록에 있다", r.code === 200 && r.body.ok === true, r.body);
  ok("지우기도 운영자 알림을 보내지 않는다",
     calls.every(c => !/hook\.test/.test(c.url)), calls.map(c => c.url));
  delete process.env.INTAKE_WEBHOOK_URL;
}
/* ── /api/upload — 신청에 붙는 사진 (0011 · 2026-10-18 §7-3 · §15) ─
   ⚠️⚠️ **파일이 이 주소를 지나가지 않습니다.** 서명된 주소 하나를
   내주고 화면이 그 주소로 바로 올립니다 — 그래서 여기서 볼 것은
   ① 설정 전에는 아무것도 안 한다 ② 못 쓸 값으로 DB 를 안 두드린다
   ③ service key 가 한 글자도 안 내려간다 ④ 보는 길은 RLS 를 거친다
   입니다. */
console.log("\n── /api/me?r=&c=1 — 신청 한 건의 연락처 (0012 · P0 ③)");
{
  envAll();
  const STAFF = [USER, [/\/rest\/v1\/account/, function(){
    return body(200, [{ role:"staff", provider_id:null, name:"직원" }]); }]];
  const RID = "11111111-2222-3333-4444-555555555555";
  const ONE = [/\/rest\/v1\/request\?select=[^&]*&id=eq\./, function(){
    return body(200, [{ id:RID, no:"SW-AAAA-0001", name:"최사장",
                        tel:"010-7777-0000", body:"주방 수리" }]); }];

  /* 직원 — 열면 옵니다 + **열람 이력이 남습니다** */
  let r = res();
  mock(STAFF.concat([
    ONE,
    [/\/rest\/v1\/request/,  function(){ return body(200, []); }],
    [/\/rest\/v1\/provider/, function(){ return body(200, []); }],
    [/\/rest\/v1\/quote/,    function(){ return body(200, []); }],
    [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }],
    [/\/rpc\/note_request_open/, function(){ return body(200, null); }]]));
  await Hme(req({ query:{ r:RID, c:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("직원이 열면 연락처가 온다",
     r.code === 200 && r.body.contact && r.body.contact.tel === "010-7777-0000", r.body);
  /* ⚠️⚠️ 기록이 안 남으면 "필요할 때만 여는" 것이 지켜지지 않습니다
     (개인정보보호법 제29조 접속기록). */
  ok("열어 본 것을 기록으로 남긴다 (note_request_open)",
     calls.some(c => /\/rpc\/note_request_open/.test(c.url)), calls.map(c => c.url));
  ok("연락처도 그 사람의 토큰으로 읽는다 (service key 가 아닙니다)",
     noSvcAnywhere(), calls.map(c => c.h));
  ok("연락처 칸도 select=* 가 아니다",
     (calls.filter(c => /&id=eq\./.test(c.url))[0].url || "").indexOf("*") < 0,
     calls.filter(c => /&id=eq\./.test(c.url))[0].url);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);

  /* ⚠️⚠️ **`?c=1` 없이는 안 옵니다** — 줄을 펼칠 때마다 주면 열람
     이력이 "펼친 횟수" 가 되어 뜻이 없어집니다. */
  r = res();
  mock(STAFF.concat([
    ONE,
    [/\/rest\/v1\/request/,  function(){ return body(200, []); }],
    [/\/rest\/v1\/provider/, function(){ return body(200, []); }],
    [/\/rest\/v1\/quote/,    function(){ return body(200, []); }],
    [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }]]));
  await Hme(req({ query:{ r:RID }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("?c=1 없이는 연락처가 안 온다",
     r.body.contact === undefined, r.body.contact);
  ok("?c=1 없이는 열람 기록도 안 남는다",
     calls.every(c => !/\/rpc\/note_request_open/.test(c.url)), calls.map(c => c.url));

  /* ⚠️⚠️ **업체에게는 안 줍니다.** RLS 가 줄은 막지만, 여기서 역할을
     안 보면 배정 안 된 건의 연락처를 긁는 길이 열립니다 (묻지 않는
     쪽이 한 겹 더 안전합니다 · PICK 을 역할마다 적는 것과 같은 선). */
  r = res();
  mock([USER, [/\/rest\/v1\/account/, function(){
         return body(200, [{ role:"provider", provider_id:"pv-one", name:"가" }]); }],
        ONE,
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/deal/,    function(){ return body(200, []); }],
        [/\/rest\/v1\/quote/,   function(){ return body(200, []); }],
        [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }]]);
  await Hme(req({ query:{ r:RID, c:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("업체에게는 ?c=1 로도 연락처를 안 준다",
     r.body.contact === undefined, r.body.contact);

  /* 고객도 같습니다 — 자기 칸에서 이미 받습니다 */
  r = res();
  mock([USER, ACCT, ONE,
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/quote/,   function(){ return body(200, []); }],
        [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }]]);
  await Hme(req({ query:{ r:RID, c:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("고객에게는 ?c=1 갈래가 돌지 않는다",
     r.body.contact === undefined, r.body.contact);

  /* ⚠️ 기록이 실패해도 **연락처는 줍니다** — 전화를 걸어야 하는
     사람을 기록 때문에 막으면 손님이 기다립니다. */
  r = res();
  mock(STAFF.concat([
    ONE,
    [/\/rest\/v1\/request/,  function(){ return body(200, []); }],
    [/\/rest\/v1\/provider/, function(){ return body(200, []); }],
    [/\/rest\/v1\/quote/,    function(){ return body(200, []); }],
    [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }],
    [/\/rpc\/note_request_open/, function(){ return body(500, { message:"x" }); }]]));
  await Hme(req({ query:{ r:RID, c:"1" }, headers:{ authorization:"Bearer " + TOK } }), r);
  ok("기록이 실패해도 연락처는 온다",
     r.code === 200 && r.body.contact && r.body.contact.name === "최사장", r.body);

  /* ── 담당자 (P0 ⑤) ─────────────────────────────────────────── */
  r = res();
  mock(STAFF.concat([
    [/\/rest\/v1\/request/,  function(){ return body(200, [{ id:RID, owner_id:null }]); }],
    [/\/rest\/v1\/provider/, function(){ return body(200, []); }],
    [/\/rest\/v1\/account\?select=.*role=in/, function(){
      return body(200, [{ id:"44444444-4444-4444-4444-444444444444",
                          name:"직원", role:"staff" }]); }],
    [/\/rest\/v1\/quote/,    function(){ return body(200, []); }],
    [/\/rest\/v1\/audit_log/,function(){ return body(200, []); }]]));
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  const sq = calls.filter(c => /\/rest\/v1\/account\?select=/.test(c.url) && /role=in/.test(c.url))[0];
  ok("직원에게 담당자 고르개(직원 목록)를 준다", !!sq, calls.map(c => c.url));
  /* ⚠️⚠️ **고객 계정이 섞이면 성함 목록이 새는 것입니다** */
  ok("직원 목록은 staff · admin 만 묻는다",
     !!sq && /role=in\.\(staff,admin\)/.test(decodeURIComponent(sq.url)),
     sq && decodeURIComponent(sq.url));
  const stq = decodeURIComponent(calls.filter(c => /\/rest\/v1\/request\?select=/.test(c.url))[0].url);
  ok("직원 신청 칸에 담당자(owner_id)가 있다", /owner_id/.test(stq), stq);
  /* ⚠️ 목록에는 여전히 성함 · 연락처가 없어야 합니다 */
  ok("직원 목록 칸에는 성함 · 연락처가 없다",
     !/(^|,)name(,|$)/.test(stq.split("select=")[1] || "") &&
     !/(^|,)tel(,|$)/.test(stq.split("select=")[1] || ""), stq);
  ok("답에 자기 계정 id 가 온다 (내 건만 거르기 · 내가 맡기)",
     typeof r.body.me === "string" && r.body.me.length > 0, r.body.me);
  /* ⚠️⚠️ 배정 고르개를 **잠그려면** assignable 이 와야 합니다 */
  const pvq = decodeURIComponent(calls.filter(c => /\/rest\/v1\/provider\?select=/.test(c.url))[0].url);
  ok("업체 목록에 배정 가능 여부가 온다", /assignable/.test(pvq), pvq);

  /* 고객에게는 직원 목록을 묻지 않습니다 */
  r = res();
  mock([USER, ACCT,
        [/\/rest\/v1\/request/, function(){ return body(200, []); }],
        [/\/rest\/v1\/quote/,   function(){ return body(200, []); }]]);
  await Hme(req({ headers:{ authorization:"Bearer " + TOK } }), r);
  ok("고객에게는 직원 목록을 묻지 않는다",
     calls.every(c => !/role=in/.test(c.url)), calls.map(c => c.url));
}

console.log("\n── /api/upload — 사진 (0011)");
{
  const Hup = require(path.join(ROOT, "api", "upload.js"));
  const BK  = "intake";
  /* ⚠️ 설정 전 — 버킷이 없습니다 */
  envAll();
  delete process.env.INTAKE_BUCKET;
  let r = res();
  mock([]);
  await Hup(req({ method:"GET" }), r);
  ok("버킷이 없으면 up:false (에러가 아닙니다)",
     r.code === 200 && r.body.up === false, r.body);
  ok("설정 여부만 돌려준다 (버킷 이름도 주소도 아닙니다)",
     Object.keys(r.body).join(",") === "up", r.body);

  r = res();
  await Hup(req({ method:"POST", body:{ no:"SW-AAAA-0001", tel:"01011112222",
    mime:"image/jpeg", bytes:1000 } }), r);
  ok("버킷이 없으면 올리지 못한다고 말한다", r.code === 503, r.body);
  ok("설정이 안 됐다는 운영자 말을 손님에게 안 찍는다",
     !/BUCKET|SUPABASE|env/i.test(JSON.stringify(r.body)), r.body);

  /* ── 설정 뒤 ──────────────────────────────────────────────────── */
  process.env.INTAKE_BUCKET = BK;
  r = res();
  mock([]);
  await Hup(req({ method:"GET" }), r);
  ok("버킷이 있으면 up:true", r.code === 200 && r.body.up === true, r.body);
  ok("설정 여부를 묻는데 DB 를 두드리지 않는다", calls.length === 0, calls.map(c => c.url));

  /* ⚠️⚠️ **못 쓸 값으로 DB 를 두드리지 않습니다** */
  r = res();
  mock([[/rpc\/claim_photo_slot/, function(){ return body(200, { path:"req/x/y.jpg" }); }]]);
  await Hup(req({ method:"POST", body:{ no:"SW-AAAA-0001", tel:"01011112222",
    mime:"image/gif", bytes:1000 } }), r);
  ok("받지 않는 형식은 거절한다", r.code === 400, r.body);
  ok("거절할 값으로 DB 를 두드리지 않는다", calls.length === 0, calls.map(c => c.url));

  r = res(); mock([]);
  await Hup(req({ method:"POST", body:{ no:"SW-AAAA-0001", tel:"01011112222",
    mime:"image/jpeg", bytes:8388609 } }), r);
  ok("8MB 를 넘기면 거절한다", r.code === 400 && /8MB/.test(r.body.error), r.body);
  ok("크기로 거절할 때도 DB 를 안 두드린다", calls.length === 0, calls.map(c => c.url));

  r = res(); mock([]);
  await Hup(req({ method:"POST", body:{ mime:"image/jpeg", bytes:1000 } }), r);
  ok("번호 · 연락처가 없으면 거절한다", r.code === 400, r.body);

  /* ── 자리를 받고 서명된 올리기 주소 ──────────────────────────── */
  r = res();
  mock([[/rpc\/claim_photo_slot/, function(){ return body(200, { path:"req/r-1/abc.jpg" }); }],
        [/\/storage\/v1\/object\/upload\/sign\//, function(){
           return body(200, { url:"/object/upload/sign/intake/req/r-1/abc.jpg?token=TT" }); }]]);
  await Hup(req({ method:"POST", body:{ no:"SW-AAAA-0001", tel:"010-1111-2222",
    mime:"image/jpeg", bytes:1000 } }), r);
  ok("자리를 받으면 서명된 올리기 주소를 돌려준다",
     r.code === 200 && r.body.ok === true && /token=TT/.test(r.body.url || ""), r.body);
  ok("버킷 경로가 주소에 들어간다", /\/intake\//.test(r.body.url || ""), r.body);
  /* ⚠️⚠️ **service key 는 한 글자도 안 내려갑니다** */
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);
  ok("service key 는 머리로만 간다",
     calls.every(c => JSON.stringify(c.opt && c.opt.body || "").indexOf(SVC) < 0),
     calls.map(c => c.opt && c.opt.body));
  /* ⚠️ 자리를 내주는 문은 **service key 로** 부릅니다 (올리시는 분은
     로그인하지 않은 상태라 누구의 토큰도 없습니다) */
  const cl = calls.filter(c => /claim_photo_slot/.test(c.url))[0];
  ok("자리 문은 service key 로 부른다 (로그인 전입니다)",
     cl && String(cl.h && cl.h.authorization || "").indexOf(SVC) >= 0, cl && cl.h);

  /* ⚠️⚠️ DB 가 거절한 **그 말**을 그대로 보여 줍니다 */
  r = res();
  mock([[/rpc\/claim_photo_slot/, function(){
    return body(400, { message:"사진은 다섯 장까지 올리실 수 있습니다" }); }]]);
  await Hup(req({ method:"POST", body:{ no:"SW-AAAA-0001", tel:"01011112222",
    mime:"image/jpeg", bytes:1000 } }), r);
  ok("DB 가 거절한 그 말이 그대로 온다",
     r.code === 400 && /다섯 장까지/.test(r.body.error), r.body);
  ok("운영자 글(주소 · 상태코드)은 섞이지 않는다",
     !/supabase|rest\/v1|400/.test(JSON.stringify(r.body)), r.body);

  /* ── 보는 길 (?p=) — ⚠️⚠️ 볼 수 있는지는 RLS 가 정합니다 ───────── */
  r = res(); mock([]);
  await Hup(req({ method:"GET", query:{ p:"not-a-uuid" } }), r);
  ok("사진 id 꼴이 아니면 묻지 않고 거절한다", r.code === 400, r.body);

  r = res(); mock([]);
  await Hup(req({ method:"GET", query:{ p:"11111111-1111-1111-1111-111111111111" } }), r);
  ok("토큰이 없으면 보기 주소를 안 준다", r.code === 401, r.body);

  r = res();
  mock([USER, ACCT, [/\/rest\/v1\/request_photo/, function(){ return body(200, []); }]]);
  await Hup(req({ method:"GET", query:{ p:"11111111-1111-1111-1111-111111111111" },
    headers:{ authorization:"Bearer " + TOK } }), r);
  ok("안 보이는 사진은 못 찾는다고만 말한다",
     r.code === 404 && !/권한|RLS/.test(r.body.error || ""), r.body);
  ok("볼 수 있는지는 그 사람의 토큰으로 읽는다", noSvcAnywhere(), calls.map(c => c.h));

  r = res();
  mock([USER, ACCT,
        [/\/rest\/v1\/request_photo/, function(){
          return body(200, [{ id:"p-1", path:"req/r-1/abc.jpg",
                              mime:"image/jpeg", bytes:1000 }]); }],
        [/\/storage\/v1\/object\/sign\//, function(){
          return body(200, { signedURL:"/object/sign/intake/req/r-1/abc.jpg?token=SS" }); }]]);
  await Hup(req({ method:"GET", query:{ p:"11111111-1111-1111-1111-111111111111" },
    headers:{ authorization:"Bearer " + TOK } }), r);
  ok("볼 수 있으면 서명된 보기 주소를 준다",
     r.code === 200 && /token=SS/.test(r.body.url || ""), r.body);
  /* ⚠️⚠️ **경로를 내려보내지 않습니다** — 그 글자만으로 버킷을
     두드려 볼 수 있는 길이 생깁니다 */
  ok("답에 버킷 안의 경로가 날것으로 안 나간다",
     Object.keys(r.body).indexOf("path") < 0, r.body);
  ok("답에 키 · 토큰이 섞이지 않는다", !leaks(r), r.body);
  /* ⚠️ 보기 주소는 **그 사람의 토큰으로 읽은 뒤**에만 만듭니다 */
  ok("읽기는 그 사람의 토큰 · 서명은 service key",
     calls.filter(c => /request_photo/.test(c.url))
       .every(c => String(c.h && c.h.authorization || "").indexOf(SVC) < 0),
     calls.map(c => c.h));

  r = res(); mock([]);
  await Hup(req({ method:"PUT" }), r);
  ok("PUT 은 받지 않는다", r.code === 405, r.body);
  delete process.env.INTAKE_BUCKET;
}
/* ── /api/admin-health — 있는지 없는지만 (전면 감사 1차 ①) ────────
   ⚠️⚠️ 이 주소가 **값을 한 글자라도** 돌려주면 그걸로 끝입니다.
   길이도 단서라 길이도 안 돌려줍니다. */
console.log("\n── /api/admin-health — 값은 안 돌려준다");
{
  const Hhealth = require(path.join(ROOT, "api", "admin-health.js"));
  const keep = process.env.ADMIN_PASSWORD;

  /* ⚠️⚠️ **이 주소는 2026-10-21 로 async 가 됐습니다** — DB 를 두드려
     판 번호와 버킷 설정을 읽습니다. `await` 없이 부르면 `r.body` 가
     아직 null 이라 **검사가 터집니다** (실제로 그랬습니다). */
  const MIGS_ALL = require(path.join(ROOT, "api", "_migrations.js"));
  const TOP = MIGS_ALL[MIGS_ALL.length - 1][0];
  const healthReq=()=>req({method:"GET",headers:{authorization:"Basic "+Buffer.from("test:pw-test").toString("base64")}});
  /* 판 번호 · 버킷을 어떻게 돌려줄지 — 갈래마다 바꿔 끼웁니다 */
  let svN = TOP, omitN = null, wrongN = null, bucketRow = { name:"intake", public:false,
    file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };
  function healthMock(){
    mock([
      [/schema_version/, function(){ return body(200, svN === null ? [] : MIGS_ALL.filter(m=>m[0]<=svN&&m[0]!==omitN).map(m=>({n:m[0],name:m[0]===wrongN?"unexpected":m[1].replace(/\.sql$/,"")}))); }],
      [/\/storage\/v1\/bucket\//, function(){
        return bucketRow === null ? body(404, {}) : body(200, bucketRow); }]
    ]);
  }

  envAll(); healthMock();
  delete process.env.ADMIN_PASSWORD;
  let r = res();
  await Hhealth(healthReq(), r);
  ok("관리자 잠금이 없으면 아무것도 안 알려 준다", r.code === 503, r.body);
  ok("잠금이 없으면 DB 를 두드리지도 않는다", calls.length === 0, calls.map(c => c.url));

  process.env.ADMIN_PASSWORD = "pw-test";
  process.env.INTAKE_BUCKET  = "intake";
  healthMock(); r=res(); await Hhealth(req({method:"GET"}),r);
  ok("비밀번호 없는 함수 직접 호출 차단",r.code===401&&calls.length===0,r.body);
  healthMock(); r=res(); await Hhealth(req({method:"GET",headers:{authorization:"Basic "+Buffer.from("test:wrong").toString("base64")}}),r);
  ok("잘못된 관리자 비밀번호 차단",r.code===401&&calls.length===0,r.body);
  healthMock();
  r = res();
  await Hhealth(healthReq(), r);
  ok("DB · 로그인 상태를 같이 돌려준다",
     r.body.db && r.body.db.store === true && r.body.db.auth === true, r.body.db);
  /* ⚠️⚠️ 주소도 · 키도 · 길이도 안 나갑니다 */
  const dump = JSON.stringify(r.body);
  ok("주소 · 키가 한 글자도 안 나간다",
     dump.indexOf(SVC) < 0 && dump.indexOf(ANON) < 0 && dump.indexOf(URL_) < 0, dump);
  ok("길이도 안 알려 준다", !/length|len"/.test(dump), dump);
  ok("캐시하지 않는다", r.headers["cache-control"] === "no-store", r.headers);

  /* ⚠️⚠️ **저장과 로그인을 갈라서** 봅니다 — 한 덩어리로 보면 어느
     쪽이 빠졌는지 모르고, 그 차이가 그대로 사장님이 겪는 증상입니다
     (접수번호는 나오는데 로그인만 안 되는 꼴). */
  setEnv({ SUPABASE_URL:URL_, SUPABASE_SERVICE_KEY:SVC });
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("공개 키만 빠지면 로그인만 꺼진다",
     r.body.db.store === true && r.body.db.auth === false, r.body.db);

  setEnv({ SUPABASE_URL:URL_, SUPABASE_ANON_KEY:ANON });
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("서버 키만 빠지면 저장만 꺼진다",
     r.body.db.store === false && r.body.db.auth === true, r.body.db);

  /* ⚠️ 공백만 있는 값은 **없는 것**입니다 — Vercel 에 빈 칸을
     저장하면 "넣었다" 고 착각하게 됩니다. */
  setEnv({ SUPABASE_URL:URL_, SUPABASE_ANON_KEY:"   ", SUPABASE_SERVICE_KEY:SVC });
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("공백만 있는 값은 없는 것으로 본다", r.body.db.auth === false, r.body.db);

  /* ── 지금 DB 가 몇 번째 판인가 (2026-10-21) ────────────────────
     ⚠️⚠️ 키를 다 넣어도 마이그레이션이 남아 있으면 **견적도 · 항목별
     배정도 · 사진도 조용히 안 됩니다.** 그동안 이 칸은 "다 설정되어
     있습니다" 라고만 했습니다. */
  envAll(); process.env.INTAKE_BUCKET = "intake";
  svN = TOP; healthMock();
  r = res(); await Hhealth(healthReq(), r);
  ok("다 돌렸으면 남은 것이 없다",
     r.body.db.mig && r.body.db.mig.known === true &&
     r.body.db.mig.at === TOP && r.body.db.mig.left.length === 0, r.body.db.mig);
  /* ⚠️⚠️ **기대값을 손으로 적지 않습니다** — 빌드가 db/migrations 를
     읽어 적은 목록에서 셉니다. 마이그레이션을 늘리면 저절로 따라옵니다. */
  ok("저장소의 판 번호를 손으로 안 적는다", r.body.db.mig.want === TOP, r.body.db.mig);

  /* ⚠️ 번호가 이어지지 않습니다 (0019 다음이 0082 · 운영 DB 의 골프 판 20~81 때문 — W02).
     "TOP - 3" 으로 빼면 남는 파일이 하나뿐이라, 목록에서 뒤로 세 칸 간 자리를 씁니다. */
  svN = MIGS_ALL[MIGS_ALL.length - 4][0]; healthMock();
  r = res(); await Hhealth(healthReq(), r);
  ok("덜 돌렸으면 남은 파일 이름을 낸다",
     r.body.db.mig.left.length === 3 &&
     r.body.db.mig.left.every(f => /^[0-9]{4}_.+\.sql$/.test(f)), r.body.db.mig);

  svN=TOP;omitN=MIGS_ALL[4][0];wrongN=MIGS_ALL[5][0];healthMock();r=res();await Hhealth(healthReq(),r);
  ok("최고 버전이 맞아도 빠진 이력·다른 이름을 감지",r.body.db.mig.at===TOP&&r.body.db.mig.left.length===1&&r.body.db.mig.mismatch.length===1,r.body.db.mig);
  omitN=null;wrongN=null;

  /* ⚠️⚠️ **못 읽은 것을 "안 돌렸습니다" 로 적지 않습니다** — 멀쩡한
     DB 를 고치러 가시게 됩니다 (알림이 실패해도 상태를 안 되돌리는
     것과 같은 규칙: 모르는 것은 모른다고 합니다). */
  mock([[/schema_version/, function(){ return body(500, {}); }],
        [/\/storage\/v1\/bucket\//, function(){ return body(200, bucketRow); }]]);
  r = res(); await Hhealth(healthReq(), r);
  ok("못 읽으면 모른다고 한다",
     r.body.db.mig.known === false && r.body.db.mig.at === null, r.body.db.mig);

  /* 저장이 꺼져 있으면 두드리지 않습니다 — 두드릴 키가 없습니다 */
  setEnv({ SUPABASE_URL:URL_, SUPABASE_ANON_KEY:ANON });
  healthMock();
  r = res(); await Hhealth(healthReq(), r);
  ok("저장이 꺼져 있으면 DB 를 두드리지 않는다",
     !r.body.db.mig && calls.length === 0, calls.map(c => c.url));

  /* ── 버킷이 실제로 비공개이고 상한이 걸려 있는가 ──────────────
     ⚠️⚠️ 서명된 올리기 주소는 **그 자체로** 크기·형식을 막지 않습니다 —
     마지막으로 막는 것이 버킷 설정입니다. 이름이 환경변수에 있는 것과
     버킷이 제대로 선 것은 다른 일입니다. */
  envAll(); process.env.INTAKE_BUCKET = "intake";
  bucketRow = { name:"intake", public:false, file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };
  svN = TOP; healthMock();
  r = res(); await Hhealth(healthReq(), r);
  ok("맞게 선 버킷은 넷 다 참",
     r.body.db.bucketCheck && r.body.db.bucketCheck.found &&
     r.body.db.bucketCheck.priv && r.body.db.bucketCheck.size &&
     r.body.db.bucketCheck.mime, r.body.db.bucketCheck);

  bucketRow = { name:"intake", public:true, file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("공개 버킷이면 잡는다", r.body.db.bucketCheck.priv === false, r.body.db.bucketCheck);

  bucketRow = { name:"intake", public:false, file_size_limit:null,
    allowed_mime_types:null };
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("상한이 안 걸려 있으면 잡는다",
     r.body.db.bucketCheck.size === false && r.body.db.bucketCheck.mime === false,
     r.body.db.bucketCheck);

  /* ⚠️ 우리 상한보다 **헐거운** 것도 잡습니다 — 8MB 를 넘겨 받는
     버킷이면 마지막 자물쇠가 풀린 것입니다 */
  bucketRow = { name:"intake", public:false, file_size_limit:52428800,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("8MB 보다 헐거우면 잡는다", r.body.db.bucketCheck.size === false,
     r.body.db.bucketCheck);

  /* ⚠️ 형식이 **하나라도 더** 있으면 다릅니다 (gif 를 받으면 안 됩니다) */
  bucketRow = { name:"intake", public:false, file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf","image/gif"] };
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("형식이 하나라도 더 있으면 잡는다", r.body.db.bucketCheck.mime === false,
     r.body.db.bucketCheck);

  bucketRow = null; healthMock();
  r = res(); await Hhealth(healthReq(), r);
  ok("그 이름의 버킷이 없으면 못 찾았다고 한다",
     r.body.db.bucketCheck.found === false, r.body.db.bucketCheck);

  /* ⚠️⚠️ 버킷 **이름도 · 설정값도** 안 나갑니다 — 그 글자만으로
     버킷을 두드려 볼 수 있습니다 (api/upload.js 가 답에 버킷 경로를
     안 싣는 것과 같은 까닭). */
  bucketRow = { name:"intake-secret", public:false, file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };
  process.env.INTAKE_BUCKET = "intake-secret";
  healthMock(); r = res(); await Hhealth(healthReq(), r);
  ok("버킷 이름이 답에 안 나간다",
     JSON.stringify(r.body).indexOf("intake-secret") < 0, r.body.db);
  delete process.env.INTAKE_BUCKET;
  bucketRow = { name:"intake", public:false, file_size_limit:8388608,
    allowed_mime_types:["image/jpeg","image/png","image/webp","application/pdf"] };

  if(keep === undefined) delete process.env.ADMIN_PASSWORD;
  else process.env.ADMIN_PASSWORD = keep;
  envAll();
}

console.log("\n── W03 스위치 — STOREWAY_ACCOUNTS_OPEN 이 꺼지면 전과 같은 점검본");
{
  envAll(); delete process.env.STOREWAY_ACCOUNTS_OPEN;
  mock([[/./, function(){ return body(200, []); }]]);
  let r = res(); await Hsession(req({ method:"GET", headers:{ authorization:"Bearer " + TOK } }), r);
  ok("세션 — 로그인 꺼짐으로만 대답 (200 · restoration)",
     r.code === 200 && r.body.auth === false && r.body.restoration === true && !r.body.conf, r.body);
  ok("세션 — 헤더 CTA 용 intake 는 그대로 실림", r.body.intake && r.body.intake.quote === false, r.body);
  for(const [nm, H, m] of [["me", Hme, "GET"], ["deal", Hdeal, "POST"], ["admin-health", require(path.join(ROOT, "api", "admin-health.js")), "GET"],
                           ["upload", require(path.join(ROOT, "api", "upload.js")), "POST"], ["auth", require(path.join(ROOT, "api", "auth.js")), "POST"]]){
    r = res(); await H(req({ method:m, headers:{ authorization:"Bearer " + TOK, origin:"https://storeway.co.kr", host:"storeway.co.kr" }, body:{ op:"otp", email:"a@b.co" } }), r);
    ok(nm + " — 503 점검본", r.code === 503 && r.body && r.body.restoration === true, r);
  }
  ok("꺼져 있으면 바깥 요청 0건 (운영 DB · 메일 · 웹훅을 안 부름)", calls.length === 0, calls.map(c => c.url));
  ok("upload 의 상한 값이 지워지지 않음 (admin-health 가 읽음)",
     Array.isArray(require(path.join(ROOT, "api", "upload.js")).OK_MIME), "");
  process.env.STOREWAY_ACCOUNTS_OPEN = "1";
}

console.log("\n── 임시 진단(?ref=1) 제거 확인 (2026-11-25)");
{
  const H = require(path.join(ROOT, "api", "admin-health.js"));
  process.env.ADMIN_PASSWORD = "pw-test";
  const AUTH = { authorization:"Basic " + Buffer.from("admin:pw-test").toString("base64") };
  for(const open of ["", "1"]){
    process.env.STOREWAY_ACCOUNTS_OPEN = open;
    mock([[/./, function(){ return body(200, []); }]]);
    let r = res(); await H(req({ method:"GET", query:{ ref:"1" }, url:"/api/admin-health?ref=1", headers:AUTH }), r);
    const d = JSON.stringify(r.body || {});
    ok("?ref=1 이 더는 프로젝트 ID 를 안 낸다 (스위치 " + (open || "꺼짐") + ")", !(r.body && r.body.projectId) && d.indexOf("proj") < 0, r.body);
  }
  envAll(); process.env.STOREWAY_ACCOUNTS_OPEN = "1";
}

console.log("\n── W03 /api/auth — 브라우저 대신 Supabase 로 전함 (CSP connect-src 'self')");
{
  envAll();
  const Hauth = require(path.join(ROOT, "api", "auth.js"));
  const O = { origin:"https://storeway.co.kr", host:"storeway.co.kr" };
  mock([[/\/auth\/v1\/otp/, function(){ return body(200, {}); }],
        [/\/auth\/v1\/token/, function(){ return body(200, { access_token:"a.b.c", refresh_token:"rrrrrrrrrr", expires_in:3600, user:{ email:"x@y.z" } }); }],
        [/\/auth\/v1\/logout/, function(){ return body(204); }]]);
  let r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"otp", email:"boss@example.com", path:"/my" } }), r);
  const ob = calls.length ? JSON.parse(calls[0].opt.body) : {};
  ok("메일 링크 — 공개 키로만 보냄", r.code === 200 && calls.length === 1 && calls[0].h.apikey === ANON && noSvcAnywhere(), calls);
  /* ⚠️ 2026-11-26 — 복귀 주소는 **주소의 redirect_to** 로 보냅니다. Supabase 의 /auth/v1/otp 는
     본문의 options.email_redirect_to(자바스크립트 클라이언트 꼴)를 안 읽어서, 시험 Preview 에서 메일
     링크가 기본 Site URL(localhost:3000)로 떨어졌습니다. 본문에 남아 있지 않은지도 봅니다. */
  const rt = u => { try{ return new URL(u).searchParams.get("redirect_to"); }catch(e){ return null; } };
  ok("메일 링크 — 돌아올 자리는 들어온 출처 + 경로 (주소의 redirect_to)",
     calls.length && rt(calls[0].url) === "https://storeway.co.kr/my" && !(ob.options && ob.options.email_redirect_to), { url: calls[0] && calls[0].url, ob });
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"otp", email:"boss@example.com", path:"//evil.example/x" } }), r);
  ok("메일 링크 — 바깥 주소로 못 돌림 (//evil)", rt(calls[0].url) === "https://storeway.co.kr/my", calls[0].url);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:{ origin:"https://evil.example", host:"storeway.co.kr" }, body:{ op:"otp", email:"boss@example.com" } }), r);
  ok("다른 출처는 403 · 바깥 요청 0", r.code === 403 && calls.length === 0, r);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"admin/users" } }), r);
  ok("셋 밖의 일은 거절 (열린 중계기가 아님)", r.code === 400 && calls.length === 0, r);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"otp", email:"not-an-email" } }), r);
  ok("메일 꼴이 아니면 안 보냄", r.code === 400 && calls.length === 0, r);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"refresh", refresh_token:"rrrrrrrrrr" } }), r);
  ok("갱신 — 토큰 셋만 돌려줌 (user 를 안 실음)", r.code === 200 && r.body.access_token === "a.b.c" && !r.body.user, r.body);
  calls = []; r = res(); await Hauth(req({ method:"GET", headers:O }), r);
  ok("POST 만 받음", r.code === 405, r);

  /* 2026-11-25 카카오 — 이메일을 요청하지 않는 OpenID Connect 길 (api/_kakao.js · api/auth-kakao.js) */
  const KREST = "KAKAO-REST-1234", KSEC = "KAKAO-SECRET-9876";
  const KID = "kakao.idtoken.sig", KAT = "KAKAO-ACCESS-555", SACC = "SB-ACCESS-777", SREF = "SB-REFRESH-888";
  const crypto = require("crypto");
  const Hcb = require(path.join(ROOT, "api", "auth-kakao.js"));
  const Kk = require(path.join(ROOT, "api", "_kakao.js"));
  function setK(on){ if(on){ process.env.AUTH_KAKAO = "1"; process.env.KAKAO_REST_KEY = KREST; process.env.KAKAO_CLIENT_SECRET = KSEC; }
    else { delete process.env.AUTH_KAKAO; delete process.env.KAKAO_REST_KEY; delete process.env.KAKAO_CLIENT_SECRET; } }
  function ckOf(r, name){ const sc = [].concat(r.headers["set-cookie"] || []); const c = sc.find(x => x.indexOf(name + "=") === 0); return c ? c.slice(name.length + 1).split(";")[0] : null; }
  function idTok(nonceHash){ return Buffer.from('{"alg":"RS256"}').toString("base64url") + "." +
    Buffer.from(JSON.stringify({ iss:"https://kauth.kakao.com", aud:KREST, sub:"4242", nonce:nonceHash })).toString("base64url") + ".sig"; }
  let kakaoNonce = "", sbBody = null, kTok = null;
  function kmock(o){ o = o || {}; mock([
    [/kauth\.kakao\.com\/oauth\/token/, function(opt){ kTok = String(opt.body || ""); return o.kfail ? body(400, { error:"invalid_grant" }) : body(200, { id_token: idTok(o.badNonce ? "x" : kakaoNonce), access_token:KAT, refresh_token:"KREF" }); }],
    [/\/auth\/v1\/token\?grant_type=id_token/, function(opt){ sbBody = JSON.parse(opt.body); return o.sbfail ? body(400, { error:"invalid request" }) : body(200, { access_token:SACC, refresh_token:SREF, expires_in:3600, user:{ id:"u" } }); }]]); }
  function allOut(r){ return JSON.stringify([r.headers.location || "", r.body || ""]); }

  setK(false);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"kakao", path:"/startup" } }), r);
  ok("카카오 — 키가 없으면 거절 · 바깥 요청 0", r.code === 400 && calls.length === 0, r);
  process.env.AUTH_KAKAO = "1";
  r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"kakao" } }), r);
  ok("카카오 — AUTH_KAKAO 만 있고 카카오 키가 없으면 거절", r.code === 400, r);
  setK(true);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"kakao", path:"/startup?i=cafe" } }), r);
  const au = new URL(r.body.url || "http://x/");
  const sc = au.searchParams.get("scope") || "";
  ok("카카오 — 카카오 인가 주소를 직접 만든다 (Supabase authorize 아님) · 바깥 요청 0",
     r.code === 200 && au.host === "kauth.kakao.com" && au.pathname === "/oauth/authorize" && calls.length === 0, r.body);
  ok("카카오 — scope 에 account_email 이 없다 (openid · profile_nickname 만)",
     sc.split(" ").sort().join(" ") === "openid profile_nickname" && sc.indexOf("account_email") < 0 && sc.indexOf("profile_image") < 0, sc);
  ok("카카오 — 콜백은 들어온 출처 + /api/auth-kakao", au.searchParams.get("redirect_uri") === "https://storeway.co.kr/api/auth-kakao", au.searchParams.get("redirect_uri"));
  ok("카카오 — 주소에 키 · 비밀이 안 실림 (client_id 는 공개 REST 키)", r.body.url.indexOf(KSEC) < 0 && r.body.url.indexOf(ANON) < 0 && r.body.url.indexOf(SVC) < 0, r.body.url);
  const st1 = au.searchParams.get("state"), nh1 = au.searchParams.get("nonce");
  const ck1 = ckOf(r, "sw_kk");
  const scHdr = [].concat(r.headers["set-cookie"] || [])[0] || "";
  ok("카카오 — state · nonce 는 잠근 httpOnly 쿠키 (Path=/api/auth-kakao · Secure · Lax)",
     !!ck1 && /HttpOnly/.test(scHdr) && /Secure/.test(scHdr) && /SameSite=Lax/.test(scHdr) && /Path=\/api\/auth-kakao/.test(scHdr) && ck1.indexOf(st1) < 0, scHdr.slice(0, 80));
  const box1 = Kk.open(ck1);
  kakaoNonce = Kk.sha256hex(box1.n);
  ok("카카오 — 카카오에는 nonce 해시만 · 원문은 쿠키 안에만", nh1 === kakaoNonce && r.body.url.indexOf(box1.n) < 0, nh1);
  r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"kakao", path:"//evil.example/x" } }), r);
  ok("카카오 — 바깥 주소로 못 돌림 (돌아갈 자리는 /my)", Kk.open(ckOf(r, "sw_kk")).p === "/my", Kk.open(ckOf(r, "sw_kk")));
  r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"google" } }), r);
  ok("카카오 — 목록 밖 공급자는 거절", r.code === 400, r);
  r = res(); await Hauth(req({ method:"POST", headers:{ origin:"https://evil.example", host:"storeway.co.kr" }, body:{ op:"oauth", provider:"kakao" } }), r);
  ok("카카오 — 다른 출처 403", r.code === 403, r);
  /* 2026-11-28 — 시험(Preview) 배포별 주소에서는 카카오로 안 보내고 브랜치 주소로 옮긴다 */
  const testRef="aaaaaaaaaaaaaaaaaaaa", liveRef=require("../api/_project_guard.js").ACTIVE_STOREWAY_REF;
  const stageEnv=ref=>{const testKey=role=>"e30."+Buffer.from(JSON.stringify({ref,role})).toString("base64url")+".fake";setEnv({SUPABASE_URL:"https://"+ref+".supabase.co",SUPABASE_ANON_KEY:testKey("anon"),SUPABASE_SERVICE_KEY:testKey("service_role")});};
  process.env.STOREWAY_PREVIEW_REF=testRef; stageEnv(testRef);
  process.env.VERCEL_ENV = "preview"; process.env.VERCEL_BRANCH_URL = "storeway-git-claude-preview-intake-test-team.vercel.app";
  const OD = { origin:"https://storeway-abc123-team.vercel.app", host:"storeway-abc123-team.vercel.app" };
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:OD, body:{ op:"oauth", provider:"kakao", path:"/my?no=SW-AB12-CD34" } }), r);
  ok("시험 — 배포별 주소면 브랜치 주소로 옮긴다 (카카오 안 감 · 쿠키 없음)", r.code === 200 && r.body.move === true &&
     r.body.url === "https://storeway-git-claude-preview-intake-test-team.vercel.app/my?no=SW-AB12-CD34&kk=1" && !ckOf(r, "sw_kk") && calls.filter(function(c){ return String(c.url).indexOf("/auth/v1/health?sw_trace=") < 0; }).length === 0, r.body);
  /* 2026-12-01 — 시험 전용 단계 표시: preview 에서만 · 단계 이름과 임의 번호만 (토큰 · 쿠키 · 코드 없음) */
  { const tr = calls.filter(function(c){ return String(c.url).indexOf("/auth/v1/health?sw_trace=") >= 0; });
    ok("시험 — 단계 표시는 이름과 번호만 싣는다", tr.length === 1 && /sw_trace=start_move&sw_id=[A-Za-z0-9]{1,12}$/.test(tr[0].url) &&
       !/authorization/i.test(JSON.stringify(tr[0].h)), tr.map(function(c){ return c.url.replace(/^https?:\/\/[^/]+/, ""); })); }
  const OB = { origin:"https://storeway-git-claude-preview-intake-test-team.vercel.app", host:"storeway-git-claude-preview-intake-test-team.vercel.app" };
  r = res(); await Hauth(req({ method:"POST", headers:OB, body:{ op:"oauth", provider:"kakao", path:"/my" } }), r);
  ok("시험 — 브랜치 주소면 그대로 카카오 (콜백도 브랜치 주소)", r.code === 200 && !r.body.move &&
     new URL(r.body.url).searchParams.get("redirect_uri") === "https://storeway-git-claude-preview-intake-test-team.vercel.app/api/auth-kakao", r.body);
  process.env.VERCEL_ENV = "production"; stageEnv(liveRef);
  r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"oauth", provider:"kakao", path:"/my" } }), r);
  ok("운영 — 옮기지 않는다 (오늘과 같음)", r.code === 200 && !r.body.move && /kauth\.kakao\.com/.test(r.body.url), r.body);
  delete process.env.VERCEL_ENV; delete process.env.VERCEL_BRANCH_URL; delete process.env.STOREWAY_PREVIEW_REF; envAll();

  /* 콜백 — 정상 */
  const CB = function(q, cookie){ return req({ method:"GET", query:q, headers:{ host:"storeway.co.kr", cookie: cookie || "" } }); };
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  const kb = new URLSearchParams(kTok || "");
  ok("콜백 — 코드를 서버에서 바꾼다 (client_secret · 같은 redirect_uri)", kb.get("client_secret") === KSEC && kb.get("redirect_uri") === "https://storeway.co.kr/api/auth-kakao" && kb.get("code") === "CODE-abcdefgh", kTok);
  ok("콜백 — Supabase id_token 로그인 (provider kakao · nonce 원문)", sbBody && sbBody.provider === "kakao" && sbBody.id_token && sbBody.nonce === box1.n && crypto.createHash("sha256").update(sbBody.nonce).digest("hex") === nh1, sbBody);
  ok("콜백 — 토큰 없는 원래 주소로 303", r.code === 303 && r.headers.location === "https://storeway.co.kr/startup?i=cafe", r.headers.location);
  ok("콜백 — 주소 · 응답에 ID · 액세스 · 리프레시 토큰 · 코드가 없다",
     [KID, KAT, "KREF", SACC, SREF, "CODE-abcdefgh"].every(t => allOut(r).indexOf(t) < 0) && allOut(r).indexOf("eyJ") < 0, allOut(r));
  const ses = ckOf(r, "sw_ks"), flag = ckOf(r, "sw_kt");
  const sch = [].concat(r.headers["set-cookie"] || []).join(" | ");
  ok("콜백 — state 쿠키를 지우고 · 세션은 잠근 httpOnly 쿠키(Path=/api/auth) · 표시만 읽힘",
     ckOf(r, "sw_kk") === "" && !!ses && ses.indexOf(SACC) < 0 && /sw_ks=[^;]+; Path=\/api\/auth; Max-Age=120; HttpOnly/.test(sch) && flag === "1" && !/sw_kt=1; Path=\/; Max-Age=120; HttpOnly/.test(sch), sch.slice(0, 200));
  ok("콜백 — 브라우저 쪽 응답에 Referrer 를 안 남김", r.headers["referrer-policy"] === "no-referrer", r.headers);
  /* 재사용 — 같은 state 로 다시 오면 쿠키가 지워져 있어 거절 */
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, ""), r);
  ok("콜백 — 재사용(쿠키 없음) 거절 · 카카오 · Supabase 안 부름", r.code === 303 && /error=server_error/.test(r.headers.location) && calls.length === 0, [r.headers.location, calls.length]);
  /* state 위조 */
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:"forged-state" }, "sw_kk=" + ck1), r);
  ok("콜백 — state 불일치 거절 · 바깥 요청 0", /error=server_error/.test(r.headers.location) && calls.length === 0, r.headers.location);
  /* 쿠키 위조 · 변조 */
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1.slice(0, -4) + "AAAA"), r);
  ok("콜백 — 변조된 쿠키 거절", /error=server_error/.test(r.headers.location) && calls.length === 0, r.headers.location);
  /* 만료 */
  const old = Kk.seal(Object.assign({}, box1, { x: Date.now() - 1 }));
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + old), r);
  ok("콜백 — 만료된 state 거절", /error=server_error/.test(r.headers.location) && calls.length === 0, r.headers.location);
  /* nonce 불일치 (id_token 바꿔치기) */
  kmock({ badNonce:true }); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  ok("콜백 — id_token 의 nonce 불일치 거절 · Supabase 안 부름", /error=server_error/.test(r.headers.location) && !calls.some(c => /grant_type=id_token/.test(c.url)), r.headers.location);
  /* 가짜 토큰 — Supabase 가 거절하면 로그인 안 됨 */
  kmock({ sbfail:true }); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  ok("콜백 — Supabase 가 토큰을 거절하면 세션 쿠키를 안 만든다", /error=server_error/.test(r.headers.location) && !ckOf(r, "sw_ks"), r.headers);
  ok("콜백 — 끊긴 자리를 꼬리표로 (supabase · 토큰 · 값 없음)", /&kk_why=supabase$/.test(r.headers.location), r.headers.location);
  kmock({ kfail:true }); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  ok("콜백 — 카카오 토큰 교환 실패는 kk_why=token", /&kk_why=token$/.test(r.headers.location) && !ckOf(r, "sw_ks"), r.headers.location);
  /* 사용자가 동의 화면에서 취소 */
  kmock(); r = res(); await Hcb(CB({ error:"access_denied", state:st1 }, "sw_kk=" + ck1), r);
  ok("콜백 — 취소하면 원래 화면에 ?error=access_denied · 바깥 요청 0", r.headers.location === "https://storeway.co.kr/startup?i=cafe&error=access_denied&kk_why=kakao" && calls.length === 0, r.headers.location);
  /* 로그에 토큰이 안 남는다 */
  const logs = []; const cw = console.warn, cl = console.log, ce = console.error;
  console.warn = function(){ logs.push([].join.call(arguments, " ")); }; console.error = console.warn;
  kmock({ sbfail:true }); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  kmock(); r = res(); await Hcb(CB({ code:"CODE-abcdefgh", state:st1 }, "sw_kk=" + ck1), r);
  console.warn = cw; console.error = ce; console.log = cl;
  ok("콜백 — 로그에 코드 · 토큰 · 키가 없다", logs.length >= 1 && [KSEC, KAT, SACC, SREF, "CODE-abcdefgh", box1.n, ANON, SVC].every(t => logs.join("|").indexOf(t) < 0), logs);

  /* take — 한 번만 */
  r = res(); await Hauth(req({ method:"POST", headers:Object.assign({ cookie:"sw_ks=" + ses + "; sw_kt=1" }, O), body:{ op:"take" } }), r);
  ok("take — 세션을 본문으로 한 번 건넨다", r.code === 200 && r.body.access_token === SACC && r.body.refresh_token === SREF && !r.body.user, r.body);
  ok("take — 쿠키 둘 다 지움", ckOf(r, "sw_ks") === "" && ckOf(r, "sw_kt") === "", r.headers["set-cookie"]);
  r = res(); await Hauth(req({ method:"POST", headers:O, body:{ op:"take" } }), r);
  ok("take — 두 번째(쿠키 없음)는 401", r.code === 401 && !r.body.access_token, r);
  r = res(); await Hauth(req({ method:"POST", headers:Object.assign({ cookie:"sw_ks=" + Kk.seal({ a:SACC, x:Date.now() - 1 }) }, O), body:{ op:"take" } }), r);
  ok("take — 만료된 세션 쿠키는 401", r.code === 401, r);
  r = res(); await Hauth(req({ method:"POST", headers:{ origin:"https://evil.example", host:"storeway.co.kr", cookie:"sw_ks=" + ses }, body:{ op:"take" } }), r);
  ok("take — 다른 출처 403", r.code === 403 && !(r.body || {}).access_token, r);

  r = res(); await Hsession(req({ method:"GET" }), r);
  ok("세션 — 켜져 있으면 kakao:true", r.body.kakao === true, r.body);
  setK(false);
  r = res(); await Hsession(req({ method:"GET" }), r);
  ok("세션 — 꺼져 있으면 kakao:false", r.body.kakao === false, r.body);
  calls = []; r = res(); await Hauth(req({ method:"POST", headers:Object.assign({ authorization:"Bearer " + TOK }, O), body:{ op:"logout" } }), r);
  ok("나가기 — 그 사람 토큰으로 알림", r.code === 200 && calls.length === 1 && calls[0].h.authorization === "Bearer " + TOK, calls);
}

console.log("\n── 시간 제한 (두 층이 같은 8초)");
{
  ok("로그인 확인 8초", A.AUTH_TIMEOUT === 8000, A.AUTH_TIMEOUT);
  ok("DB 8초",        D.DB_TIMEOUT === 8000, D.DB_TIMEOUT);
  /* ⚠️ 화면의 20초 안에 들어와야 합니다 — 로그인 확인과 DB 를 연달아
     부르는 길이 있으니 둘을 더해도 20초 안쪽이라야 합니다 */
  ok("둘을 더해도 화면의 20초 안쪽", A.AUTH_TIMEOUT + D.DB_TIMEOUT < 20000,
     A.AUTH_TIMEOUT + D.DB_TIMEOUT);
}

console.warn = realWarn; console.error = realErr;
console.log("\n" + (bad ? "❌ " + bad + "/" + ran + " 실패" : "✅ " + ran + "개 전부 통과") + "\n");
process.exit(bad ? 1 : 0);

})().catch(function(e){
  console.warn = realWarn; console.error = realErr;
  console.log("\n❌ 검사가 도중에 멈췄습니다 — " + (e && e.stack || e));
  process.exit(1);
});
