"use strict";
const { dbSelect } = require("./_db");
// Schema 97 release: read existing snapshots only; automatic refresh is deferred.
module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).json({error:"method"});
  if (req.query?.sync !== undefined) return res.status(503).json({error:"refresh not enabled"});
  const r = await dbSelect("support_feed", "?id=eq.1&select=items,refreshed_at");
  if (!r.ok || !Array.isArray(r.rows?.[0]?.items) || !r.rows[0].refreshed_at) return res.status(503).json({error:"feed unavailable"});
  return res.status(200).json(r.rows[0]);
};
