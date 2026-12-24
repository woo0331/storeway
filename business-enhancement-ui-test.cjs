'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,devices}=require('playwright');
const final=path.join(__dirname,'dist'),baseline=process.env.HANPORT_BASELINE||null,out=process.env.HANPORT_QA_OUT||'/tmp/hp2qa',types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
const date=offset=>{const d=new Date();d.setUTCDate(d.getUTCDate()+offset);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(d)};
const news=(id,topic,offset,url)=>({id,topic,title_ko:'FIXTURE '+id,title_en:'FIXTURE '+id,title_vi:'FIXTURE '+id,source_url:url,checked_on:date(-2),expires_on:date(offset),region:'all'});
const items=[news('current-culture','culture',1,'https://english.visitkorea.or.kr/'),news('current-life','life',1,'https://www.hikorea.go.kr/Main.pt'),news('expired','culture',-1,'https://english.visitkorea.or.kr/'),news('invalid','culture',1,'https://example.invalid/')];
const listing={id:'00000000-0000-0000-0000-000000000001',title:'FIXTURE POST',description:'FIXTURE ORIGINAL',category:'furniture',region:'seoul',lang:'en',price:1000,mine:false,phone_verified:false,detail:{condition:'FIXTURE',translated:{ko:'FIXTURE TRANSLATION',vi:'FIXTURE VIET'},starts:new Date(Date.now()+86400000).toISOString(),venue:'FIXTURE',age:'18+',capacity:6},joined:0,waiting:0};
let signed=false,admin=false,target=100,revision=1,changes=0;
const json=(res,code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))};
function serverFor(dir){return http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){let body='';for await(const c of req)body+=c;let p={};try{p=JSON.parse(body)}catch{};if(u.pathname==='/api/life'){
 if(p.op==='me')return signed?json(res,200,{data:{id:'fixture-member'}}):json(res,401,{error:'auth_required'});
 if(p.op==='load')return json(res,200,{data:{docs:{}}});
 if(p.op==='browse')return json(res,200,{data:{items:[{...listing,category:p.data?.kind==='connect'?'language':'furniture'}]}});
 if(p.op==='daily_bulletins')return json(res,200,{data:{items}});
 if(p.op==='mine')return json(res,200,{data:{posts:[],actions:[]}});
 return json(res,200,{data:{items:[]}});
 }
 if(p.op==='admin_business_overview'||p.op==='admin_business_goals_update'){
  if(!admin)return json(res,401,{error:'auth_required'});
  if(p.op==='admin_business_goals_update'){if(p.data.revision!==revision)return json(res,409,{error:'conflict'});target=p.data.target;revision++;changes++;return json(res,200,{data:{key:'partners',target,revision}})}
  const goals=Object.entries({partners:target,channels:300,promoters:20,members:3000,mau:1000,consultations:100}).map(([key,target])=>({key,target,revision:key==='partners'?revision:1}));
  return json(res,200,{data:{as_of:date(0),month:date(0).slice(0,7),goals,metrics:{partners:0,channels:null,promoters:null,members:null,mau:null,consultations:0,device7:0,repeat7:0},categories:[],languages:[],campaigns:[]}});
 }
 return json(res,200,{data:[]});
 }
 let file=path.resolve(dir,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1));if(!path.extname(file))file+='.html';if(!file.startsWith(dir+path.sep)){res.writeHead(403);return res.end()};fs.readFile(file,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'public, max-age=3600'});res.end(e?'Not found':b)});
 })}
