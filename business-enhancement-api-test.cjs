'use strict';
const assert=require('node:assert/strict'),api=require('./api/kokoway.js');
Object.assign(process.env,{KOKOWAY_DB_URL:'https://example.invalid',KOKOWAY_DB_PUBLIC_KEY:'fixture-public',KOKOWAY_DB_GATE:'fixture-gate'});
let calls=[],deny=false,conflict=false;
global.fetch=async(url,opts)=>{calls.push({url,headers:opts.headers,body:JSON.parse(opts.body)});if(deny)return {ok:false,status:403,json:async()=>({message:'forbidden',code:'42501'})};if(conflict)return{ok:false,status:400,json:async()=>({message:'conflict',code:'40001'})};return{ok:true,status:200,json:async()=>({goals:[],metrics:{}})}};
const headers={host:'test.local','content-type':'application/json'},admin={...headers,cookie:'__Host-kokoway-admin=fixture-token'};
function invoke(op,headers,data={}){let result;const res={statusCode:0,setHeader(){},end(s){result={status:this.statusCode,body:JSON.parse(s)}}};return Promise.resolve(api({method:'POST',headers,body:{op,data}},res)).then(()=>result)}
(async()=>{
 for(const op of ['admin_business_overview','admin_business_goals_update'])assert.equal((await invoke(op,headers)).status,401);
 assert.equal((await invoke('admin_business_overview',{...admin,origin:'https://other.invalid'})).status,403);assert.equal(calls.length,0);
 assert.equal((await invoke('admin_business_overview',admin)).status,200);assert.ok(calls.at(-1).url.endsWith('/hanport_business_overview'));assert.equal(calls.at(-1).headers.Authorization,'Bearer fixture-token');assert.equal(calls.at(-1).body.p_op,'admin_business_overview');
 assert.equal((await invoke('admin_business_goals_update',admin,{key:'partners',target:100,revision:1})).status,200);assert.deepEqual(calls.at(-1).body.p_data,{key:'partners',target:100,revision:1});
 deny=true;assert.equal((await invoke('admin_business_overview',admin)).status,403);deny=false;conflict=true;assert.equal((await invoke('admin_business_goals_update',admin,{key:'partners',target:100,revision:1})).status,409);
 console.log('PASS: new dashboard cookie gate, cross-origin denial, exact RPC/token forwarding, nonadmin denial, and conflicts');
})().catch(e=>{console.error(e);process.exitCode=1});
