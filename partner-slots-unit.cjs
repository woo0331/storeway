// Verify actual shared listing renderer with a deterministic local DOM stub. No real data.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const js=fs.readFileSync('public/assets/fit-v1.js','utf8');
const css=fs.readFileSync('public/assets/fit-v1.css','utf8');
const win={};const ctx=vm.createContext({window:win});
for(const file of ['hp-directory-data.js','hp-detail-terms.js','car-mobility-data-v1.js'])vm.runInContext(fs.readFileSync('public/assets/'+file,'utf8'),ctx);
const cats=Object.keys(win.HPDirectory.data), packs=win.HPDetailText.packs,langs=Object.keys(packs);assert.equal(cats.length,19);assert.equal(langs.length,31);
const configCtx=vm.createContext({});vm.runInContext(js.slice(js.indexOf('const professionalCategories='),js.indexOf('const professional=professionalCategories'))+';globalThis.professionalCategories=professionalCategories',configCtx);const professionalCategories=configCtx.professionalCategories;assert.equal(Object.keys(professionalCategories).length,12);
const renderer=js.slice(js.indexOf('function providerDirectory(rows){'),js.indexOf('function groupedListings(found){'))+js.slice(js.indexOf('function partnerEntry(){'),js.indexOf('async function load(){'));
assert(renderer.includes('data-hp-partner-empty'));
const escape=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let checks=0;
for(const cat of cats)for(const lang of langs){
 const data={innerHTML:''},count={textContent:''},box={querySelector:s=>s==='.fit-result-content'?data:s==='.fit-result-count'?count:null,querySelectorAll:()=>[]};
 const pack=packs[lang],state={sort:'recent',view:'list',specs:cat==='car'?{use:'buy',condition:'used',price_unit:'sale'}:{},q:'',region:'all'};
 const c=vm.createContext({cat,window:{},document:{dispatchEvent(){}},CustomEvent:function(){},data,box,state,localeDefault:()=>lang,activeProvider:'',offers:[],status:'ready',shown:6,unitField:null,professional:professionalCategories[cat]||null,proLabel:k=>professionalCategories[cat]?.[k]?.[0]||"",normalizeJobPay(){},enforceCarPurchase(){},filterChips(){},comparison(){},regionNavigator(){},syncChoiceControls(){},included:()=>false,priceSortable:()=>false,conditions:()=>({}),matches:()=>true,mainField:()=>null,groupedListings:()=>'<article class="fit-offer">QA fixture only</article>',E:escape,L:(en,ko,vi)=>lang==='ko'?ko:lang==='vi'?vi:pack[en]||en,T:a=>pack[a[0]]||a[0],bi:a=>escape(pack[a[0]]||a[0]),mobility:cat==='car'?win.HPMobilityData:null,M:k=>win.HPMobilityData.t(k,lang),persist(){},Date});
 vm.runInContext(renderer+'\ndraw(box)',c);
 assert(data.innerHTML.includes('data-hp-partner-empty="'+cat+'"'));
 assert(data.innerHTML.includes('kind=partner&amp;category='+cat));
 if(cat==='car')assert(data.innerHTML.includes('&amp;service=buy'));
 assert(data.innerHTML.includes(escape(pack['Apply as a partner'])));assert(data.innerHTML.includes(escape(pack['Register products (approved partners)'])));assert(data.innerHTML.includes('/partner-studio?category='+cat));
 assert(data.innerHTML.includes(escape(pack['Provider details will appear here after HANPORT approval.'])));
 assert(!data.innerHTML.includes('data-kw-offer-id='));
 assert(count.textContent.includes(new Intl.NumberFormat(lang).format(0)));assert(count.textContent.includes(pack['Published listings']));
 // Do not claim empty market when loading, failure, no filter match, or a verified result exists.
 for(const status of ['idle','loading','failed']){c.status=status;vm.runInContext('draw(box)',c);assert(!data.innerHTML.includes('data-hp-partner-empty'));}
 c.status='ready';c.offers=[{id:'fixture',provider:'QA ONLY'}];c.matches=()=>false;vm.runInContext('draw(box)',c);assert(!data.innerHTML.includes('data-hp-partner-empty'));assert(/clear-search/.test(data.innerHTML));
 c.matches=()=>true;
 if(cat!=='home'){vm.runInContext('draw(box)',c);assert(!data.innerHTML.includes('data-hp-partner-empty'));assert(data.innerHTML.includes('fit-offer'));assert(data.innerHTML.includes('fit-provider-directory'));assert(data.innerHTML.includes(escape(pack['Approved providers'])));assert(data.innerHTML.includes('QA ONLY'));}
 checks++;
}
const newTerms=['Speed','Data allowance','Activation','Installation','Work schedule','Accommodation','Consultation mode','Item price','Delivery','Pickup','Condition','Meeting format','Department','Opening hours','Service schedule','Level','Cuisine','Availability','Available','Not available'];
for(const l of langs.filter(x=>!['en','ko','vi'].includes(x)))for(const k of newTerms)assert(typeof packs[l][k]==='string'&&packs[l][k].trim(),l+' '+k);
console.log('PASS 28 x 20 explicit catalogue label mappings; all 31 provider-directory names.');
assert(css.includes('grid-template-columns:minmax(0,1fr)'));assert(css.includes('@media(max-width:620px)'));
console.log('PASS',checks,'category × locale combinations; truthful zero, loading, failure, filtered and available states; correct category intake links.');


