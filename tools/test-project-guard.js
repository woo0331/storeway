"use strict";
// Deployment preflight regression tests. No keys or network traffic.
const assert=require("node:assert/strict");
const guard=require("../api/_project_guard"), db=require("../api/_db"), auth=require("../api/_auth");
const session=require("../api/session"), health=require("../api/admin-health");
const A=guard.ACTIVE_STOREWAY_REF, B="aaaaaaaaaaaaaaaaaaaa", OTHER="gzdofrwhfbmbcqgzwtef";
const jwt=(ref,role)=>"e30."+Buffer.from(JSON.stringify({ref,role})).toString("base64url")+".mock";
function stage(s,ref){
  Object.assign(process.env,{VERCEL:"1",VERCEL_ENV:s,STOREWAY_ACCOUNTS_OPEN:"1",STOREWAY_INTAKE_OPEN:"quote,close,sell,join",SUPABASE_URL:"https://"+ref+".supabase.co",SUPABASE_ANON_KEY:jwt(ref,"anon"),SUPABASE_SERVICE_KEY:jwt(ref,"service_role"),ADMIN_PASSWORD:"mock-only"});
  delete process.env.STOREWAY_PRODUCTION_REF;delete process.env.STOREWAY_PREVIEW_REF;delete process.env.STOREWAY_LOCAL_QA;
}
function response(){return {code:200,headers:{},body:null,status(x){this.code=x;return this;},setHeader(k,v){this.headers[k.toLowerCase()]=v},json(b){this.body=b;return this;}}}
(async()=>{
let n=0,calls=0;
const pass=s=>console.log("PASS",++n,s);
global.fetch=async()=>{calls++;throw Error("network disabled");};
stage("production",A);assert(auth.authReady()&&db.dbReady());assert.equal(auth.publicConf().anonKey,jwt(A,"anon"));pass("verified Storeway production target and key roles");
process.env.SUPABASE_ANON_KEY=jwt(A,"service_role");assert.equal(auth.publicConf(),null);assert(!guard.publicReady());pass("service JWT cannot be returned as a public key");
process.env.SUPABASE_ANON_KEY="sb_secret_abcdefghijklmnopqrstu";assert.equal(auth.publicConf(),null);pass("opaque secret cannot be returned as public");
stage("production",A);process.env.SUPABASE_SERVICE_KEY=jwt(A,"anon");assert(!db.dbReady()&&!auth.authReady());pass("same public/server key blocks both paths");
stage("production",A);process.env.SUPABASE_ANON_KEY=jwt(B,"anon");assert(!auth.authReady());pass("public key project mismatch blocked");
stage("production",B);assert(!db.dbReady()&&!auth.authReady());pass("production cannot be repointed by URL");
process.env.STOREWAY_PRODUCTION_REF=B;assert(!db.dbReady());pass("production cannot be repointed by env override");
stage("preview",A);process.env.STOREWAY_PREVIEW_REF=A;assert(!db.dbReady()&&!auth.authReady());pass("preview cannot share production DB");
stage("preview",OTHER);process.env.STOREWAY_PREVIEW_REF=OTHER;assert(!db.dbReady());pass("other platform target rejected");
stage("preview",B);assert(!db.dbReady());process.env.STOREWAY_PREVIEW_REF=B;assert(db.dbReady()&&auth.authReady());pass("explicit isolated preview only");
process.env.SUPABASE_URL="https://"+B+".supabase.co.evil.invalid";assert(!db.dbReady());pass("lookalike URL blocked");
stage("production",A);process.env.SUPABASE_ANON_KEY="sb_publishable_abcdefghijklmnopqrstu";process.env.SUPABASE_SERVICE_KEY="sb_secret_abcdefghijklmnopqrstu";assert(db.dbReady()&&auth.authReady());pass("supported opaque formats (actual ownership verified by backend)");
stage("preview",A);const r=response();await session({method:"GET",headers:{}},r);assert(!r.body.auth&&!r.body.conf&&!r.body.kakao&&!r.body.intake.quote);assert.equal((await db.dbSelect("request","?select=id")).ok,false);assert.equal((await db.dbRpc("a.b.c","leave_check",{})).ok,false);assert.equal((await db.dbAnonRpc("owner_square_search",{})).ok,false);assert.equal(calls,0);pass("misconfiguration blocks all session/RPC/DB paths before fetch");
const h=response();await health({method:"GET",headers:{authorization:"Basic "+Buffer.from("qa:mock-only").toString("base64")}},h);assert.equal(h.code,200);assert(!h.body.db.isolation.target&&!h.body.db.store&&!h.body.db.auth);assert.equal(calls,0);assert(!JSON.stringify(h.body).includes(A));pass("protected diagnostic reports booleans only and makes no remote probe");
const h2=response();await health({method:"GET",headers:{}},h2);assert.equal(h2.code,401);assert.equal(calls,0);pass("direct diagnostic requires Basic authentication");
delete process.env.VERCEL;delete process.env.VERCEL_ENV;process.env.NODE_ENV="production";assert(!guard.target().ok);pass("unknown deployed stage fails closed");
delete process.env.NODE_ENV;process.env.VERCEL_ENV="preview";process.env.STOREWAY_LOCAL_QA="1";process.env.SUPABASE_URL="http://127.0.0.1:8971";assert(guard.target().local);process.env.SUPABASE_URL="https://"+A+".supabase.co";assert(!guard.target().ok);pass("local QA exception confined to loopback");
console.log("PASS",n,"deployment boundary checks");
})().catch(e=>{console.error(e.message);process.exitCode=1});
