import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const db=new PGlite();
try {
 const base=await fs.readFile('db/kokoway_launch.sql','utf8'),auto=await fs.readFile('db/kokoway_automation.sql','utf8'),growth=await fs.readFile('db/kokoway_growth.sql','utf8');
 await db.exec("create role anon; create role authenticated; create schema auth; create function auth.uid() returns uuid language sql as $$ select null::uuid $$; grant usage on schema auth to public;");
 await db.exec(base.slice(0,base.indexOf('create or replace function kokoway_private.dispatch'))+'\ncommit;');
 await db.exec(auto.slice(0,auto.indexOf('create or replace function kokoway_private.automation'))+'\ncommit;');
 await db.exec(growth.slice(0,growth.indexOf('-- Preserve existing housing'))+'\ncommit;');
 await db.exec("create function kokoway_private.dispatch(text,text,jsonb,text) returns jsonb language plpgsql as $$ begin if current_setting('test.admin',true) is distinct from 'true' then raise exception 'forbidden' using errcode='42501'; end if; return '{}'::jsonb; end $$; grant usage on schema kokoway_private to anon,authenticated;");
 await db.exec(await fs.readFile('db/kokoway_offer_cards.sql','utf8'));
 await db.exec("insert into kokoway_private.config(key_hash) values(sha256(convert_to('test-gate','UTF8')));");
 const call=async(op,data={},gate='test-gate')=>(await db.query("select public.kokoway_offer_cards($1,$2,$3::jsonb,$4) v",[gate,op,JSON.stringify(data),'a'.repeat(64)])).rows[0].v;
 const newCase=async(kind,token,status)=>(await db.query("insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,status) values(sha256(convert_to($1,'UTF8')),$2,'internet','ko','seoul','QA','QA','2026-12-18-v1',$3) returning id",[token,kind,status])).rows[0].id;
 const partner=await newCase('partner','b'.repeat(64),'approved'),offer=(await db.query("insert into kokoway_private.offers(partner_case,category,title,provider,region,description,published,verified_at) values($1,'internet','QA','QA','seoul','QA',true,now()) returning id",[partner])).rows[0].id;
 const provider=(await db.query("insert into kokoway_private.providers(application_id,name,category,region,languages,capacity,fee_type,fee_value,enabled,ready,verified_until) values($1,'QA','internet','seoul',array['ko'],4,'fixed',100,true,true,now()+interval '1 day') returning id",[partner])).rows[0].id;
 await db.query("insert into kokoway_private.offer_terms(offer_id,monthly_krw,languages,conditions) values($1,0,array['ko'],'QA')",[offer]);
 let x=(await call('offer_cards',{ids:[offer]}))[0];assert.equal(x.partner_ready,true);assert.equal(x.jpeg,null);assert.equal(x.monthly_krw,0);assert.equal(x.review_count,null);
 await assert.rejects(call('offer_cards',{ids:[offer]},'bad-gate'));await assert.rejects(call('admin_offer_photo',{id:offer,action:'remove'}));await db.exec("set test.admin='true'");
 await assert.rejects(call('admin_offer_photo',{id:offer,action:'save',verified:true,jpeg:'bad'}));await assert.rejects(call('admin_offer_photo',{id:offer,action:'save',verified:false,jpeg:'bad'}));
 const photo=Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(100)]).toString('base64');
 await call('admin_offer_photo',{id:offer,action:'save',verified:true,jpeg:photo});assert.equal((await call('offer_cards',{ids:[offer]}))[0].jpeg,photo);await call('admin_offer_photo',{id:offer,action:'remove'});assert.equal((await call('offer_cards',{ids:[offer]}))[0].jpeg,null);
 const records=[];
 for(let i=1;i<=3;i++){const token=String(i).repeat(64),customer=await newCase('customer',token,'reviewing'),id=(await db.query("insert into kokoway_private.assignments(case_id,provider_id,provider_name,fee_type,fee_value,status,consent) values($1,$2,'QA','fixed',100,'verified','match-v1') returning id",[customer,provider])).rows[0].id;records.push({id,token,customer});await db.query("insert into kokoway_private.settlements(assignment_id,amount,commission) values($1,100,10)",[id]);assert.equal((await call('offer_review_get',{id,token})).eligible,true);await assert.rejects(call('offer_review_save',{id,token,rating:5,action:'save'}));await call('offer_review_save',{id,token,rating:i+2,action:'save',consent:'rating-v1'});}
 x=(await call('offer_cards',{ids:[offer]}))[0];assert.equal(x.review_count,3);assert.equal(Number(x.review_score),4);
 assert.equal((await call('offer_review_get',{id:records[0].id,token:records[1].token})).eligible,false);
 await call('offer_review_save',{id:records[0].id,token:records[0].token,rating:5,action:'save',consent:'rating-v1'});assert.equal((await call('offer_cards',{ids:[offer]}))[0].review_count,3);
 await call('offer_review_save',{id:records[0].id,token:records[0].token,action:'remove'});assert.equal((await call('offer_cards',{ids:[offer]}))[0].review_count,null);
 await db.query("update kokoway_private.offers set published=false where id=$1",[offer]);assert.deepEqual(await call('offer_cards',{ids:[offer]}),[]);
 await db.exec('set role anon');await assert.rejects(db.query('select * from kokoway_private.provider_ratings'));await assert.rejects(db.query('select * from kokoway_private.offer_photos'));await db.exec('reset role');
 console.log('PASS: photo permission and validation, public visibility, verified transaction ratings, customer key isolation, consent, upsert/removal, minimum aggregation count, no direct table access.');
}finally{await db.close()}
