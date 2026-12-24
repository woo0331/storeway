"use strict";
const {timingSafeEqual,createHmac}=require("node:crypto");
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","no-store");res.setHeader("Content-Type","application/json");
 const end=(status,body)=>{res.statusCode=status;res.end(JSON.stringify(body))};
 if(req.method!=="GET")return end(405,{error:"method_not_allowed"});
 const secret=process.env.CRON_SECRET,actual=Buffer.from(String(req.headers.authorization||"")),expected=Buffer.from("Bearer "+(secret||""));
 if(!secret||expected.length!==actual.length||!timingSafeEqual(actual,expected))return end(401,{error:"auth_required"});
 const {KOKOWAY_DB_URL:url,KOKOWAY_DB_PUBLIC_KEY:key,KOKOWAY_DB_GATE:gate}=process.env;
 if(!url||!key||!gate)return end(503,{error:"unavailable"});
 try{
  const r=await fetch(url+"/rest/v1/rpc/kokoway_operations_plus",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"plus_maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("kokoway-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!r.ok)return end(503,{error:"unavailable"});
  const m=await fetch(url+"/rest/v1/rpc/kokoway_market_hub",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"market_maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("kokoway-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!m.ok)return end(503,{error:"unavailable"});
  const d=await fetch(url+"/rest/v1/rpc/kokoway_daily_hub",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"daily_maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("kokoway-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!d.ok)return end(503,{error:"unavailable"});
  const c=await fetch(url+"/rest/v1/rpc/kokoway_club_hub",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"club_maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("kokoway-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!c.ok)return end(503,{error:"unavailable"});
  const h=await fetch(url+"/rest/v1/rpc/hanport_life",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("hanport-life-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!h.ok)return end(503,{error:"unavailable"});
  const engagement=await fetch(url+"/rest/v1/rpc/hanport_engagement",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:"engagement_maintenance",p_data:{},p_ip:createHmac("sha256",gate).update("hanport-engagement-maintenance").digest("hex")}),signal:AbortSignal.timeout(10000)});
  if(!engagement.ok)return end(503,{error:"unavailable"});
  const push=require("../lib/hp-push.cjs");
  if(push.configured()){
   const call=async(op,data)=>{const x=await fetch(url+"/rest/v1/rpc/hanport_life",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({p_key:gate,p_op:op,p_data:data,p_ip:createHmac("sha256",gate).update("hanport-life-push").digest("hex")}),signal:AbortSignal.timeout(10000)});if(!x.ok)throw Error("push");return x.json()};
   const pending=await call("push_pending",{});let sent=0,failed=0;
   await Promise.all((pending.items||[]).map(async x=>{const r=await push.send(x.endpoint);if(r.status==="sent")sent++;else if(r.status==="failed")failed++;await call("push_result",{endpoint:x.endpoint,status:r.status})}));
   return end(200,{ok:true,push:{sent,failed}});
  }
  return end(200,{ok:true});
 }catch{return end(503,{error:"unavailable"})}
};
