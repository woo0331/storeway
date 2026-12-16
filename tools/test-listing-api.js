"use strict";
// API boundary tests. All auth and database calls are injected; no network.
const assert=require("node:assert/strict");
let role="customer",signed=true,ready=true,behavior="ok",calls=[];
const put=(name,exports)=>{const id=require.resolve("../api/"+name);require.cache[id]={id,filename:id,loaded:true,exports};};
put("_auth.js",{authReady:()=>true,bearer:()=>signed?"local-token":"",session:async()=>({ok:signed,role,token:"local-token"})});
put("_open.js",{accountsOpen:()=>ready});
put("upload.js",{bucket:()=>"local-bucket"});
put("_db.js",{
 dbReady:()=>true, DB_TIMEOUT:500, dbWhy:x=>String(x),
 dbSelect:async(table,query)=>{
  if(query.includes("limit=0"))return {ok:true,rows:[]};
  if(behavior==="fail")return {ok:false,why:"internal error"};
  return {ok:true,rows:behavior==="missing"?[]:[{slug:"Labcdef123456",kind:"store",title:"test only",premium:0,request_id:"private",publisher:"private",tel:"private",storeway_listing_photo:[]}]};
 },
 dbSelectAs:async()=>({ok:true,rows:[]}),
 dbRpc:async(token,fn,args)=>{calls.push({token,fn,args});if(behavior!=="ok")return {ok:false,why:behavior};return {ok:true,data:{ok:true}};}
});
const api=require("../api/listing");
const call=(method,query={},body)=>api({method,query,body,headers:{}},{setHeader(){},status(code){return {json:data=>({code,data})}}});
const fb=(action,payload={})=>call("POST",{},{op:"feedback",action,payload});
(async()=>{
 let r=await call("GET",{kind:"store"});assert.equal(r.code,200);assert.equal(r.data.listings[0].premium,0);
 assert.deepEqual(Object.keys(r.data.listings[0]).sort(),["images","kind","premium","slug","title"]);
 assert.equal((await call("GET",{id:"invalid"})).code,404);
 behavior="missing";assert.equal((await call("GET",{id:"Labcdef123456"})).code,404);
 behavior="fail";assert.equal((await call("GET",{id:"Labcdef123456"})).code,502);behavior="ok";
 signed=false;assert.equal((await fb("submit",{})).code,401);signed=true;
 assert.equal((await fb("queue")).code,403);assert.equal((await fb("resolve")).code,403);assert.equal(calls.length,0);
 assert.equal((await fb("bad")).code,400);assert.equal((await fb("submit",[])).code,400);
 assert.equal((await fb("submit",{text:"x".repeat(3000)})).code,400);
 assert.equal((await call("POST",{},{op:"publish",p:{}})).code,403);
 assert.equal((await fb("submit",{kind:"report",slug:"Labcdef123456"})).code,200);
 assert.equal(calls[0].fn,"owner_listing_feedback");assert.equal(calls[0].token,"local-token");
 behavior="42501 forbidden";assert.equal((await fb("submit")).code,403);
 behavior="rate limit";assert.equal((await fb("submit")).code,429);
 behavior="22023 invalid input";assert.equal((await fb("submit")).code,400);
 behavior="db failed";r=await fb("mine");assert.equal(r.code,503);assert.ok(!JSON.stringify(r).includes("db failed"));
 behavior="ok";role="staff";assert.equal((await fb("queue")).code,200);assert.equal((await fb("resolve")).code,200);
 ready=false;assert.equal((await fb("mine")).code,503);assert.deepEqual((await call("GET",{kind:"store"})).data,{ready:false});
 console.log("PASS listing API mask, 404 vs 502 distinction, closed state, auth, staff permissions, payload and error mapping");
})().catch(e=>{console.error(e);process.exitCode=1});