// The storefront must reject non-sale or unverified vehicles even after a reset.
const purchase=vm.createContext({cat:'car',Date});
vm.runInContext(js.slice(js.indexOf('const verified=o=>'),js.indexOf('function prefill(o){'))+';globalThis.accept=verified',purchase);
const vehicle={id:'fixture',category:'car',title:'QA only',provider:'QA dealer',terms_verified_at:'2026-01-01',specs:{use:'buy',condition:'used',price_unit:'sale',vehicle:'sedan'}};
assert(purchase.accept(vehicle));
for(const type of ['compact','sedan','suv','van','motorcycle','scooter']){
 const listing={...vehicle,specs:{...vehicle.specs,vehicle:type}};
 assert(purchase.accept(listing),type+' approved used sale');
 assert(!purchase.accept({...listing,specs:{...listing.specs,use:'rental'}}));
 assert(!purchase.accept({...listing,specs:{...listing.specs,condition:'new'}}));
 assert(!purchase.accept({...listing,specs:{...listing.specs,price_unit:'month'}}));
}
vm.runInContext(fs.readFileSync('public/assets/market-schema-v1.js','utf8'),ctx);
for(const [category,config] of Object.entries(professionalCategories)){assert(win.KWMarketSchema[category]);for(const [id,value] of config.quick){const field=win.KWMarketSchema[category].find(f=>f.id===id);assert(field&&Object.hasOwn(field.options,value),category+' '+id+' '+value);}assert.equal(config.results.length,3);assert(fs.existsSync('public/assets/hp-hd-'+category+'.webp'));}
console.log('PASS twelve professional catalogue workspaces: every shortcut is a real verified schema option, category images and language triplets present.');
assert.deepEqual(Object.keys(win.KWMarketSchema.car.find(f=>f.id==='vehicle').options),['compact','sedan','suv','van','motorcycle','scooter']);
assert(!js.includes('includes(state.specs.vehicle))delete state.specs.vehicle'));
assert(!js.includes('!["motorcycle","scooter"].includes(v)'));
assert(js.includes('[500000,1000000,2000000,3000000'));
for(const specs of [{...vehicle.specs,use:'rental'},{...vehicle.specs,condition:'new'},{...vehicle.specs,price_unit:'month'},{}])assert(!purchase.accept({...vehicle,specs}));
assert(!purchase.accept({...vehicle,terms_verified_at:null}));
assert(!purchase.accept({...vehicle,public_until:'2000-01-01'}));
console.log('PASS car, motorcycle and scooter storefront accepts approved used sales only, excluding rentals, new vehicles, expired and unverified offers.');

// HANPORT AUTO bilingual manufacturer keyword aliases are evaluated only against public listing copy.
const brandCtx=vm.createContext({});
vm.runInContext(js.slice(js.indexOf('const carBrands='),js.indexOf('const carFixed='))+';globalThis.brandMatch=carBrandMatch',brandCtx);
const norm=s=>String(s).normalize('NFKC').toLowerCase();
assert(brandCtx.brandMatch('hyundai','현대 아반떼',norm));
assert(brandCtx.brandMatch('기아','KIA K5',norm));
assert(brandCtx.brandMatch('yamaha','야마하 NMAX',norm));
assert(brandCtx.brandMatch('벤츠','Mercedes-Benz E-Class',norm));
assert(!brandCtx.brandMatch('hyundai','혼다 스쿠터',norm));
assert(!brandCtx.brandMatch('K5','BMW 320i',norm));
assert(js.includes('data-fit-action="car-sell"')&&js.includes('mileage_low'));
console.log('PASS vehicle manufacturer aliases, motorcycle manufacturer search and dedicated marketplace entry points.');
