"use strict";
// Rehearse the actual 97 -> 98 upgrade with pre-existing rows, including a
// transaction failure and the observed production anon SELECT grant.
// All identities and rows are synthetic; no remote connections.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {PGlite}=require("@electric-sql/pglite");
const root=path.resolve(__dirname,".."),dir=path.join(root,"db/migrations");
const A="11111111-1111-4111-8111-111111111111",B="22222222-2222-4222-8222-222222222222",S="33333333-3333-4333-8333-333333333333";
(async()=>{
const db=new PGlite();let n=0;
const q=async(s,a=[]) => (await db.query(s,a)).rows;
const x=async(s,a=[])=>Object.values((await q(s,a))[0]||{})[0];
const exec=s=>db.exec(s);const pass=s=>console.log("PASS",++n,s);
const user=async(role,uid,fn)=>{await exec("set role "+role);try{await q("select become($1)",[uid]);return await fn()}finally{await exec("reset role")}};
try{
 await exec(fs.readFileSync(path.join(root,"db/test/00_stub_auth.sql"),"utf8"));
 await exec("alter role service_role bypassrls");
 for(const f of fs.readdirSync(dir).filter(f=>/^\d{4}_.+\.sql$/.test(f)&&!f.endsWith("_down.sql")&&Number(f.slice(0,4))<98).sort())await exec(fs.readFileSync(path.join(dir,f),"utf8"));
 assert.equal(await x("select max(n)::int from schema_version"),97);
 await exec("grant select on storeway_listing,storeway_listing_photo to anon");
 await q("insert into auth.users(id,email) values($1,'a@test.invalid'),($2,'b@test.invalid'),($3,'staff@test.invalid')",[A,B,S]);
 await q("update account set role='staff' where id=$1",[S]);
 const r=await x("insert into request(no,user_id,side,form,cat,name,tel,agree_at,listing_state) values('SW-QA97-0001',$1,'close','sell','store','fixture','01000000000',now(),'approved') returning id",[A]);
 const l=await x("insert into storeway_listing(request_id,published_by,kind,title,state,region,industry) values($1,$2,'store','upgrade fixture','live','경기','cafe') returning slug",[r,S]);
 const before=await q("select * from storeway_listing");
 assert.equal(await user("authenticated",B,()=>x("select count(*)::int from storeway_listing where request_id=$1",[r])),1);
 pass("schema 97 populated; pre-existing raw live row readable to unrelated account (risk reproduced)");
 const m=fs.readFileSync(path.join(dir,"0098_listing_feedback.sql"),"utf8");
 // inject deliberate failure before commit; explicit rollback must preserve 97.
 const bad=m.replace(/\bcommit;\s*$/i,"select 1/0;\ncommit;");assert.notEqual(bad,m);
 await assert.rejects(exec(bad));await exec("rollback;");
 assert.equal(await x("select max(n)::int from schema_version"),97);
 assert.equal(await x("select to_regclass('public.storeway_listing_feedback')"),null);
 assert.deepEqual(await q("select * from storeway_listing"),before);
 assert.equal(await x("select count(*)::int from pg_policies where tablename='storeway_listing' and policyname='listing_live'"),1);
 pass("injected transaction failure rolls back version, policy, new table and data");
 await exec(m);
 assert.equal(await x("select max(n)::int from schema_version"),98);
 assert.deepEqual(await q("select * from storeway_listing"),before);
 assert.equal(await user("authenticated",B,()=>x("select count(*)::int from storeway_listing")),0);
 assert.equal(await user("authenticated",A,()=>x("select count(*)::int from storeway_listing")),0);
 assert.equal(await user("authenticated",S,()=>x("select count(*)::int from storeway_listing")),1);
 assert.equal(await user("service_role",null,()=>x("select count(*)::int from storeway_listing where state='live'")),1);
 try{assert.equal(await user("anon",null,()=>x("select count(*)::int from storeway_listing")),0)}catch(e){assert.match(String(e.message),/permission denied/)}
 pass("schema 98 preserves listing and staff/server access; removes direct raw customer access");
 const feedback=(a,p={})=>x("select owner_listing_feedback($1,$2::jsonb)",[a,JSON.stringify(p)]);
 await user("authenticated",A,async()=>{const got=await feedback("mine");assert.equal(got.owned[0].slug,l);assert.equal((await feedback("submit",{slug:l,kind:"edit",reason:"modify",note:"모의 변경"})).ok,true)});
 await user("authenticated",B,async()=>{assert.equal((await feedback("mine")).items.length,0);await assert.rejects(feedback("submit",{slug:l,kind:"edit",reason:"withdraw"}));await assert.rejects(feedback("queue"));assert.equal((await feedback("submit",{slug:l,kind:"report",reason:"outdated"})).ok,true)});
 await user("authenticated",S,async()=>{assert.equal((await feedback("queue")).items.length,2)});
 assert.deepEqual(await q("select * from storeway_listing"),before);
 pass("upgraded data supports owner correction, public report, staff queue and no unapproved publication");
 // Keep 98 privacy fix on application rollback. Do not erase incoming feedback.
 assert.equal(await x("select count(*)::int from storeway_listing_feedback"),2);
 const unsafe=await q("select tablename from pg_tables where schemaname='public' and not rowsecurity");
 assert.deepEqual(unsafe,[]);
 pass("all candidate public tables RLS enabled; app-only rollback preserves feedback and privacy");
 console.log("PASS",n,"upgrade checks");
}finally{await db.close()}
})().catch(e=>{console.error(e?.message||e);process.exitCode=1});
