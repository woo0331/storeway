// Before/after screenshots from the exact deployed revision and isolated candidate.
// No production API, no made-up vendors, no writes. Identical API fixture on both.
const {chromium,webkit,devices}=require('playwright'), fs=require('fs'), path=require('path'), http=require('http'), vm=require('vm'), assert=require('assert/strict');
const roots={after:path.resolve('dist'),before:path.resolve('qa-base/dist')},win={};
vm.runInNewContext(fs.readFileSync('public/assets/hp-directory-data.js','utf8'),{window:win});
const cats=['internet','mobile','rental','home','moving','jobs','visa','car','transit','health','education','banking','neighborhood','shopping','food','used','benefits','community','travel'];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.mp4':'video/mp4'};
const seed=JSON.parse(fs.readFileSync('docs/qa-fixtures/restaurant-source-seed.json','utf8'));
const dirs=process.env.HP_COMPARE_MODE==='webkit'?['after']:['before','after'];const engine=process.env.HP_COMPARE_MODE==='webkit'?'webkit':'chromium';
const servers={};let result=[];
function serverFor(dir){const root=roots[dir];return http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){
 let q={};try{const chunks=[];for await(const chunk of req)chunks.push(chunk);q=JSON.parse(Buffer.concat(chunks))}catch{}
 if(u.pathname==='/api/life'){
  // Public browse is empty; membership operations must behave unauthenticated.
  // Never mock an authenticated member or fabricate a post.
  const allowed=['browse','facilities','public_reviews','daily_bulletins'].includes(q.op);
  res.writeHead(allowed?200:401,{'Content-Type':'application/json'});
  return res.end(JSON.stringify(allowed?{data:{items:[]}}:{error:'auth_required'}));
 }
 res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(u.pathname==='/api/restaurants'?{data:{items:seed,today:'2026-12-28'}}:{data:[]}));
 }
let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)));if(!path.extname(f))f=fs.existsSync(f+'/index.html')?f+'/index.html':f+'.html';if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(e?'Missing':b)})})}
(async()=>{
 for(const dir of dirs){const s=servers[dir]=serverFor(dir);await new Promise(r=>s.listen(0,'127.0.0.1',r))}
 const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'?{args:['--no-sandbox','--disable-dev-shm-usage']}: {})});
 fs.mkdirSync('qa-v4',{recursive:true});
 const jobs=dirs.flatMap(dir=>engine==='webkit'?['ko','en','vi','ar','de'].map(lang=>({dir,lang,device:'mobile'})):['pc','mobile'].map(device=>({dir,lang:'ko',device})));
 let cursor=0;
 async function work(){while(cursor<jobs.length){const {dir,lang,device}=jobs[cursor++],base='http://127.0.0.1:'+servers[dir].address().port;
 const d=device==='mobile'?devices[engine==='webkit'?'iPhone 14':'Pixel 7']:{viewport:{width:1440,height:1000}};
 const ctx=await browser.newContext({...d,defaultBrowserType:undefined,deviceScaleFactor:1,locale:lang==='ko'?'ko-KR':lang,serviceWorkers:'block'});
 await ctx.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['ko','vi'].includes(l)?l:'en'));sessionStorage.setItem('hp-intro-seen','1')},lang);
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 const p=await ctx.newPage();let pageErrors=[];p.on('pageerror',e=>pageErrors.push(e.message));
 for(let i=0;i<cats.length;i++){const cat=cats[i];let row={dir,lang,device,cat};try{
 pageErrors=[];await p.goto(base+(['ko','vi'].includes(lang)?'/'+lang:'')+win.HPDirectory.path(cat),{waitUntil:'load',timeout:30000});
 await p.locator('[data-hp-partner-empty="'+cat+'"]').waitFor({timeout:12000});await p.waitForFunction(cat=>document.body.dataset.hpCategoryV3===cat,cat);await p.evaluate(async()=>{document.querySelectorAll('img').forEach(x=>x.loading='eager');await document.fonts.ready;await Promise.all([...document.images].filter(x=>!x.complete).map(x=>Promise.race([x.decode().catch(()=>{}),new Promise(r=>setTimeout(r,1500))])));});await p.waitForTimeout(200);
 const dims=await p.evaluate(()=>({width:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,mode:document.querySelector('#kw-fit').dataset.hpCategoryMode||null,fields:[...document.querySelectorAll('.hp-simple-main [data-fit-field],.hp-simple-main [data-market-filter],.hp-simple-main [data-simple-preset]')].map(x=>x.dataset.fitField||x.dataset.marketFilter||x.dataset.simplePreset),broken:[...document.images].filter(x=>x.complete&&!x.naturalWidth&&x.getAttribute('src')&&!x.src.startsWith('data:')).map(x=>x.src)}));
 row={...row,...dims};
 if(engine==='chromium')await p.screenshot({path:'qa-v4/'+String(i+1).padStart(2,'0')+'_'+cat+'_'+dir+'_'+device+'.png',fullPage:true,animations:'disabled',timeout:30000});
 assert(dims.scroll<=dims.width+3,'horizontal overflow '+JSON.stringify(dims));assert.equal(pageErrors.length,0,pageErrors.join('; '));assert.equal(await p.locator('.fit-offer').count(),0);
 if(dir==='after'){
  assert(dims.mode,'category mode absent');assert(dims.fields.length>=3,'key fields absent');const tabs=p.locator('#kw-fit .hp-v4-types .hp-v3-category-tabs');assert.equal(await tabs.count(),1);
  const button=tabs.locator('button').nth(1);const value=await button.getAttribute('data-value'),key=await button.getAttribute('data-key');await button.click();assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await p.locator('#kw-fit [data-market-filter="'+key+'"]').inputValue(),value);
  const guide=p.locator('.hp-v4-guide-link');if(await guide.count()){const href=await guide.getAttribute('href');assert(await p.locator(href).count(),href+' target missing');await guide.click();await p.locator(href).waitFor({state:'visible',timeout:5000})}
  if(engine==='webkit'){for(const width of [320,390,430,768]){await p.setViewportSize({width,height:844});const d=await p.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);assert(d[0]<=d[1]+3,'overflow at '+width)}await p.setViewportSize(d.viewport)}
 }
 row.ok=true;
 }catch(e){row.ok=false;row.error=String(e.message).slice(0,500);console.log('FAIL',cat,dir,device,lang,row.error)}
 result.push(row);console.log(cat,dir,device,lang,row.ok?'PASS':'FAIL');
 }await ctx.close();}}
 await Promise.all(Array.from({length:Math.min(4,jobs.length)},work));await browser.close();fs.writeFileSync('qa-v4/results-'+engine+'.json',JSON.stringify(result,null,2));console.log('RESULT',result.length,'passed',result.filter(x=>x.ok).length);if(result.some(x=>!x.ok))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>Object.values(servers).forEach(x=>x.close()));
