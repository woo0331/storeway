'use strict';
const out=document.getElementById('result'),f=document.getElementById('page'),langs=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'],widths=[320,390,768,1440],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const result={home:0,links:0,category:0,controls:0,issues:[]};
const show=()=>out.textContent=JSON.stringify(result,null,2);
const issue=(where,msg)=>result.issues.push(where+': '+msg);
async function until(pred,ms=12000){for(let i=0;i<ms/50;i++){try{if(pred())return}catch{}await sleep(50)}throw Error('timed out')}
async function load(url){await new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(Error('load timeout '+url)),20000);f.onload=()=>{clearTimeout(t);resolve()};f.src=url});await until(()=>f.contentWindow.KokoLocale&&f.contentDocument.querySelector('main'));await sleep(65)}
const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
function measure(d,w,sel){const a=[...d.querySelectorAll(sel)].filter(visible);return [d.documentElement.scrollWidth>w+3?'horizontal '+d.documentElement.scrollWidth:null,...a.filter(e=>e.clientWidth>2&&e.clientHeight>2&&(e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4)).map(e=>'clip '+e.textContent.trim().slice(0,70))].filter(Boolean)}
document.getElementById('run').onclick=async()=>{try{document.getElementById('run').disabled=true;await load('/ko');let win=f.contentWindow,d=f.contentDocument;
await until(()=>d.querySelectorAll('#categories .hp-home-category').length===19&&d.querySelectorAll('#cq-home .hp-discovery-card').length===4);
const links=[...d.querySelectorAll('#categories .hp-home-category')].map(a=>({id:a.dataset.hpHomeId,path:a.getAttribute('href')}));
const selectors='#home h1,#home p,#hp-purpose strong,#categories .hp-home-category strong,#categories .hp-catalog-title span,#cq-home h3,#cq-home p,#hp-discovery-more h3,#hp-discovery-more p,#search-form button';
for(const lang of langs){win.KokoLocale.choose(lang);await until(()=>d.querySelector('#categories').dataset.hpHomeLocale===lang&&d.querySelector('#cq-home').lang===lang);await d.fonts.ready;
 for(const w of widths){f.style.width=w+'px';await sleep(70);const cats=[...d.querySelectorAll('#categories .hp-home-category')].filter(visible);const wrong=measure(d,w,selectors);if(cats.length!==19||new Set(cats.map(a=>a.href)).size!==19)wrong.push('category count');if(d.querySelectorAll('#cq-home .hp-discovery-card').length!==4)wrong.push('discovery count');if([...d.querySelectorAll('#categories .hp-home-category img')].filter(i=>i.complete&&i.naturalWidth===0).length)wrong.push('broken image');if(wrong.length)issue(lang+' '+w,wrong.join('; '));result.home++;show()}
}
win.KokoLocale.choose('ko');await until(()=>d.querySelector('#categories').dataset.hpHomeLocale==='ko');f.style.width='390px';await sleep(100);
for(const b of d.querySelectorAll('#hp-home-groups button')){b.click();await sleep(50);const n=[...d.querySelectorAll('#categories .hp-home-category')].filter(visible).length;const expected=win.HPDirectory.groups.find(g=>g.id===b.dataset.hpHomeGroup)?.cats.length||19;if(n!==expected)issue('filter '+b.dataset.hpHomeGroup,n+' != '+expected);result.controls++}
d.querySelector('#hp-home-groups [data-hp-home-group=""]').click();d.querySelector('#hp-search-category').value='daily';d.querySelector('#search-form').requestSubmit();await sleep(70);if(d.querySelectorAll('.hp-dir-dialog[open] .hp-dir-category-head').length!==6)issue('search filter','unexpected count');else result.controls++;d.querySelector('.hp-dir-close').click();
d.querySelector('#life-region').click();await sleep(50);if(!d.querySelector('#life-region-dialog[open]'))issue('region','did not open');else {result.controls++;d.querySelector('#life-region-close').click()}
for(const link of links){const res=await fetch(link.path,{credentials:'same-origin'});if(!res.ok)issue('route '+link.id,res.status);result.links++;show()}
for(const link of links){await load(link.path);win=f.contentWindow;d=f.contentDocument;for(const lang of ['en','ko','vi']){win.KokoLocale.choose(lang);await until(()=>win.KokoLocale.current().code===lang);for(const w of [390,1440]){f.style.width=w+'px';await sleep(65);const m=measure(d,w,'main h1,#kw-fit h2,#kw-fit .hp-choice-value,#kw-fit .fit-find-label h3');if(m.length)issue(link.id+' '+lang+' '+w,m.join('; '));result.category++;show()}}}
result.done=true;show()}catch(e){issue('fatal',e.message);result.done=true;show()}};
