"use strict";
const {session}=require("./_auth");
const {dbCallService}=require("./_db");
const uuid=v=>typeof v==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const str=(v,max)=>typeof v==="string"&&v.length<=max;
const object=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const id=v=>str(v,80)&&/^[a-z0-9-]+$/i.test(v);
const topics=["today","question","review","diary","startup","operation","support","transfer","closure"];
function checkedState(s){
 if(!object(s)||Buffer.byteLength(JSON.stringify(s))>150000||!object(s.days)||Object.keys(s.days).length>90)return null;
 const days=Object.entries(s.days);
 if(!days.every(([d,a])=>date(d)&&Array.isArray(a)&&a.length===4&&a.every(v=>typeof v==="boolean")))return null;
 if(!Array.isArray(s.topics)||s.topics.length>9||!s.topics.every(v=>topics.includes(v))||!str(s.region,30)||!str(s.industry,30))return null;
 if(!Array.isArray(s.saved)||s.saved.length>200||!s.saved.every(x=>object(x)&&str(x.title,300)&&(x.kind==="post"&&uuid(x.id)||x.kind==="guide"&&str(x.id,120)&&/^[a-z0-9-]+$/.test(x.id))))return null;
 if(!Array.isArray(s.reminders)||s.reminders.length>90||!s.reminders.every(x=>object(x)&&id(x.id)&&date(x.date)&&str(x.text,100)&&x.text.trim()&&typeof x.done==="boolean"))return null;
 if(!Array.isArray(s.prices)||s.prices.length>200||!s.prices.every(x=>object(x)&&id(x.id)&&date(x.date)&&str(x.name,50)&&x.name.trim()&&["kg","g","L","개","박스"].includes(x.unit)&&Number.isFinite(x.qty)&&x.qty>=.001&&x.qty<=1e6&&Number.isSafeInteger(x.total)&&x.total>=0&&x.total<=1e11))return null;
 // Whitelist the payload. Unknown fields including identities, tokens, or PII are never copied.
 return {days:Object.fromEntries(days),topics:[...new Set(s.topics)],region:s.region,industry:s.industry,
   saved:s.saved.map(({kind,id,title})=>({kind,id,title})),reminders:s.reminders.map(({id,text,date,done})=>({id,text,date,done})),
   prices:s.prices.map(({id,name,date,qty,unit,total})=>({id,name,date,qty,unit,total}))};
}
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","private, no-store");
 const send=(status,value={})=>res.status(status).json(value);
 if(!["GET","POST"].includes(req.method))return send(405);
 try{
  const auth=await session(req);
  if(!auth.ok||!uuid(auth.sub))return send(401);
  const b=req.body||{};
  if(req.method==="POST"&&!/^application\/json\b/i.test(req.headers["content-type"]||""))return send(415);
  const action=req.method==="GET"?"get":b.action;
  if(!["get","save","delete"].includes(action)||req.method==="POST"&&action==="get")return send(400);
  const expected=action==="get"?null:b.expected;
  if(action!=="get"&&expected!==null&&!uuid(expected))return send(400);
  const state=action==="save"?checkedState(b.state):null;
  if(action==="save"&&(!state||b.consent!==true)||action==="delete"&&(!expected||b.consent!==true))return send(400);
  const r=await dbCallService("store_daily_backup",{p_who:auth.sub,p_action:action,p_state:state,p_expected:expected});
  if(!r.ok||!r.data||typeof r.data!=="object")return send(503);
  if(r.data.conflict===true)return send(409,{error:"conflict"});
  return send(200,r.data);
 }catch{return send(503);}
};
module.exports.checkedState=checkedState;
