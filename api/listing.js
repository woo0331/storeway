/* ════════════════════════════════════════════════════════════════════
   /api/listing — 매물 검수 → 공개 (2026-12-02 대표 지시 4번 · 초안 DRAFT-0089)

     GET  ?kind=store|asset     공개 목록 (state='live' 만 · 대표 사진 하나)
     GET  ?id=<slug>            공개 매물 하나 (운영자가 고른 사진만)
     GET  ?r=<접수 id>          [직원 · 관리자] 그 접수로 만든 매물 (없으면 null)
     POST {op:"publish", p}     [직원 · 관리자] 공개하기 / 다시 공개 → publish_storeway_listing
     POST {op:"state", id, state, why}  [직원 · 관리자] 숨기기 · 다시 공개 → set_storeway_listing_state

   ⚠️⚠️ **공개 응답에는 칸을 손으로 적은 것만 나갑니다** (PUB). 연락처 · 성함 · 상세 주소는
   표에 아예 없고, 접수(request)의 칸은 공개 응답에 한 칸도 섞지 않습니다.
   ⚠️⚠️ **사진은 운영자가 고른 것만** 서명된 주소로 냅니다 (listing_photo). 원본 첨부 전체
   (request_photo)를 내지 않습니다 — 버킷 경로도 내려보내지 않습니다.
   ⚠️ 표가 없는 DB(초안을 안 돌린 곳)에서는 ready:false — 화면은 정적 목록(AM_STORES)만 씁니다.
   ⚠️ 쓰기는 그 사람의 토큰으로 문을 부릅니다 (dbRpc) — 직원인지는 DB 가 my_role() 로 정합니다.
   ⚠️ STOREWAY_ACCOUNTS_OPEN 이 아니면 DB 를 두드리지 않습니다 (api/_open.js · 운영 점검본).
   ════════════════════════════════════════════════════════════════════ */

const { authReady, bearer, session } = require("./_auth.js");
const { dbReady, dbSelect, dbSelectAs, dbRpc, dbWhy, DB_TIMEOUT } = require("./_db.js");
const up = require("./upload.js");
const { accountsOpen } = require("./_open.js");

const PUB = "slug,kind,title,industry,region,gu,deal,pyeong,deposit,rent,premium,equip_cost,since,want_at," +
            "with_equip,sales,item,brand,year,qty,price,cond,body,cover_photo,published_at";

function origin(){ return String(process.env.SUPABASE_URL || "").trim().replace(/\/+$/, ""); }
const isId = function(x){ return /^[0-9a-fA-F-]{36}$/.test(String(x || "")); };
const isSlug = function(x){ return /^L[0-9a-f]{12}$/.test(String(x || "")); };

/* 보기 주소 — upload.js 와 같은 규칙 (service key 는 내려가지 않습니다) */
async function viewUrl(p){
  const ctl = new AbortController();
  const timer = setTimeout(function(){ ctl.abort(); }, DB_TIMEOUT);
  try{
    const r = await fetch(origin() + "/storage/v1/object/sign/" + up.bucket() + "/" + p, {
      method:"POST", signal:ctl.signal,
      headers:{ "content-type":"application/json",
                "authorization":"Bearer " + String(process.env.SUPABASE_SERVICE_KEY).trim() },
      body: JSON.stringify({ expiresIn: 3600 })
    });
    if(!r.ok) return "";
    const d = await r.json().catch(function(){ return null; });
    const rel = d && (d.signedURL || d.signedUrl || d.url);
    return rel ? origin() + "/storage/v1" + (String(rel).charAt(0) === "/" ? "" : "/") + rel : "";
  }catch(e){ return ""; }finally{ clearTimeout(timer); }
}

/* 2026-12-03 — 세 갈래로 가릅니다.
     "off"  설정이 없는 배포 (계정 · DB · 버킷 중 하나라도 없음) → ready:false (정적 목록만 · 실패 아님)
     "no"   설정은 있는데 초안(DRAFT-0089) 표가 아직 없음        → ready:false (공개 기능 꺼짐 · 실패 아님)
     "err"  설정된 DB 가 대답하지 않거나 거절함                   → 502 (화면은 '불러오지 못함' · 0건이라 하지 않음)
   ⚠️⚠️ 전에는 조회 실패도 false 로 떨어져 화면이 '등록된 매물 0건' 으로 말했습니다 (실패를 0 으로). */
