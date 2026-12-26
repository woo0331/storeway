// Isolated browser verification. All API responses are local fixtures; no production writes.
const {chromium}=require('playwright'), fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve('dist'), win={};
for(const n of ['hp-directory-data.js','hp-detail-terms.js'])vm.runInNewContext(fs.readFileSync('public/assets/'+n,'utf8'),{window:win});
const cats=Object.keys(win.HPDirectory.data), packs=win.HPDetailText.packs,langs=Object.keys(packs);
const schema=JSON.parse(fs.readFileSync('public/assets/market-schema-v1.js','utf8').replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const ts=new Date().toISOString(), future=new Date(Date.now()+86400000).toISOString();
const fixture=c=>({id:'12345678-0000-4000-8000-000000000001',category:c,title:'LOCAL QA ONLY',provider:'QA ONLY',description:'Isolated fixture',copy_lang:'en',region:'seoul',verified_at:ts,terms_verified_at:ts,public_until:future,languages:['ko','en','vi'],monthly_krw:30000,setup_krw:0,specs:Object.fromEntries(schema[c].map(f=>[f.id,f.id==='province'?'seoul':f.kind==='enum'?Object.keys(f.options)[0]:Math.min(1000,f.max)]))});
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'); if(u.pathname.startsWith('/api/')){
  const b=[];for await(const v of req)b.push(v);let q={};try{q=JSON.parse(Buffer.concat(b))}catch{}
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({data:[]}));return;
 }
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));if(!path.extname(f)){if(fs.existsSync(f+'/index.html'))f+='/index.html';else f+='.html'}
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(e?'Missing':b)});
});
const route=id=>win.HPDirectory.path(id);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let errors=[],count=0,widthChecks=0,cursor=0;
 const all=process.env.HP_FULL==='1';
 const jobs=langs.map(l=>({l,categories:all||['ko','en','vi','ar','de'].includes(l)?cats:['moving']}));
 async function worker(){while(cursor<jobs.length){
  const {l,categories}=jobs[cursor++], c=await browser.newContext({viewport:{width:390,height:844},locale:l==='fil'?'fil-PH':l,serviceWorkers:'block'});
  await c.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));sessionStorage.setItem('hp-intro-seen','1')},l);
  let mode='empty',active='',pageErrors=[];
  await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();let q;try{q=r.request().postDataJSON()}catch{return r.continue()}if(q?.op==='catalog_compare'){active=q.data.category;if(mode==='error')return r.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'});const data=mode==='valid'?[fixture(active)]:mode==='expired'?[{...fixture(active),public_until:'2020-01-01T00:00:00Z'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data})})}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[]})})});
  const p=await c.newPage();p.on('pageerror',e=>pageErrors.push(e.message));
  for(const cat of categories){
   try{pageErrors=[];mode='empty';await p.goto(base+route(cat),{waitUntil:'load',timeout:20000});
    const box=p.locator('[data-hp-partner-empty="'+cat+'"]');
    await box.waitFor({timeout:8000});
    await p.waitForFunction(({l,want})=>window.KokoLocale?.current()?.code===l&&document.querySelector('.fit-partner-apply')?.textContent===want,{l,want:packs[l]['Apply as a partner']},{timeout:8000});
    assert.equal(active,cat);assert.equal(await box.locator('li').count(),3);assert.equal(await p.locator('.fit-offer').count(),0);
    assert.equal(await box.locator('.fit-partner-empty-copy p').textContent(),packs[l]['Provider details will appear here after HANPORT approval.']);
    if(cat!=='car')assert.equal(await box.locator('strong').textContent(),packs[l]['No approved listings yet']);
    const href=await box.locator('.fit-partner-apply').getAttribute('href');assert.equal(new URL(href,base).searchParams.get('kind'),'partner');assert.equal(new URL(href,base).searchParams.get('category'),cat);
    for(const w of [320,390,430,768,1440]){await p.setViewportSize({width:w,height:844});
      const dims=await box.evaluate(n=>({self:n.scrollWidth,client:n.clientWidth,button:n.querySelector('.fit-partner-apply').getBoundingClientRect().height,doc:document.documentElement.scrollWidth,view:document.documentElement.clientWidth}));assert(dims.self<=dims.client+2&&dims.button>=44,JSON.stringify(dims));widthChecks++}
    if(l==='ko'){await p.setViewportSize({width:390,height:844});await box.locator('.fit-partner-apply').click();await p.locator('#intake-form').waitFor();assert.equal(await p.locator('[name=category]').inputValue(),cat);}
    assert.deepEqual(pageErrors,[]);count++;
   }catch(e){errors.push({l,cat,error:String(e.message).slice(0,400)});console.log('FAIL',l,cat,String(e.message).slice(0,170));}
  }
  if(l==='ko')try{
   const target=base+route('moving');
   mode='valid';await p.goto(target);await p.locator('.fit-offer').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);assert.equal(await p.locator('.fit-offer .fit-provider').textContent().then(x=>x.includes('QA ONLY')),true);
   await p.locator('[data-fit-field=region]').selectOption('busan');await p.locator('.fit-result-content .fit-empty').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   await p.locator('[data-fit-action=clear-search]').click();await p.locator('.fit-offer').waitFor();
   mode='expired';await p.reload();await p.locator('[data-hp-partner-empty=moving]').waitFor();assert.equal(await p.locator('.fit-offer').count(),0);
   mode='error';await p.reload();await p.locator('[data-fit-action=retry]').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   mode='valid';await p.locator('[data-fit-action=retry]').click();await p.locator('.fit-offer').waitFor();console.log('PASS empty / real / filtered / expired / failed / retry states');
  }catch(e){errors.push({l,cat:'state transitions',error:String(e.message).slice(0,400)})}
  await c.close();console.log('QA',l,count,'passed',errors.length,'failed');
 }}
 try{await Promise.all(Array.from({length:5},worker));console.log('RESULT',count,'page cases,',widthChecks,'slot viewport checks,',errors.length,'failed',JSON.stringify(errors));if(errors.length)process.exitCode=1;}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
