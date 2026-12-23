import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const src=fs.readFileSync('public/assets/fit-v1.js','utf8').replace(/new MutationObserver\(apply\)\.observe[\s\S]*?\n\}\)\(\);\s*$/, 'window.test={state,matches,render,simple,searchFields,clearConditionState};\n})();');
function run(cat,lang='ko',query=''){
 const window={};const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 const document={documentElement:{lang},body:{dataset:{service:cat}},querySelector:()=>null,addEventListener:()=>{}};
 const ctx=vm.createContext({window,document,location:{search:query},sessionStorage:storage,localStorage:storage,URLSearchParams,Intl,Date,MutationObserver:class{},console});
 for(const f of ['market-schema-v1.js','fit-data-v1.js'])vm.runInContext(fs.readFileSync('public/assets/'+f,'utf8'),ctx);
 vm.runInContext(src,ctx);return window;
}
const cats=Object.keys(run('home').KWMarketSchema);
for(const c of cats)for(const lang of ['ko','en','vi']){
 const {test:t,KWFitData:d}=run(c,lang);const box={dataset:{},querySelector:()=>null,querySelectorAll:()=>[]};
 t.render(box);const html=box.innerHTML;
 assert(t.simple.fields.length===2,c);
 const primary=html.match(/<div class="hp-simple-main">([\s\S]*?)<\/div>/)?.[1];assert(primary,c);
 assert.equal((primary.match(/<select /g)||[]).length,3,c+lang);
 assert(primary.includes('data-fit-action="apply-conditions"'));
 for(const f of t.searchFields)assert.equal((html.match(new RegExp('data-market-filter="'+f.id+'"','g'))||[]).length,1,c+f.id);
 for(const f of d.categories[c].fields)assert.equal((html.match(new RegExp('data-fit-field="'+f.id+'"','g'))||[]).length,1,c+f.id);
 assert(html.includes('class="fit-market-more hp-simple-more" >'),c+' collapsed');
 assert(html.includes('data-fit-action="save-condition"'));
 assert(html.includes('data-fit-action="consult"'));
 for(const f of t.simple.fields)assert(f==='stay_days'||t.searchFields.some(x=>x.id===f),c+f);
}
let {test:t}=run('internet','ko','?fit=carrier:kt');
assert.equal(t.state.specs.carrier,'kt');assert.equal(t.state.marketExpanded,false);
const record={id:'test',category:'internet',region:'seoul',title:'TEST ONLY',provider:'TEST ONLY',terms_verified_at:'2026-12-24',specs:{carrier:'kt',speed:'500'},contract_months:12,monthly_krw:20000};
t.state.specs.speed='500';t.state.specs.contract_months='12';assert(t.matches(record));assert(!t.matches({...record,contract_months:36}));assert(!t.matches({...record,terms_verified_at:null}));assert(!t.matches({...record,specs:{carrier:'kt'}}));
console.log('PASS: 19 categories × KO/EN/VI; 3 optional primary controls; every existing exact filter and consultation control preserved; deep link and verified scope.');
