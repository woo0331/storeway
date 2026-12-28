// Isolated browser verification. All API responses are local fixtures; no production writes.
const {chromium,webkit}=require('playwright'), fs=require('node:fs'),path=require('node:path'),http=require('node:http'),vm=require('node:vm'),assert=require('node:assert/strict');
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
  const {l,categories}=jobs[cursor++], c=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1,locale:l==='fil'?'fil-PH':l,serviceWorkers:'block'});
  await c.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));sessionStorage.setItem('hp-intro-seen','1')},l);
  let mode='empty',active='',pageErrors=[];
  await c.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();let q;try{q=r.request().postDataJSON()}catch{return r.continue()}if(q?.op==='catalog_compare'){active=q.data.category;if(mode==='error')return r.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'});const data=mode==='valid'?[fixture(active)]:mode==='providers'?[fixture(active),{...fixture(active),id:'12345678-0000-4000-8000-000000000002',title:'QA SECOND LISTING'},{...fixture(active),id:'12345678-0000-4000-8000-000000000003',provider:'QA OTHER PROVIDER'},{...fixture(active),id:'12345678-0000-4000-8000-000000000004',category:'not-this-category',provider:'QA WRONG CATEGORY'},{...fixture(active),id:'12345678-0000-4000-8000-000000000005',public_until:'2020-01-01T00:00:00Z',provider:'QA EXPIRED'}]:mode==='expired'?[{...fixture(active),public_until:'2020-01-01T00:00:00Z'}]:[];return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data})})}return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:[]})})});
  const p=await c.newPage();p.on('pageerror',e=>pageErrors.push(e.message));
  for(const cat of categories){
   try{pageErrors=[];mode='empty';await p.goto(base+(['ko','vi'].includes(l)?'/'+l:'')+route(cat),{waitUntil:'load',timeout:30000});
    const box=p.locator('[data-hp-partner-empty="'+cat+'"]');
    await box.waitFor({timeout:8000});
    await p.waitForFunction(({l,want})=>window.KokoLocale?.current()?.code===l&&document.querySelector('.fit-partner-apply')?.textContent===want,{l,want:packs[l]['Apply as a partner']},{timeout:8000});
    assert.equal(active,cat);assert.equal(await box.locator('li').count(),3);assert.equal(await p.locator('.fit-offer').count(),0);assert.equal(await p.locator('.fit-provider-directory').count(),0);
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
   const photoCache={};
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
    assert.equal(await p.locator('.fit-provider-directory h4').textContent(),'승인 입점업체');
    assert.equal(await p.locator('.fit-provider-chip').count(),2);
    assert.equal(await p.locator('.fit-provider-chip').last().textContent(),'QA ONLY');
    // Provider grouping filters real approved offer cards, never exposes expired or other-category rows.
    if(!process.env.HP_SCREENSHOTS){mode='providers';await p.reload();await p.waitForFunction(()=>document.querySelectorAll('.fit-provider-chip').length===3);
      assert.equal(await p.locator('.fit-offer').count(),3);
      assert.equal(await p.locator('.fit-result-count').textContent(),'공개 정보 3');
      for(const w of [320,390,430,768,1440]){await p.setViewportSize({width:w,height:900});const sized=await p.locator('.fit-provider-directory').evaluate(n=>({self:n.scrollWidth,client:n.clientWidth,view:document.documentElement.clientWidth,doc:document.documentElement.scrollWidth,min:Math.min(...[...n.querySelectorAll('button')].map(b=>b.getBoundingClientRect().height))}));assert(sized.self<=sized.client+2&&sized.doc<=sized.view+3&&sized.min>=44,JSON.stringify(sized));}
      if(process.env.HP_PROVIDER_CAPTURE==='1'&&engine==='chromium'){
       fs.mkdirSync('qa-providers',{recursive:true});
       // These are isolated scenarios only — conspicuous label, no live vendor data.
       await p.evaluate(()=>{const label=document.createElement('div');label.id='hp-qa-banner';label.textContent='HANPORT 검수용 · 가상 업체 데이터 (실제 입점업체 아님)';Object.assign(label.style,{padding:'12px',background:'#102b49',color:'white',textAlign:'center',fontWeight:'700',fontSize:'14px'});document.body.prepend(label)});
       for(const [device,width] of [['PC',1440],['MOBILE',390]]){await p.setViewportSize({width,height:900});await p.screenshot({path:'qa-providers/'+cat+'-'+device+'.png',fullPage:true,animations:'disabled'});}
       await p.evaluate(()=>document.querySelector('#hp-qa-banner')?.remove());
      }
      await p.locator('.fit-provider-chip').filter({hasText:'QA OTHER PROVIDER'}).click();assert.equal(await p.locator('.fit-offer').count(),1);assert.equal(await p.locator('.fit-offer .fit-provider-link').textContent(),'QA OTHER PROVIDER');
      await p.locator('.fit-provider-chip').first().click();assert.equal(await p.locator('.fit-offer').count(),3);
      mode='valid';await p.reload();await card.waitFor();}

    assert(await p.locator('#kw-fit .fit-condition-panel').evaluate(n=>n.getBoundingClientRect().top<document.querySelector('#kw-fit .fit-result-heading').getBoundingClientRect().top));
    assert(await p.locator('#kw-fit .fit-result-heading').evaluate(n=>n.getBoundingClientRect().top<document.querySelector('#kw-fit .fit-consult').getBoundingClientRect().top));
    if(process.env.HP_SCREENSHOTS==='1'&&engine==='chromium'){
      fs.mkdirSync('qa-placement',{recursive:true});
      // Label all mock screenshots so they cannot be confused with live providers.
      await p.evaluate(({cat,jpeg})=>{const h=document.createElement('div');h.textContent='HANPORT 배치 시안 · 가상 업체 및 상품 (실제 입점 아님)';Object.assign(h.style,{background:'#102c47',color:'#fff',textAlign:'center',padding:'12px',fontSize:'14px',fontWeight:'700'});document.body.prepend(h);const result=document.querySelector('#kw-fit .fit-market-section');Object.assign(result.style,{outline:'3px solid #b79b58',outlineOffset:'5px',borderRadius:'10px'});const card=result.querySelector('.fit-offer');const fig=document.createElement('img');fig.src='data:image/jpeg;base64,'+jpeg;fig.alt='서비스 이미지 예시';Object.assign(fig.style,{width:'100%',maxWidth:'228px',aspectRatio:'7 / 4',objectFit:'cover',borderRadius:'10px',display:'block',marginBottom:'8px'});card.prepend(fig);card.querySelector('h3').textContent='[예시] 등록 상품명';card.querySelector('.fit-provider-link').textContent='[예시] 입점 업체명';card.querySelector('.fit-description').textContent='실제 승인된 업체 상품이 이 위치에 표시됩니다.';},{cat,jpeg:photoCache[cat]});
      await p.setViewportSize({width:1440,height:980});await p.locator('#kw-fit .fit-market-section').scrollIntoViewIfNeeded();await p.screenshot({path:'qa-placement/'+cat+'-PC.png',fullPage:true,animations:'disabled'});
      await p.setViewportSize({width:390,height:844});await p.locator('#kw-fit .fit-market-section').scrollIntoViewIfNeeded();await p.screenshot({path:'qa-placement/'+cat+'-MOBILE.png',fullPage:true,animations:'disabled'});
    }
   }
   const target=base+route('moving');
   mode='valid';await p.goto(target);await p.locator('.fit-offer').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);assert.equal(await p.locator('.fit-offer .fit-provider').textContent().then(x=>x.includes('QA ONLY')),true);
   {const native=p.locator('[data-fit-field=region]').first(),trigger=p.locator('.hp-choice-field').filter({has:native}).locator('.hp-choice-trigger').first();if(await trigger.count()){await trigger.click();await p.locator('dialog[open] .hp-choice-option[data-value=busan]').click();assert.equal(await native.inputValue(),'busan')}else await native.selectOption('busan');}await p.locator('.fit-result-content .fit-empty').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   await p.locator('[data-fit-action=clear-search]').click();await p.locator('.fit-offer').waitFor();
   mode='expired';await p.reload();await p.locator('[data-hp-partner-empty=moving]').waitFor();assert.equal(await p.locator('.fit-offer').count(),0);assert.equal(await p.locator('.fit-provider-directory').count(),0);
   mode='error';await p.reload();await p.locator('[data-fit-action=retry]').waitFor();assert.equal(await p.locator('[data-hp-partner-empty]').count(),0);
   mode='valid';await p.locator('[data-fit-action=retry]').click();await p.locator('.fit-offer').waitFor();await p.goto(base+'/explore?tab=stays');await p.locator('#kw-fit').waitFor();assert.equal(await p.locator('#kw-fit').getAttribute('data-hp-partner-placement'),'before-travel-guide');await p.goto(base+'/explore?tab=plan');await p.locator('#kw-fit').waitFor({state:'attached'});assert(await p.locator('#kw-fit').isHidden());console.log('PASS all 19 real result surfaces; empty / real / filtered / expired / failed / retry states and travel placement');
  }catch(e){errors.push({l,cat:'state transitions',error:String(e.message).slice(0,400)})}
  await c.close();console.log('QA',l,count,'passed',errors.length,'failed');
 }}
 try{await Promise.all(Array.from({length:3},worker));console.log('RESULT',count,'page cases,',widthChecks,'slot viewport checks,',errors.length,'failed',JSON.stringify(errors));if(errors.length)process.exitCode=1;}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1;server.close()});
