'use strict';
const locales=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
const cats={internet:'/services/internet',mobile:'/services/mobile',rental:'/services/rental',moving:'/services/moving',home:'/services/home',car:'/services/car',jobs:'/jobs',visa:'/services/visa',shopping:'/services/shopping',used:'/market',community:'/community',benefits:'/services/benefits',health:'/daily?tab=life&topic=health',transit:'/daily?tab=life&topic=transit',education:'/daily?tab=life&topic=education',banking:'/daily?tab=life&topic=banking',food:'/daily?tab=life&topic=food',neighborhood:'/daily?tab=life&topic=neighborhood',travel:'/explore'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),out=document.querySelector('#result'),frames=document.querySelector('#frames');
const R={stage:'ready',pageChecks:0,viewportChecks:0,homeChecks:0,restaurantsChecks:0,filterChecks:0,issues:[],last:''};
const update=()=>out.textContent=JSON.stringify({...R,remainingIssueCount:Math.max(0,R.issues.length-60),issues:R.issues.slice(0,60)},null,2);
const issue=(where,msg)=>R.issues.push(where+': '+msg);
function selectLang(l){localStorage.setItem('hanport.intro.v1','1');localStorage.removeItem('hanport.engagement.v1');localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'))}
function route(p,l){return ['ko','vi'].includes(l)&&p!=='/restaurants'&&p!=='/community'?(p==='/'?'/'+l:'/'+l+p):p}
function create(){const f=document.createElement('iframe');f.title='HANPORT preview';f.style.width='390px';frames.append(f);return f}
async function until(fn,ms=8000){const stop=performance.now()+ms;while(performance.now()<stop){try{if(fn())return true}catch{}await sleep(35)}return false}
async function load(f,url,l){f.style.width='390px';
 await new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(Error('load timeout')),12000);f.onload=()=>{clearTimeout(t);resolve()};f.src=url});
 const ok=await until(()=>f.contentWindow.KokoLocale?.current()?.code===l&&f.contentDocument.querySelector('main'));if(!ok){const w=f.contentWindow,failed=w.performance.getEntriesByType('resource').filter(x=>x.responseStatus>=400||x.responseStatus===0).map(x=>x.name.split('/').pop()+':'+x.responseStatus).slice(0,7);throw Error('locale or main missing ('+w.KokoLocale?.current()?.code+'); assets '+failed.join(', '))}await sleep(110);
}
const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().height>0&&e.getBoundingClientRect().width>0;
function measure(f,w,where,selectors){const d=f.contentDocument;if(d.documentElement.scrollWidth>w+5)issue(where,'page horizontal overflow '+d.documentElement.scrollWidth+' / '+w);
 for(const e of Array.from(d.querySelectorAll(selectors)).filter(visible)){if(e.clientWidth>8&&e.clientHeight>8&&(e.scrollWidth>e.clientWidth+5||e.scrollHeight>e.clientHeight+6)){issue(where,'clipped '+e.tagName+' '+e.textContent.trim().slice(0,60)+' ('+e.scrollWidth+'/'+e.clientWidth+'×'+e.scrollHeight+'/'+e.clientHeight+')');break}}
}
async function home(f,l,full){const name='home '+l;try{await load(f,route('/',l),l);const d=f.contentDocument;const ready=await until(()=>d.querySelectorAll('#categories .hp-home-category').length===19&&d.querySelector('.hp-restaurant-home'));if(!ready)throw Error('missing 19 core tiles and restaurant');
const r=d.querySelector('.hp-restaurant-home');if(!r.href.endsWith('/restaurants')||r.querySelector('strong')?.textContent!==f.contentWindow.HPRestaurants.t('title',l))issue(name,'restaurant label/link');
for(const w of full?[320,375,390,412,430,768]:[320,390,412,768]){f.style.width=w+'px';await sleep(60);measure(f,w,name+' '+w,'#categories .hp-home-category strong,#categories .hp-restaurant-home strong,#categories .hp-catalog-title span');R.viewportChecks++}
f.style.width='390px';const enjoy=d.querySelector('button[data-hp-home-group="enjoy"]');if(enjoy){enjoy.click();await sleep(70);if(!visible(r)||[...d.querySelectorAll('#categories .hp-home-category')].filter(visible).length!==2)issue(name,'enjoy filter');else R.filterChecks++}
R.homeChecks++;}catch(e){issue(name,String(e))}R.last=name;update()}
async function rest(f,l){const name='restaurants '+l;try{await load(f,'/restaurants',l);const d=f.contentDocument,win=f.contentWindow;if(d.querySelectorAll('[data-restaurant]').length!==8)throw Error('expected eight restaurants');if(d.documentElement.lang!==l||d.querySelector('h1')?.textContent!==win.HPRestaurants.t('title',l))issue(name,'locale title');
for(const w of [320,375,390,412,430]){f.style.width=w+'px';await sleep(50);measure(f,w,name+' '+w,'.hp-rest-hero h1,.hp-rest-hero p,.hp-rest-card h2,.hp-rest-link,.hp-rest-warning,.hp-rest-dish');R.viewportChecks++}
const region=d.querySelector('#hp-rest-region');region.value='Busan';region.dispatchEvent(new win.Event('change',{bubbles:true}));if(d.querySelectorAll('[data-restaurant]').length!==2)issue(name,'Busan filter');else R.filterChecks++;
region.value='';region.dispatchEvent(new win.Event('change',{bubbles:true}));const q=d.querySelector('#hp-rest-search');q.value='토속촌';q.dispatchEvent(new win.Event('input',{bubbles:true}));if(d.querySelectorAll('[data-restaurant]').length!==1||!d.querySelector('[data-restaurant=tosokchon]'))issue(name,'Korean name search');else R.filterChecks++;
q.value='';q.dispatchEvent(new win.Event('input',{bubbles:true}));if([...d.querySelectorAll('.hp-rest-link')].some(a=>!/^https:\/\/(english\.visitkorea\.or\.kr|www\.visitbusan\.net)\//.test(a.href)))issue(name,'source link');R.restaurantsChecks++;
}catch(e){issue(name,String(e))}R.last=name;update()}
async function category(f,l,id,p,full){const name=l+' '+id;try{await load(f,route(p,l),l);const d=f.contentDocument,win=f.contentWindow,core=['en','ko','vi'].includes(l);
if(!win.HPDetailTerms&&!win.HPDetailText)issue(name,'no static terminology');
if(!core){const ok=await until(()=>d.querySelector('#hp-local-guide')?.dataset.category===id,3000);if(!ok)issue(name,'localized guide absent');else{const guide=d.querySelector('#hp-local-guide');if(guide.lang!==l||guide.querySelector('p').textContent!==win.HPDetailGuides.t(id,l))issue(name,'wrong localized guide');const details=guide.querySelector('details');details.open=true;if(details.querySelector('p').lang!=='en')issue(name,'original missing');details.open=false}}
for(const w of full?[390,412]:[320,375,390,412,430]){f.style.width=w+'px';await sleep(60);measure(f,w,name+' '+w,'#hp-local-guide h2,#hp-local-guide p,#hp-local-guide summary,#kw-fit .hp-choice-value,#kw-fit .fit-bi > span,#kw-fit button');R.viewportChecks++}
R.pageChecks++;
}catch(e){issue(name,String(e))}R.last=name;update()}
async function run(full){document.querySelectorAll('button').forEach(b=>b.disabled=true);R.stage=full?'full':'quick';update();const fs=Array.from({length:4},create);
try{const tests=full?locales:['en','ko','vi','zh-CN','ne','km','my','ar'];for(const l of tests){selectLang(l);await Promise.all([home(fs[0],l,full),rest(fs[1],l)]);const entries=Object.entries(cats);for(let i=0;i<entries.length;i+=fs.length){await Promise.all(entries.slice(i,i+fs.length).map(([id,p],j)=>category(fs[j],l,id,p,full)))}}R.stage='complete';}catch(e){issue('runner',String(e));R.stage='failed'}finally{update();document.querySelectorAll('button').forEach(b=>b.disabled=false)}}
document.querySelector('#quick').onclick=()=>run(false);document.querySelector('#full').onclick=()=>run(true);