function listingConfigured(){ return !!(accountsOpen() && dbReady() && up.bucket()); }
async function tableReady(){
  if(!listingConfigured()) return "off";
  const q = await dbSelect("storeway_listing", "?select=slug&limit=0");
  if(q.ok) return "yes";
  if(/\bdb 404\b|PGRST205|42P01|does not exist|Could not find the table/.test(String(q.why || ""))) return "no";
  console.warn("[listing] 표 확인 실패 — " + dbWhy(q.why));
  return "err";
}

/* 고른 사진 → 서명 주소 (대표 사진이 맨 앞) */
async function photosOf(row, onlyCover){
  const lp = (row.storeway_listing_photo || []).slice().sort(function(a, b){ return a.sort - b.sort; });
  const want = onlyCover ? lp.filter(function(x){ return x.photo_id === row.cover_photo; }).slice(0, 1) : lp;
  const out = [];
  for(const x of want){
    const path = x.request_photo && x.request_photo.path;
    if(!path) continue;
    const u = await viewUrl(path);
    if(u) out.push(u);
  }
  return out;
}

function clean(row, imgs){
  const o = {};
  PUB.split(",").forEach(function(k){ if(k !== "cover_photo" && row[k] != null) o[k] = row[k]; });
  o.images = imgs;
  return o;
}

