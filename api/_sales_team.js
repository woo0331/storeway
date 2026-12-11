const { session } = require("./_auth.js");
const { dbInsert, dbSelectAs, callAs } = require("./_db.js");
const { clean, fromOurPages } = require("./_send.js");

const TABLE = "sales_team_application";
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

module.exports = async function salesTeam(req, res){
  res.setHeader("Cache-Control", "private, no-store");
  if(req.method === "POST"){
    if(!fromOurPages(req)) return res.status(403).json({ error:"사이트에서 다시 신청해 주세요." });
    const body = req.body || {};
    const id = String(body.id || "");
    const name = clean(body.name, 40);
    const phone = String(body.phone || "").replace(/[^0-9]/g, "");
    const region = clean(body.region, 40);
    const plan = clean(body.plan, 500);
    if(!UUID.test(id) || !name || !/^01[016789][0-9]{7,8}$/.test(phone) || !region || !plan || body.agree !== true){
      return res.status(400).json({ error:"이름, 휴대폰, 활동 지역, 활동 계획과 동의 여부를 확인해 주세요." });
    }
    const saved = await dbInsert(TABLE, { id, name, phone, region, plan, agreed_at:new Date().toISOString() });
    if(saved.ok && saved.row) return res.status(201).json({ ok:true });
    if(saved.status === 409) return res.status(200).json({ ok:true });
    return res.status(503).json({ error:"지금 접수하지 못했습니다. 입력한 내용을 유지했으니 잠시 후 다시 시도해 주세요." });
  }

  if(req.method !== "GET" && req.method !== "DELETE"){
    res.setHeader("Allow", "GET, POST, DELETE");
    return res.status(405).json({ error:"지원하지 않는 요청입니다." });
  }
  const auth = await session(req);
  if(!auth.ok) return res.status(401).json({ error:"관리자 로그인이 필요합니다." });
  if(auth.role !== "admin") return res.status(403).json({ error:"관리자만 확인할 수 있습니다." });
  if(req.method === "DELETE"){
    if(!fromOurPages(req)) return res.status(403).json({ error:"관리자 화면에서 다시 시도해 주세요." });
    const id = String(req.query && req.query.id || "");
    if(!UUID.test(id)) return res.status(400).json({ error:"신청을 확인해 주세요." });
    const deleted = await callAs(auth.token, "DELETE", "/"+TABLE+"?id=eq."+encodeURIComponent(id));
    return deleted.ok ? res.status(200).json({ ok:true }) : res.status(502).json({ error:"신청을 삭제하지 못했습니다." });
  }
  const result = await dbSelectAs(auth.token, TABLE, "?select=id,name,phone,region,plan,created_at&order=created_at.desc&limit=50");
  if(!result.ok) return res.status(502).json({ error:"재택 영업팀 신청을 불러오지 못했습니다." });
  return res.status(200).json({ applications: result.rows });
};
