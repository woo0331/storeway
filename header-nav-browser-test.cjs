'use strict';
// Static isolated fixture site; no production API traffic, credentials or writes.
const {chromium,webkit}=require('playwright'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http'),assert=require('node:assert/strict');
const root=path.resolve('dist'),win={};
for(const n of ['hp-directory-data.js','hp-detail-terms.js'])vm.runInNewContext(fs.readFileSync('public/assets/'+n,'utf8'),{window:win});
const D=win.HPDirectory,ids=Object.keys(D.data),langs=Object.keys(win.HPDetailText.packs);
const mainIds=["internet","rental","mobile","moving","home","car","jobs","visa","health","banking"];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.xml':'application/xml','.txt':'text/plain'};
const headers=Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json','utf8')).headers[0].headers.map(h=>[h.key,h.value]));
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({data:[]}))}
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));
 if(!path.extname(f))f=fs.existsSync(f+'/index.html')?f+'/index.html':f+'.html';
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream',...headers});res.end(e?'Missing':b)});
});
const localized=(route,l)=>['ko','vi'].includes(l)?'/'+l+(route==='/'?'':route):route;
async function verify(p,w,lang,active){
 await p.setViewportSize({width:w,height:850});
 await p.waitForFunction(n=>document.querySelectorAll('.hp-dir-mainlink').length===n,mainIds.length);
 await p.waitForTimeout(40);
 const result=await p.evaluate(()=>{const bar=document.querySelector('.hp-directory-bar'),items=bar.querySelector('.hp-dir-mainlinks'),open=bar.querySelector('.hp-dir-open'),head=document.querySelector('header'),rect=e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}},v=document.documentElement.clientWidth;
 const links=[...items.querySelectorAll('a')].map(a=>({id:a.dataset.hpNavId,href:a.getAttribute('href'),label:a.textContent,full:a.getAttribute('aria-label'),current:a.getAttribute('aria-current'),w:a.clientWidth,scroll:a.scrollWidth,height:rect(a).height}));
 return {lang:bar.lang,dir:bar.dir,links,bar:rect(bar),items:rect(items),hasOpen:!!open,head:rect(head),viewport:v,overflow:items.scrollWidth>items.clientWidth+2,controls:getComputedStyle(bar.querySelector('.hp-dir-scroll-controls')).display,top:[...document.querySelectorAll('.hp-utility-links a')].filter(a=>a.getClientRects().length).map(a=>({rect:rect(a),width:a.clientWidth,scroll:a.scrollWidth,text:a.textContent}))}
 });
 assert.equal(result.lang,lang);assert.equal(result.dir,['ar','ur'].includes(lang)?'rtl':'ltr');
 assert.deepEqual(result.links.map(a=>a.id),mainIds);
 for(const a of result.links){assert.equal(a.href,localized(D.path(a.id),lang));assert(a.label.trim()&&a.full.trim()&&a.height>=44&&a.scroll<=a.w+2,JSON.stringify(a));assert.equal(a.current,active===a.id?'page':null)}
 assert(result.bar.left>=-1&&result.bar.right<=result.viewport+1&&result.items.width>=55&&!result.hasOpen,JSON.stringify(result));
 for(const a of result.top)assert(a.rect.left>=-1&&a.rect.right<=result.viewport+1&&a.rect.top>=result.head.top-1&&a.rect.bottom<=result.head.bottom+1&&a.scroll<=a.width+3,JSON.stringify(a));
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,engine=process.env.HP_QA_ENGINE||'chromium',browser=await (engine==='webkit'?webkit:chromium).launch({headless:true});
 let n=0,widths=0,errors=[],cursor=0;
 async function visit(l){
  const ctx=await browser.newContext({viewport:{width:390,height:850},locale:l==='fil'?'fil-PH':l,serviceWorkers:'block',isMobile:true,hasTouch:true});
  await ctx.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));localStorage.setItem('hanport.intro.v1','1')},l);
  await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage();const pageErrors=[];p.on('pageerror',e=>pageErrors.push(e.message));
  try{
   await p.goto(base+localized('/',l),{waitUntil:'load',timeout:30000});
   await p.waitForFunction(l=>document.querySelector('.hp-directory-bar')?.lang===l,l,{timeout:12000});
   await p.evaluate(()=>document.fonts.ready);
   for(const w of [320,390,768,1024,1440]){await verify(p,w,l,null);widths++}
   await p.setViewportSize({width:390,height:850});
   const browse=p.locator('.hp-primary-browse[data-hp-home-browse]');await browse.click();await p.locator('.hp-dir-dialog[open]').waitFor();assert.equal(await p.locator('.hp-dir-category').count(),ids.length);assert.equal(await p.locator('.hp-dir-category-head').count(),ids.length);assert.equal(await browse.getAttribute('aria-expanded'),'true');
   await p.locator('.hp-dir-close').click();assert.equal(await p.locator('.hp-dir-dialog[open]').count(),0);
   // Last category must be reachable via the independent horizontal rail.
   await p.locator('.hp-dir-mainlink[data-hp-nav-id=banking]').scrollIntoViewIfNeeded();
   const inside=await p.locator('.hp-dir-mainlink[data-hp-nav-id=banking]').evaluate(a=>{let r=a.getBoundingClientRect(),v=a.parentElement.getBoundingClientRect();return r.left>=v.left-2&&r.right<=v.right+2});
   assert(inside,'last category not reachable');
   if(l==='ko'){
    if(engine==='chromium'){fs.mkdirSync('qa-header',{recursive:true});await p.reload();await p.locator('.hp-dir-mainlink').first().waitFor();await p.screenshot({path:'qa-header/mobile.png',animations:'disabled'});await p.setViewportSize({width:1440,height:900});await p.screenshot({path:'qa-header/desktop.png',animations:'disabled'})}
    for(const id of ids){await p.goto(base+localized(D.path(id),l),{waitUntil:'load',timeout:30000});for(const w of [390,1440]){await verify(p,w,l,id);widths++}n++}
   }
   assert.deepEqual(pageErrors,[]);n++;
   console.log('PASS',engine,l);
  }catch(e){errors.push(l+': '+String(e.stack||e));console.error('FAIL',engine,l,String(e.stack||e).slice(0,1200))}
  await ctx.close();
 }
 await Promise.all(Array.from({length:3},async()=>{while(cursor<langs.length)await visit(langs[cursor++])}));
 await browser.close();server.close();
 console.log(JSON.stringify({engine,pages:n,widths,errors}));if(errors.length)process.exitCode=1;
})().catch(e=>{console.error(e);server.close();process.exit(1)});
