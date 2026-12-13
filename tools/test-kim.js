// No external calls. npm install --no-save @electric-sql/pglite@0.6.3
const assert=require("node:assert/strict");
const {PGlite}=require("@electric-sql/pglite");
const fs=require("node:fs");
const a="00000000-0000-4000-8000-000000000001",b="00000000-0000-4000-8000-000000000002";
async function test(){
 const db=new PGlite();
 await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth;create table auth.users(id uuid primary key);insert into auth.users values('"+a+"'),('"+b+"');");
 await db.exec(fs.readFileSync("db/proposals/my_shop.sql","utf8"));
 await db.exec("set role authenticated");
 await assert.rejects(db.query("select * from public.marketing_shop"));
 await assert.rejects(db.query("select public.storeway_shop($1,'get')",[a]));
 await db.exec("set role service_role");
 const run=async(who,action,payload={})=>(await db.query("select public.storeway_shop($1,$2,$3) as r",[who,action,JSON.stringify(payload)])).rows[0].r;
 await run(a,"save",{name:"안양",ind:"cafe",detail:"local",consent:false});
 assert.deepEqual(await run(b,"get"),{});
 assert.deepEqual(await run(a,"claim"),{});
 let uid=a;
 require("../api/_auth").session=async()=>({ok:!!uid,sub:uid});
 require("../api/_db").dbCallService=async(fn,{who,action,payload})=>({ok:true,data:await run(who,action,payload)});
 const api=require("../api/_my_shop");
 const send=(kind,extra={})=>api({method:"POST",headers:{"content-type":"application/json"},body:{action:"kim",kind,agree:true,...extra}},
 {setHeader(){},status(status){return {json:body=>({status,body})}}});
 Object.assign(process.env,{STOREWAY_KIM_MERCHANTS:JSON.stringify({[a]:{tossMid:"abc",tossSecret:"mock",googleLocation:"accounts/1/locations/2",googleAccessToken:"mock"}}),KAKAO_LOCAL_KEY:"mock",OPENAI_API_KEY:"mock",STOREWAY_MARKETING_AI:"1",KMA_SERVICE_KEY:"mock",SEMAS_SERVICE_KEY:"mock",NAVER_CLIENT_ID:"mock",NAVER_CLIENT_SECRET:"mock"});
 const iso=ms=>new Date(Date.now()+32400000+ms).toISOString();
 const d=iso(-86400000).slice(0,10),tomorrow=iso(86400000).slice(0,10).replaceAll("-","");
 let wrong=false;
 global.fetch=async(u,opts)=>{
   const reply=o=>({ok:true,json:async()=>o});
   if(u.hostname==="api.tosspayments.com")return reply(["DONE","PARTIAL_CANCELED"].map(status=>({mId:wrong?"other":"abc",currency:"KRW",amount:1000,status,transactionAt:d+"T16:00:00+09:00",orderId:"PRIVATE"})));
   if(u.hostname==="mybusiness.googleapis.com")return reply({reviews:[{reviewReply:{comment:"PRIVATE"}},{comment:"PRIVATE"}]});
   if(u.hostname==="api.openai.com"){assert(!opts.body.includes("PRIVATE"));return reply({choices:[{message:{content:"좋아요"}}]})}
   if(u.hostname==="openapi.naver.com")return reply({results:[{data:[{period:d,ratio:6}]}]});
   if(u.hostname==="dapi.kakao.com")return reply({documents:[{x:"126.97",y:"37.56",place_name:"가게",distance:"100",id:"11",phone:"PRIVATE"}]});
   if(u.pathname.includes("Vilage"))return reply({response:{body:{items:{item:[{category:"POP",fcstDate:tomorrow,fcstTime:"0600",fcstValue:"80"}]}}}});
   if(u.pathname.includes("storeList"))return reply({body:{items:[{indsSclsNm:"카페"}]}});
   throw Error("Unknown host");
 };
 assert.equal((await send("chat",{question:"hello",agree:false})).status,400);
 assert.equal((await send("chat",{question:"hello",profile:"PRIVATE"})).body.answer,"좋아요");
 assert.equal((await send("trends",{keyword:"커피"})).body.points[0].index,6);
 assert.equal((await send("local",{place:"평촌"})).body.places[0].name,"가게");
 const coord={x:126.97,y:37.56,keyword:"카페"};
 assert.equal((await send("local",coord)).body.near[0].meters,100+"");
 assert.equal((await send("shops",coord)).body.top[0][0],"카페");
 assert.equal((await send("weather",coord)).body.peak,80);
 assert.equal((await send("weather",{x:1,y:1})).status,400);
 assert.deepEqual((await send("google")).body,{count:2,unanswered:1});
 assert.deepEqual((await send("toss")).body,{day:d,count:1,approved:1000,cancels:1,other:0});
 wrong=true;assert.equal((await send("toss")).status,502);
 uid=b;assert.equal((await send("toss",{who:a})).status,409);assert.equal((await send("google",{who:a})).status,409);
 uid=null;assert.equal((await send("google")).status,401);
 uid=a;
 for(let i=1;i<15;i++)assert((await run(a,"kim",{kind:"chat"})).allowed);
 assert.equal((await send("chat",{question:"test"})).status,429);
 await run(a,"delete");assert.deepEqual(await run(a,"get"),{});
 await db.close();console.log("PASS · local PostgreSQL, RLS, identity binding, 7 mocked providers, limits, deletion");
}
test().catch(e=>{console.error(e.message,e.stack.slice(0,550));process.exitCode=1});
