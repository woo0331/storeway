import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
for(const f of fs.readdirSync('public/assets').filter(n=>n.endsWith('.js'))){const result=spawnSync(process.execPath,['--check','public/assets/'+f],{stdio:'inherit'});assert.equal(result.status,0,f)}
const context={};vm.createContext(context);vm.runInContext(fs.readFileSync('public/assets/category-data-v1.js','utf8')+'\n'+fs.readFileSync('public/assets/category-checks-v1.js','utf8')+'\n;globalThis.read={CAT,C}',context);
const {CAT,C}=context.read;assert.equal(Object.keys(CAT).length,11);assert.equal(C.length,12);
const loc=a=>{assert.equal(a.length,3);a.forEach(v=>assert(typeof v==='string'&&v.trim()))};
for(const c of C){assert(fs.existsSync('public/services/'+c.id+'.html'));assert(fs.existsSync('public/assets/category-'+c.id+'.webp'));loc(c.n);c.checks.forEach(loc)}
for(const [id,d] of Object.entries(CAT)){assert(C.some(c=>c.id===id));assert.equal(d.options.length,3);[d.name,d.hero,d.intro,d.tool.title,d.tool.result,d.tool.sub].forEach(loc);for(const o of d.options)o.forEach(loc);for(const [l,opts] of d.fields){loc(l);opts.forEach(loc)}for(const q of d.questions)q.forEach(loc);d.tool.inputs.forEach(a=>loc(a.label));assert(d.related.every(id=>C.some(c=>c.id===id)))}
const paths=['conversation.html','share.html','workdesk.html','daily.html','sales.html','community.html','finance.html','life-plan.html','jobs.html','market.html','index.html','welcome.html','compare.html','invites.html','business.html','growth-ops.html','my-plans.html','partners.html','request.html','inbox.html','privacy.html','catalog.html','admin.html','advisor.html','matching.html','account.html','partner-center.html','operations.html',...fs.readdirSync('public/services').map(x=>'services/'+x)];for(const p of paths){const s=fs.readFileSync('public/'+p,'utf8');for(const m of s.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))assert(fs.existsSync('public'+m[1]),p+' '+m[1])}
assert.equal(spawnSync(process.execPath,['--check','api/kokoway.js'],{stdio:'inherit'}).status,0);
console.log('PASS: all scripts, 12 category routes, jobs/market hubs, 3-language reviewed content schemas, images, and local asset references.')
