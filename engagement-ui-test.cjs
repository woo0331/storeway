'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium,webkit,devices}=require('playwright');
const root=path.resolve('dist'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2'};
let events=[],admin=false,failRevoke=false,saved=[],partners=[],channels=[];
const fixture=id=>({id,title:'QA '+id,description:'QA original',category:'furniture',region:'seoul',lang:'en',price:id.endsWith('1')?0:1000,mine:false,phone_verified:false,detail:{condition:'QA'},joined:0,waiting:0});
const fixtures=[fixture('00000000-0000-4000-8000-000000000001'),fixture('00000000-0000-4000-8000-000000000002')];
const json=(res,status,v)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(v))};
const campaign={id:'00000000-0000-4000-8000-000000000003',name:'QA campaign',active:true,region:'metro',category:'mobile',lang:'vi'};
const summary=()=>({channels:channels.filter(x=>x.status==='verified').length,promoters:partners.filter(x=>x.status==='verified').length});
const server=http.createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){
 let body='';for await(const c of req)body+=c;let p;try{p=JSON.parse(body)}catch{return json(res,400,{error:'invalid'})};
 if(u.pathname==='/api/life'){if(p.op==='me')return json(res,401,{error:'auth_required'});if(p.op==='browse')return json(res,200,{data:{items:fixtures}});return json(res,200,{data:{items:[],docs:{}}})}
 if(p.op==='engagement_record'||p.op==='engagement_revoke'){events.push(p);if(p.op==='engagement_revoke'&&failRevoke)return json(res,503,{error:'unavailable'});return json(res,200,{data:{ok:true}})}
 if(p.op?.startsWith('admin_')){
  if(!admin)return json(res,401,{error:'auth_required'});
  if(p.op==='admin_business_overview')return json(res,200,{data:{as_of:'2026-12-24',month:'2026-12',goals:Object.entries({partners:100,channels:300,promoters:20,members:3000,mau:1000,consultations:100}).map(([key,target])=>({key,target,revision:1})),metrics:{},categories:[],languages:[],campaigns:[]}});
  if(p.op==='admin_engagement_summary')return json(res,200,{data:{device1:1,device7:2,device30:3,repeat7:1,repeat30:1,views30:4,seconds_per_device30:60,quest_started30:2,quest_done30:1,routes:[{route:'home',devices:3,views:4}],languages:[{lang:'vi',devices:3,views:4}]}});
  if(p.op==='admin_outreach_summary')return json(res,200,{data:summary()});
  if(p.op==='admin_outreach_list')return json(res,200,{data:{...summary(),partners,channel_rows:channels,campaigns:[campaign]}});
  if(p.op.startsWith('admin_outreach_save_')){const row={...p.data,id:p.data.id||'00000000-0000-4000-8000-000000000009',revision:p.data.revision+1,consultations:0,valid:0};const rows=p.op.endsWith('partner')?partners:channels;const idx=rows.findIndex(x=>x.id===row.id);if(idx>=0)rows[idx]=row;else rows.push(row);saved.push(p);return json(res,200,{data:row})}
 }
 return json(res,200,{data:[]})}
 let f=path.resolve(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname).slice(1));if(!path.extname(f))f+='.html';if(!f.startsWith(root+path.sep)){res.writeHead(403);return res.end()}fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream'});res.end(e?'Not found':b)});
});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;let checks=0;
 for(const [engine,profile] of [[chromium,devices['Pixel 7']],[webkit,devices['iPhone 13']]]){
  events=[];saved=[];partners=[];channels=[];admin=false;const browser=await engine.launch({headless:true});const ctx=await browser.newContext({...profile,locale:'ko-KR'});await ctx.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
  await ctx.addInitScript(()=>{Object.defineProperty(window,'Translator',{configurable:true,value:{availability:async()=> 'available',create:async()=>({translate:async s=>'QA TRANSLATION: '+s,destroy(){}})}})});
  const p=await ctx.newPage(),errors=[],bad=[];p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('/api/'))bad.push(r.url())});
  try{
   await p.goto(base+'/ko');await p.waitForSelector('#hp-engagement-toggle');await p.waitForTimeout(350);assert.equal(events.length,0,'no consent = no records');
   await p.locator('#hp-engagement-toggle').click();await p.waitForFunction(()=>localStorage.getItem('hanport.engagement.v1')?.includes('enabled'));await p.waitForTimeout(400);assert.equal(events.filter(x=>x.op==='engagement_record').length,1);assert.equal(events[0].data.route,'home');assert.equal(events[0].data.lang,'ko');assert.deepEqual(Object.keys(events[0].data).sort(),['consent','device','event','lang','route','seconds']);const key=events[0].data.device;
   await p.goto(base+'/ko/quest');await p.waitForSelector('[data-stage]');await p.locator('[data-stage]').first().click();await p.waitForTimeout(400);assert(events.some(x=>x.data?.event==='quest_start'));checks+=6;
   // Revoke from privacy page, including failed request and a server-confirmed retry.
   failRevoke=true;await p.goto(base+'/privacy');await p.locator('#hp-engagement-toggle').click();await p.waitForFunction(()=>JSON.parse(localStorage.getItem('hanport.engagement.v1')).pending);await p.waitForTimeout(300);assert(events.some(x=>x.op==='engagement_revoke'&&x.data.device===key));const before=events.filter(x=>x.op==='engagement_record').length;
   failRevoke=false;await p.goto(base+'/market');await p.waitForFunction(()=>JSON.stringify(JSON.parse(localStorage.getItem('hanport.engagement.v1')))==='{}');assert.equal(events.filter(x=>x.op==='engagement_record').length,before);checks+=3;
   await p.waitForSelector('.hp-card[id^=hp-post]');assert.equal(await p.locator('.hp-card[id^=hp-post]').count(),2);await p.locator('[name=freeOnly]').check();assert.equal(await p.locator('.hp-card[id^=hp-post]').count(),1);assert((await p.locator('.hp-card[id^=hp-post]').first().innerText()).includes('무료 나눔'));await p.locator('#hp-condition-save').click();await p.reload();await p.waitForSelector('[name=freeOnly]');assert(await p.locator('[name=freeOnly]').isChecked());assert.equal(await p.locator('.hp-card[id^=hp-post]').count(),1);
   await p.locator('[data-device-translate]').first().click();await p.waitForFunction(()=>document.querySelector('[data-device-result]')?.textContent.includes('QA TRANSLATION'));assert((await p.locator('.hp-original-copy').first().textContent()).includes('QA original'));checks+=5;
   await p.goto(base+'/business-dashboard');await p.waitForSelector('.bd-locked');assert.equal(await p.locator('.bd-card').count(),0);admin=true;await p.reload();await p.waitForSelector('#bd-outreach-load');assert((await p.locator('.bd-metrics').last().textContent()).includes('50%'));await p.locator('#bd-outreach-load').click();await p.waitForSelector('[data-out-form=partner]');const partner=p.locator('[data-out-form=partner]');await partner.locator('[name=label]').fill('QA alias');await partner.locator('[name=status]').selectOption('verified');await partner.locator('[name=verified_on]').fill('2026-12-24');await partner.locator('[name=last_activity]').fill('2026-12-24');await partner.locator('button[type=submit]').click();await p.waitForFunction(()=>document.querySelector('.bd-out-row')?.textContent.includes('QA alias'));
   const channel=p.locator('[data-out-form=channel]');await channel.locator('[name=label]').fill('QA channel');await channel.locator('[name=status]').selectOption('verified');await channel.locator('[name=verified_on]').fill('2026-12-24');await channel.locator('[name=partner_id]').selectOption(partners[0].id);await channel.locator('[name=campaign_id]').selectOption(campaign.id);await channel.locator('button[type=submit]').click();await p.waitForSelector('[data-out-copy]');assert((await p.locator('[data-out-copy]').getAttribute('data-out-copy')).includes('campaign='+campaign.id));assert.equal(saved.length,2);
   await p.locator('[data-out-qr]').click();await p.waitForSelector('.bd-qr-panel canvas');const qr=await p.locator('.bd-qr-panel canvas').evaluate(c=>({pixels:Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data),width:c.width,height:c.height}));const decoded=require('jsqr')(Uint8ClampedArray.from(qr.pixels),qr.width,qr.height);assert.equal(decoded?.data,'https://storeway.co.kr'+(await p.locator('[data-out-copy]').getAttribute('data-out-copy')));checks++;

   await p.locator('[data-out-edit=channel]').click();await p.locator('[data-out-form=channel] [name=status]').selectOption('paused');await p.locator('[data-out-form=channel] button[type=submit]').click();await p.waitForFunction(()=>[...document.querySelectorAll('.bd-out-row')].some(x=>x.textContent.includes('중지')));assert.equal(saved[2].data.revision,1);checks+=6;
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'dashboard no horizontal overflow');assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);console.log(engine.name(),'PASS',checks,'cumulative consent, free filter, mock device translation, admin registry, overflow and assets');
  }finally{await browser.close()}
 }
 console.log('PASS TOTAL',checks);server.close();
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
