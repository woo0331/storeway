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
 await db.exec(await fs.readFile('db/hanport_directory_carriers.sql','utf8'));
 await db.exec(await fs.readFile('db/hanport_service_readiness_20261226.sql','utf8'));
 await db.exec(await fs.readFile('db/hanport_mobility_20261226.sql','utf8'));
 const schema=JSON.parse((await fs.readFile('public/assets/market-schema-v1.js','utf8')).replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
 await db.exec("insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')))");

 const cats=Object.keys(schema);
 for(const category of cats){
  const key=token(),p=await apply('partner',key,category,'ko');
  await assert.rejects(studio('partner_studio_dashboard',{token:key}));
  await assert.rejects(dis('admin_offer',{id:p.id,title:'QA direct',description:'QA only',verified:true}));
  await admin(true);
  await assert.rejects(dis('admin_offer',{id:p.id,title:'QA direct',description:'QA only',verified:true}));
  await dis('admin_status',{id:p.id,status:'approved'});
  await assert.rejects(dis('admin_offer',{id:p.id,title:'QA direct',description:'QA only',verified:false}));
  await admin(false);
  assert.deepEqual(await grow('catalog_compare',{category}),[]);
  await assert.rejects(dis('admin_offer',{id:p.id,title:'QA direct',description:'QA only',verified:true}));
  await admin(true);
  await dis('admin_offer',{id:p.id,title:'QA direct',description:'QA synthetic only',verified:true});
  await admin(false);
  const direct=await grow('catalog_compare',{category});
  assert.equal(direct.length,1);assert.equal(direct[0].provider,'QA supplier');assert.equal(direct[0].category,category);assert.equal(direct[0].title,'QA direct');assert(!('partner_case' in direct[0]));
  await admin(true);await dis('admin_offer_hide',{offer_id:direct[0].id});await admin(false);
  assert.deepEqual(await grow('catalog_compare',{category}),[]);
  const offer={token:key,id:randomUUID(),title:'QA '+category,description:'QA synthetic information only',conditions:'QA conditions',monthly_krw:null,setup_krw:null,contract_months:null,languages:['ko','vi'],confirmed:true,revision:0};
  offer.specs=Object.fromEntries(schema[category].map(f=>[f.id,f.id==='province'?'gyeonggi':f.kind==='enum'?Object.keys(f.options)[0]:f.id==='map_lat_100'?3750:f.id==='map_lng_100'?12700:Math.min(30000,f.max)]));
  await assert.rejects(studio('partner_studio_submit',{...offer,specs:{...offer.specs,unrecognized:'secret'}}));
  await assert.rejects(studio('partner_studio_submit',{...offer,specs:{...offer.specs,province:'seoul'}}));
  const numeric=schema[category].find(f=>f.kind==='number');
  if(numeric) await assert.rejects(studio('partner_studio_submit',{...offer,specs:{...offer.specs,[numeric.id]:-1}}));
  await studio('partner_studio_submit',offer);
  assert.deepEqual(await grow('catalog_compare',{category}),[]);
  await assert.rejects(studio('admin_studio_review',{id:offer.id,revision:1,action:'publish',verified:true}));
  await admin(true);
  await assert.rejects(studio('admin_studio_review',{id:offer.id,revision:1,action:'publish',verified:false}));
  const item=await studio('admin_studio_review',{id:offer.id,revision:1,action:'publish',verified:true});
  assert.equal((await studio('admin_studio_review',{id:offer.id,revision:1,action:'publish',verified:true})).offer_id,item.offer_id);
  const list=await call('kokoway_partner_launch','admin_partner_launch_list',{category,filter:'all',q:'',offset:0});assert(list);
  await admin(false);const data=await grow('catalog_compare',{category});assert.equal(data.length,1);assert.equal(data[0].id,item.offer_id);assert.equal(data[0].provider,'QA supplier');assert.equal(data[0].category,category);assert.deepEqual(data[0].specs,offer.specs);
  assert(!('token_hash' in data[0])&&!('partner_case' in data[0]));assert.equal((await dis('catalog',{category})).length,1);
  const cust=await apply('customer',token(),category);assert(cust.id);
  // New informational categories do not implicitly gain automatic provider/settlement permission.
  await admin(true);if(['health','transit','education','banking','food','neighborhood','travel'].includes(category))await assert.rejects(auto('admin_auto_provider',{id:p.id,verified:true,languages:['ko'],capacity:1,fee_type:'fixed',fee_value:1000}));await admin(false);
  await q("update kokoway_private.offers set verified_at=now()-interval '31 days' where id=$1",[item.offer_id]);
  assert.equal((await grow('catalog_compare',{category})).length,0);assert.equal((await dis('catalog',{category})).length,0);
  await q("update kokoway_private.offers set verified_at=now() where id=$1",[item.offer_id]);
  await q("update kokoway_private.cases set expires_at=now()-interval '1 day' where id=$1",[p.id]);
  assert.equal((await grow('catalog_compare',{category})).length,0);assert.equal((await dis('catalog',{category})).length,0);
 }
 await assert.rejects(grow('catalog_compare',{category:'invalid'}));
 assert.equal((await q("select count(*) n from kokoway_private.providers"))[0].n,0);
 console.log('PASS 19 category direct admin create / hide and structured fields: submit, approval-only publishing, scoped public listing, expiry, no personal fields, admin category filter, no unapproved automatic provider.');
}finally{await db.close()}
