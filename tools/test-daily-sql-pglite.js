"use strict";
// Real in-process Postgres SQL engine (PGlite), new isolated database.
// No remote DB, credentials or production writes. Install dependency locally:
// npm install --no-save @electric-sql/pglite@0.6.3
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {PGlite}=require("@electric-sql/pglite");
const root=path.resolve(__dirname,"..");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222";
(async()=>{
 const db=new PGlite();
 const q=async(s,args)=> (await db.query(s,args)).rows;
 const exec=async s=>db.exec(s);
 try{
  await exec(fs.readFileSync(path.join(root,"db/test/00_stub_auth.sql"),"utf8"));
  const files=fs.readdirSync(path.join(root,"db/migrations")).filter(f=>/^\d{4}_.+\.sql$/.test(f)&&!f.endsWith("_down.sql")).sort();
  for(const f of files){
   try{await exec(fs.readFileSync(path.join(root,"db/migrations",f),"utf8"));}catch(e){throw Error(f+": "+e.message);}
  }
  assert.equal((await q("select max(n)::int as n from schema_version"))[0].n,99);
  console.log("PASS all "+files.length+" repository migrations in isolated PGlite, schema 99");
  const state={days:{"2026-12-15":[true,false,false,true]},topics:["diary"],region:"전국",industry:"외식업",saved:[],reminders:[],prices:[]};
  await q("insert into auth.users(id,email) values($1,'a@test'),($2,'b@test')",[A,B]);
  const as=async(role,task)=>{await exec("set role "+role);try{return await task();}finally{await exec("reset role");}};
  const rpc=async(who,action,data,expected)=> (await q("select store_daily_backup($1,$2,$3::jsonb,$4) as value",[who,action,data==null?null:JSON.stringify(data),expected]))[0].value;
  await as("anon",async()=>{
   await assert.rejects(q("select * from daily_hub_backup"));
   await assert.rejects(rpc(A,"get",null,null));
   await assert.rejects(q("select * from support_feed"));
   await assert.rejects(q("select * from kamis_feed"));
  });
  await as("authenticated",async()=>{await assert.rejects(q("select * from daily_hub_backup"));await assert.rejects(rpc(A,"get",null,null));});
  await as("service_role",async()=>{
   const first=await rpc(A,"save",state,null);assert(first.version);
   assert.deepEqual((await rpc(A,"get",null,null)).state,state);
   assert.equal((await rpc(B,"get",null,null)).state,null);
   assert.equal((await rpc(A,"save",state,null)).conflict,true);
   const update=await rpc(A,"save",{...state,region:"서울"},first.version);assert.notEqual(update.version,first.version);
   assert.equal((await rpc(A,"delete",null,first.version)).conflict,true);
   assert.equal((await rpc(A,"delete",null,update.version)).deleted,true);
   // Newer snapshot wins, stale concurrent cron cannot replace data.
   await q("select store_support_feed($1::jsonb,$2::timestamptz)",[JSON.stringify([{title:"new"}]),"2026-12-15T12:00:00Z"]);
   await q("select store_support_feed($1::jsonb,$2::timestamptz)",[JSON.stringify([{title:"old"}]),"2026-12-14T12:00:00Z"]);
   assert.equal((await q("select items from support_feed"))[0].items[0].title,"new");
   await q("select store_kamis_feed($1::jsonb,$2::timestamptz)",[JSON.stringify([{price:100}]),"2026-12-15T12:00:00Z"]);
   await q("select store_kamis_feed($1::jsonb,$2::timestamptz)",[JSON.stringify([{price:1}]),"2026-12-14T12:00:00Z"]);
   assert.equal((await q("select items from kamis_feed"))[0].items[0].price,100);
  });
  console.log("PASS RLS/privileges, account isolation, create/get/replace/delete, version conflicts, snapshot monotonicity");
  // Test actual anonymous public search and diary category constraint.
  await q("insert into square_post(author_id,category,title,body,region,industry,hidden,deleted) values($1,'diary','unique-diary','visible','전국','외식업',false,false),($1,'diary','unique-diary-hidden','hidden','전국','외식업',true,false),($1,'diary','unique-diary-deleted','deleted','전국','외식업',false,true),($2,'diary','unique-diary-other','other','전국','교육업',false,false)",[A,B]);
  await as("anon",async()=>{
    const data=(await q("select owner_square_search($1::jsonb) as result",[JSON.stringify({q:"unique-diary",category:"diary",industry:"외식업"})]))[0].result;
    assert.equal(data.posts.length,1);assert.equal(data.posts[0].title,"unique-diary");assert(!("author_id" in data.posts[0]));assert(!("body" in data.posts[0]));
    await assert.rejects(q("select * from square_post"));
  });
  console.log("PASS public search: diary allowed, hidden/deleted/other-industry excluded, no identity or body disclosure");
  // New real listing feedback: owner-only changes, reporting and staff review.
  const C="33333333-3333-4333-8333-333333333333";
  await q("insert into auth.users(id,email) values($1,'staff@test')",[C]);
  await q("update account set role='staff' where id=$1",[C]);
  const rid=(await q("insert into request(no,user_id,side,form,cat,name,tel,agree_at,listing_state) values('LOCAL-FEEDBACK',$1,'close','sell','store','test','00000000000',now(),'approved') returning id",[A]))[0].id;
  const slug=(await q("insert into storeway_listing(request_id,kind,title,state,region,industry) values($1,'store','isolated listing','live','gyeonggi','cafe') returning slug",[rid]))[0].slug;
  const feedback=async(action,payload={})=>(await q("select owner_listing_feedback($1,$2::jsonb) as v",[action,JSON.stringify(payload)]))[0].v;
  await as("anon",async()=>{await assert.rejects(feedback("mine"));await assert.rejects(q("select * from storeway_listing_feedback"));});
  await as("authenticated",async()=>{
    await q("select become($1)",[B]);
    await assert.rejects(feedback("submit",{slug,kind:"edit",reason:"modify",note:"변경 확인"}));
    await assert.rejects(feedback("queue"));
    await assert.rejects(q("select * from storeway_listing_feedback"));
    assert.equal((await q("select * from storeway_listing")).length,0);
    await assert.rejects(feedback("submit",{slug,kind:"report",reason:"other",note:"010-1234-5678"}));
    assert.equal((await feedback("submit",{slug,kind:"report",reason:"outdated",note:"거래 확인 필요"})).duplicate,false);
    assert.equal((await feedback("submit",{slug,kind:"report",reason:"outdated",note:"거래 확인 필요"})).duplicate,true);
    const mine=await feedback("mine");assert.equal(mine.items.length,1);assert.equal(mine.owned.length,0);assert(!("note" in mine.items[0]));
    await q("select become($1)",[A]);
    assert.equal((await feedback("mine")).items.length,0);
    assert.equal((await feedback("mine")).owned[0].slug,slug);
    assert.equal((await feedback("submit",{slug,kind:"edit",reason:"modify",note:"월세 조정 부탁"})).ok,true);
    await q("select become($1)",[C]);
    const queue=await feedback("queue");assert.equal(queue.items.length,2);assert(queue.items.every(i=>!("user_id" in i)&&!("request_id" in i)));
    const report=queue.items.find(i=>i.kind==="report");
    assert.equal((await feedback("resolve",{id:report.id,state:"reviewed"})).ok,true);
    assert.equal((await feedback("resolve",{id:report.id,state:"reviewed"})).ok,false);
    assert.equal((await feedback("queue")).items.length,1);
    await q("select become($1)",[B]);assert.equal((await feedback("mine")).items[0].state,"reviewed");
  });
  assert.equal((await q("select title from storeway_listing where slug=$1",[slug]))[0].title,"isolated listing");
  console.log("PASS owner-only edit request, authenticated report/duplicate protection, PII rejection, staff-only queue and resolution; public data unchanged");
  // Existing privacy-sensitive leave path must remove Storeway backup even if shared login survives.
  await as("service_role",async()=>{await rpc(A,"save",state,null);});
  await as("authenticated",async()=>{
   await q("select become($1)",[A]);
   const leave=(await q("select leave_storeway('privacy') as v"))[0].v;
   assert.equal(leave.ok,true);
  });
  await as("service_role",async()=>{assert.equal((await rpc(A,"get",null,null)).state,null);});
  assert.equal((await q("select count(*)::int as n from storeway_listing_feedback where user_id=$1",[A]))[0].n,0);
  assert.equal((await q("select count(*)::int as n from storeway_listing_feedback where user_id=$1",[B]))[0].n,1);
  console.log("PASS withdrawal removes private account backup and own listing feedback, not other users' records");
 }finally{await db.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
