'use strict';
// Preview-only handlers. No credentials, external requests, production DB or writes.
module.exports=function demoApi(endpoint){
 return async function demoOnly(req,res){
  res.setHeader('Cache-Control','no-store');
  let body=req.body||{};if(typeof body==='string'){try{body=JSON.parse(body)}catch{body={}}}
  const op=typeof body.op==='string'?body.op:'';
  if(endpoint==='kokoway'&&['catalog_compare','catalog','offer_cards','catalog_offers'].includes(op))return res.status(200).json({data:[],demo:true});
  if(endpoint==='life'&&['browse','facilities','public_reviews','daily_bulletins'].includes(op))return res.status(200).json({data:{items:[]},demo:true});
  if(endpoint==='restaurants'&&(req.method==='GET'||op==='browse'))return res.status(200).json({data:{items:[],today:new Date().toISOString().slice(0,10)},demo:true});
  return res.status(403).json({error:'demo_only',demo:true});
 };
};
