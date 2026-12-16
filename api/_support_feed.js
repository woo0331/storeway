"use strict";

const { timingSafeEqual } = require("node:crypto");
const { dbSelect, dbCallService } = require("./_db");

function authorized(req){
  const secret = process.env.CRON_SECRET;
  if(!secret) return false;
  const given = Buffer.from(req.headers.authorization || "");
  const expected = Buffer.from("Bearer " + secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function officialItems(body){
  const payload = body?.jsonArray?.item ?? body?.jsonArray ?? body;
  if(!Array.isArray(payload) || !payload.length) throw new Error("invalid feed");
  const unique = new Map();
  for(const entry of payload){
    const id = String(entry?.pblancId || entry?.seq || "");
    const title = String(entry?.pblancNm || entry?.title || "").trim();
    if(!/^PBLN_\d+$/.test(id) || !title || !(entry.pblancUrl || entry.link)) continue;
    let url;
    try { url = new URL(entry.pblancUrl || entry.link, "https://www.bizinfo.go.kr"); } catch(e) { continue; }
    if(url.protocol !== "https:" || !["www.bizinfo.go.kr","bizinfo.go.kr"].includes(url.hostname) ||
       url.username || url.password || url.port || !/^\/web\/lay1\/bbs\/[^/]+\/AS\/\d+\/view\.do$/.test(url.pathname) || url.searchParams.get("pblancId") !== id) continue;
    unique.set(id,{
      id, title:title.slice(0,300), url:url.href,
      org:String(entry.jrsdInsttNm || entry.author || "").slice(0,120),
      period:String(entry.reqstBeginEndDe || entry.reqstDt || "").slice(0,100),
      audience:String(entry.trgetNm || "").slice(0,100),
      tags:String(entry.hashtags || entry.hashTags || "").slice(0,400)
    });
  }
  if(!unique.size) throw new Error("no valid announcements");
  return Array.from(unique.values()).slice(0,200);
}

module.exports = async function supportFeed(req,res){
  res.setHeader("Cache-Control","no-store");
  if(req.method !== "GET") return res.status(405).json({error:"method"});
  if(req.query.sync !== "1"){
    const result = await dbSelect("support_feed","?id=eq.1&select=items,refreshed_at");
    if(!result.ok || !result.rows[0] || !Array.isArray(result.rows[0].items) || !result.rows[0].refreshed_at) return res.status(503).json({error:"feed unavailable"});
    return res.status(200).json(result.rows[0]);
  }
  if(!authorized(req)) return res.status(401).json({error:"unauthorized"});
  const key = process.env.BIZINFO_API_KEY;
  if(!key) return res.status(503).json({error:"feed key missing"});
  const refreshedAt = new Date().toISOString();
  const url = new URL("https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do");
  url.search = new URLSearchParams({crtfcKey:key,dataType:"json",searchCnt:"200"});
  try {
    const response = await fetch(url,{signal:AbortSignal.timeout(6500),redirect:"error"});
    if(!response.ok) throw new Error("upstream status");
    const items = officialItems(await response.json());
    const result = await dbCallService("store_support_feed",{p_items:items,p_refreshed_at:refreshedAt});
    if(!result.ok) throw new Error("snapshot save");
    return res.status(200).json({count:items.length});
  } catch(e) {
    return res.status(502).json({error:"refresh failed"});
  }
};
