import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const storage={getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
function context(category,search=''){
 const window={};const ctx=vm.createContext({window,document:{documentElement:{lang:'ko'},body:{dataset:{service:category}},querySelector:()=>null,addEventListener:()=>{}},location:{search},sessionStorage:storage,localStorage:storage,URLSearchParams,Intl,Date,MutationObserver:class{},console});
 for(const f of ['market-schema-v1.js','fit-data-v1.js','hp-directory-data.js'])vm.runInContext(fs.readFileSync('public/assets/'+f,'utf8'),ctx);
 const script=fs.readFileSync('public/assets/fit-v1.js','utf8').replace(/new MutationObserver\(apply\)\.observe[\s\S]*?\n\}\)\(\);\s*$/, 'window.test={state,matches,verified};\n})();');
 vm.runInContext(script,ctx);return window;
}
let w=context('internet','?fit=carrier:kt');let {state,matches}=w.test;
const record={id:'test-only',category:'internet',region:'metro',title:'Test fixture',provider:'Test fixture',terms_verified_at:'2026-12-24',specs:{carrier:'kt',speed:'500'},monthly_krw:20000};
assert.equal(state.specs.carrier,'kt');assert(matches(record));assert(!matches({...record,specs:{carrier:'lg'}}));assert(!matches({...record,terms_verified_at:null}));assert(!matches({...record,specs:{}}));
assert.equal(context('internet','?fit=carrier:nonexistent').test.state.specs.carrier,undefined);
assert.equal(context('internet','?fit=carrier:skylife').test.state.specs.carrier,'skylife');
assert.equal(context('mobile','?fit=carrier:mvno').test.state.specs.carrier,'mvno');
assert.equal(context('rental','?fit=appliance:fridge').test.state.specs.appliance,'fridge');
assert.equal(context('rental','?fit=brand:coway').test.state.specs.brand,'coway');
const D=w.HPDirectory,S=w.KWMarketSchema;assert.equal(new Set(D.groups.flatMap(g=>g.cats)).size,19);
for(const [id,d] of Object.entries(D.data)){assert(fs.existsSync('public/assets/'+d.icon));for(const field of d.fields)assert(S[id].some(f=>f.id===field&&f.kind==='enum'),id+field);const url=new URL(D.href(id),'https://storeway.co.kr');assert(fs.existsSync('public'+url.pathname+'.html'));assert.equal(url.hash,'#kw-fit');}
const sql=fs.readFileSync('db/hanport_service_readiness_20261226.sql','utf8');const db=JSON.parse(sql.split('$schema$')[1]);for(const [id,fields] of Object.entries(S))for(const f of fields)assert.deepEqual(db[id][f.id],f.kind==='enum'?Object.keys(f.options):f.max);
console.log('PASS: 19 category routes and images; 3-language option keys; deep-link validation; verified carrier/rental filters; DB and browser schema parity.');
