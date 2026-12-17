'use strict';
const crypto=require('node:crypto');
const {session}=require('./_auth.js');
const config=require('./_revenue_config.js');
const E=n=>String(process.env[n]||'').trim();
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function ready(){
 const u=E('SUPABASE_URL'), key=E('SUPABASE_SERVICE_KEY'), secret=E('REVENUE_EVENT_SECRET');
 if(E('REVENUE_ENABLED')!=='1'||!key||secret.length<32||!u)return false;
 if(E('VERCEL_ENV')==='production')return u==='https://'+config.ref+'.supabase.co';
 if(E('VERCEL_ENV')==='preview')return /^[a-z]{20}$/.test(E('REVENUE_PREVIEW_REF'))&&![config.ref,'igignylgzjphtnyxhhsd','gzdofrwhfbmbcqgzwtef'].includes(E('REVENUE_PREVIEW_REF'))&&u==='https://'+E('REVENUE_PREVIEW_REF')+'.supabase.co';
 return !E('VERCEL')&&E('REVENUE_LOCAL_QA')==='1'&&/^http:\/\/127\.0\.0\.1:\d+$/.test(u);
}
async function rpc(op,actor,p){
 const key=E('SUPABASE_SERVICE_KEY');
 const r=await fetch(E('SUPABASE_URL')+'/rest/v1/rpc/rev_campaign_api',{method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({p_op:op,p_platform:config.platform,p_actor:actor,p}),signal:AbortSignal.timeout(8000)});
 if(!r.ok){let q=await r.json().catch(()=>({}));let e=new Error('DB rejected');e.status=q.code==='42501'?403:400;throw e;}
 return r.json();
}
const sign=x=>crypto.createHmac('sha256',E('REVENUE_EVENT_SECRET')).update(x).digest('base64url');
function token(id){const x=[id,crypto.randomUUID(),Date.now()+1800000].join('.');return x+'.'+sign(x);}
function verify(t){if(typeof t!=='string'||t.length>250)return null;const a=t.split('.');if(a.length!==4||!uuid.test(a[0])||!uuid.test(a[1])||!/^\d{13}$/.test(a[2])||+a[2]<Date.now()||+a[2]>Date.now()+1800000)return null;const b=Buffer.from(a[3]),c=Buffer.from(sign(a.slice(0,3).join('.')));return b.length===c.length&&crypto.timingSafeEqual(b,c)?{id:a[0],nonce:a[1]}:null;}
function slot(p){return ['home','category'].includes(p.placement)&&(p.placement==='category'?config.categories.includes(p.category):!p.category);}
function safeLink(v){try{const u=new URL(v);return typeof v==='string'&&v.length<=500&&u.protocol==='https:'&&!u.username&&!u.password&&!/[\s\\]/.test(v)&&u.hostname.includes('.')&&v.startsWith('https://');}catch{return false;}}
function creative(v){if(!v)return true;if(typeof v!=='string'||v.length>400000)return false;const m=v.match(/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/);if(!m)return false;const b=Buffer.from(m[2],'base64');return b.length<=299000&&(m[1]==='jpeg'?b[0]===255&&b[1]===216&&b[2]===255:m[1]==='png'?b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):b.subarray(0,4).toString()==='RIFF'&&b.subarray(8,12).toString()==='WEBP');}
function validSubmit(p){return slot(p)&&typeof p.advertiser==='string'&&p.advertiser.trim().length>=1&&p.advertiser.length<=60&&typeof p.headline==='string'&&p.headline.trim().length>=1&&p.headline.length<=80&&typeof p.description==='string'&&p.description.length<=160&&safeLink(p.link)&&creative(p.creative)&&/^\d{4}-\d{2}-\d{2}$/.test(p.starts_on)&&/^\d{4}-\d{2}-\d{2}$/.test(p.ends_on);}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
 const out=(status,data)=>res.status(status).json(data);
 if(!ready())return out(503,{error:'현재 광고 기능을 이용할 수 없습니다.'});
 try{
  const q=req.query||{},method=req.method;
  if(method==='GET'&&q.op==='public'){
   const p={placement:q.placement,category:q.category||''};
   if(!slot(p))return out(400,{error:'광고 위치를 확인하세요.'});
   const items=await rpc('public',null,p);
   return out(200,{items:items.filter(r=>safeLink(r.link)&&creative(r.creative)).map(r=>({...r,token:token(r.id)}))});
  }
  if(method==='POST'){
   const origin=req.headers.origin,host=req.headers.host;
   if(!origin||origin!=='https://'+host&&!(E('REVENUE_LOCAL_QA')==='1'&&origin==='http://'+host))return out(403,{error:'요청 출처를 확인하세요.'});
   if(!String(req.headers['content-type']||'').startsWith('application/json'))return out(415,{error:'JSON 요청이 필요합니다.'});
   const p=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(!p||typeof p!=='object'||JSON.stringify(p).length>405000)return out(400,{error:'입력값을 확인하세요.'});
   if(p.op==='event'){const x=verify(p.token);if(!x||!['view','click'].includes(p.kind))return out(400,{error:'잘못된 이벤트'});await rpc('event',null,{...x,kind:p.kind});return out(200,{ok:true});}
   const s=await session(req);if(!s.ok)return out(401,{error:'로그인이 필요합니다.'});
   if(p.op==='submit'){if(!validSubmit(p))return out(400,{error:'광고 문구, 위치, 기간, 이미지, HTTPS 주소를 확인하세요.'});return out(201,await rpc('submit',s.sub,p));}
   if(!['approve','activate','reject','stop'].includes(p.op)||!uuid.test(p.id||''))return out(400,{error:'잘못된 요청'});
   if(!['admin','staff'].includes(s.role))return out(403,{error:'관리자 권한이 필요합니다.'});
   return out(200,await rpc(p.op,s.sub,p));
  }
  if(method==='GET'&&['mine','admin'].includes(q.op)){const s=await session(req);if(!s.ok)return out(401,{error:'로그인이 필요합니다.'});if(q.op==='admin'&&!['admin','staff'].includes(s.role))return out(403,{error:'관리자 권한이 필요합니다.'});return out(200,{items:await rpc(q.op,s.sub,{})});}
  return out(405,{error:'지원하지 않는 요청'});
 }catch(e){return out(e.status||503,{error:e.status===403?'권한이 없습니다.':e.status===400?'처리 조건을 확인하세요.':'광고 시스템 연결에 실패했습니다. 다시 시도하세요.'});}
};
module.exports._test={ready,safeLink,creative,slot,token,verify,validSubmit};
