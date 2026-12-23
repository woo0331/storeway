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

 await db.exec(await fs.readFile('db/kokoway_life_suite.sql','utf8'));await db.exec(await fs.readFile('db/kokoway_life_suite.sql','utf8'));
 const rmMigration=await fs.readFile('db/hanport_region_roommate.sql','utf8');await db.exec(rmMigration);await db.exec(rmMigration);

 const hp=(op,data={})=>call('hanport_life',op,data);
 const create=async()=>{const recovery=token(),session=token(),m=await hp('create_account',{recovery,new_session:session});return {id:m.id,session,recovery}};
 const a=await create(),b=await create(),c=await create(),d=await create();
 const as=(u,op,data={})=>hp(op,{...data,session:u.session});
 assert.notEqual(a.id,b.id);assert.equal((await as(a,'me')).id,a.id);
 const restore=token();assert.equal((await hp('restore_account',{recovery:a.recovery,new_session:restore})).id,a.id);await assert.rejects(hp('restore_account',{recovery:token(),new_session:token()}));
 await assert.rejects(hp('load'));await assert.rejects(hp('admin_dashboard'));
 const profile={lang:'all',region:'metro',purpose:'study',duration:'year',budget:1000000,employment:'seeking',needs:['jobs']};
 assert.equal((await as(a,'save',{kind:'profile',payload:profile,rev:0})).rev,1);assert.deepEqual((await as(b,'load')).docs,{});assert.deepEqual((await hp('load',{session:restore})).docs.profile.payload,profile);await assert.rejects(as(a,'save',{kind:'profile',payload:profile,rev:0}));
 const dt=new Date(Date.now()+86400000*7+9*3600000).toISOString().slice(0,10),prefs={categories:['used','connect','deadline','consultation','provider'],marketing:false,frequency:'daily',quietStart:22,quietEnd:7,maxPrice:0,minSalary:0,maxDeposit:0,maxRent:0,push:false};
 await as(a,'save',{kind:'preferences',payload:prefs,rev:0});await as(a,'save',{kind:'planner',payload:{items:[{id:randomUUID(),title:'QA lease',date:dt,type:'lease',amount:100,done:false,monthly:false,note:'QA',reminders:[7]}]},rev:0});
 assert.equal((await as(a,'notices')).items.filter(x=>x.kind==='deadline').length,1);assert.equal((await as(a,'notices')).items.filter(x=>x.kind==='deadline').length,1);
 const used=randomUUID(),post={id:used,kind:'used',title:'QA desk',description:'QA private exchange',region:'metro',lang:'en',category:'furniture',detail:{condition:'Good',translated:{vi:'QA ban'}},price:50000,adult:true};
 await assert.rejects(as(a,'post_create',{...post,id:randomUUID(),description:'https://evil.example/'}));await assert.rejects(as(a,'post_create',{...post,id:randomUUID(),adult:false}));
 await as(a,'post_create',post);assert.deepEqual((await hp('browse',{kind:'used'})).items,[]);
 await admin(true);assert.equal((await hp('admin_dashboard')).posts.length,1);await hp('admin_post',{id:used,rev:1,action:'approved',confirmed:true});await admin(false);
 assert.equal((await hp('browse',{kind:'used'})).items[0].phone_verified,false);
 await assert.rejects(as(a,'request',{id:used,adult:true}));await as(b,'request',{id:used,adult:true});await assert.rejects(as(c,'messages',{id:used,participant:b.id}));await assert.rejects(as(b,'review',{id:used,rating:5,ratings:{communication:5,accuracy:5},text:'QA'}));
 await as(a,'decide',{id:used,participant:b.id,decision:'approve'});
 await as(b,'send_message',{id:used,participant:b.id,message_id:randomUUID(),text:'QA meet in public'});assert.equal((await as(a,'messages',{id:used,participant:b.id})).items.length,1);await assert.rejects(as(b,'send_message',{id:used,participant:b.id,message_id:randomUUID(),text:'https://example.com'}));
 await as(a,'confirm_trade',{id:used,participant:b.id,confirmed:true});await assert.rejects(as(b,'review',{id:used,rating:5,ratings:{communication:5,accuracy:5},text:'QA'}));await as(b,'confirm_trade',{id:used,confirmed:true});
 await as(b,'review',{id:used,rating:5,ratings:{communication:5,accuracy:5},text:'QA'});await as(b,'review',{id:used,rating:1,ratings:{communication:1,accuracy:1},text:'QA duplicate'});await admin(true);const rev=(await hp('admin_dashboard')).reviews;assert.equal(rev.length,1);await hp('admin_review',{id:used,member:b.id,approve:true});await admin(false);assert.equal((await hp('public_reviews',{id:used})).items[0].rating,5);
 const event=randomUUID(),e={id:event,kind:'connect',title:'QA Korean practice',description:'Free public exchange',region:'metro',lang:'ko',category:'ko_exchange',detail:{starts:new Date(Date.now()+2*86400000).toISOString(),capacity:2,age:'18+',venue:'Public library'},adult:true};
 await as(b,'post_create',e);await admin(true);await hp('admin_post',{id:event,rev:1,action:'approved',confirmed:true});await admin(false);
 await as(a,'request',{id:event,adult:true});await as(c,'request',{id:event,adult:true});await as(d,'request',{id:event,adult:true});
 assert.equal((await as(b,'decide',{id:event,participant:a.id,decision:'approve'})).status,'approved');assert.equal((await as(b,'decide',{id:event,participant:c.id,decision:'approve'})).status,'approved');assert.equal((await as(b,'decide',{id:event,participant:d.id,decision:'approve'})).status,'waitlisted');
 await as(a,'report',{id:event,reason:'spam'});await as(c,'report',{id:event,reason:'spam'});await as(d,'report',{id:event,reason:'spam'});assert.deepEqual((await hp('browse',{kind:'connect'})).items,[]);
 // New region and roommate pathways. Data remains private until approved.
 const room=randomUUID(),roomDetail={starts:new Date(Date.now()+4*86400000).toISOString(),capacity:3,age:'18+',venue:'Public library',province:'gyeonggi',budget_krw:450000,move_month:new Date(Date.now()+30*86400000).toISOString().slice(0,7),routine:'quiet'};
 const roomPost={id:room,kind:'connect',title:'QA roommate introduction',description:'Looking for a compatible adult roommate',region:'metro',lang:'vi',category:'sharehouse',detail:roomDetail,adult:true};
 await assert.rejects(as(a,'post_create',{...roomPost,id:randomUUID(),detail:{...roomDetail,province:'busan'}}));
 await assert.rejects(as(a,'post_create',{...roomPost,id:randomUUID(),detail:{...roomDetail,budget_krw:-1}}));
 await assert.rejects(as(a,'post_create',{...roomPost,id:randomUUID(),description:'deposit first'}));
 await as(a,'post_create',roomPost);
 assert.equal((await hp('browse',{kind:'connect',category:'sharehouse',areas:['gyeonggi','seoul']})).items.length,0);
 await admin(true);await hp('admin_post',{id:room,rev:1,action:'approved',confirmed:true});await admin(false);
 const matching=(await hp('browse',{kind:'connect',category:'sharehouse',areas:['gyeonggi','seoul']})).items;assert.equal(matching.length,1);assert.equal(matching[0].detail.budget_krw,450000);assert.equal(matching[0].detail.province,'gyeonggi');
 assert.deepEqual((await hp('browse',{kind:'connect',category:'sharehouse',areas:['busan','incheon']})).items,[]);
 assert.deepEqual((await hp('browse',{kind:'connect',category:'gatherings',areas:['gyeonggi','seoul']})).items,[]);
 await assert.rejects(hp('browse',{kind:'connect',areas:['seoul','busan','incheon']}));
 await assert.rejects(hp('browse',{kind:'connect',areas:['unknown']}));
 await as(d,'request',{id:room,adult:true});await assert.rejects(as(d,'send_message',{id:room,participant:d.id,message_id:randomUUID(),text:'QA'}));
 await as(a,'decide',{id:room,participant:d.id,decision:'approve'});await as(d,'send_message',{id:room,participant:d.id,message_id:randomUUID(),text:'Discuss at public library'});assert.equal((await as(a,'messages',{id:room,participant:d.id})).items.length,1);
 await as(a,'post_update',{id:room,rev:1,action:'close'}).catch(async()=>{const mine=(await as(a,'mine')).posts.find(x=>x.id===room);await as(a,'post_update',{id:room,rev:mine.rev,action:'close'})});
 assert.equal((await hp('browse',{kind:'connect',category:'sharehouse',areas:['gyeonggi']})).items.length,0);
 await admin(true);await hp('admin_report',{id:event,reporter:a.id});await hp('admin_restrict',{member:b.id,restricted:true});await admin(false);
 await assert.rejects(as(b,'post_create',{...e,id:randomUUID()}));await as(c,'delete_account',{confirmed:true});await assert.rejects(as(c,'me'));
 const f=(await hp('facilities')).items;assert.ok(f.some(x=>x.name.includes('Seoul Global Center')));
 await hp('maintenance');assert.equal((await as(a,'notices')).items.filter(x=>x.kind==='deadline').length,1);
 console.log('PASS life DB: member separation, restore, optimistic revision, deadline dedupe, published-only market, non-verified badge, offline bilateral trade, reviews, internal scoped messages, waitlist, reports, restrictions, deletion, verified facility, cron migration replay');

}finally{await db.close()}
