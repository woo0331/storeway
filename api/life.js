'use strict';
const {randomBytes,createHmac}=require('node:crypto');
const push=require('../lib/hp-push.cjs');
const COOKIE='__Host-hanport-life',ADMIN='__Host-kokoway-admin',hex=()=>randomBytes(32).toString('hex');
const validKey=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s),uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const hasPII=s=>/(\b\d{6}-?\d{7}\b|\b\d{3}[- ]\d{3,6}[- ]\d{3,7}\b|\b(?:passport|여권번호|외국인등록번호|계좌번호|bank account|ARC number)\s*[:：]\s*[A-Z0-9-]{4,})/i.test(s);
const str=(s,n=100)=>typeof s==='string'&&s.length<=n&&!hasPII(s);
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const dates=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
const enums=(s,arr)=>arr.includes(s), object=x=>x&&typeof x==='object'&&!Array.isArray(x),only=(x,ks)=>object(x)&&Object.keys(x).every(k=>ks.includes(k));
const profileLang=['all','en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar','other'],region=['all','seoul','metro','other'],service=['visa','mobile','internet','home','moving','jobs','health','transit','banking','food','used','connect','benefits','rental','shopping','travel','education','car','deadline','consultation','provider'];
const types=['stay','passport','lease','rent','mobile','internet','insurance','rental','interview','fixed','note'];
function validDoc(kind,p){
 if(!object(p)||JSON.stringify(p).length>28000)return false;
 if(kind==='profile')return only(p,['lang','region','purpose','duration','budget','employment','needs'])&&enums(p.lang,profileLang)&&enums(p.region,region)&&enums(p.purpose,['unknown','travel','study','work','family','settle'])&&enums(p.duration,['unknown','short','year','long'])&&integer(p.budget,0,100000000)&&enums(p.employment,['unknown','yes','no','seeking'])&&Array.isArray(p.needs)&&p.needs.length<=20&&p.needs.every(x=>service.includes(x));
 if(kind==='planner')return only(p,['items'])&&Array.isArray(p.items)&&p.items.length<=75&&new Set(p.items.map(x=>x.id)).size===p.items.length&&p.items.every(x=>only(x,['id','type','title','date','amount','note','done','reminders','monthly'])&&uuid(x.id)&&enums(x.type,types)&&str(x.title,100)&&x.title.trim()&&(x.date===''||dates(x.date))&&integer(x.amount,0,100000000)&&str(x.note,250)&&typeof x.done==='boolean'&&typeof x.monthly==='boolean'&&Array.isArray(x.reminders)&&x.reminders.length<=6&&x.reminders.every(n=>[90,60,30,14,7,1].includes(n)));
 if(kind==='answers')return only(p,['items'])&&Array.isArray(p.items)&&p.items.length<=20&&p.items.every(x=>only(x,['id','question','topic','lang','date','saved','profile'])&&uuid(x.id)&&str(x.question,350)&&enums(x.topic,['arrival','mobile','housing','jobs','health','transit','bank','budget','general'])&&enums(x.lang,profileLang)&&dates(x.date)&&typeof x.saved==='boolean'&&validDoc('profile',x.profile));
 if(kind==='favorites')return only(p,['items'])&&Array.isArray(p.items)&&p.items.length<=100&&p.items.every(x=>only(x,['id','kind','title','href','price'])&&str(x.id,90)&&enums(x.kind,['service','facility','used','connect','offer','provider'])&&str(x.title,120)&&typeof x.href==='string'&&/^\/(?:services\/[a-z]+|daily|life-plan|advisor|club|market|listing|today|jobs|catalog)(?:\?[a-zA-Z0-9_=&-]{1,120})?$/.test(x.href)&&(x.price===null||integer(x.price,0,100000000)));
 if(kind==='preferences')return only(p,['categories','marketing','frequency','quietStart','quietEnd','maxPrice','minSalary','maxDeposit','maxRent','push'])&&Array.isArray(p.categories)&&p.categories.length<=20&&p.categories.every(x=>service.includes(x))&&typeof p.marketing==='boolean'&&['daily','instant','weekly'].includes(p.frequency)&&integer(p.quietStart,0,23)&&integer(p.quietEnd,0,23)&&integer(p.maxPrice,0,100000000)&&integer(p.minSalary,0,100000000)&&integer(p.maxDeposit,0,1000000000)&&integer(p.maxRent,0,100000000)&&typeof p.push==='boolean';
 return false;
}
const cookies=(req,k)=>(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(k+'='))?.slice(k.length+1)||'';
const setCookie=(res,v,age)=>res.setHeader('Set-Cookie',COOKIE+'='+v+'; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age='+age);
const json=(res,status,val)=>{res.statusCode=status;res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store');res.setHeader('X-Robots-Tag','noindex,nofollow');res.end(JSON.stringify(val))};
const cycleOps=['daily_bulletins','daily_cycle_get','daily_cycle_answer','admin_daily_cycle','admin_daily_cycle_save'];
const ops=new Set([...cycleOps,'pass_get','pass_checkin','admin_pass','talk_inbox','talk_read','me','load','save','logout','delete_account','browse','facilities','public_reviews','mine','post_create','post_update','request','decide','cancel_request','confirm_trade','review','report','block','unblock','messages','send_message','notices','notice_action','link_receipt','receipt_links','unlink_receipt','unblock_member','push_subscribe','push_unsubscribe','admin_dashboard','admin_post','admin_report','admin_review','admin_restrict','admin_facility']);
module.exports=async(req,res)=>{
 if(req.method!=='POST')return json(res,405,{error:'method_not_allowed'});
 const {KOKOWAY_DB_URL:url,KOKOWAY_DB_PUBLIC_KEY:key,KOKOWAY_DB_GATE:gate}=process.env;if(!url||!key||!gate)return json(res,503,{error:'unavailable'});
 const host=String(req.headers.host||'').toLowerCase(),origin=req.headers.origin;
 if((origin&&origin!=='https://'+host&&!(process.env.NODE_ENV==='test'&&origin==='http://'+host))||req.headers['sec-fetch-site']==='cross-site'||!String(req.headers['content-type']||'').startsWith('application/json'))return json(res,403,{error:'forbidden'});
 let body;try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!only(body,['op','data'])||typeof body.op!=='string'||!object(body.data??{})||JSON.stringify(body).length>35000)throw Error()}catch{return json(res,400,{error:'invalid_input'})}
 const op=body.op, data={...(body.data??{})};delete data.session;delete data.new_session;delete data.phone_hash;
 const ip=createHmac('sha256',gate).update(String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim().slice(0,100)).digest('hex'),session=cookies(req,COOKIE);
 const rpc=async(operation,payload={},token='')=>{
  const endpoint=cycleOps.includes(operation)?'hanport_daily_cycle':['pass_get','pass_checkin','admin_pass','talk_inbox','talk_read'].includes(operation)?'hanport_pass':'hanport_life';
  const r=await fetch(url+'/rest/v1/rpc/'+endpoint,{method:'POST',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({p_key:gate,p_op:operation,p_data:payload,p_ip:ip}),signal:AbortSignal.timeout(10000)});
  const v=await r.json().catch(()=>null);if(!r.ok){const m=v?.message;const code=['unauthorized','forbidden','invalid_input','personal_data','not_found','conflict','rate_limited'].includes(m)?m: ['23505','23514','22P02','23502','22007','P0001'].includes(v?.code)?'invalid_input':'unavailable';throw Object.assign(Error(code),{status:({unauthorized:401,forbidden:403,not_found:404,conflict:409,rate_limited:429,invalid_input:400,personal_data:400})[code]||503});}return v;
 };
 const accountPayload=()=>({...data,session:validKey(session)?session:''});
 try{
  if(op==='capabilities')return json(res,200,{data:{member:true,ai_mode:'rules',phone:process.env.HANPORT_SMS_ENABLED==='true',web_push:push.configured(),push_public_key:push.configured()?push.publicKey():null,foreground_notifications:true}});
  if(op==='create_account'||op==='restore_account'){
   // Existing signed-in users must explicitly log out before switching accounts.
   if(validKey(session))try{await rpc('me',{session});return json(res,409,{error:'logout_first'})}catch(e){if(e.status!==401)throw e}
   const recovery=op==='create_account'?hex():data.recovery;if(!validKey(recovery))return json(res,400,{error:'invalid_input'});
   if(op==='create_account'&&data.consent!==true)return json(res,400,{error:'invalid_input'});
   const token=hex(),v=await rpc(op,{recovery,new_session:token});setCookie(res,token,2592000);return json(res,200,{data:{...v,...(op==='create_account'?{recovery}:{})}});
  }
  // Provider activation is explicitly opt-in; no SMS is sent while disabled.
  if(op==='phone_start'||op==='phone_verify'){
   if(process.env.HANPORT_SMS_ENABLED!=='true')return json(res,503,{error:'phone_not_configured'});
   if(!validKey(session)||typeof data.phone!=='string'||!/^\+[1-9][0-9]{7,14}$/.test(data.phone))return json(res,400,{error:'invalid_input'});
   await rpc('phone_check',{session});
   if(op==='phone_verify'&&!(typeof data.code==='string'&&/^\d{6}$/.test(data.code)))return json(res,400,{error:'invalid_input'});
   const r=await fetch(url+'/auth/v1/'+(op==='phone_start'?'otp':'verify'),{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify(op==='phone_start'?{phone:data.phone,create_user:true}:{phone:data.phone,token:data.code,type:'sms'}),signal:AbortSignal.timeout(10000)});
   const v=await r.json().catch(()=>null);if(!r.ok)return json(res,400,{error:'phone_failed'});
   if(op==='phone_verify'){
    const user=v?.user;if(!user?.phone_confirmed_at||String(user.phone).replace(/^\+/,'')!==data.phone.slice(1))return json(res,403,{error:'phone_failed'});
    await rpc('phone_link',{session,phone_hash:createHmac('sha256',gate).update(data.phone).digest('hex')});
   }return json(res,200,{data:{ok:true}});
  }
  if(op==='push_subscribe'&&(!push.configured()||!push.endpointOk(data.endpoint)))return json(res,503,{error:'push_not_configured'});
  if(op==='push_unsubscribe'&&!push.endpointOk(data.endpoint))return json(res,400,{error:'invalid_input'});
  if(!ops.has(op))return json(res,400,{error:'invalid_input'});
  if(op==='save'&&!validDoc(data.kind,data.payload))return json(res,400,{error:'invalid_input'});
  if(op==='save'&&!integer(data.rev,0,2147483646))return json(res,400,{error:'invalid_input'});
  if(op==='daily_cycle_answer'&&(!dates(data.day)||!integer(data.quiz_id,0,19)||!integer(data.answer,0,2)))return json(res,400,{error:'invalid_input'});
  if(op==='admin_daily_cycle_save'&&(!uuid(data.id)||!integer(data.revision,0,2147483646)||!dates(data.checked_on)||!dates(data.expires_on)||!['held','approved'].includes(data.state)||!['life','jobs','culture','support'].includes(data.topic)||!region.includes(data.region)||!['title_ko','title_en','title_vi'].every(k=>str(data[k],140)&&data[k].trim().length>=2)||!str(data.source_url,400)))return json(res,400,{error:'invalid_input'});
  if(op==='talk_read'&&(!uuid(data.id)||!uuid(data.participant)||!uuid(data.message_id)))return json(res,400,{error:'invalid_input'});
  if(op==='post_create'&&(!uuid(data.id)||!str(data.title,100)||!str(data.description,800)||!object(data.detail)))return json(res,400,{error:'invalid_input'});
  if(['send_message','review'].includes(op)&&(!str(data.text,500)||!data.text.trim()))return json(res,400,{error:'invalid_input'});
  const auth=op.startsWith('admin_')?cookies(req,ADMIN):'';if(op.startsWith('admin_')&&!auth)return json(res,401,{error:'auth_required'});
  if(!['browse','facilities','public_reviews','daily_bulletins'].includes(op)&&!op.startsWith('admin_')&&!validKey(session))return json(res,401,{error:'auth_required'});
  const v=await rpc(op,accountPayload(),auth);
  if(['logout','delete_account'].includes(op))setCookie(res,'',0);
  return json(res,200,{data:v});
 }catch(e){return json(res,e.status||503,{error:e.status?e.message:'unavailable'})}
};
module.exports.validDoc=validDoc;
