import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const db=new PGlite();
const q=async(s,a=[])=> (await db.query(s,a)).rows;
try{
 await db.exec(`create role anon; create role authenticated; create schema auth; create table auth.users(id uuid primary key,email_confirmed_at timestamptz);create table auth.sessions(id uuid primary key,user_id uuid);create table public.account(id uuid primary key,role text);create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('session_id',current_setting('test.session',true))$$;grant usage on schema auth to public;
 insert into auth.users values('00000000-0000-4000-8000-000000000001',now());insert into public.account values('00000000-0000-4000-8000-000000000001','admin');insert into auth.sessions values('00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000001');`);
 for(const f of ['kokoway_launch.sql','kokoway_launch_hardening.sql','kokoway_reply_languages.sql','kokoway_customer_care.sql'])await db.exec(await fs.readFile('db/'+f,'utf8'));
 await db.exec("insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')))");
 let i=0;const call=async(op,d={},gate='test-gate')=>(await q("select public.kokoway_customer_care($1,$2,$3::jsonb,$4) v",[gate,op,JSON.stringify(d),(++i).toString(16).padStart(64,'0')]))[0].v;
 const orig=async(op,d)=>(await q("select public.kokoway_dispatch('test-gate',$1,$2::jsonb,$3) v",[op,JSON.stringify(d),(++i).toString(16).padStart(64,'0')]))[0].v;
 const token='a'.repeat(64),other='b'.repeat(64),nonce='00000000-0000-4000-8000-000000000010',nonce2='00000000-0000-4000-8000-000000000011';
 const create=async (token,lang='ne')=>orig('submit',{token,kind:'customer',category:'internet',lang,region:'metro',subject:'QA consultation',detail:'Test only',company:'',consent:'2026-12-18-v1'});
 const c=await create(token),c2=await create(other,'en');
 await assert.rejects(call('admin_cs_queue'));await assert.rejects(call('receipt_reply_safe',{token,text:'test',request_id:nonce},'invalid'));
 await call('receipt_reply_safe',{token,text:'test question',request_id:nonce});await call('receipt_reply_safe',{token,text:'test question',request_id:nonce});
 await assert.rejects(call('receipt_reply_safe',{token,text:'different text',request_id:nonce}));assert.equal((await orig('track',{token})).messages.length,1);
 await assert.rejects(call('receipt_reply_safe',{token:other,text:'example@example.com',request_id:nonce}));
 await db.exec("set test.uid='00000000-0000-4000-8000-000000000001';set test.session='00000000-0000-4000-8000-000000000002'");
 let d=await call('admin_cs_queue');assert.equal(d.total,2);assert.equal(d.counts.waiting,2);assert.equal((await call('admin_cs_queue',{lang:'ne'})).total,1);
 const due=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'});
 const u={id:c.id,priority:'high',lane:'ops',followup_on:due,revision:0};await call('admin_cs_update',u);await call('admin_cs_update',u);await assert.rejects(call('admin_cs_update',{...u,priority:'normal'}));
 d=await call('admin_cs_queue',{filter:'due'});assert.equal(d.total,1);assert.equal(d.rows[0].revision,1);assert.equal(d.rows[0].priority,'high');
 await call('admin_reply_safe',{id:c.id,text:'test answer',request_id:nonce2});await call('admin_reply_safe',{id:c.id,text:'test answer',request_id:nonce2});
 assert.equal((await orig('track',{token})).messages.length,2);d=await call('admin_cs_queue',{filter:'replied'});assert.equal(d.total,1);
 await q("update kokoway_private.cases set created_at=now()-interval '25 hours' where id=$1",[c2.id]);d=await call('admin_cs_queue',{filter:'late'});assert.equal(d.rows[0].id,c2.id);
 await orig('erase',{token});assert.equal((await q("select count(*) n from kokoway_private.cs_tasks"))[0].n,0);assert.equal((await q("select count(*) n from kokoway_private.cs_reply_events"))[0].n,0);
 await db.exec('set role anon');await assert.rejects(q('select * from kokoway_private.cs_tasks'));await assert.rejects(q('select * from kokoway_private.cs_reply_events'));await db.exec('reset role');
 console.log('PASS real hardened dispatch: admin session, customer key ownership, locale filter, due/high queue, optimistic lock, safe replies, PII rejection, late escalation, deletion cascade, RLS.');
}finally{await db.close()}
