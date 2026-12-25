'use strict';
// All entries here are local fixtures. Never sends applications to production.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http');
const {chromium,webkit,devices}=require('playwright');
const root=path.resolve('dist'),window={};vm.runInNewContext(fs.readFileSync('public/assets/car-mobility-data-v1.js','utf8'),{window});const D=window.HPMobilityData;
const codes=Object.keys(D.packs);assert.equal(codes.length,31);for(const c of codes)for(const k of D.keys)assert(D.packs[c][k],c+' '+k);
const stamp=new Date().toISOString(),expires=new Date(Date.now()+86400000).toISOString();
const fixture=D.types.filter(k=>k!=='taxi').map((use,i)=>({id:'12345678-0000-4000-8000-00000000000'+(i+1),category:'car',title:'QA '+use,provider:'QA ONLY '+use,description:'LOCAL TEST ONLY, NOT A REAL OFFER',copy_lang:'en',region:i===0?'seoul':'metro',verified_at:stamp,terms_verified_at:stamp,public_until:expires,languages:i===0?['ko','en']:['vi','en'],monthly_krw:null,setup_krw:null,specs:{use,province:i===0?'seoul':'gyeonggi',price_unit:['trip','day','month','sale','session','service','sale'][i],price_krw:30000+i}}));
let mode='empty',writes=[],reads=0;
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
const headers=JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers;
const finish=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){let b='';for await(const s of req)b+=s;let q={};try{q=JSON.parse(b)}catch{}
 if(q.op==='catalog_compare'){reads++;return finish(res,200,{data:mode==='empty'?[]:[...fixture,{...fixture[0],id:'expired',public_until:'2020-01-01'}]})}
 if(q.op==='submit'){writes.push(q.data);return finish(res,200,{data:{status:'received',expires_at:expires}})}
 if(q.op==='me')return finish(res,401,{error:'auth_required'});return finish(res,200,{data:[]})}
 let f=path.resolve(root,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!path.extname(f))f+='.html';if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
 try{for(const h of headers)res.setHeader(h.key,h.value);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{return res.writeHead(404).end()}
});
let checks=0;const check=(v,m)=>{assert(v,m);checks++};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const errors=[],bad=[];
async function ctx(b,l,opts={}){const c=await b.newContext({viewport:{width:360,height:820},...opts});await c.addInitScript(l=>{if(!localStorage.getItem('kokoway.locale.v2')){localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi','en'].includes(l)?l:'en'))}},l);
 await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&!r.url().includes('/api/')&&r.status()>=400)bad.push(r.status()+' '+r.url())});return {c,p}}
