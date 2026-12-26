'use strict';
const {createHmac}=require('node:crypto');
const opList=new Set(['public_list','admin_list','admin_save']);
const regions=['Seoul','Busan','Jeonju','Jeju','Incheon','Gyeonggi','Daejeon','Daegu','Gwangju','Ulsan','Gangwon','Chungbuk','Chungnam','Jeonbuk','Jeonnam','Gyeongbuk','Gyeongnam','Sejong'];
const dishes=['noodles','cold','chicken','temple','bibimbap','pork','fish','abalone','other'];
const keys=['id','revision','state','name','ko','city','district','dish','dish_en','dish_ko','source_url','checked_on','confirmed'];
const obj=x=>x&&Object.getPrototypeOf(x)===Object.prototype;
const text=(s,n)=>typeof s==='string'&&s.trim().length>=2&&s.length<=n&&!/[\u0000-\u001f\u007f<>]/.test(s);
const date=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function officialUrl(s){if(typeof s!=='string'||s.length>500||/\s/.test(s))return false;try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['english.visitkorea.or.kr','www.visitbusan.net'].includes(u.hostname)&&u.pathname.length>1&&!u.hash}catch{return false}}
function valid(d){return obj(d)&&Object.keys(d).every(k=>keys.includes(k))&&typeof d.id==='string'&&/^[a-z0-9][a-z0-9-]{1,63}$/.test(d.id)&&Number.isInteger(d.revision)&&d.revision>=0&&d.revision<2147483647&&['held','approved'].includes(d.state)&&text(d.name,100)&&text(d.ko,100)&&regions.includes(d.city)&&text(d.district,140)&&dishes.includes(d.dish)&&(d.dish==='other'?text(d.dish_en,100)&&text(d.dish_ko,100):d.dish_en===''&&d.dish_ko==='')&&officialUrl(d.source_url)&&date(d.checked_on)&&typeof d.confirmed==='boolean'&&(d.state!=='approved'||d.confirmed===true)}
const cookie=(req,k)=>(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(k+'='))?.slice(k.length+1)||'';
function reply(res,status,payload){res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex,nofollow');res.end(JSON.stringify(payload))}
module.exports=async(req,res)=>{
 const {KOKOWAY_DB_URL:url,KOKOWAY_DB_PUBLIC_KEY:key,KOKOWAY_DB_GATE:gate}=process.env;
 if(req.method!=='POST')return reply(res,405,{error:'method_not_allowed'});
 const host=String(req.headers.host||'').toLowerCase(),origin=req.headers.origin;
 if(!String(req.headers['content-type']||'').startsWith('application/json')||req.headers['sec-fetch-site']==='cross-site'||(origin&&origin!=='https://'+host&&!(process.env.NODE_ENV==='test'&&origin==='http://'+host)))return reply(res,403,{error:'forbidden'});
 let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!obj(body)||Object.keys(body).some(k=>!['op','data'].includes(k))||!opList.has(body.op)||!obj(body.data??{})||JSON.stringify(body).length>5000)throw Error()}catch{return reply(res,400,{error:'invalid_input'})}
 const op=body.op,data=body.data??{},admin=op.startsWith('admin_'),auth=admin?cookie(req,'__Host-kokoway-admin'):'';
 if(admin&&!auth)return reply(res,401,{error:'auth_required'});
 if(op==='admin_save'?!valid(data):Object.keys(data).length!==0)return reply(res,400,{error:'invalid_input'});
 if(!url||!key||!gate)return reply(res,503,{error:'unavailable'});
 try{
 const ip=createHmac('sha256',gate).update(String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,100)).digest('hex');
 const r=await fetch(url+'/rest/v1/rpc/hanport_restaurant_guide',{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(admin?{Authorization:'Bearer '+auth}:{})},body:JSON.stringify({p_key:gate,p_op:op,p_data:data,p_ip:ip}),signal:AbortSignal.timeout(10000)});
 const result=await r.json().catch(()=>null);if(!r.ok){const err=result?.message;const status={unauthorized:401,forbidden:403,invalid_input:400,conflict:409,rate_limited:429}[err];return reply(res,status||503,{error:status?err:'unavailable'})}if(!result||typeof result!=='object')return reply(res,503,{error:'unavailable'});return reply(res,200,{data:result});
 }catch{return reply(res,503,{error:'unavailable'})}
};
module.exports.valid=valid;module.exports.officialUrl=officialUrl;
