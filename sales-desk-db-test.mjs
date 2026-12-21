import fs from 'node:fs/promises';import assert from 'node:assert/strict';import {randomUUID} from 'node:crypto';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const db=new PGlite();const q=async(s,a=[]) => (await db.query(s,a)).rows;
try{
 await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table auth.sessions(id uuid primary key,user_id uuid);create table public.account(id uuid primary key,role text);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.session',true))$$;grant usage on schema auth to public;
 insert into auth.users values('00000000-0000-4000-8000-000000000001',now());insert into public.account values('00000000-0000-4000-8000-000000000001','admin');insert into auth.sessions values('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001');`);
 for(const f of ['kokoway_launch.sql','kokoway_launch_hardening.sql','kokoway_reply_languages.sql','kokoway_automation.sql','kokoway_growth.sql','kokoway_sales.sql','kokoway_operations_plus.sql','kokoway_customer_care.sql','kokoway_finance.sql','kokoway_pilot.sql','kokoway_sales_desk.sql'])await db.exec(await fs.readFile('db/'+f,'utf8'));
 await db.exec("insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')))");

 let n=0;const call=async(op,data={},gate='test-gate')=>(await q("select public.kokoway_sales_desk($1,$2,$3::jsonb,$4) as v",[gate,op,JSON.stringify(data),(++n).toString(16).padStart(64,'0')]))[0].v;
 await assert.rejects(call('admin_lead_desk'));await assert.rejects(call('admin_lead_desk',{},'bad'));
 await db.exec("set test.uid='00000000-0000-4000-8000-000000000001';set test.session='00000000-0000-4000-8000-000000000002'");
 if(process.env.LEAD_IMPORT){await db.exec(await fs.readFile(process.env.LEAD_IMPORT,'utf8'));await db.exec(await fs.readFile(process.env.LEAD_IMPORT,'utf8'));assert.equal((await q('select count(*)::int n from kokoway_private.lead_research'))[0].n,176);assert.equal((await q('select count(*)::int n from kokoway_private.lead_research where priority=1'))[0].n,48)}
 let d=await call('admin_lead_desk');const p=d.rows.find(x=>x.id==='kt');assert(p);assert(d.rows.every(x=>x.status==='research'));assert(!JSON.stringify(d).includes('token_hash'));
 const save={id:p.id,expected_updated_at:p.updated_at,stage:'discussion',owner:'ops',next_date:'2026-12-22',checks:['scope','business'],fee_type:'rate',fee_value:1500,settlement_days:30,link_action:'keep'};
 await assert.rejects(call('admin_lead_save',{...save,checks:['no']}));await assert.rejects(call('admin_lead_save',{...save,fee_value:10001}));await assert.rejects(call('admin_lead_save',{...save,stage:'agreement'}));assert.equal((await call('admin_lead_save',save)).ok,true);await assert.rejects(call('admin_lead_save',save));
 let now=(await call('admin_lead_desk')).rows.find(x=>x.id===p.id);assert.equal(now.status,'discussion');assert.equal(now.fee_value,1500);assert.equal(now.owner,'ops');assert.equal(now.next_date,'2026-12-22');
 const mk=async(kind,status,category='internet')=>(await q("insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status,company) values(sha256(convert_to($1,'UTF8')),$2,$4,'ko','seoul','PRIVATE SUBJECT','PRIVATE BODY','2026-12-18-v1',$3,'TEST COMPANY') returning id",[randomUUID(),kind,status,category]))[0].id;
 const app=await mk('partner','reviewing'),customer=await mk('customer','reviewing'),wrong=await mk('partner','reviewing','mobile'),expired=await mk('partner','reviewing');
 await q("update kokoway_private.cases set expires_at=now()-interval '1 second' where id=$1",[expired]);
 for(const id of [customer,wrong,expired])await assert.rejects(call('admin_lead_application_find',{id:p.id,case_id:id}));
 const found=await call('admin_lead_application_find',{id:p.id,case_id:app});assert.equal(found.company,'TEST COMPANY');assert(!JSON.stringify(found).includes('PRIVATE'));
 const link={...save,expected_updated_at:now.updated_at,link_action:'link',case_id:app,link_confirmed:true};await assert.rejects(call('admin_lead_save',{...link,link_confirmed:false}));await call('admin_lead_save',link);
 now=(await call('admin_lead_desk')).rows.find(x=>x.id===p.id);assert.equal(now.application.id,app);assert.equal((await q("select status from kokoway_private.cases where id=$1",[app]))[0].status,'reviewing');
 const other=(await call('admin_lead_desk')).rows.find(x=>x.id==='skb');await assert.rejects(call('admin_lead_application_find',{id:other.id,case_id:app}));
 await call('admin_lead_save',{...save,expected_updated_at:now.updated_at,stage:'agreement',agreement_confirmed:true,checks:['business','scope','language','fees','cancellation','privacy','qualification']});
 await q('delete from kokoway_private.cases where id=$1',[app]);assert.equal((await call('admin_lead_desk')).rows.find(x=>x.id===p.id).application,null);
 await db.exec("set test.session='00000000-0000-4000-8000-000000000003'");await assert.rejects(call('admin_lead_desk'));await db.exec('set role anon');await assert.rejects(q('select * from kokoway_private.lead_research'));await assert.rejects(q("select public.kokoway_sales_desk('test-gate','admin_lead_desk','{}','x')"));await db.exec('reset role');
 console.log('PASS: import 176×2, dedupe, admin gate, revision conflict, fee/checklist, verified application identity workflow, expiry and cascade, no approval side effect');
}finally{await db.close()}
