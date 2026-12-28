'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const win={};vm.runInNewContext(fs.readFileSync('public/assets/hp-directory-data.js','utf8'),{window:win});
const cats=Object.keys(win.HPDirectory.data);assert.equal(cats.length,19);
delete process.env.HANPORT_DEMO_VALIDATE;
const handlers=Object.fromEntries(['kokoway','life','kw-maintenance','restaurants','hp-rates'].map(x=>[x,require('./api/'+x+'.js')]));
const root=path.resolve('dist'),mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
const headers=Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json','utf8')).headers[0].headers.map(h=>[h.key,h.value]));
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/')){
  const api=handlers[u.pathname.split('/').pop()];if(!api){res.writeHead(404);res.end();return}
  let raw='';for await(const chunk of req)raw+=chunk;try{req.body=JSON.parse(raw)}catch{req.body={}}
  res.status=n=>{res.statusCode=n;return res};res.json=v=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(v))};
  return api(req,res);
 }
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));
 if(!f.startsWith(root+path.sep)){res.writeHead(403);res.end();return}
 if(!path.extname(f))f=fs.existsSync(f+'/index.html')?f+'/index.html':f+'.html';
 try{const data=fs.readFileSync(f);res.writeHead(200,{...headers,'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(data)}catch{res.writeHead(404);res.end()}
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const engine=process.env.HP_ENGINE||'chromium',browser=await(engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 const p=await browser.newPage({viewport:{width:1440,height:900},locale:'ko-KR'}),errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify('ko'));localStorage.setItem('kokoway.lang.v1',JSON.stringify('ko'));sessionStorage.setItem('hp-intro-seen','1')});
 try{
  let checked=0;const ids=new Set();
  for(const cat of cats){
   const route='/ko'+win.HPDirectory.path(cat);
   await p.goto(base+route,{waitUntil:'domcontentloaded',timeout:30000});
   await p.waitForFunction(()=>document.querySelectorAll('.fit-offer[data-hp-demo-offer="true"]').length===10,{timeout:12000});
   const list=p.locator('.fit-offer[data-hp-demo-offer="true"]');
   assert.equal(await list.count(),10,cat);assert.equal(await p.locator('.fit-provider-chip').count(),11,cat);assert.equal(await p.locator('.fit-result-count').textContent(),'검수용 정보 10',cat);
   for(const id of await list.evaluateAll(x=>x.map(n=>n.dataset.kwOfferId))){assert(id.startsWith('hp-demo-'+cat+'-'));assert(!ids.has(id));ids.add(id)}
   assert.equal(await list.locator('button.fit-offer-link[disabled]').count(),10,cat);
   for(const width of [320,390,768,1440]){
    await p.setViewportSize({width,height:900});
    const d=await p.locator('.fit-provider-directory').evaluate(n=>({client:n.clientWidth,scroll:n.scrollWidth,doc:document.documentElement.scrollWidth,view:document.documentElement.clientWidth,min:Math.min(...[...n.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height))}));
    assert(d.scroll<=d.client+3&&d.doc<=d.view+3&&d.min>=44,cat+' '+width+' '+JSON.stringify(d));checked++;
   }
   if(engine==='chromium'&&['moving','mobile','home','food'].includes(cat)){
    fs.mkdirSync('demo-captures',{recursive:true});
    for(const [device,w] of [['PC',1440],['MOBILE',390]]){await p.setViewportSize({width:w,height:900});await p.screenshot({path:'demo-captures/'+cat+'-'+device+'.png',fullPage:true,animations:'disabled'})}
   }
   await p.locator('.fit-provider-chip').nth(3).click();await p.waitForFunction(()=>document.querySelectorAll('.fit-offer[data-hp-demo-offer="true"]').length===1);
   await p.locator('.fit-provider-chip').first().click();
   // Original public page defaults to showing six with "more"; demo starts with all 10 and retains normal filter behavior.
   const more=p.locator('[data-fit-action="more"]');if(await more.count())await more.click();
   await p.waitForFunction(()=>document.querySelectorAll('.fit-offer[data-hp-demo-offer="true"]').length===10);
   console.log('PASS',engine,cat,'10 sample providers, unique IDs, source labels, disabled transaction and filter');
  }
  assert.equal(ids.size,190);
  // One control removes all demo providers across all categories in the preview browser.
  await p.locator('#hp-demo-toggle').click();await p.waitForFunction(()=>window.HPProviderDemo?.hidden===true);
  await p.waitForFunction(()=>document.querySelector('.fit-result-count')?.textContent?.includes('0'));
  assert.equal(await p.locator('.fit-offer[data-hp-demo-offer]').count(),0);
  await p.goto(base+'/ko'+win.HPDirectory.path('moving'));await p.waitForFunction(()=>document.querySelector('.fit-result-count')?.textContent?.includes('0'));assert.equal(await p.locator('.fit-offer[data-hp-demo-offer]').count(),0);
  await p.locator('#hp-demo-toggle').click();await p.waitForFunction(()=>document.querySelectorAll('.fit-offer[data-hp-demo-offer]').length===10);
  // Direct HTTP mutations are blocked even if someone bypasses the disabled client buttons.
  for(const route of Object.keys(handlers)){const r=await p.request.post(base+'/api/'+route,{data:{op:'submit',data:{category:'moving'}}});assert.equal(r.status(),403,route);assert.equal((await r.json()).error,'demo_only')}
  assert.equal((await p.request.get(base+'/robots.txt')).status(),200);
  assert((await(await p.request.get(base+'/robots.txt')).text()).includes('Disallow: /'));
  assert.deepEqual(errors,[]);
  console.log('RESULT',engine,'19 categories, 190 fictional providers,',checked,'viewport checks, global hide/restore, 5 API mutation blocks, zero uncaught page errors');
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
