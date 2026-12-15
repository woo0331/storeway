"use strict";
// Mock upstream and DB. No network calls or real DB writes.
const assert=require("node:assert/strict");
const handler=require("../api/_support_feed");
const official="https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/view.do?pblancId=PBLN_000000000000001";
const row={pblancId:"PBLN_000000000000001",pblancNm:"로컬 테스트 공고",pblancUrl:official,jrsdInsttNm:"시험기관",reqstBeginEndDe:"20260101 ~ 20261231",trgetNm:"소상공인",hashTags:"창업,경기"};
const originalFetch=global.fetch;
const keys=["SUPABASE_URL","SUPABASE_SERVICE_KEY","CRON_SECRET","BIZINFO_API_KEY"];
const old=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
let count=0,calls=[],payload={jsonArray:{item:[row,row,{...row,pblancId:"PBLN_000000000000002",pblancUrl:"https://bad.example/"}]}},failUpstream=false,failDB=false,stored=[];
function response(status,data){return {ok:status>=200&&status<300,status,text:async()=>data==null?"":JSON.stringify(data),json:async()=>data};}
async function request({sync=false,method="GET",auth=""}={}){
  let status,body;
  const res={setHeader(){},status(n){status=n;return this;},json(v){body=v;return this;}};
  await handler({method,query:sync?{sync:"1"}:{},headers:{authorization:auth}},res);
  return {status,body};
}
async function test(name,fn){await fn();count++;console.log("PASS "+name);}
(async()=>{
 try {
  Object.assign(process.env,{SUPABASE_URL:"https://database.invalid",SUPABASE_SERVICE_KEY:"fake-service",CRON_SECRET:"fake-cron",BIZINFO_API_KEY:"fake-bizinfo"});
  global.fetch=async(url,init)=>{
    url=String(url);calls.push({url,method:init?.method,body:init?.body});
    if(url.startsWith("https://www.bizinfo.go.kr/uss/rss/bizinfoApi.do?"))return failUpstream?response(502,{}):response(200,payload);
    if(url==="https://database.invalid/rest/v1/rpc/store_support_feed"){
      if(failDB)return response(500,{message:"write failed"});
      const incoming=JSON.parse(init.body);stored=[{items:incoming.p_items,refreshed_at:incoming.p_refreshed_at}];return response(200,null);
    }
    if(url.startsWith("https://database.invalid/rest/v1/support_feed?"))return response(200,stored);
    throw new Error("Unexpected mock URL");
  };
  await test("read before first sync returns unavailable",async()=>{assert.equal((await request()).status,503);});
  await test("non-GET denied",async()=>{calls=[];assert.equal((await request({method:"POST",sync:true,auth:"Bearer fake-cron"})).status,405);assert.equal(calls.length,0);});
  await test("unauthorized refresh cannot contact upstream or DB",async()=>{calls=[];assert.equal((await request({sync:true})).status,401);assert.equal(calls.length,0);});
  await test("missing API key does not call upstream",async()=>{delete process.env.BIZINFO_API_KEY;calls=[];assert.equal((await request({sync:true,auth:"Bearer fake-cron"})).status,503);assert.equal(calls.length,0);process.env.BIZINFO_API_KEY="fake-bizinfo";});
  await test("verified official URL, duplicate elimination, safe projection",async()=>{
    const out=await request({sync:true,auth:"Bearer fake-cron"});assert.equal(out.status,200);assert.equal(out.body.count,1);
    assert.equal(stored[0].items[0].url,official);assert.equal(stored[0].items[0].title,row.pblancNm);
    assert(!JSON.stringify(stored).includes("fake-bizinfo"));
  });
  await test("public snapshot returned with refresh timestamp",async()=>{const out=await request();assert.equal(out.status,200);assert.equal(out.body.items.length,1);assert(Number.isFinite(Date.parse(out.body.refreshed_at)));});
  await test("upstream failure preserves previous snapshot",async()=>{const prior=JSON.stringify(stored);failUpstream=true;calls=[];assert.equal((await request({sync:true,auth:"Bearer fake-cron"})).status,502);assert.equal(calls.length,1);assert.equal(JSON.stringify(stored),prior);failUpstream=false;});
  await test("invalid content cannot replace previous data",async()=>{const prior=JSON.stringify(stored);payload={jsonArray:{item:[{...row,pblancUrl:"https://www.bizinfo.go.kr/unrelated?pblancId="+row.pblancId}]}};calls=[];assert.equal((await request({sync:true,auth:"Bearer fake-cron"})).status,502);assert.equal(calls.length,1);assert.equal(JSON.stringify(stored),prior);payload={jsonArray:{item:[row]}};});
  await test("DB rejection is not successful refresh",async()=>{const prior=JSON.stringify(stored);failDB=true;assert.equal((await request({sync:true,auth:"Bearer fake-cron"})).status,502);assert.equal(JSON.stringify(stored),prior);failDB=false;});
  console.log(count+" tests passed");
 } finally {global.fetch=originalFetch;for(const key of keys)if(old[key]===undefined)delete process.env[key];else process.env[key]=old[key];}
})().catch(error=>{console.error(error);process.exitCode=1;});
