// Run after build-release.mjs. Local fixture API only; external network is blocked.
const {chromium}=require('playwright'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve('dist'),config=require('./vercel.json'),headers=Object.fromEntries(config.headers[0].headers.map(x=>[x.key,x.value]));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.xml':'application/xml'};
const server=http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost'),r=u.pathname;if(r.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});res.end('{"ok":true,"data":[]}');return;}let f=path.resolve(root,r==='/'?'index.html':decodeURIComponent(r).slice(1));if(!path.extname(f))f+='.html';if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream',...headers});res.end(e?'Missing':b)})});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,b=await chromium.launch({headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const routes=[...fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').matchAll(/<loc>https:\/\/storeway\.co\.kr([^<]+)<\/loc>/g)].map(m=>m[1]);
 const failures=[],checks=[];
 try{
  for(const w of [320,390,1280]){
   const context=await b.newContext({viewport:{width:w,height:844},locale:'en-US'});
   await context.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
   const p=await context.newPage();let route='';
   p.on('pageerror',e=>failures.push({w,route,error:e.message}));
   p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)failures.push({w,route,error:r.status()+' '+new URL(r.url()).pathname})});
   for(route of routes){
    await p.evaluate(()=>localStorage.clear()).catch(()=>{});
    const lang=route.match(/^\/(ko|vi)(?:\/|$)/)?.[1]||'en';
    const response=await p.goto(base+route,{waitUntil:'load'});assert.equal(response.status(),200,route);
    await p.waitForFunction(lang=>window.KokoLocale?.current().code===lang,lang,{timeout:8000});
    await p.waitForTimeout(100);
    const issues=await p.evaluate(({lang,w})=>{
     const e=[];if(document.documentElement.lang!==lang)e.push('html lang '+document.documentElement.lang);
     if(document.documentElement.scrollWidth>w+3)e.push('overflow '+document.documentElement.scrollWidth);
     if(document.querySelectorAll('link[rel=stylesheet]').length!==1)e.push('CSS bundle link count');
     const h=document.querySelector('main h1, #app h1, h1');if(!h||!h.textContent.trim())e.push('missing headline');
     if(location.pathname.includes('/services/')){const footer=document.querySelector('footer')?.textContent||'';if(/Development preview|실제 접수 미제공|Chưa có ưu đãi thực tế hay gửi/i.test(footer))e.push('stale consultation footer');}
     const links=[...document.querySelectorAll('link[rel=alternate][hreflang]')];if(links.length!==4)e.push('alternate count');
     if(![...document.styleSheets].some(s=>s.href?.includes('/assets/bundles/')))e.push('bundle missing');
     return e;
    },{lang,w});
    checks.push({route,lang,w,issues});if(issues.length)failures.push({w,route,issues});
   }
   await context.close();
   console.log('Locale route checks',checks.length,'failures',failures.length);
  }
  const ctx=await b.newContext({viewport:{width:390,height:844},locale:'en-US'});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const p=await ctx.newPage();
  await p.goto(base+'/ko/services/mobile?source=qa#main');await p.waitForFunction(()=>KokoLocale.current().code==='ko');
  await Promise.all([p.waitForURL('**/vi/services/mobile?source=qa#main'),p.evaluate(()=>KokoLocale.choose('vi'))]);await p.waitForFunction(()=>KokoLocale.current().code==='vi');
  await Promise.all([p.waitForURL('**/services/mobile?source=qa#main'),p.evaluate(()=>KokoLocale.choose('en'))]);await p.waitForFunction(()=>KokoLocale.current().code==='en');
  await ctx.close();console.log('Explicit locale switching preserves query and hash');
  const nojs=await b.newContext({javaScriptEnabled:false,viewport:{width:390,height:844}});await nojs.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());const q=await nojs.newPage();
  for(const route of routes){await q.goto(base+route);assert(await q.locator('h1').first().textContent(),route);assert(await q.locator('meta[name=description]').getAttribute('content'),route)}
  await nojs.close();console.log('No-JS headlines and descriptions',routes.length);
  console.log('RELEASE RESULT',checks.length,'route/viewport checks; failures',JSON.stringify(failures.slice(0,20)));fs.writeFileSync('release-qa-report.json',JSON.stringify({checks,failures},null,2));assert.equal(failures.length,0);
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
