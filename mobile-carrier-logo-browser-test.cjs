// Local-only carrier filter testing; never posts real partner records.
const {chromium,webkit,devices}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve('dist'),win={};
vm.runInNewContext(fs.readFileSync('public/assets/hp-detail-terms.js','utf8'),{window:win});
const langs=Object.keys(win.HPDetailText.packs);
const headers=Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json','utf8')).headers[0].headers.map(h=>[h.key,h.value]));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const server=http.createServer((req,res)=>{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"data":[]}')}
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));if(!path.extname(f))f+=fs.existsSync(f+'/index.html')?'/index.html':'.html';
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream',...headers});res.end(e?'Missing':b)})
});
const keys=['sk','kt','lg','mvno','other'],ts=new Date().toISOString(),future=new Date(Date.now()+86400000).toISOString();
const fixtures=keys.map((carrier,i)=>({id:'12345678-0000-4000-8000-00000000000'+(i+1),category:'mobile',title:'QA '+carrier,provider:'LOCAL QA ONLY',description:'Isolated test',copy_lang:'en',region:'seoul',verified_at:ts,terms_verified_at:ts,public_until:future,languages:['ko','en','vi'],monthly_krw:30000,setup_krw:0,specs:{carrier,sim:'physical'}}));
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port,engine=process.env.HP_QA_ENGINE||'chromium',shard=Number(process.env.HP_SHARD||0),shards=Number(process.env.HP_SHARDS||1);
 const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{headless:true}:{headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const selected=langs.filter((_,i)=>i%shards===shard);let count=0,widthChecks=0,cursor=0;const failures=[];
 async function worker(){while(cursor<selected.length){
 const l=selected[cursor++],device=devices[engine==='webkit'?'iPhone 14':'Pixel 7'];let c;
 try{
 c=await browser.newContext({...device,defaultBrowserType:undefined,deviceScaleFactor:1,locale:l==='fil'?'fil-PH':l,serviceWorkers:'block'});
 await c.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));sessionStorage.setItem('hp-intro-seen','1')},l);
 let empty=false;
 await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();let q;try{q=r.request().postDataJSON()}catch{return r.continue()}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:q?.op==='catalog_compare'&&q?.data?.category==='mobile'&&!empty?fixtures:[]})})});
 const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
 const dest=base+(['ko','vi'].includes(l)?'/'+l:'')+'/services/mobile';
 await p.goto(dest,{waitUntil:'load'});
 await p.waitForFunction(l=>document.body.dataset.hpCategoryV3==='mobile'&&window.KokoLocale?.current()?.code===l,l);
 const section=p.locator('#kw-fit .hp-mobile-carriers'),cards=section.locator('.hp-mobile-carrier-button'),btn=v=>section.locator('[data-key="carrier"][data-value="'+v+'"]');
 assert.equal(await cards.count(),3);
 assert.deepEqual(await cards.evaluateAll(ns=>ns.map(n=>n.dataset.value)),['sk','kt','lg']);
 await p.waitForFunction(()=>[...document.querySelectorAll('.hp-mobile-carrier-logo img')].length===3&&[...document.querySelectorAll('.hp-mobile-carrier-logo img')].every(i=>i.complete&&i.naturalWidth>0));
 assert.deepEqual(await cards.locator('img').evaluateAll(ns=>ns.map(n=>n.getAttribute('src'))),['/assets/carrier-skt.png','/assets/carrier-kt.png','/assets/carrier-lguplus.png']);
 assert.equal(await btn('').getAttribute('aria-pressed'),'true');
 await p.waitForFunction(()=>document.querySelectorAll('#kw-fit .fit-offer').length===5);
 for(const w of [320,390,430,768,1440]){
  await p.setViewportSize({width:w,height:844});const d=await section.evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth,doc:document.documentElement.scrollWidth,view:document.documentElement.clientWidth,cards:[...n.querySelectorAll('.hp-mobile-carrier-button')].map(b=>({h:b.getBoundingClientRect().height,scroll:b.scrollWidth,client:b.clientWidth,visible:b.querySelector('img').getBoundingClientRect().width>0}))}));
  assert(d.scroll<=d.width+1,JSON.stringify(d));assert(d.doc<=d.view+1,JSON.stringify(d));assert(d.cards.every(c=>c.h>=44&&c.scroll<=c.client+1&&c.visible),JSON.stringify(d));widthChecks++;
 }
 await p.setViewportSize({width:390,height:844});
 for(let i=0;i<keys.length;i++){
  const v=keys[i];await btn(v).click();assert.equal(await btn(v).getAttribute('aria-pressed'),'true');assert.equal(await section.locator('button[aria-pressed=true]').count(),1);assert.equal(await p.locator('#kw-fit select[data-market-filter=carrier]').inputValue(),v);
  const o=p.locator('#kw-fit .fit-offer');assert.equal(await o.count(),1);assert.equal(await o.getAttribute('data-kw-offer-id'),fixtures[i].id);
 }
 await btn('').click();assert.equal(await btn('').getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#kw-fit .fit-offer').count(),5);
 assert.deepEqual(errs,[]);count++;console.log('PASS',engine,l,'3 images, 6 choices, 5 widths');
 if(l==='ko'){
  empty=true;await p.reload({waitUntil:'load'});await p.locator('[data-hp-partner-empty=mobile]').waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.hp-mobile-carrier-logo img')].every(i=>i.complete&&i.naturalWidth>0));fs.mkdirSync('carrier-logo-qa',{recursive:true});
  await p.setViewportSize({width:1440,height:960});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'carrier-logo-qa/'+engine+'-PC.png',fullPage:true,animations:'disabled'});
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'carrier-logo-qa/'+engine+'-MOBILE.png',fullPage:true,animations:'disabled'});
 }
 }catch(e){failures.push({l,error:String(e)});console.log('FAIL',engine,l,String(e))}finally{if(c)await c.close()}
 }}
 try{await Promise.all(Array.from({length:3},worker));console.log('RESULT',engine,count,'locale cases',widthChecks,'viewport checks',failures.length,'failed');if(failures.length||count!==selected.length)process.exitCode=1}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
