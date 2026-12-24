'use strict';
const assert=require('node:assert/strict'),api=require('./api/kokoway.js');
Object.assign(process.env,{KOKOWAY_DB_URL:'https://example.invalid',KOKOWAY_DB_PUBLIC_KEY:'fixture-public',KOKOWAY_DB_GATE:'fixture-gate'});
let calls=[],denied=false;global.fetch=async(url,opts)=>{calls.push({url,headers:opts.headers,body:JSON.parse(opts.body)});return denied?{ok:false,status:403,json:async()=>({message:'unauthorized',code:'42501'})}:{ok:true,status:200,json:async()=>({ok:true})}};
const headers={host:'test.local','content-type':'application/json'},admin={...headers,cookie:'__Host-kokoway-admin=fixture-token'};
function invoke(op,h=headers,data={}){let result;const res={statusCode:0,setHeader(){},end(s){result={status:this.statusCode,body:JSON.parse(s)}}};return Promise.resolve(api({method:'POST',headers:h,body:{op,data}},res)).then(()=>result)}
(async()=>{
 for(const op of ['admin_engagement_summary','admin_outreach_summary','admin_outreach_list','admin_outreach_save_partner','admin_outreach_save_channel'])assert.equal((await invoke(op)).status,401);
 assert.equal((await invoke('engagement_maintenance')).status,400);assert.equal((await invoke('engagement_record',{...headers,origin:'https://other.invalid'})).status,403);assert.equal(calls.length,0);
 const data={device:'00000000-0000-4000-8000-000000000001',route:'home',lang:'ko',event:'view',seconds:0,consent:true};
 assert.equal((await invoke('engagement_record',headers,data)).status,200);assert.equal(calls.at(-1).url,'https://example.invalid/rest/v1/rpc/hanport_engagement');assert.deepEqual(calls.at(-1).body.p_data,data);assert(!calls.at(-1).headers.Authorization);
 assert.equal((await invoke('engagement_revoke',headers,{device:data.device})).status,200);
 assert.equal((await invoke('admin_outreach_list',admin)).status,200);assert.equal(calls.at(-1).headers.Authorization,'Bearer fixture-token');denied=true;assert.equal((await invoke('admin_outreach_list',admin)).status,403);
 console.log('PASS: engagement API method routing, public scope, cross-origin, admin cookie/DB gate');
})().catch(e=>{console.error(e);process.exitCode=1});
