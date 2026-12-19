import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const {PGlite}=await import(process.env.PGLITE_MODULE||'@electric-sql/pglite');const db=new PGlite();
try{
 const base=await fs.readFile('db/kokoway_launch.sql','utf8');await db.exec('create role anon; create role authenticated;');await db.exec(base.slice(0,base.indexOf('create or replace function kokoway_private.dispatch'))+'\ncommit;');
 await db.exec(await fs.readFile('db/kokoway_reply_languages.sql','utf8'));
 const langs=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
 const add=(lang,kind)=>db.query("insert into kokoway_private.cases(token_hash,kind,category,lang,region,subject,detail,notice,expires_at) values(sha256(convert_to($1,'UTF8')),$2,'mobile',$3,'metro','QA','Test','2026-12-18-v1',now()+interval '1 day') returning lang",[kind+':'+lang,kind,lang]);
 for(const l of langs)assert.equal((await add(l,'customer')).rows[0].lang,l);for(const l of ['zh-CN','id','th','bad'])await assert.rejects(add(l,'partner'));await assert.rejects(add('bad','customer'));await assert.rejects(add('ru','privacy'));
 await add('ko','partner');await db.exec('set role anon');await assert.rejects(db.query('select lang from kokoway_private.cases'));await db.exec('reset role');
 console.log('PASS: 31 customer consultation languages; unsupported codes, noncustomer expansion and direct public reads denied.');
}finally{await db.close()}
