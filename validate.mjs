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
const paths=['restaurants.html','restaurant-ops.html','pass.html','talk.html','global.html','my-life.html','life-ops.html','quest.html','club.html','club-ops.html','today.html','daily-ops.html','partner-bulk.html','listing.html','storefront.html','market-ops.html','partner-insights.html','launch-ready.html','pilot.html','partner-launch.html','partner-ops.html','partner-team.html','partner-join.html','partner-studio.html','partner-review.html','customer-care.html','service-desk.html','explore.html','conversation.html','share.html','workdesk.html','daily.html','sales.html','community.html','finance.html','life-plan.html','jobs.html','market.html','index.html','welcome.html','compare.html','invites.html','business.html','growth-ops.html','my-plans.html','partners.html','request.html','inbox.html','privacy.html','catalog.html','admin.html','advisor.html','matching.html','account.html','partner-center.html','operations.html',...fs.readdirSync('public/services').map(x=>'services/'+x)];for(const p of paths){const s=fs.readFileSync('public/'+p,'utf8');for(const m of s.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))assert(fs.existsSync('public'+m[1]),p+' '+m[1])}
const travelContext={window:{}};vm.createContext(travelContext);vm.runInContext(fs.readFileSync('public/assets/travel-data-v1.js','utf8'),travelContext);
const trip=travelContext.window.KWTravel;assert(trip.items.length>=20);assert.equal(new Set(trip.items.map(x=>x.id)).size,trip.items.length);for(const x of trip.items){[x.name,x.desc,x.check].forEach(loc);assert(Object.hasOwn(trip.regions,x.region)&&Object.hasOwn(trip.themes,x.theme));assert(['english.visitkorea.or.kr','eng.templestay.com'].includes(new URL(x.url).hostname));assert(/^\d{4}-\d{2}-\d{2}$/.test(x.checked));assert(['sights','activities','stays'].includes(x.tab))}
const fitContext={window:{}};vm.createContext(fitContext);vm.runInContext(fs.readFileSync('public/assets/fit-data-v1.js','utf8'),fitContext);
const fits=fitContext.window.KWFitData.categories;assert.equal(Object.keys(fits).length,C.length+7);for(const k of ["health","transit","education","banking","food","neighborhood","travel"]){assert(fits[k]);loc(fits[k].name);loc(fits[k].question);assert(fits[k].fields.length)};for(const c of C){const f=fits[c.id];assert(f);loc(f.name);loc(f.question);assert(f.fields.length>=3);assert.equal(new Set(f.fields.map(x=>x.id)).size,f.fields.length);for(const x of f.fields){loc(x.label);assert(Object.keys(x.values).length>=2);Object.values(x.values).forEach(loc)}assert(fs.readFileSync('public/services/'+c.id+'.html','utf8').includes('/assets/fit-v1.js'))}
assert.equal(spawnSync(process.execPath,['--check','api/kokoway.js'],{stdio:'inherit'}).status,0);
assert.equal(spawnSync(process.execPath,['--check','api/kw-maintenance.js'],{stdio:'inherit'}).status,0);
assert.equal(spawnSync(process.execPath,['--check','api/life.js'],{stdio:'inherit'}).status,0);
console.log('PASS: all scripts, 12 category routes, jobs/market hubs, travel guide and tailored category conditions, 3-language reviewed content schemas, images, and local asset references.')

// Review gate for the 19-service directory and public metadata; private pages remain excluded.
const localeSource=fs.readFileSync('public/assets/locale-v2.js','utf8');
const localeRows=localeSource.match(/const rows=`([\s\S]*?)`;/)[1].split('\n');
const localeCategoryIds=['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits'];
const localePacks=localeRows.map(row=>{const p=row.split('|');return {code:p[0],categories:Object.fromEntries(localeCategoryIds.map((id,i)=>[id,p[11+i]]))}});
assert.equal(localePacks.length,31);
assert.equal(new Set(localePacks.map(l=>l.code)).size,31);
const dirContext={window:{KokoLocale:{locales:localePacks,current:()=>localePacks[0]}}};vm.createContext(dirContext);
for(const file of ['hp-global-data.js','hp-directory-data.js','market-schema-v1.js'])vm.runInContext(fs.readFileSync('public/assets/'+file,'utf8'),dirContext);
const {HPGlobal:G,HPDirectory:D,KWMarketSchema:S}=dirContext.window;
const directoryIds=Object.keys(D.data);assert.equal(directoryIds.length,19);
assert.equal(new Set(D.groups.flatMap(g=>g.cats)).size,14);
assert.equal(D.activeIds.length,14);assert.deepEqual([...D.activeIds].sort(),[...D.groups.flatMap(g=>g.cats)].sort());
for(const id of directoryIds){const page=D.path(id).split('?')[0];assert(fs.existsSync('public'+page+'.html'),page);assert(fs.existsSync('public/assets/'+D.data[id].icon),id);assert(S[id]?.length,id);for(const l of localePacks){const label=G.category(id,l.code);assert(typeof label==='string'&&label.trim()&&label!==id,l.code+' '+id)}}
for(const l of localePacks)for(const k of ['all','title','connect','settle','daily','shop','enjoy','empty','close','notice'])assert(G.directory(k,l.code)!==k,l.code+' '+k);
const sitemap=fs.readFileSync('public/sitemap.xml','utf8'),publicUrls=[...sitemap.matchAll(/<loc>(https:\/\/storeway\.co\.kr[^<]*)<\/loc>/g)].map(m=>m[1]);assert.equal(new Set(publicUrls).size,publicUrls.length);
for(const u of publicUrls){const p=new URL(u).pathname,html=fs.readFileSync('public'+(p==='/'?'/index':p)+'.html','utf8');assert(!/<meta[^>]+name="robots"[^>]+noindex/.test(html),p);for(const token of ['name="description"','rel="canonical"','property="og:title"','property="og:description"','property="og:image"','name="twitter:card"'])assert(html.includes(token),p+' '+token)}
assert(fs.readFileSync('public/index.html','utf8').includes('href="/privacy" id="hp-privacy-link"'));
console.log('PASS: 19 directory routes and 31 locale packs (589 category labels and 310 directory strings), public sitemap metadata, and direct privacy link.');

assert.equal(spawnSync(process.execPath,['detail-locale-unit.mjs'],{stdio:'inherit'}).status,0,'localization and restaurant QA');

assert.equal(spawnSync(process.execPath,['restaurant-guide-api-test.cjs'],{stdio:'inherit'}).status,0,'restaurant API QA');

// Shared partner slot rendering and locale coverage.
assert.equal(spawnSync(process.execPath,['partner-slots-unit.cjs'],{stdio:'inherit'}).status,0,'partner slot renderer QA');
