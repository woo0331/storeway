import {createRequire} from "node:module"; const {chromium}=createRequire(import.meta.url)("playwright");
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const server=createServer(async(req,res)=>{let u=new URL(req.url,'http://localhost'),p=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!path.extname(p))p+='.html';try{const f=await fs.readFile(path.join('public',p));const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'};res.setHeader('Content-Type',types[path.extname(p)]||'application/octet-stream');res.end(f)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(8799,'127.0.0.1',r));const base='http://127.0.0.1:8799', browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1280,height:900}});let errors=[];page.on('pageerror',e=>errors.push(e.message));let calls=[], cases={}, logged=false;
await page.route('**/api/kokoway',async route=>{let {op,data}=route.request().postDataJSON();calls.push(op);let d;let code=200;const now=new Date().toISOString();
 if(op==='submit'){d={id:'fake-id',status:'received',created_at:now,expires_at:new Date(Date.now()+86400000).toISOString(),...data,messages:[]};cases[data.token]=d}
 else if(op==='track'){d=cases[data.token];if(!d)code=404}
 else if(op==='reply'){d=cases[data.token];d.messages.push({author:'customer',body:data.text,created_at:now});d.status='reviewing'}
 else if(op==='cancel'){d=cases[data.token];d.status='cancelled'}
 else if(op==='erase'){delete cases[data.token];d={erased:true}}
 else if(op==='catalog')d=[]
 else if(op==='login'){logged=true;d={ok:true}}
 else if(op==='logout'){logged=false;d={ok:true}}
 else if(op==='admin_me'){if(!logged)code=401;else d={admin:true}}
 else if(op==='admin_list')d={cases:[],counts:{},offers:[],revenue:[]}
 else code=400;
 await route.fulfill({status:code,contentType:'application/json',body:JSON.stringify(code===200?{data:d}:{error:code===404?'not_found':'auth_required'})})});
try{
 await page.goto(base+'/');await page.locator('#live-intake-banner').waitFor();assert(await page.locator('#live-intake-banner a').count()===4);
 assert.equal(await page.locator('#live-intake-banner a').last().getAttribute('href'),'/service-desk');
 for(const c of ['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits']){
  await page.goto(base+'/services/'+c);await page.locator('#live-intake-banner').waitFor();assert((await page.locator('#live-intake-banner a').first().getAttribute('href')).includes(c),c);
 }
 await page.goto(base+'/services/mobile');await page.locator('#live-intake-banner a').first().click();await page.locator('#intake-form').waitFor();assert.equal(await page.locator('[name=category]').inputValue(),'mobile');await page.locator('[name=subject]').fill('QA sample');await page.locator('[name=detail]').fill('QA details');await page.locator('[name=consent]').check();await page.locator('#send').click();await page.locator('#receipt').waitFor();const key=await page.locator('#key').textContent();assert.equal(key.length,64);await page.locator('#receipt a[href="/inbox"]').click();await page.locator('#lookup button').click();await page.locator('#thread').waitFor();assert((await page.locator('#thread').textContent()).includes('QA sample'));await page.locator('[name=text]').fill('QA follow-up');await page.locator('#reply button').click();await page.getByText('QA follow-up',{exact:false}).waitFor();page.once('dialog',d=>d.accept());await page.locator('#cancel').click();await page.getByText('Cancelled',{exact:true}).waitFor();page.once('dialog',d=>d.accept());await page.locator('#erase').click();await page.getByText('Deleted.',{exact:true}).waitFor();
 await page.goto(base+'/request?kind=partner');await page.locator('[name=company]').waitFor();
 for(const l of ['ko','vi','en']){await page.locator('.kw-language-trigger').click();await page.locator('input[name=kw-locale][value='+l+']').check();await page.locator('.kw-locale-apply').click();await page.waitForFunction(code=>document.documentElement.lang===code,l);await page.locator('#intake-form').waitFor();assert.equal(await page.locator('html').getAttribute('lang'),l)}
 await page.goto(base+'/admin');await page.locator('#admin-login').waitFor();await page.locator('[name=email]').fill('qa@example.invalid');await page.locator('[name=password]').fill('synthetic-password');await page.locator('#admin-login button').click();await page.locator('#admin-list').waitFor();for(const width of [360,390,1440]){await page.setViewportSize({width,height:844});assert.equal(await page.locator('html').evaluate(e=>e.scrollWidth),width,'authenticated admin '+width)}await page.locator('#admin-logout').click();await page.locator('#admin-login').waitFor();
 await page.setViewportSize({width:390,height:844});for(const p of ['request','inbox','privacy','catalog','admin','partners','my-plans','services/internet','services/mobile']){await page.goto(base+'/'+p);await page.locator('main').waitFor();let w=await page.evaluate(()=>({vw:innerWidth,sw:document.documentElement.scrollWidth}));assert(w.sw<=w.vw,p+' horizontal overflow '+JSON.stringify(w))}
 assert.deepEqual(errors,[]);console.log('PASS: 12 real intake links, mobile layout, three locales, receipt/reply/cancel/erase, partner form, admin UI login/logout, mock API UI flow.');
}finally{await browser.close();server.close()}
