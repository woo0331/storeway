"use strict";
// Fake infrastructure only: no real database, authentication or external API calls.
const assert=require("node:assert/strict");
const authPath=require.resolve("../api/_auth"),dbPath=require.resolve("../api/_db"),openPath=require.resolve("../api/_open");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222",V="33333333-3333-4333-8333-333333333333";
const makeState=()=>({days:{"2026-12-15":[true,false,false,false]},topics:["diary"],region:"전국",industry:"외식업",saved:[],reminders:[],prices:[]});
let identity=A,dbCalls=[],snapshot=null,fail=false,squareCalls=[];
require.cache[authPath]={exports:{session:async()=>identity?{ok:true,sub:identity}:{ok:false},authReady:()=>true,bearer:()=>""}};
require.cache[openPath]={exports:{accountsOpen:()=>true}};
require.cache[dbPath]={exports:{
 dbCallService:async(fn,args)=>{dbCalls.push({fn,args});if(fail)return {ok:false};if(fn==="store_kamis_feed"){snapshot={items:args.p_items,refreshed_at:args.p_refreshed_at};return {ok:true};}return {ok:true,data:args.p_expected===V?{conflict:true}:{version:V,state:args.p_action==="get"?makeState():undefined}};},
 dbSelect:async()=>({ok:true,rows:snapshot?[snapshot]:[]}),
 callAs:async()=>({ok:true,data:{posts:[]}}),
 dbAnonRpc:async(fn,args)=>{squareCalls.push({fn,args});return {ok:true,data:{posts:[]}};}
}};
const backup=require("../api/_daily_backup"),kamis=require("../api/_kamis_feed"),square=require("../api/_square");
function request(handler,{method="GET",body,query={},authorization,publicList=false}={}){
 return new Promise(resolve=>handler({method,body,query,headers:{"content-type":"application/json",authorization}},{
  setHeader(){},status(n){this.code=n;return this;},json(value){resolve({status:this.code,value});return this;}
 },publicList));
}
(async()=>{
 identity=null;assert.equal((await request(backup)).status,401);assert.equal(dbCalls.length,0);
 identity=A;assert.equal((await request(backup)).status,200);assert.equal(dbCalls[0].args.p_who,A);
 const state=makeState();state.extra={"token":"never store"};state.saved=[{kind:"post",id:B,title:"test",author_id:B}];
 assert.equal((await request(backup,{method:"POST",body:{action:"save",expected:null,consent:true,state,who:B}})).status,200);
 const sent=dbCalls.at(-1).args;assert.equal(sent.p_who,A);assert(!("extra" in sent.p_state));assert(!("author_id" in sent.p_state.saved[0]));
 assert.equal((await request(backup,{method:"POST",body:{action:"save",expected:null,consent:false,state}})).status,400);
 assert.equal((await request(backup,{method:"POST",body:{action:"save",expected:null,consent:true,state:{...state,days:{"2026-02-30":[true,true,true,true]}}}})).status,400);
 assert.equal((await request(backup,{method:"POST",body:{action:"save",expected:V,consent:true,state}})).status,409);
 assert.equal((await request(backup,{method:"POST",body:{action:"delete",expected:null,consent:true}})).status,400);
 identity=B;await request(backup);assert.equal(dbCalls.at(-1).args.p_who,B);
 console.log("PASS backup auth, identity binding, explicit consent, validation, whitelist, CAS conflict");
 assert.equal((await request(square,{publicList:true,query:{action:"list",q:"검색"}})).status,200);
 assert.equal(squareCalls.at(-1).fn,"owner_square_search");
 assert.equal((await request(square,{publicList:true,query:{action:"list",q:"x"}})).status,400);
 await request(square,{publicList:true,query:{action:"list"}});assert.equal(squareCalls.at(-1).fn,"owner_square");
 console.log("PASS community search validation, separate restricted RPC, existing list route");
 process.env.CRON_SECRET="test-cron";delete process.env.KAMIS_API_KEY;delete process.env.KAMIS_API_ID;
 let called=0;const original=global.fetch;
 try{
  assert.equal((await request(kamis)).status,503);
  assert.equal((await request(kamis,{query:{sync:"1"}})).status,401);
  assert.equal((await request(kamis,{query:{sync:"1"},authorization:"Bearer test-cron"})).status,503);
  process.env.KAMIS_API_KEY="fake-key";process.env.KAMIS_API_ID="fake-id";
  const row={productno:"123",product_cls_code:"02",productName:"검사용 품목",unit:"1kg",lastest_date:"2026-12-15",dpr1:"12,345",category_name:"검사용"};
  let payload={result_code:"000",price:[row,{...row,productno:"456",dpr1:"-"}]};
  global.fetch=async url=>{called++;assert.equal(new URL(url).hostname,"www.kamis.or.kr");assert.equal(new URL(url).searchParams.get("action"),"dailySalesList");return {ok:true,json:async()=>payload};};
  assert.equal((await request(kamis,{query:{sync:"1"},authorization:"Bearer test-cron"})).status,200);
  assert.equal(called,1);assert.equal(snapshot.items.length,1);assert.equal(snapshot.items[0].price,12345);
  assert.equal((await request(kamis)).value.items[0].date,"2026-12-15");
  const prior=JSON.stringify(snapshot);payload={result_code:"900",price:[row]};assert.equal((await request(kamis,{query:{sync:"1"},authorization:"Bearer test-cron"})).status,502);assert.equal(JSON.stringify(snapshot),prior);
  payload={price:[row]};fail=true;assert.equal((await request(kamis,{query:{sync:"1"},authorization:"Bearer test-cron"})).status,502);
  console.log("PASS KAMIS protected refresh, key gating, normalization, snapshot read, failure preservation");
 }finally{global.fetch=original;}
})().catch(e=>{console.error(e);process.exitCode=1;});
