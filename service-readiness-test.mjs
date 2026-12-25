import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {PGlite} from '@electric-sql/pglite';
const schema=JSON.parse(fs.readFileSync('public/assets/market-schema-v1.js','utf8').replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
const baseline=fs.readFileSync('db/hanport_directory_carriers.sql','utf8');
const old=JSON.parse(baseline.split('$schema$')[1]);
const migration=fs.readFileSync('db/hanport_service_readiness_20261226.sql','utf8');
const db=new PGlite();
let assertions=0;const check=(v,msg)=>{assert(v,msg);assertions++};
const execute=(cat,specs)=>db.query('select kokoway_private.market_specs($1,$2,$3::jsonb) as v',[cat,'unknown',JSON.stringify(specs)]);
try{
 await db.exec('create role anon; create role authenticated; create schema kokoway_private;');
 await db.exec(baseline);
 const def=await db.query("select md5(pg_get_functiondef('kokoway_private.market_specs(text,text,jsonb)'::regprocedure)) as hash");
 console.log('baseline validator hash',def.rows[0].hash);
 check(def.rows[0].hash==='404fc69392e77872388df030870f1680','baseline equals production');
 await db.exec(migration);
 await db.exec(fs.readFileSync("db/hanport_mobility_20261226.sql","utf8"));
 for(const [cat,fields] of Object.entries(schema)){
  const sample=Object.fromEntries(fields.map(f=>[f.id,f.kind==='enum'?Object.keys(f.options)[0]:f.id==='map_lat_100'?3750:f.id==='map_lng_100'?12700:f.id==='min_days'?1:f.max]));
  const result=(await execute(cat,sample)).rows[0].v;assert.deepEqual(result,sample);assertions++;
  const legacy=Object.fromEntries(Object.keys(old[cat]).map(k=>[k,sample[k]]));assert.deepEqual((await execute(cat,legacy)).rows[0].v,legacy);assertions++;
  for(const f of fields){
   check(f.label.length===3&&f.label.every(Boolean),cat+' '+f.id+' label');
   if(f.kind==='enum')for(const val of Object.keys(f.options)){check(f.options[val].length===3&&f.options[val].every(Boolean),cat+' '+val);assert.deepEqual((await execute(cat,{[f.id]:val})).rows[0].v,{[f.id]:val});assertions++;}
   if(f.id.startsWith('map_'))continue;
   await assert.rejects(execute(cat,{[f.id]:f.kind==='enum'?'not_valid':f.max+1}));assertions++;
  }
  await assert.rejects(execute(cat,{unknown_field:'invalid'}));assertions++;
 }
 const grants=await db.query("select has_function_privilege('anon','kokoway_private.market_specs(text,text,jsonb)','execute') as anon,has_function_privilege('authenticated','kokoway_private.market_specs(text,text,jsonb)','execute') as authenticated");
 check(!grants.rows[0].anon&&!grants.rows[0].authenticated,'private DB function remains revoked');
 for(const lang of ['ko','vi'])for(const hub of ['jobs','market','club']){const html=fs.readFileSync('dist/'+lang+'/'+hub+'.html','utf8');check(html.includes('data-hp-locale="'+lang+'"')&&html.includes('data-hp-route="/'+hub+'"')&&/name="robots"[^>]*noindex/.test(html),'localized hub preserves noindex');}
 console.log('PASS: service readiness '+assertions+' assertions; 19 additive catalog validation schemas, legacy compatibility, invalid values, revoked permissions, 6 localized hubs.');
}finally{await db.close()}
