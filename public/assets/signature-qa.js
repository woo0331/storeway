'use strict';
const out=document.getElementById('result'),f=document.getElementById('page'),langs=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'],widths=[320,390,768,1440],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const result={home:0,links:0,category:0,controls:0,issues:[]};
const show=()=>out.textContent=JSON.stringify(result,null,2);
const issue=(where,msg)=>result.issues.push(where+': '+msg);
async function until(pred,ms=12000){for(let i=0;i<ms/50;i++){try{if(pred())return}catch{}await sleep(50)}throw Error('timed out')}
async function load(url){await new Promise((resolve,reject)=>{let t=setTimeout(()=>reject(Error('load timeout '+url)),20000);f.onload=()=>{clearTimeout(t);resolve()};f.src=url});await until(()=>f.contentWindow.KokoLocale&&f.contentDocument.querySelector('main'));await sleep(65)}
const visible=e=>e.getClientRects().length&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
function measure(d,w,sel){const a=[...d.querySelectorAll(sel)].filter(visible);return [d.documentElement.scrollWidth>w+3?'horizontal '+d.documentElement.scrollWidth:null,...a.filter(e=>e.clientWidth>2&&e.clientHeight>2&&(e.scrollWidth>e.clientWidth+4||e.scrollHeight>e.clientHeight+4)).map(e=>'clip '+e.textContent.trim().slice(0,70))].filter(Boolean)}
document.getElementById('run').onclick=async()=>{
try{document.getElementById('run').disabled=true;await load('/ko');let d=f.contentDocument;
await until(()=>f.contentDocument.querySelectorAll('#categories .hp-home-category').length===19);
const list=[...d.querySelectorAll('#categories .hp-home-category')].map(a=>({id:a.dataset.hpHomeId,path:a.getAttribute('href').replace(/^\/(ko|vi)\//,'/')}));
for(const lang of ['en','ko','vi']){
localStorage.setItem('kokoway.locale.v2',JSON.stringify(lang));localStorage.setItem('kokoway.lang.v1',JSON.stringify(lang));
for(const item of list){
const url=(lang==='en'?'':'/'+lang)+item.path;
try{const res=await fetch(url);if(!res.ok){issue(item.id+' '+lang,'HTTP '+res.status);continue}result.links++;f.style.width='390px';await load(url);await until(()=>f.contentDocument.readyState==='complete'&&f.contentWindow.KokoLocale?.current().code===lang,20000);let d=f.contentDocument;await d.fonts.ready;
for(const w of [390,1440]){f.style.width=w+'px';await sleep(130);d=f.contentDocument;const m=measure(d,w,'main h1,#kw-fit h2,#kw-fit .hp-choice-value,#kw-fit .fit-find-label h3');if(m.length)issue(item.id+' '+lang+' '+w,m.join('; '));result.category++;show()}}catch(e){issue(item.id+' '+lang,e.message);show()}}}
result.done=true;show()}catch(e){issue('fatal',e.message);result.done=true;show()}};
