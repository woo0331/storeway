/* /api/auth — 로그인 메일 · 토큰 갱신 · 나가기를 서버가 대신 전합니다 (W03).

   ⚠️⚠️ 왜 대신 전하나 — W00 조사에서 찾은 고장입니다. js/auth.js 가 브라우저에서
   SUPABASE_URL/auth/v1/... 로 **직접** 보내는데, vercel.json 의 CSP 가
   connect-src 'self' 라 운영에서 매직링크 · 갱신 · 나가기가 전부 거절됩니다.
   CSP 를 넓히지 않고 같은 출처의 이 주소를 지나게 합니다.

   ⚠️ 받는 일은 셋뿐입니다 (OPS). 그 밖의 경로로 넘기지 않습니다 — 아무 경로나
   넘겨 주면 이 주소가 공개 키로 Supabase 를 두드리는 열린 중계기가 됩니다.
   ⚠️ 우리 화면에서 온 요청만 받습니다 (fromOurPages).
   ⚠️ 돌아올 자리(redirect)는 **요청이 들어온 출처 + 경로**로만 만듭니다 —
   바깥 주소를 받으면 남의 사이트로 로그인 링크를 보내는 길이 열립니다.
   ⚠️ 메일 · 토큰을 로그에 남기지 않습니다. 응답에는 토큰 셋만 실립니다(갱신일 때).
   ⚠️ STOREWAY_ACCOUNTS_OPEN 이 꺼져 있으면 점검본입니다 (api/_open.js). */
const { authReady } = require("./_auth.js");
const { fromOurPages } = require("./_send.js");
const { accountsOpen, closed } = require("./_open.js");

const OPS = { otp:1, refresh:1, logout:1, oauth:1, take:1, trace:1, leave_check:1, leave:1 };
const { session } = require("./_auth.js");
const { dbRpc, dbReady } = require("./_db.js");
const LEAVE_WHY = { done:1, closed:1, other_site:1, privacy:1, hard:1, etc:1 };
const K = require("./_kakao.js");
/* 2026-11-18 카카오 간편 로그인 — Supabase Auth 의 kakao 공급자를 그대로 씁니다.
   ⚠️ 켜는 것은 둘 다 필요합니다: STOREWAY_ACCOUNTS_OPEN=1(계정 스위치 · 재사용) +
   AUTH_KAKAO=1(Supabase 대시보드에서 Kakao 공급자를 켜 두었다는 운영자 표시).
   AUTH_KAKAO 가 없으면 화면에 카카오 단추가 안 나오고 여기서도 거절합니다.
   ⚠️ 공급자는 이 목록뿐입니다 — 아무 이름이나 넘기면 열린 중계기가 됩니다. */
const PROVIDERS = { kakao:1 };
/* 2026-11-25 — 이메일을 요청하지 않는 OpenID Connect 길로 바꿨습니다 (api/_kakao.js).
   AUTH_KAKAO=1 + KAKAO_REST_KEY + KAKAO_CLIENT_SECRET + 쿠키 열쇠가 다 있어야 켜집니다. */
function kakaoOn(){ return authReady() && K.oidcReady(); }
const TIMEOUT = 8000;

function env(n){ const v = process.env[n]; return (typeof v === "string" && v.trim()) ? v.trim() : ""; }
function base(){ return env("SUPABASE_URL").replace(/\/+$/, ""); }

async function call(path, init){
  const ctl = new AbortController();
  const t = setTimeout(function(){ ctl.abort(); }, TIMEOUT);
  try{
    const r = await fetch(base() + path, Object.assign({}, init, { signal: ctl.signal }));
    const text = await r.text().catch(function(){ return ""; });
    let data = null; if(text){ try{ data = JSON.parse(text); }catch(e){} }
    return { status:r.status, ok:r.ok, data:data };
  }catch(e){ return { status:0, ok:false, data:null }; }
  finally{ clearTimeout(t); }
}

function redirectFor(req, path){
  const origin = req.headers.origin || "";
  let p = String(path || "/");
  if(p.charAt(0) !== "/" || p.charAt(1) === "/" || p.indexOf("\\") >= 0) p = "/my";
  return origin + p.split("#")[0].slice(0, 200);
}

