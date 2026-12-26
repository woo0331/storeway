// Isolated browser verification. All API responses are local fixtures; no production writes.
const {chromium,webkit,devices}=require('playwright'), fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve('dist'), win={};
for(const n of ['hp-directory-data.js','hp-detail-terms.js'])vm.runInNewContext(fs.readFileSync('public/assets/'+n,'utf8'),{window:win});
const cats=Object.keys(win.HPDirectory.data), packs=win.HPDetailText.packs,langs=Object.keys(packs);
const schema=JSON.parse(fs.readFileSync('public/assets/market-schema-v1.js','utf8').replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
const headers=Object.fromEntries(JSON.parse(fs.readFileSync('vercel.json','utf8')).headers[0].headers.map(h=>[h.key,h.value]));
const seed=JSON.parse(fs.readFileSync('docs/qa-fixtures/restaurant-source-seed.json','utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4'};
const ts=new Date().toISOString(), future=new Date(Date.now()+86400000).toISOString();
const fixture=c=>({id:'12345678-0000-4000-8000-000000000001',category:c,title:'LOCAL QA ONLY',provider:'QA ONLY',description:'Isolated fixture',copy_lang:'en',region:'seoul',verified_at:ts,terms_verified_at:ts,public_until:future,languages:['ko','en','vi'],monthly_krw:30000,setup_krw:0,specs:Object.fromEntries(schema[c].map(f=>[f.id,f.id==='province'?'seoul':f.kind==='enum'?Object.keys(f.options)[0]:Math.min(1000,f.max)]))});
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost'); if(u.pathname.startsWith('/api/')){
  const b=[];for await(const v of req)b.push(v);let q={};try{q=JSON.parse(Buffer.concat(b))}catch{}
  res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify(u.pathname==='/api/restaurants'?{data:{items:seed,today:'2026-12-26'}}:{data:[]}));return;
 }
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));if(!path.extname(f)){if(fs.existsSync(f+'/index.html'))f+='/index.html';else f+='.html'}
 if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream',...headers});res.end(e?'Missing':b)});
});
const route=id=>win.HPDirectory.path(id);
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base='http://127.0.0.1:'+server.address().port;
 const engine=process.env.HP_QA_ENGINE||'chromium';const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{headless:true}:{executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let errors=[],count=0,widthChecks=0,cursor=0;
 const all=process.env.HP_FULL==='1';
 const shard=Number(process.env.HP_SHARD||0),shards=Number(process.env.HP_SHARDS||1);const jobs=langs.filter((_,i)=>i%shards===shard).map(l=>({l,categories:all||['ko','en','vi','ar','de'].includes(l)?cats:['moving']}));
 async function worker(){while(cursor<jobs.length){
  const {l,categories}=jobs[cursor++], device=devices[engine==='webkit'?'iPhone 14':'Pixel 7'];const c=await browser.newContext({...device,defaultBrowserType:undefined,deviceScaleFactor:1,locale:l==='fil'?'fil-PH':l,serviceWorkers:'block'});
  await c.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));sessionStorage.setItem('hp-intro-seen','1')},l);
  let mode='empty',active='',pageErrors=[],photoCache={};
  await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();let q;try{q=r.request().postDataJSON()}catch{return r.continue()}if(q?.op==='offer_cards'&&mode==='valid'&&photoCache[active]){return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[{id:fixture(active).id,jpeg:photoCache[active],photo_checked_at:ts,partner_ready:true,review_count:0}]})})}if(q?.op==='catalog_compare'){active=q.data.category;if(mode==='error')return r.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'});const data=mode==='valid'?[fixture(active)]:mode==='expired'?[{...fixture(active),public_until:'2020-01-01T00:00:00Z'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data})})}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[]})})});
  const p=await c.newPage();p.on('pageerror',e=>pageErrors.push(e.message));
  for(const cat of categories){
   try{pageErrors=[];mode='empty';await p.goto(base+(['ko','vi'].includes(l)?'/'+l:'')+route(cat),{waitUntil:'load',timeout:30000});
    const box=p.locator('[data-hp-partner-empty="'+cat+'"]');
    await box.waitFor({timeout:8000});
    await p.waitForFunction(({l,want})=>window.KokoLocale?.current()?.code===l&&document.querySelector('.fit-partner-apply')?.textContent===want,{l,want:packs[l]['Apply as a partner']},{timeout:8000});
    await p.waitForFunction(cat=>document.body.dataset.hpCategoryV3===cat,cat);
    const tabs=p.locator('#kw-fit .hp-v3-category-tabs');
    assert(await tabs.count(),'category tabs '+cat);
    const selected=tabs.locator('button[aria-pressed=true]');
    assert.equal(await selected.count(),1);
    assert(await selected.evaluate(n=>n.getBoundingClientRect().height>=43));
    if(['health','transit','education','banking','food','neighborhood'].includes(cat)){assert(await p.locator('#kw-fit').evaluate(n=>n.compareDocumentPosition(document.querySelector('#daily-content .daily-layout'))&Node.DOCUMENT_POSITION_FOLLOWING));assert.equal(await p.locator('.daily-hero .hp-v3-daily-photo img').count(),1)}
    if(p.url().includes('/services/')){const folds=p.locator('.hp-v3-fold');if(await folds.count()){assert.equal(await folds.first().getAttribute('open'),null);await folds.first().locator(':scope > summary').click();assert.equal(await folds.first().getAttribute('open'),'');await folds.first().locator(':scope > summary').click()}}
    assert.equal(active,cat);assert.equal(await box.locator('li').count(),3);assert.equal(await p.locator('.fit-offer').count(),0);
    assert.equal(await box.locator('.fit-partner-empty-copy p').textContent(),packs[l]['Provider details will appear here after HANPORT approval.']);
    if(cat!=='car')assert.equal(await box.locator('strong').textContent(),packs[l]['No approved listings yet']);
    const reg=box.locator('.fit-partner-register');assert.equal(await reg.textContent(),packs[l]['Register products (approved partners)']);assert.equal(new URL(await reg.getAttribute('href'),base).searchParams.get('category'),cat);const href=await box.locator('.fit-partner-apply').getAttribute('href');assert.equal(new URL(href,base).searchParams.get('kind'),'partner');assert.equal(new URL(href,base).searchParams.get('category'),cat);
    for(const w of [320,390,430,768,1440]){await p.setViewportSize({width:w,height:844});
      const dims=await box.evaluate(n=>({self:n.scrollWidth,client:n.clientWidth,button:n.querySelector('.fit-partner-apply').getBoundingClientRect().height,doc:document.documentElement.scrollWidth,view:document.documentElement.clientWidth}));assert(dims.self<=dims.client+2&&dims.button>=44&&dims.doc<=dims.view+3,JSON.stringify(dims));widthChecks++}
    if(l==='ko'){await p.setViewportSize({width:390,height:844});await box.locator('.fit-partner-apply').click();await p.locator('#intake-form').waitFor();assert.equal(await p.locator('[name=category]').inputValue(),cat);await p.goto(base+'/partner-studio?category='+cat);await p.locator('#ps-key').waitFor();assert.equal(await p.locator('[data-hp-studio-category]').getAttribute('data-hp-studio-category'),cat);assert.equal(await p.locator('#ps-product').count(),0);}
    assert.deepEqual(pageErrors,[]);count++;
   }catch(e){errors.push({l,cat,error:String(e.message).slice(0,400)});console.log('FAIL',l,cat,String(e.message).slice(0,170));}
  }
  if(l==='ko')try{

   for(const cat of cats){
    mode='empty';const dest=base+'/ko'+route(cat);await p.goto(dest);await p.locator('[data-hp-partner-empty="'+cat+'"]').waitFor();
    if(process.env.HP_SCREENSHOTS==='1'&&engine==='chromium'){
     // Original project illustration only; mock "reviewed" card is never public.
     photoCache[cat]=await p.evaluate(async c=>{const res=await fetch('/assets/editorial-'+c+'.webp'),bitmap=await createImageBitmap(await res.blob());const cv=document.createElement('canvas');cv.width=420;cv.height=240;const x=cv.getContext('2d');x.drawImage(bitmap,0,0,bitmap.width,bitmap.height,0,0,420,240);return cv.toDataURL('image/jpeg',.68).split(',')[1]},cat);
    }
    mode='valid';await p.goto(dest);const card=p.locator('#kw-fit .fit-offer');await card.waitFor({timeout:12000});
    assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);assert.equal(await p.locator('[data-hp-partner-tools]').count(),1);
    assert.equal(new URL(await p.locator('.fit-partner-register').getAttribute('href'),base).searchParams.get('category'),cat);
    assert.equal(await card.locator('.fit-provider-link').textContent(),'QA ONLY');
    assert.equal(await card.locator('.hp-v3-offer-copy').count(),1);assert.equal(await card.locator('.hp-v3-offer-actions .fit-offer-link').count(),1);assert(await card.locator('.fit-market-facts:not(.hp-v3-full-facts)>div').count()<=(cat==='home'?6:4));await card.locator('[data-fit-action=detail]').click();assert(await card.locator('.fit-card-detail').isVisible());assert(await card.locator('.hp-v3-full-facts').count());await card.locator('[data-fit-action=detail]').click();
    const grid=p.locator('.fit-offer-grid').first();
    const gallery=['home','shopping','food','used','benefits','community','travel','education'].includes(cat);
    assert.equal(await grid.getAttribute('data-view'),gallery?'cards':'list');
    const tab=p.locator('#kw-fit .hp-v3-category-tabs button').nth(1),value=await tab.getAttribute('data-value');
    if(value){await tab.click();assert.equal(await tab.getAttribute('aria-pressed'),'true');await p.locator('#kw-fit .hp-v3-category-tabs button').first().click()}
    await p.locator('#kw-fit .fit-offer').waitFor({timeout:12000});

    assert(await p.locator('#kw-fit .fit-condition-panel').evaluate(n=>n.getBoundingClientRect().top<document.querySelector('#kw-fit .fit-result-heading').getBoundingClientRect().top));
    assert(await p.locator('#kw-fit .fit-result-heading').evaluate(n=>n.getBoundingClientRect().top<document.querySelector('#kw-fit .fit-consult').getBoundingClientRect().top));
    if(process.env.HP_SCREENSHOTS==='1'&&engine==='chromium'){
      fs.mkdirSync('qa-placement',{recursive:true});
      // Label all mock screenshots so they cannot be confused with live providers.
      await p.locator('#kw-fit .fit-market-section').scrollIntoViewIfNeeded();
      await p.locator('#kw-fit .kw-offer-photo img').waitFor({timeout:10000});
      await p.evaluate(()=>{const h=document.createElement('div');h.textContent='HANPORT 검수 · 가상 업체 및 상품 (실제 입점 아님)';Object.assign(h.style,{background:'#102c47',color:'#fff',textAlign:'center',padding:'12px',fontSize:'14px',fontWeight:'700'});document.body.prepend(h);const card=document.querySelector('#kw-fit .fit-offer');card.querySelector('h3').textContent='[예시] 등록 상품명';card.querySelector('.fit-provider-link').textContent='[예시] 입점 업체명';card.querySelector('.fit-description').textContent='실제 승인된 업체 상품이 이 위치에 표시됩니다.';});
      await p.setViewportSize({width:1440,height:980});await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(120);await p.screenshot({path:'qa-placement/'+cat+'-PC.png',fullPage:true,animations:'disabled'});
      await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(120);await p.screenshot({path:'qa-placement/'+cat+'-MOBILE.png',fullPage:true,animations:'disabled'});
    }
   }
   const target=base+route('moving');
   mode='valid';await p.goto(target);await p.locator('.fit-offer').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);assert.equal(await p.locator('.fit-offer .fit-provider').textContent().then(x=>x.includes('QA ONLY')),true);
   {const native=p.locator('[data-fit-field=region]').first(),trigger=p.locator('.hp-choice-field').filter({has:native}).locator('.hp-choice-trigger').first();if(await trigger.count()){await trigger.click();await p.locator('dialog[open] .hp-choice-option[data-value=busan]').click();assert.equal(await native.inputValue(),'busan')}else await native.selectOption('busan');}await p.locator('.fit-result-content .fit-empty').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   await p.locator('[data-fit-action=clear-search]').click();await p.locator('.fit-offer').waitFor();
   mode='expired';await p.reload();await p.locator('[data-hp-partner-empty=moving]').waitFor();assert.equal(await p.locator('.fit-offer').count(),0);
   mode='error';await p.reload();await p.locator('[data-fit-action=retry]').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   mode='valid';await p.locator('[data-fit-action=retry]').click();await p.locator('.fit-offer').waitFor();await p.goto(base+'/explore?tab=stays');await p.locator('#kw-fit').waitFor();assert.equal(await p.locator('#kw-fit').getAttribute('data-hp-partner-placement'),'before-travel-guide');await p.goto(base+'/explore?tab=plan');await p.locator('#kw-fit').waitFor({state:'attached'});assert(await p.locator('#kw-fit').isHidden());console.log('PASS all 19 real result surfaces; empty / real / filtered / expired / failed / retry states and travel placement');
  }catch(e){errors.push({l,cat:'state transitions',error:String(e.message).slice(0,400)})}
  await c.close();console.log('QA',l,count,'passed',errors.length,'failed');
 }}
 try{await Promise.all(Array.from({length:3},worker));console.log('RESULT',engine,engine==='webkit'?'iPhone 14 emulation':'Pixel 7 emulation',count,'page cases,',widthChecks,'slot viewport checks,',errors.length,'failed',JSON.stringify(errors));if(errors.length)process.exitCode=1;}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
