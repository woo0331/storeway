"use strict";
// Actual candidate schema in isolated PGlite; no external messaging.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {PGlite}=require("@electric-sql/pglite");
const root=path.resolve(__dirname,".."),dir=path.join(root,"db/migrations");
(async()=>{
 const db=new PGlite();let n=0;const q=async(s,a=[]) => (await db.query(s,a)).rows;
 const x=async(s,a=[])=>Object.values((await q(s,a))[0]||{})[0],exec=s=>db.exec(s);
 const pass=s=>console.log("PASS",++n,s);
 try{
  await exec(fs.readFileSync(path.join(root,"db/test/00_stub_auth.sql"),"utf8"));
  for(const f of fs.readdirSync(dir).filter(f=>/^\d{4}_.+\.sql$/.test(f)&&!f.endsWith("_down.sql")).sort())await exec(fs.readFileSync(path.join(dir,f),"utf8"));
  assert.equal(await x("select max(n)::int from schema_version"),99);
  const job=await x("insert into notify_job(kind,dedupe_key) values('ops_new','qa1') returning id");
  const job2=await x("insert into notify_job(kind,dedupe_key) values('ops_new','qa2') returning id");
  const job3=await x("insert into notify_job(kind,dedupe_key) values('ops_new','qa3') returning id");
  const as=async(role,fn)=>{await exec("set role "+role);try{return await fn()}finally{await exec("reset role")}};
  const claim=id=>x("select claim_notify($1)",[id]);
  const finish=(id,t,ok,err,uncertain=false)=>x("select finish_notify($1,$2,$3,$4,$5)",[id,t,ok,err,uncertain]);
  await as("anon",()=>assert.rejects(claim(job)));await as("authenticated",()=>assert.rejects(claim(job)));
  pass("claim/finish are service-only");
  await as("service_role",async()=>{
   const tokens=await Promise.all([claim(job),claim(job)]);
   assert.equal(tokens.filter(Boolean).length,1);const t=tokens.find(Boolean);
   assert.equal((await q("select * from due_notify(20)")).some(v=>v.id===job),false);
   assert.equal(await finish(job,"11111111-1111-4111-8111-111111111111",true,null),"skip");
   assert.equal(await finish(job,t,false,"webhook_503"),"failed");
   assert.equal(await claim(job),null);
   await assert.rejects(q("select mark_notify($1,true,null)",[job]));
  });
  pass("two competing claims: only one wins, owner-only settlement, backoff, legacy writer denied");
  await q("update notify_job set next_at=now()-interval '1 second' where id=$1",[job]);
  await as("service_role",async()=>{const t=await claim(job);assert(t);assert.equal(await finish(job,t,true,null),"sent");assert.equal(await claim(job),null);assert.equal(await finish(job,t,true,null),"skip");});
  pass("due retry sends once and a settled job cannot be reclaimed");
  await as("service_role",async()=>{const t=await claim(job2);assert.equal(await finish(job2,t,false,"timeout",true),"gave_up");assert.equal(await claim(job2),null);});
  assert.equal(await x("select last_error from notify_job where id=$1",[job2]),"delivery_review");
  pass("ambiguous external delivery quarantined for operator review, not resent");
  await as("service_role",async()=>assert(await claim(job3)));
  await q("update notify_job set claim_at=now()-interval '16 min' where id=$1",[job3]);
  await as("service_role",async()=>{assert.equal((await q("select * from due_notify(20)")).some(v=>v.id===job3),false);assert.equal(await claim(job3),null);});
  assert.equal(await x("select status from notify_job where id=$1",[job3]),"gave_up");
  assert.equal(await x("select last_error from notify_job where id=$1",[job3]),"delivery_review");
  pass("crash/expired claim quarantined even after cron replay");
  console.log("PASS",n,"atomic notification workflow checks");
 }finally{await db.close()}
})().catch(e=>{console.error(e?.message||e);process.exitCode=1});