const listen=s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r('http://127.0.0.1:'+s.address().port)));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 fs.mkdirSync(out,{recursive:true});const s=serverFor(final),bs=baseline?serverFor(baseline):null,base=await listen(s),before=bs?await listen(bs):null,b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 let errors=[],httpErrors=[],checks=0,speed={};
 try{const ctx=await b.newContext({viewport:{width:390,height:844}}),p=await ctx.newPage();
 await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('/api/'))httpErrors.push(r.status()+' '+r.url())});
 await p.goto(base+'/');await p.waitForSelector('[data-discovery="quest"]');const langs=await p.evaluate(()=>KokoLocale.locales.map(x=>x.code));const categoryIds=await p.evaluate(()=>Object.keys(HPDirectory.data));assert.equal(categoryIds.length,19);console.log('CATEGORY IDS',categoryIds.join(','));
 const expected=['/today','/quest','/market','/daily?tab=map','/club','/services/benefits','/compare','/advisor'];
 for(const l of langs){await p.evaluate(l=>KokoLocale.choose(l),l);await p.waitForFunction(l=>KokoLocale.current().code===l,l);
  for(const w of ['en','ko','vi'].includes(l)?[320,360,390,430,768,1280]:[390]){
   await p.setViewportSize({width:w,height:900});const q=await p.evaluate(()=>{const cards=[...document.querySelectorAll('[data-discovery]')];return {links:cards.map(a=>a.getAttribute('href')),bad:cards.filter(a=>[...a.querySelectorAll('h3,p')].some(x=>x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+2)||a.getBoundingClientRect().right>innerWidth+1||a.getBoundingClientRect().left<0).map(a=>a.dataset.discovery)}});assert.deepEqual(q.links,expected);assert.deepEqual(q.bad,[],l+' '+w);checks++;
  }
 }
 await p.evaluate(()=>KokoLocale.choose('ko'));await p.setViewportSize({width:390,height:844});await p.goto(base+'/quest');await p.waitForSelector('#cq-goal-weekly');await p.selectOption('#cq-goal-weekly','7');await p.reload();await p.waitForSelector('#cq-goal-weekly');assert.equal(await p.locator('#cq-goal-weekly').inputValue(),'7');await p.selectOption('#cq-level','advanced');assert.equal(await p.locator('.cq-lesson').count(),2);assert.equal(await p.locator('.cq-reward').count(),0);checks+=3;
 await p.goto(base+'/today');await p.waitForSelector('#hd-news [data-hd-topic]');await p.waitForFunction(()=>document.querySelector('#hd-news')?.textContent.includes('current-culture'));assert.equal(await p.locator('#hd-news article').count(),2);await p.click('#hd-topic-culture');assert.equal(await p.locator('#hd-news article').count(),1);assert.match(await p.locator('#hd-news').innerText(),/current-culture/);assert.doesNotMatch(await p.locator('#hd-news').innerText(),/expired|invalid|current-life/);checks+=3;
 await p.goto(base+'/market');await p.waitForSelector('.hp-original-copy');assert.match(await p.locator('.hp-original-copy').first().innerText(),/FIXTURE ORIGINAL/);assert.match(await p.locator('.hp-translation-copy').first().innerText(),/FIXTURE TRANSLATION/);assert.equal(await p.locator('[data-request],[data-report],[data-block],[data-save]').count(),0);checks+=3;
 signed=true;await p.reload();await p.waitForSelector('[data-request]');assert.ok(await p.locator('[data-report],[data-block],[data-save]').count()>=3);signed=false;checks++;
 await p.goto(base+'/business-dashboard');await p.waitForSelector('.bd-locked');assert.equal(await p.locator('.bd-card').count(),0);admin=true;await p.reload();await p.waitForSelector('[data-goal="partners"]');assert.equal(await p.locator('.bd-card').count(),6);assert.equal(await p.locator('[data-goal="partners"] input').inputValue(),'100');await p.locator('[data-goal="partners"] input').fill('110');await p.locator('[data-goal="partners"] button').click();await p.waitForFunction(()=>document.querySelector('#bd-status')?.textContent.includes('저장되었습니다'));assert.equal(changes,1);assert.equal(await p.locator('[data-goal="partners"] input').inputValue(),'110');admin=false;checks+=4;
 for(const profile of ['iPhone 13','Pixel 7','iPad Mini']){const dc=await b.newContext({...devices[profile],defaultBrowserType:'chromium'});await dc.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const dp=await dc.newPage();for(const url of ['/','/today','/quest','/market','/club','/compare']){await dp.goto(base+url);await dp.waitForTimeout(150);assert.ok(await dp.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),profile+' '+url);checks++}await dc.close()}
 await ctx.close();assert.deepEqual([...new Set(errors)],[]);assert.deepEqual([...new Set(httpErrors)],[]);
 // Cold local static build benchmarks and real screenshots (no production test data).
 if(before)for(const [version,url] of [['before',before],['after',base]])for(const [mode,view] of [['pc',{width:1280,height:900}],['mobile',{width:390,height:844}]]){
  const rows=[];
  for(let i=0;i<3;i++){const c=await b.newContext({viewport:view});await c.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());const pg=await c.newPage();await pg.goto(url+'/ko',{waitUntil:'load'});await pg.waitForFunction(()=>document.querySelectorAll('#categories a.hp-home-category').length===19);
   const row=await pg.evaluate(()=>{const n=performance.getEntriesByType('navigation')[0],rs=performance.getEntriesByType('resource');return {dcl:Math.round(n.domContentLoadedEventEnd),load:Math.round(n.loadEventEnd),bytes:rs.reduce((a,x)=>a+(x.transferSize||0),n.transferSize||0),css:rs.filter(x=>x.initiatorType==='link'&&x.name.endsWith('.css')).length,js:rs.filter(x=>x.initiatorType==='script').length}});rows.push(row);
   if(i===2){await pg.locator('#cq-home').evaluate(e=>window.scrollTo(0,Math.max(0,e.getBoundingClientRect().top+window.scrollY-80)));await pg.waitForTimeout(450);await pg.screenshot({path:path.join(out,version+'-'+mode+'.jpg'),type:'jpeg',quality:40,animations:'disabled'})}
   await c.close()
  }
  speed[version+'-'+mode]=Object.fromEntries(Object.keys(rows[0]).map(k=>[k,rows.map(r=>r[k]).sort((a,b)=>a-b)[1]]));
 }
 console.log('BUSINESS UI PASS',checks,'checks; browser errors',errors.length,'asset errors',httpErrors.length);console.log('SPEED',JSON.stringify(speed));fs.writeFileSync(path.join(out,'business-test-result.json'),JSON.stringify({checks,categoryIds,speed,errors,httpErrors}));
 }finally{await b.close();s.close();bs?.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
