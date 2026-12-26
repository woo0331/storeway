import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const raw=fs.readFileSync('public/assets/locale-v2.js','utf8').match(/const rows=`([\s\S]*?)`;/)[1].split('\n').map(r=>r.split('|')[0]);
const ctx={window:{},localStorage:{getItem:()=>null}};vm.createContext(ctx);
const files=['hp-global-data.js','hp-directory-data.js','market-schema-v1.js','car-mobility-data-v1.js','hp-detail-category-names.js','hp-detail-options.js','hp-detail-actions.js','hp-detail-headlines.js','hp-detail-terms.js','hp-detail-guides.js','hp-restaurants-data.js'];
for(const f of files)vm.runInContext(fs.readFileSync('public/assets/'+f,'utf8'),ctx);
const {HPDetailOptions:O,HPDetailText:T,HPDetailGuides:G,HPRestaurants:R,HPDirectory:D,KWMarketSchema:S}=ctx.window;
assert.equal(raw.length,31);assert.equal(Object.keys(D.data).length,19);for(const l of raw)for(const id of Object.keys(D.data))assert(ctx.window.HPDetailCategoryNames.names[l]?.[id]?.trim(),l+' '+id);
for(const l of raw){for(const id of G.ids)assert(G.packs[l]?.[id]?.length>10,l+' '+id);for(const k of T.keys)assert(T.packs[l]?.[k]?.trim(),l+' '+k);for(const k of R.keys)assert(R.labels[l]?.[k]?.trim(),l+' '+k);if(!['en','ko','vi'].includes(l))for(const k of O.keys)assert(O.packs[l]?.[k]?.trim(),l+' '+k)}
const seed=JSON.parse(fs.readFileSync('docs/qa-fixtures/restaurant-source-seed.json','utf8'));assert.equal(seed.length,8);assert.equal(new Set(seed.map(x=>x.id)).size,8);for(const p of seed){assert(/^https:\/\/(english\.visitkorea\.or\.kr|www\.visitbusan\.net)\//.test(p.source_url));assert(R.keys.includes(p.dish));assert(p.ko&&p.city)}
const all=new Set();for(const [id,d] of Object.entries(D.data)){const f=S[id].find(x=>x.id===d.fields[0]);assert(f);all.add(f.label[0]);for(const a of Object.values(f.options||{}))all.add(a[0])}
console.log('PASS 31 languages × 19 localized category guide summaries, 31 × '+T.keys.length+' UI terms, 28 × '+O.keys.length+' catalog selector terms, 31 × '+R.keys.length+' restaurant labels. Eight official-source restaurants. '+all.size+' primary selector source strings.');
// Report truthful coverage of exact English source strings; equality can be an intentional brand/loanword.
const extra=raw.filter(l=>!['en','ko','vi'].includes(l));let missing=[];for(const s of all){for(const l of extra){if(!O.packs[l][s]&&!T.packs[l][s]&&!ctx.window.HPGlobal.dict[l]?.[s]&&!ctx.window.HPMobilityData.keys.some(k=>ctx.window.HPMobilityData.packs.en[k]===s))missing.push(s)}}console.log('Primary selector unchanged/unmapped:',[...new Set(missing)].join(' | '));

const A=ctx.window.HPDetailActions;for(const l of raw)for(const k of A.keys){assert(A.packs[l]?.[k]?.trim(),l+' '+k);assert.equal(T.get(k,l),A.packs[l][k]);}console.log('PASS 31 languages × '+A.keys.length+' additional comparison, request, privacy and consent phrases.');

for(const l of raw)for(const k of R.statusKeys)assert(R.status[l]?.[k]?.trim(),l+' '+k);console.log('PASS 31-language restaurant loading, error and retry states.');

const H=ctx.window.HPDetailHeadlines;for(const l of raw)for(const k of H.keys){assert(H.packs[l]?.[k]?.trim(),l+' '+k);assert.equal(T.get(k,l),H.packs[l][k]);}console.log('PASS 31 languages × '+H.keys.length+' service hero headlines.');
