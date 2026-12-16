"use strict";
const {timingSafeEqual}=require("node:crypto");
const {dbSelect,dbCallService}=require("./_db");
function authorized(req){
 const secret=process.env.CRON_SECRET;if(!secret)return false;
 const given=Buffer.from(req.headers.authorization||""),expected=Buffer.from("Bearer "+secret);
 return given.length===expected.length&&timingSafeEqual(given,expected);
}
function prices(body){
 if(body?.result_code!=null&&String(body.result_code)!=="000")throw Error("upstream result");
 const rows=Array.isArray(body?.price)?body.price:body?.price?.item;
 if(!Array.isArray(rows))throw Error("invalid prices");
 const items=new Map();
 for(const x of rows){
  const code=String(x?.productno||""),kind=String(x?.product_cls_code||"");
  const name=String(x?.productName||x?.item_name||"").trim().slice(0,120),unit=String(x?.unit||"").trim().slice(0,60);
  const sourceDate=String(x?.lastest_date||"").trim();
  const value=String(x?.dpr1??"").trim();
  if(!/^[0-9]{1,16}$/.test(code)||!["01","02"].includes(kind)||!name||!unit||!/^\d{4}[-.]?\d{2}[-.]?\d{2}$/.test(sourceDate)||!/^\d{1,12}(?:,\d{3})*$/.test(value))continue;
  const digits=sourceDate.replace(/[-.]/g,""),date=digits.slice(0,4)+"-"+digits.slice(4,6)+"-"+digits.slice(6);
  if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||date>new Date(Date.now()+32400000).toISOString().slice(0,10))continue;
  const price=Number(value.replace(/,/g,""));if(!Number.isSafeInteger(price)||price<0||price>1e11)continue;
  items.set(kind+":"+code,{code,kind,name,unit,date,price,category:String(x.category_name||"").slice(0,40)});
 }
 if(!items.size)throw Error("no valid prices");
 return [...items.values()].slice(0,600);
}
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="GET")return res.status(405).json({});
 if(req.query.sync!=="1"){
  const r=await dbSelect("kamis_feed","?id=eq.1&select=items,refreshed_at");
  if(!r.ok||!Array.isArray(r.rows?.[0]?.items)||!r.rows[0].refreshed_at)return res.status(503).json({error:"feed unavailable"});
  return res.status(200).json(r.rows[0]);
 }
 if(!authorized(req))return res.status(401).json({});
 const key=process.env.KAMIS_API_KEY,user=process.env.KAMIS_API_ID;
 if(!key||!user)return res.status(503).json({error:"feed key missing"});
 const timestamp=new Date().toISOString(),url=new URL("https://www.kamis.or.kr/service/price/xml.do");
 url.search=new URLSearchParams({action:"dailySalesList",p_cert_key:key,p_cert_id:user,p_returntype:"json"});
 try{
  const reply=await fetch(url,{signal:AbortSignal.timeout(7500),redirect:"error"});
  if(!reply.ok)throw Error("upstream");
  const items=prices(await reply.json());
  const r=await dbCallService("store_kamis_feed",{p_items:items,p_refreshed_at:timestamp});
  if(!r.ok)throw Error("save");
  return res.status(200).json({count:items.length});
 }catch{return res.status(502).json({error:"refresh failed"});}
};
module.exports.prices=prices;
