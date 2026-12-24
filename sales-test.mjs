import {createRequire} from 'node:module';
import {createServer} from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright');
const server=createServer(async(req,res)=>{const u=new URL(req.url,'http://localhost');let p=u.pathname==='/'?'index.html':u.pathname.slice(1);if(!path.extname(p))p+='.html';try{const f=await fs.readFile(path.join('dist',p));res.setHeader('Content-Type',({'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'})[path.extname(p)]||'application/octet-stream');res.end(f)}catch{res.statusCode=404;res.end('Not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{}),headless:true,args:['--no-sandbox']});
const cid='1a111111-1111-4111-8111-111111111111';
const demo={today:'2026-12-19',prospects:[{id:'test1',name:'테스트 후보 A',category:'mobile',url:'https://example.com/',status:'research',next_date:'2026-12-18'},{id:'test2',name:'테스트 후보 B',category:'moving',url:'https://example.org/',status:'contacted'}],business:[{id:cid,company:'테스트 기업',region:'metro',subject:'KokoWay Business:onboarding',stage:'new'}],campaigns:[]};
const errors=[],calls=[];let authorized=false;
async function page(width=390){const p=await browser.newPage({viewport:{width,height:844}});p.on('pageerror',e=>errors.push(e.message));await p.route('**/api/kokoway',async route=>{const {op,data}=route.request().postDataJSON();calls.push({op,data});let out,status=200;
 if(op.startsWith('admin_')&&!authorized){status=401;out={error:'auth_required'}}
 else if(op==='admin_sales_dashboard')out={data:demo};
 else if(op==='admin_sales_prospect_update'){const p=demo.prospects.find(p=>p.id===data.id);Object.assign(p,{status:data.stage,next_date:data.next_date});out={data:{ok:true}}}
 else if(op==='admin_sales_business_update'){Object.assign(demo.business[0],{stage:data.stage,next_date:data.next_date});out={data:{ok:true}}}
 else if(op==='admin_sales_prospect_add'){demo.prospects.push({id:'test3',name:data.name,category:data.category,url:data.url,status:'research'});out={data:{ok:true}}}
 else if(op==='admin_sales_campaign_create'){demo.campaigns.push({id:cid,...data,active:true,retained_cases:2,paid_cases:0,collected_krw:0});out={data:{ok:true}}}
 else if(op==='admin_sales_campaign_toggle'){demo.campaigns[0].active=data.active;out={data:{ok:true}}}
 else if(op==='catalog_compare')out={data:[]};
 else if(['bundle','campaign_bundle'].includes(op)){out={data:{cases:data.items.map(x=>({id:cid,category:x.category})),vault_expires_at:'2027-05-01'}}}
 else if(op==='invite_get')out={data:{code:'a'.repeat(32),pending:0,approved:0,points:0}};
 else {status=400;out={error:'invalid_input'}}
 await route.fulfill({status,contentType:'application/json',body:JSON.stringify(out)})});return p;}
try{
 const p=await page();await p.goto(base+'/sales');await p.getByText('관리자 인증 필요',{exact:true}).waitFor();authorized=true;await p.reload();await p.locator('[data-prospect]').first().waitFor();
 await p.locator('[name=filter]').selectOption('due');assert.equal(await p.locator('[data-prospect]:visible').count(),1);await p.locator('[name=filter]').selectOption('all');
 const update=p.locator('form[data-op=admin_sales_prospect_update]').first();await update.locator('[name=stage]').selectOption('agreement');const before=calls.length;await update.getByRole('button',{name:'저장'}).click();assert.equal(calls.length,before);await update.locator('[name=verified]').check();await update.getByRole('button',{name:'저장'}).click();await p.getByText('저장했습니다.',{exact:true}).waitFor();assert.equal(demo.prospects[0].status,'agreement');
 const add=p.locator('[data-op=admin_sales_prospect_add]');await add.locator('[name=name]').fill('테스트 신규 후보');await add.locator('[name=url]').fill('https://example.net/');await add.locator('[name=verified]').check();await add.getByRole('button').click();await p.getByRole('heading',{name:'테스트 신규 후보'}).waitFor();
 const bf=p.locator('[data-op=admin_sales_business_update]');await bf.locator('[name=stage]').selectOption('proposal');await bf.locator('[name=next_date]').fill('2026-12-21');await bf.getByRole('button').click();await p.getByText('저장했습니다.',{exact:true}).waitFor();assert.equal(demo.business[0].stage,'proposal');
 const cf=p.locator('[data-op=admin_sales_campaign_create]');await cf.locator('[name=name]').fill('테스트 캠페인');await cf.locator('[name=region]').selectOption('metro');await cf.locator('[name=lang]').selectOption('vi');await cf.getByRole('button').click();await p.locator('.sales-share').waitFor();const share=await p.locator('.sales-share').textContent();assert(share.includes('campaign='+cid)&&share.includes('region=metro')&&share.includes('lang_hint=vi'));assert.equal(new URL(share).pathname,'/vi/welcome');
 await p.locator('.sales-est summary').click()
 const inputs=p.locator('.sales-est input')
 await inputs.first().fill('40');await inputs.last().fill('8000')
 assert.match(await p.locator('.sales-est output').innerText(),/5.00%.*4,000/)
 await p.locator('[data-toggle]').click();await p.getByText('캠페인 상태를 변경했습니다.',{exact:true}).waitFor();assert.equal(demo.campaigns[0].active,false);
 for(const w of [360,390,1440]){await p.setViewportSize({width:w,height:844});assert.equal(await p.locator('html').evaluate(e=>e.scrollWidth),w,'sales '+w)}
 await p.screenshot({path:'/tmp/kokoway-sales-test.png'});
 // Scope of consent and actual request route, tested only against synthetic server responses.
 for(const consent of [false,true]){const a=await page();await a.goto(share);await a.locator('#welcome-form').waitFor();assert.equal(await a.locator('[name=region]').inputValue(),'metro');assert(await a.locator('[name=service][value=mobile]').isChecked());assert.equal(await a.locator('[name=campaign_consent]').isChecked(),false);if(consent)await a.locator('[name=campaign_consent]').check();await a.locator('[name=consent]').check();await a.locator('#welcome-form button[type=submit]').click();await a.locator('#pack-receipt').waitFor();const last=calls.filter(x=>['bundle','campaign_bundle'].includes(x.op)).at(-1);assert.equal(last.op,consent?'campaign_bundle':'bundle');assert.equal(!!last.data.campaign,consent);await a.close()}
 const c=await page();await c.goto(base+'/community');await c.locator('#community-sources article').first().waitFor();await c.locator('#community-region').selectOption('metro');assert.equal(await c.locator('#community-sources article').count(),3);await c.locator('.kw-language-trigger').click();await c.locator('input[name=kw-locale][value=vi]').check();await c.locator('.kw-locale-apply').click();await c.waitForFunction(()=>document.documentElement.lang==='vi');assert.equal(await c.locator('#community-region').inputValue(),'metro');assert.equal(await c.locator('#community-sources article').count(),3);await c.getByText('Chưa có sự kiện', {exact:false}).waitFor();
 for(const w of [360,390,1440]){await c.setViewportSize({width:w,height:844});assert.equal(await c.locator('html').evaluate(e=>e.scrollWidth),w,'community '+w)}
 await c.screenshot({path:'/tmp/kokoway-community-test.png'});
 // Invite copy control present with active code; only mocked API.
 const inv=await page();await inv.goto(base+'/invites');await inv.evaluate(()=>sessionStorage.setItem('kokoway.vault','a'.repeat(64)));await inv.reload();await inv.locator('#copy-invite-message').waitFor();
 assert.deepEqual(errors,[]);console.log('PASS admin denial, prospect search/due, agreement consent, creation, corporate pipeline, campaign link and pause, opt-in and decline submission, community region/language persistence, 360/390/1440 layouts and invitation sharing; no real requests and no JS errors.');
}finally{await browser.close();server.close()}