module.exports = async function handler(req, res){
  res.setHeader("Cache-Control", "no-store");
  if(req.method !== "POST"){ res.setHeader("Allow", "POST"); return res.status(405).json({ error:"POST 로 보내 주세요" }); }
  if(!accountsOpen()) return closed(res);
  if(!fromOurPages(req)) return res.status(403).json({ error:"이 화면에서만 쓸 수 있습니다" });
  if(!authReady()) return res.status(503).json({ error:"지금은 로그인할 수 없습니다" });
  const b = (req.body && typeof req.body === "object") ? req.body : {};
  const op = String(b.op || "");
  if(!OPS[op]) return res.status(400).json({ error:"허용되지 않은 요청입니다" });
  const key = env("SUPABASE_ANON_KEY");

  /* 2026-12-01 시험 전용 — 화면 쪽 단계 표시를 받아 시험 Supabase 접근 로그에 넘깁니다 (api/_kakao.js trace).
     ⚠️ preview 가 아니면 trace 가 아무 일도 안 합니다. ⚠️ 단계 이름 · 번호만 (글자를 깎습니다). */
  /* ── 2026-12-10 회원 탈퇴 (db/migrations/0092_storeway_leave.sql) ─────────────
     ① leave_check — 진행 중인 건 수만 돌려줍니다 (그 사람의 토큰으로 · RLS · auth.uid()).
     ② leave — leave_storeway() 로 막을 것을 거르고 인수인계 것만 정리한 뒤(0092),
        다른 서비스에 남은 것이 없을 때만 **service key 로** auth.users 를 지웁니다.
     ⚠️⚠️ 지울 계정은 **토큰에서만** 옵니다 — 요청이 보낸 아이디를 쓰지 않습니다.
     ⚠️ 카카오 "연결 끊기" 는 KAKAO_ADMIN_KEY 가 있을 때만 합니다. 실패해도 탈퇴는 됩니다
        (우리 쪽 계정은 이미 지워졌고, 다시 로그인하면 **새 회원**으로 들어옵니다).
     ⚠️ 로그에 토큰 · 아이디 · 이메일을 남기지 않습니다. */
  if(op === "leave_check" || op === "leave"){
    const who = await session(req);
    if(!who.ok) return res.status(401).json({ error:"다시 로그인해 주세요" });
    if(op === "leave_check"){
      const c = await dbRpc(who.token, "leave_check", {});
      if(!c.ok) return res.status(503).json({ error:"지금은 확인하지 못했습니다. 잠시 뒤 다시 시도해 주세요" });
      return res.status(200).json(c.data || {});
    }
    const why = String(b.reason || "");
    if(!LEAVE_WHY[why]) return res.status(400).json({ error:"탈퇴 이유를 골라 주세요" });
    if(b.confirm !== true) return res.status(400).json({ error:"안내를 확인했다고 표시해 주세요" });
    const svc = env("SUPABASE_SERVICE_KEY");
    if(!svc || !dbReady()) return res.status(503).json({ error:"지금은 탈퇴를 처리하지 못합니다. 운영자에게 문의해 주세요" });
    const p = await dbRpc(who.token, "leave_storeway", { p_reason: why });
    if(!p.ok){
      const m = /leave: ([^"\\]+)/.exec(String(p.why || p.error || ""));
      return res.status(m ? 409 : 503).json({ error: m ? m[1] : "지금은 탈퇴를 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요" });
    }
    const id = encodeURIComponent(who.sub);
    const sh = { apikey:svc, authorization:"Bearer " + svc };
    /* ⚠️⚠️ 운영 DB 는 골프올인원과 로그인(auth.users)을 같이 씁니다 (0092 머리말).
       다른 서비스에 이 사람의 것이 남아 있으면(other) 로그인 계정은 **지우지 않고**
       모든 기기의 로그인만 끊습니다. 인수인계 쪽 정리는 leave_storeway() 가 이미 했습니다. */
    const other = !(p.data && p.data.other === false);
    if(other){
      await call("/auth/v1/logout?scope=global", { method:"POST", headers:{ apikey:env("SUPABASE_ANON_KEY"), authorization:"Bearer " + who.token } });
      return res.status(200).json({ ok:true, kept:true });
    }
    /* 카카오 계정 번호는 지우기 **전에** 읽어 둡니다 */
    let kakaoId = "";
    if(env("KAKAO_ADMIN_KEY")){
      const u = await call("/auth/v1/admin/users/" + id, { method:"GET", headers:sh });
      const ids = (u.ok && u.data && u.data.identities) || [];
      for(const x of ids){ if(x && x.provider === "kakao"){ kakaoId = String((x.identity_data && x.identity_data.sub) || x.id || ""); } }
    }
    const d = await call("/auth/v1/admin/users/" + id, { method:"DELETE", headers:sh });
    if(!d.ok) return res.status(503).json({ error:"탈퇴를 마치지 못했습니다. 잠시 뒤 다시 시도해 주세요" });
    if(kakaoId && /^[0-9]{1,20}$/.test(kakaoId)){
      try{
        const ctl = new AbortController(); const t = setTimeout(function(){ ctl.abort(); }, TIMEOUT);
        await fetch("https://kapi.kakao.com/v1/user/unlink", { method:"POST", signal:ctl.signal,
          headers:{ authorization:"KakaoAK " + env("KAKAO_ADMIN_KEY"), "content-type":"application/x-www-form-urlencoded" },
          body:"target_id_type=user_id&target_id=" + kakaoId }).catch(function(){});
        clearTimeout(t);
      }catch(e){}
    }
    return res.status(200).json({ ok:true, kept:false });
  }

  if(op === "trace"){
    await K.trace("c_" + String(b.s || ""), b.id);
    return res.status(200).json({ ok:true });
  }

  if(op === "otp"){
    const to = String(b.email || "").trim();
    if(!/^[^@\s]{1,64}@[^@\s.]+(\.[^@\s]+)+$/.test(to) || to.length > 200)
      return res.status(400).json({ error:"메일 주소를 확인해 주세요" });
    const query = new URLSearchParams({ redirect_to: redirectFor(req, b.path) });
    const r = await call("/auth/v1/otp?" + query.toString(), { method:"POST",
      headers:{ "content-type":"application/json", apikey:key },
      body: JSON.stringify({ email:to }) });
    /* ⚠️ 메일이 있는지 없는지를 갈라서 말하지 않습니다 */
    if(r.ok) return res.status(200).json({ ok:true });
    if(r.status === 429) return res.status(429).json({ error:"조금 뒤에 다시 눌러 주세요." });
    return res.status(502).json({ error:"지금 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요." });
  }

  if(op === "oauth"){
    const pv = String(b.provider || "");
    if(!PROVIDERS[pv] || !kakaoOn()) return res.status(400).json({ error:"지금은 이 방법으로 로그인할 수 없습니다" });
    /* ⚠️⚠️ Supabase 의 authorize 를 안 씁니다 — 그쪽은 account_email 을 고정으로 넣습니다.
       카카오 인가 주소를 직접 만들고(scope 에 이메일 없음), state · nonce 는 잠근 쿠키에 둡니다.
       돌아올 자리는 들어온 출처 + 경로만 (바깥 주소로 못 보냅니다). */
    /* 2026-11-28 — 시험(Preview)에서는 **브랜치 주소에서만** 카카오로 보냅니다.
       Vercel 의 "Visit" 는 배포마다 다른 주소(storeway-<해시>-…)를 엽니다. 그 주소는
       카카오 앱의 Redirect URI 에 등록돼 있지 않아 카카오가 자기 화면에서 멈추고
       (KOE006) 콜백 · Supabase 까지 아무것도 오지 않습니다. 그때는 브랜치 주소
       (VERCEL_BRANCH_URL · Vercel 이 넣는 값)로 옮겨 그 자리에서 다시 시작합니다.
       ⚠️ 운영(VERCEL_ENV=production)과 값이 없을 때는 오늘과 같습니다. */
    const br = K.env("VERCEL_BRANCH_URL").toLowerCase();
    if(K.env("VERCEL_ENV") === "preview" && /^[a-z0-9.-]+$/.test(br)){
      let h = ""; try{ h = new URL(req.headers.origin || "").host.toLowerCase(); }catch(e){}
      if(h && h !== br){
        const p = K.safePath(b.path);
        await K.trace("start_move", K.traceId());
        return res.status(200).json({ move:true, url:"https://" + br + p + (p.indexOf("?") >= 0 ? "&" : "?") + "kk=1" });
      }
    }
    const st = K.startAuth(req.headers.origin || "", b.path, b.tid);
    await K.trace("start", st.tid);
    res.setHeader("Set-Cookie", st.cookie);
    return res.status(200).json({ url: st.url });
  }

  if(op === "take"){
    /* 콜백이 담아 둔 세션을 **한 번만** 건넵니다 — 응답 본문으로만 (주소 · 로그 아님).
       ⚠️ 받든 못 받든 쿠키를 지웁니다 (두 번째는 빈손). */
    const box = K.open(K.cookies(req)[K.C_SESS]);
    res.setHeader("Set-Cookie", [K.clearCookie(K.C_SESS, "/api/auth", true), K.clearCookie(K.C_FLAG, "/", false)]);
    if(!box || !(box.x > Date.now()) || !box.a){
      await K.trace(!box ? "take_nobox" : !(box.x > Date.now()) ? "take_expired" : "take_empty", box && box.t);
      return res.status(401).json({ error:"다시 로그인해 주세요" });
    }
    await K.trace("take_ok", box.t);
    return res.status(200).json({ access_token:box.a, refresh_token:box.r || "", expires_in:box.e || 3600 });
  }

  if(op === "refresh"){
    const rt = String(b.refresh_token || "");
    if(!/^[A-Za-z0-9._~+/=-]{8,600}$/.test(rt)) return res.status(400).json({ error:"다시 로그인해 주세요" });
    const r = await call("/auth/v1/token?grant_type=refresh_token", { method:"POST",
      headers:{ "content-type":"application/json", apikey:key },
      body: JSON.stringify({ refresh_token: rt }) });
    if(!r.ok || !r.data || !r.data.access_token) return res.status(401).json({ error:"다시 로그인해 주세요" });
    /* 화면이 쓰는 셋만 돌려줍니다 (user 객체 등은 싣지 않습니다) */
    return res.status(200).json({ access_token:r.data.access_token,
      refresh_token:r.data.refresh_token || "", expires_in:r.data.expires_in || 3600 });
  }

  /* logout */
  const h = String(req.headers.authorization || "");
  const m = h.match(/^Bearer\s+([A-Za-z0-9._~+/-]+=*)$/);
  if(m) await call("/auth/v1/logout", { method:"POST", headers:{ apikey:key, authorization:"Bearer " + m[1] } });
  return res.status(200).json({ ok:true });
};

module.exports.kakaoOn = kakaoOn;
