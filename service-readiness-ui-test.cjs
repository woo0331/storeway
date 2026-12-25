const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),vm=require('node:vm');
const {chromium,webkit}=require('playwright');
const root=path.resolve('dist'),window={};vm.runInNewContext(fs.readFileSync('public/assets/hp-directory-data.js','utf8'),{window});const D=window.HPDirectory;
const s=JSON.parse(fs.readFileSync('public/assets/market-schema-v1.js','utf8').replace(/^window.KWMarketSchema=/,'').replace(/;\s*$/,''));
const old=JSON.parse(fs.readFileSync('db/hanport_directory_carriers.sql','utf8').split('$schema$')[1]);
const ts=new Date().toISOString(),future=new Date(Date.now()+86400000).toISOString();
let mode='valid',reads=0,checks=0,errors=[];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg'};
const finish=(res,code,data)=>{res.writeHead(code,{'Content-Type':'application/json'});res.end(JSON.stringify(data))};
const fixture=c=>[0,1].map(i=>({id:'12345678-0000-4000-8000-00000000000'+(i+1),category:c,title:'ISOLATED QA '+i,provider:'QA ONLY',description:'Not a real listing',copy_lang:'en',region:'seoul',verified_at:ts,terms_verified_at:ts,public_until:future,languages:['en','ko','vi'],monthly_krw:30000,setup_krw:0,specs:Object.fromEntries(s[c].map(f=>[f.id,f.id==='province'?'seoul':f.id==='map_lat_100'?3750:f.id==='map_lng_100'?12700:f.kind==='enum'?Object.keys(f.options)[i%Object.keys(f.options).length]:Math.min(1000+i,f.max)]))}));
const server=http.createServer(async(req,res)=>{
 const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){let b='';for await(const k of req)b+=k;let q={};try{q=JSON.parse(b)}catch{}
 if(q.op==='catalog_compare'){reads++;if(mode==='fail'||(mode==='transient'&&reads===1))return finish(res,503,{error:'unavailable'});if(mode==='bad')return finish(res,200,{data:{}});return finish(res,200,{data:mode==='empty'?[]:fixture(q.data.category)});}
 if(q.op==='me')return finish(res,401,{error:'auth_required'});return finish(res,200,{data:[]});}
 let f=path.resolve(root,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!path.extname(f))f+='.html';if(!f.startsWith(root+path.sep))return res.writeHead(403).end();
 try{res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(fs.readFileSync(f))}catch{return res.writeHead(404).end('Not found')}
});
const assertOne=(x,msg)=>{assert(x,msg);checks++};
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 for(const engine of [chromium,webkit]){const b=await engine.launch({headless:true});try{
  for(const l of ['ko','en','vi']){const ctx=await b.newContext({viewport:{width:360,height:800},locale:l});await ctx.addInitScript(l=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(l))},l);
  const p=await ctx.newPage();p.on('pageerror',e=>errors.push(e.message));
  for(const cat of Object.keys(s)){mode='valid';await p.goto(base+D.path(cat));const fit=p.locator('#kw-fit');await fit.waitFor();await fit.locator('.fit-offer').first().waitFor();const fields=s[cat].filter(f=>!Object.hasOwn(old[cat],f.id));
   for(const f of fields)assertOne(await fit.locator('[data-market-filter="'+f.id+'"]').count()===1,cat+' '+f.id);
   const more=fit.locator('details.fit-market-more');await more.evaluate(e=>e.open=true);assertOne(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),cat+' '+l+' overflow');
   assertOne((await fit.locator('.fit-result-heading h3').textContent()).trim().length>2,cat+' heading');
   const first=fields.find(f=>f.kind==='enum'&&!['province'].includes(f.id));if(first){const picked=Object.keys(first.options)[0];await fit.locator('[data-market-filter="'+first.id+'"]').evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))},picked);assertOne(await fit.locator('.fit-offer').count()===1,cat+' verified field filter');}
  }
  await ctx.close();
  }
 }finally{await b.close()}}
 const b=await chromium.launch({headless:true});try{const p=await b.newPage({viewport:{width:390,height:844},locale:'ko'});p.on('pageerror',e=>errors.push(e.message));
  for(const l of ['ko','vi'])for(const hub of ['jobs','market','club']){const r=await p.goto(base+'/'+l+'/'+hub);assertOne(r.status()===200,l+hub);assertOne(await p.evaluate(()=>document.documentElement.dataset.hpLocale)===l,l+hub+' explicit locale')}
  mode='empty';reads=0;await p.goto(base+'/services/mobile');await p.locator('#kw-fit .fit-empty strong').waitFor();assertOne((await p.locator('.fit-result-count').textContent()).includes('0'),'empty count');assertOne(await p.locator('.fit-list-tools').isHidden(),'empty redundant controls hidden');assertOne(await p.locator('[data-fit-action=consult]').isVisible(),'consult available');
  mode='transient';reads=0;await p.reload();await p.locator('.fit-offer').first().waitFor();assertOne(reads===2,'retry exactly once');
  mode='fail';reads=0;await p.reload();await p.locator('[data-fit-action=retry]').waitFor();assertOne(reads===2,'503 retries bounded');mode='valid';await p.locator('[data-fit-action=retry]').click();await p.locator('.fit-offer').first().waitFor();
  mode='bad';await p.reload();await p.locator('[data-fit-action=retry]').waitFor();assertOne((await p.locator('.fit-result-count').textContent()).length>0,'malformed payload failure state');
  mode='valid';await p.goto(base+'/services/car');await p.locator('.fit-offer').first().waitFor();assertOne(await p.locator('[data-market-filter=price_krw]').isDisabled(),'price disabled until explicit unit');
  await p.locator('[data-market-filter=price_unit]').evaluate(e=>{e.value='day';e.dispatchEvent(new Event('change',{bubbles:true}))});assertOne(!(await p.locator('[data-market-filter=price_krw]').isDisabled()),'price enabled by same unit');
  await p.goto(base+'/explore?tab=plan');await p.locator('.hp-guide-listings').waitFor();assertOne((await p.locator('.hp-guide-listings').getAttribute('href')).includes('tab=sights#kw-fit'),'plan comparison reachable');
 }finally{await b.close()}
 assert.deepEqual(errors,[]);console.log('PASS: service readiness UI '+checks+' checks; 19 categories × 3 languages × 2 engines, aliases, transient/empty/failure states, explicit unit and travel jump.');
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