async function open(p){const res=await p.goto(base+'/services/car');check(res.status()===200,'route');await p.locator('#hp-mobility-directory').waitFor();await p.locator('.fit-result-content .fit-empty strong,.fit-offer').first().waitFor();}
async function layout(p,l,w){await p.setViewportSize({width:w,height:850});await p.waitForTimeout(70);const result=await p.evaluate(()=>{const root=document.querySelector('#hp-mobility-directory');return {overflow:document.documentElement.scrollWidth-innerWidth,labels:[...root.querySelectorAll('.hp-mobility-tile-label')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2).map(e=>e.textContent),order:root.getBoundingClientRect().top<document.querySelector('#kw-fit').getBoundingClientRect().top,img:[...root.querySelectorAll('img')].filter(e=>e.complete&&!e.naturalWidth).map(e=>e.src)}});check(result.overflow<=1,l+' '+w+' overflow '+JSON.stringify(result));check(!result.labels.length,l+' clipped '+JSON.stringify(result));check(result.order,'directory precedes listings');check(!result.img.length,'invalid images');}
const b=await chromium.launch({headless:true,args:['--no-sandbox']});
try{
 for(const l of codes){const {c,p}=await ctx(b,l);try{await open(p);check(await p.evaluate(()=>KokoLocale.current().code)===l,'locale '+l);check((await p.locator('.hp-mobility-hero h1').textContent()).trim()===D.t('title',l),'hero '+l);check((await p.locator('.hp-mobility-tile-label').allTextContents()).join('|')===D.types.map(k=>D.t(k,l)).join('|'),'tiles '+l);
  check((await p.locator('.hp-mobility-official-link').count())===4,'official four');check((await p.locator('.hp-mobility-empty strong').textContent())===D.t('empty',l),'empty localization '+l);
  for(const w of [320,390,768,1365])await layout(p,l,w);
 }finally{await c.close()}console.log('MOBILITY LOCALE',l,checks)}
 mode='valid';
 for(const [engine,profile] of [[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]){const eb=engine===chromium?b:await engine.launch({headless:true});const {c,p}=await ctx(eb,'ko',profile);try{
  await open(p);check(await p.locator('.fit-offer').count()===6,'six initially');const shown=()=>p.locator('.fit-offer').count();
  for(const [name,url] of D.official){const a=p.locator('.hp-mobility-official-link').filter({hasText:name});check(await a.getAttribute('href')===url,'official '+name);check(await a.getAttribute('target')==='_blank','new tab');check((await a.getAttribute('rel')).includes('noopener'),'noopener')}
  await p.locator('[data-mobility-type=taxi]').click();check(await p.evaluate(()=>document.activeElement.id==='hp-mobility-official'),'taxi official focus');
  const use=p.locator('#kw-fit [data-market-filter=use]');for(const type of D.types.filter(x=>x!=='taxi')){await p.locator('[data-mobility-type='+type+']').click();check(await use.inputValue()===type,'type '+type);check(await shown()===1,'matching '+type);}
  await p.locator('.hp-mobility-region').selectOption('seoul');await p.locator('.hp-mobility-search button').click();check(await p.locator('[data-fit-field=region]').inputValue()==='seoul','hero region');check(await shown()===0,'region filter');await p.locator('[data-mobility-type=airport]').click();check(await shown()===1,'airport in seoul');
  const reply=p.locator('[data-fit-field=reply]');await reply.evaluate(e=>{e.value='vi';e.dispatchEvent(new Event('change',{bubbles:true}))});check(await shown()===0,'verified language filter');await reply.evaluate(e=>{e.value='ko';e.dispatchEvent(new Event('change',{bubbles:true}))});check(await shown()===1,'verified Korean language');
  await p.locator('[data-fit-query]').fill('not a partner');check(await shown()===0,'keyword unmatched');await p.locator('[data-fit-query]').fill('QA ONLY');check(await shown()===1,'keyword match');
  await p.locator('[data-fit-query]').fill('not a partner');await p.locator('.hp-mobility-empty a[href*="kind=partner"]').click();await p.locator('#intake-form').waitFor();check(await p.locator('[name=category]').inputValue()==='car','prefilled category');check(await p.locator('[name=mobility_service]').inputValue()==='airport','prefilled service');check(!(await p.locator('[name=consent]').isChecked()),'no consent default');check(writes.length===0,'no automatic submissions');
  // Verify actual outgoing form contract through isolated server only.
  await p.locator('[name=company]').fill('QA ONLY');await p.locator('[name=consent]').check();await p.locator('#send').click();await p.locator('#receipt:not([hidden])').waitFor();check(writes.at(-1).category==='car','submitted category');check(writes.at(-1).kind==='partner','partner request');check(writes.at(-1).detail.includes('공항 픽업'),'submitted subtype');writes=[];
  console.log('MOBILITY ENGINE',engine.name(),'PASS');
 }finally{await c.close();if(eb!==b)await eb.close()}}
 check(!errors.length,JSON.stringify(errors));check(!bad.length,JSON.stringify(bad));console.log('PASS mobility',checks,'checks,',codes.length,'locales, 4 viewports, Chromium + WebKit, isolated application and catalog fixtures; no production writes.');
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
