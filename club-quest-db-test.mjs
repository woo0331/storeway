import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {randomUUID,randomBytes} from 'node:crypto';import {createRequire} from 'node:module';const require=createRequire(import.meta.url);const {summarize,apiSources,localDay}=require('./lib/launch-readiness.cjs');const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const db=new PGlite();
const q=async(s,a=[]) => (await db.query(s,a)).rows;
let n=0;const token=()=>randomBytes(32).toString('hex');
const call=async(rpc,op,data={},gate='test-gate')=>(await q('select public.'+rpc+'($1,$2,$3::jsonb,$4) as v',[gate,op,JSON.stringify(data),(++n).toString(16).padStart(64,'0')]))[0].v;
const dis=(op,data)=>call('kokoway_dispatch',op,data),auto=(op,data)=>call('kokoway_automation',op,data),grow=(op,data)=>call('kokoway_growth',op,data),studio=(op,data)=>call('kokoway_partner_studio',op,data),plus=(op,data)=>call('kokoway_operations_plus',op,data);
const admin=async on=>db.exec(on?"set test.uid='00000000-0000-4000-8000-000000000001';set test.session='00000000-0000-4000-8000-000000000002'":"set test.uid='';set test.session=''");
const apply=async(kind,key,category,lang='vi',region='metro')=>dis('submit',{token:key,kind,category,lang,region,subject:'QA request',detail:'QA synthetic only',company:kind==='partner'?'QA supplier':'',consent:'2026-12-18-v1'});
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table auth.sessions(id uuid primary key,user_id uuid);create table public.account(id uuid primary key,role text);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.session',true))$$;grant usage on schema auth to public;insert into auth.users values('00000000-0000-4000-8000-000000000001',now());insert into public.account values('00000000-0000-4000-8000-000000000001','admin');insert into auth.sessions values('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001');`);
 for(const f of ['launch','launch_hardening','reply_languages','automation','growth','sales','offer_cards','operations_plus','customer_care','finance','customer_threads','partner_studio','partner_team','partner_launch','pilot','sales_desk'])await db.exec(await fs.readFile('db/kokoway_'+f+'.sql','utf8'));
 await db.exec(await fs.readFile('db/kokoway_growth_repair.sql','utf8'));
 await db.exec(await fs.readFile('db/kokoway_marketplace_categories.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_marketplace_categories.sql','utf8'));
 await db.exec(await fs.readFile('db/kokoway_market_specs.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_market_specs.sql','utf8'));
 const schema=JSON.parse((await fs.readFile('public/assets/market-schema-v1.js','utf8')).replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
 await db.exec(await fs.readFile('db/kokoway_market_pro.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_market_pro.sql','utf8'));
 await db.exec("insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')))");

 const hub=(op,data)=>call('kokoway_market_hub',op,data);

 await db.exec(await fs.readFile('db/kokoway_daily_pro.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_daily_pro.sql','utf8'));

 const club=(op,data={})=>call('kokoway_club_hub',op,data);
 await db.exec(await fs.readFile('db/kokoway_club_quest.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_club_quest.sql','utf8'));
 assert.deepEqual((await club('club_list')).events,[]);
 await assert.rejects(club('admin_club_dashboard'));
 const host=token(),payload={title:'QA study meetup',description:'Free group practice',venue:'Public library',region:'metro',category:'language',lang:'vi',capacity:2,starts_at:new Date(Date.now()+86400000*2).toISOString(),key:host,consent:true};
 await assert.rejects(club('club_create',{...payload,consent:false}));await assert.rejects(club('club_create',{...payload,title:'Call 010-1234-5678'}));
 const event=await club('club_create',payload);assert.equal(event.state,'pending');assert.equal((await club('club_create',payload)).id,event.id);await assert.rejects(club('club_create',{...payload,title:'Different'}));
 assert.deepEqual((await club('club_list')).events,[]);await assert.rejects(club('club_join',{id:event.id,key:token(),consent:true}));
 await admin(true);await assert.rejects(club('admin_club_review',{id:event.id,revision:1,action:'approve'}));await club('admin_club_review',{id:event.id,revision:1,action:'approve',verified:true});await assert.rejects(club('admin_club_review',{id:event.id,revision:1,action:'hold'}));
 const rid=randomUUID();await club('admin_club_reward_save',{id:rid,title:'QA reward',sponsor:'QA shop',points:500,stock:20,terms:'Not available'});await club('admin_club_reward_save',{id:rid,title:'QA reward',sponsor:'QA shop',points:500,stock:20,terms:'Not available'});assert.equal((await club('admin_club_dashboard')).rewards.length,1);assert.equal((await club('admin_club_dashboard')).reward_redemption_enabled,false);await club('admin_club_reward_archive',{id:rid});assert.equal((await club('admin_club_dashboard')).rewards.length,0);await admin(false);
 const repeatToken=token();const repeated=await club('club_repeat',{id:event.id,key:host,new_key:repeatToken,consent:true});assert.equal(repeated.state,'pending');assert.equal((await club('club_repeat',{id:event.id,key:host,new_key:repeatToken,consent:true})).id,repeated.id);assert.equal((await club('club_list',{region:'metro',category:'language',lang:'vi'})).events.length,1);assert.equal((await club('club_list',{region:'seoul'})).events.length,0);
 const a=token(),b=token(),c=token();assert.equal((await club('club_join',{id:event.id,key:a,consent:true})).state,'joined');assert.equal((await club('club_join',{id:event.id,key:a,consent:true})).state,'joined');assert.equal((await club('club_join',{id:event.id,key:b,consent:true})).state,'joined');assert.equal((await club('club_join',{id:event.id,key:c,consent:true})).state,'waitlisted');
 await assert.rejects(club('club_my',{id:event.id,key:token()}));await assert.rejects(club('club_cancel',{id:event.id,key:a}));
 await club('club_leave',{id:event.id,key:a});assert.equal((await club('club_my',{id:event.id,key:c})).state,'joined');assert.equal((await club('club_my',{id:event.id,key:host})).joined,2);
 for(let i=0;i<3;i++)await club('club_report',{id:event.id,reason:'danger'});assert.equal((await club('club_list')).events.length,0);assert.equal((await club('club_my',{id:event.id,key:b})).state,'held');
 await admin(true);let row=(await club('admin_club_dashboard')).events.find(x=>x.id===event.id);assert.equal(row.reports,3);await club('admin_club_review',{id:event.id,revision:row.revision,action:'approve',verified:true});await admin(false);await club('club_cancel',{id:event.id,key:host});assert.equal((await club('club_my',{id:event.id,key:b})).state,'cancelled');assert.equal((await club('club_list')).events.length,0);
 await db.exec("update kokoway_private.club_events set starts_at=now()-interval '31 days'");await club('club_maintenance');assert.equal((await q('select count(*)::int n from kokoway_private.club_events'))[0].n,0);
 await assert.rejects(call('kokoway_club_hub','club_list',{},'wrong'));assert.equal((await q("select count(*)::int n from pg_tables where schemaname='kokoway_private' and tablename like 'club_%' and rowsecurity"))[0].n,5);
 console.log('PASS club DB: gate, moderation, safe text, idempotent signup, privacy, capacity, waitlist promotion, reports, cancellation, draft reward and expiry, migration replay');
}finally{await db.close()}