const realHandler = async function handler(req, res){
  res.setHeader("cache-control", "no-store");
  const st = await tableReady();
  const ready = st === "yes";

  if(req.method === "GET"){
    if(st === "err") return res.status(502).json({ ready:true, error:"지금 불러오지 못했습니다" });
    if(!ready) return res.status(200).json({ ready:false });
    const r = String((req.query && req.query.r) || "").trim();
    if(r){
      /* 직원 — 그 접수의 매물 (상태 · 고른 사진 id) */
      if(!isId(r)) return res.status(400).json({ error:"접수를 찾을 수 없습니다" });
      if(!authReady() || !bearer(req)) return res.status(401).json({ error:"로그인이 필요합니다" });
      const s = await session(req);
      if(!s.ok) return res.status(401).json({ error:"로그인이 필요합니다" });
      if(["staff", "admin"].indexOf(s.role) < 0) return res.status(403).json({ error:"직원 · 관리자만 볼 수 있습니다" });
      /* ⚠️ 접수에서는 **연락처 · 성함 · 원문(body)을 안 가져옵니다** — 공개 문구를 고르는 데 필요한
         조건(detail)과 사진 id 까지입니다. 연락처는 '연락처 보기'(열람 기록)로만 엽니다. */
      const rq = await dbSelectAs(s.token, "request",
        "?select=" + encodeURIComponent("id,no,form,cat,industry,region,gu,detail,listing_state,request_photo(id,mime,bytes,created_at)") +
        "&id=eq." + encodeURIComponent(r) + "&limit=1");
      const q = await dbSelectAs(s.token, "storeway_listing",
        "?select=" + encodeURIComponent("id,state," + PUB + ",storeway_listing_photo(photo_id,sort)") +
        "&request_id=eq." + encodeURIComponent(r) + "&limit=1");
      if(!q.ok || !rq.ok){ console.warn("[listing] " + dbWhy((q.ok ? rq : q).why)); return res.status(502).json({ error:"지금 불러오지 못했습니다" }); }
      if(!rq.rows[0] || rq.rows[0].form !== "sell") return res.status(404).json({ error:"매물 등록 접수가 아닙니다" });
      return res.status(200).json({ ready:true, request: rq.rows[0], listing: q.rows[0] || null });
    }

    const id = String((req.query && req.query.id) || "").trim();
    const kind = String((req.query && req.query.kind) || "").trim();
    const sel = PUB + ",storeway_listing_photo(photo_id,sort,request_photo(path))";
    let qs = "?select=" + encodeURIComponent(sel) + "&state=eq.live";
    if(id){
      if(!isSlug(id)) return res.status(404).json({ ready:true, error:"매물을 찾을 수 없습니다" });
      qs += "&slug=eq." + id + "&limit=1";
    }else{
      if(kind === "store" || kind === "asset") qs += "&kind=eq." + kind;
      qs += "&order=published_at.desc&limit=200";
    }
    const q = await dbSelect("storeway_listing", qs);
    if(!q.ok){ console.warn("[listing] " + dbWhy(q.why)); return res.status(502).json({ ready:true, error:"지금 불러오지 못했습니다" }); }
    if(id){
      const row = q.rows[0];
      if(!row) return res.status(404).json({ ready:true, error:"매물을 찾을 수 없습니다" });
      return res.status(200).json({ ready:true, listing: clean(row, await photosOf(row, false)) });
    }
    const out = [];
    for(const row of q.rows) out.push(clean(row, await photosOf(row, true)));
    return res.status(200).json({ ready:true, listings: out });
  }

  if(req.method !== "POST"){
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error:"GET 또는 POST 로 보내 주세요" });
  }
  if(!ready) return res.status(503).json({ error:"지금은 매물을 공개할 수 없습니다" });
  if(!authReady() || !bearer(req)) return res.status(401).json({ error:"로그인이 필요합니다" });
  const s = await session(req);
  if(!s.ok) return res.status(401).json({ error:"로그인이 필요합니다" });
  let b = req.body;
  if(typeof b === "string"){ try{ b = JSON.parse(b); }catch(e){ b = null; } }
  if(!b || typeof b !== "object" || Array.isArray(b)) return res.status(400).json({ error:"내용을 읽을 수 없습니다" });
  if(b.op==="feedback"){
    const action=b.action,payload=b.payload||{};
    if(!["mine","queue","submit","resolve"].includes(action)||!payload||typeof payload!=="object"||Array.isArray(payload)||JSON.stringify(payload).length>3000)
      return res.status(400).json({error:"입력 내용을 확인해 주세요"});
    if(["queue","resolve"].includes(action)&&!["staff","admin"].includes(s.role))
      return res.status(403).json({error:"권한이 없습니다"});
    const result=await dbRpc(s.token,"owner_listing_feedback",{action,payload});
    if(!result.ok){
      const err=String(result.why||"");
      if(/rate limit/.test(err))return res.status(429).json({error:"오늘 처리할 수 있는 요청 수를 초과했습니다"});
      if(/forbidden|42501/.test(err))return res.status(403).json({error:"이 작업을 할 권한이 없습니다"});
      if(/22023|invalid input|unavailable/.test(err))return res.status(400).json({error:"매물 상태와 입력 내용을 확인해 주세요"});
      return res.status(503).json({error:"지금은 처리할 수 없습니다. 잠시 뒤 다시 시도해 주세요"});
    }
    return res.status(200).json(result.data||{});
  }
  if(["staff", "admin"].indexOf(s.role) < 0) return res.status(403).json({ error:"직원 · 관리자만 공개할 수 있습니다" });

  let r;
  if(b.op === "publish"){
    const p = b.p || {};
    if(!isId(p.request)) return res.status(400).json({ error:"접수를 찾을 수 없습니다" });
    if(!String(p.title || "").trim()) return res.status(400).json({ error:"공개 제목을 적어 주세요" });
    r = await dbRpc(s.token, "publish_storeway_listing", { p:p });
  }else if(b.op === "state"){
    if(!isId(b.id) || ["live", "hidden"].indexOf(b.state) < 0) return res.status(400).json({ error:"내용을 읽을 수 없습니다" });
    r = await dbRpc(s.token, "set_storeway_listing_state", { p_listing:b.id, p_state:b.state, p_why:String(b.why || "").slice(0, 200) || null });
  }else{
    return res.status(400).json({ error:"모르는 동작입니다" });
  }
  if(!r.ok){
    /* DB 의 사람 말 거절('listing: …')만 화면에 냅니다 */
    const m = String(r.why || "").match(/listing: ([^"\\]{1,120})/);
    if(!m) console.warn("[listing] " + dbWhy(r.why));
    return res.status(400).json({ error: m ? m[1] : "처리하지 못했습니다" });
  }
  return res.status(200).json({ ok:true, result:r.data || null });
};

module.exports = realHandler;

module.exports.listingConfigured = listingConfigured;
