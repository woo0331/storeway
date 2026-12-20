import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import {createServer} from 'node:http';import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
const policy=JSON.parse(await fs.readFile('vercel.json','utf8')).headers[0].headers;
const server=createServer(async(req,res)=>{let p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!path.extname(p))p+='.html';try{for(const h of policy)res.setHeader(h.key,h.value);res.setHeader('Content-Type',{'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml'}[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(path.join('public',p)))}catch{res.statusCode=404;res.end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:390,height:844}});await ctx.addInitScript(()=>localStorage.setItem('kokoway.lang.v1',JSON.stringify('ko')));
const page=await ctx.newPage(),errors=[],ops=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
const key='a'.repeat(64),slot='00000000-0000-4000-8000-000000000001',assignment='00000000-0000-4000-8000-000000000002',appointment='00000000-0000-4000-8000-000000000003',provider_id='00000000-0000-4000-8000-000000000004',now=new Date().toISOString(),future=new Date(Date.now()+86400000).toISOString();
let state=null,renewal=null,recovery=false,allowAdmin=false,refund=0,waived=0,collected=false,fail=false,slots=[{id:slot,starts_at:future,busy:false}];
const ap=()=>state?[{id:appointment,status:state,starts_at:future,deadline:future,category:'internet',lang:'vi'}]:[];
const customer=()=>({recovery_enabled:recovery,cases:[{id:provider_id,category:'internet',status:'reviewing',replies:2,updated_at:now,expires_at:future,assignments:[{id:assignment,status:'accepted',provider_name:'QA only',updated_at:now,partner_replies:1,appointments:ap(),slots:state==='requested'||state==='confirmed'?[]:slots}]}]});
const partner=()=>({provider:'QA only',ready:true,expires_at:future,renewal_status:renewal,slots:slots.map(s=>({...s,busy:s.id===slot&&(state==='requested'||state==='confirmed')})),appointments:ap(),waiting:1});
const admin=()=>({maintenance_last_run:now,verified_gross:200,collected_gross:collected?200-waived:0,refunds:refund,waivers:waived,pending:collected?0:200-waived,appointments:ap(),expiring_confirmed:1,ready_providers:1,published_offers:2,renewals:renewal==='pending'?[{provider_id,name:'QA only',category:'internet',expires_at:future}]:[],records:[{id:assignment,provider:'QA only',category:'internet',amount:1000,commission:200,waived,refunded:refund,verified_at:now,collected_at:collected?now:null,archived:true}]});
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();const {op,data}=r.request().postDataJSON();ops.push({op,data});let result;if(fail){fail=false;return r.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'})}
 if(op.startsWith('admin_')&&!allowAdmin)return r.fulfill({status:401,contentType:'application/json',body:'{"error":"auth_required"}'});
 switch(op){
 case'plus_customer_dashboard':result=customer();break;
 case'plus_customer_appointment':assert.equal(data.assignment_id,assignment);if(data.action==='request'){assert.equal(data.consent,'appointment-v1');state='requested'}else state='cancelled';result={ok:true};break;
 case'plus_recovery_setup':assert.equal(data.consent,'recovery-v1');assert.equal(data.recovery.length,64);recovery=true;result={ok:true};break;
 case'plus_recovery_rotate':assert.equal(data.consent,'recovery-v1');assert.equal(data.next.length,64);result={ok:true};break;
 case'plus_partner_dashboard':result=partner();break;
 case'plus_partner_slot':if(data.action==='add'){assert(data.starts_at.endsWith('+09:00'));slots.push({id:provider_id,starts_at:future,busy:false})}else slots=slots.filter(s=>s.id!==data.slot_id);result=partner();break;
 case'plus_partner_appointment':state=data.action==='confirm'?'confirmed':'cancelled';result=partner();break;
 case'plus_partner_renewal':assert.equal(data.consent,'renewal-v1');renewal='pending';result=partner();break;
 case'admin_plus_renewal':assert.equal(data.verified,true);renewal='approved';result={ok:true};break;
 case'admin_plus_dashboard':result=admin();break;
 case'admin_plus_collect':assert.equal(data.verified,true);collected=true;result={ok:true};break;
 case'admin_plus_adjust':assert.equal(data.verified,true);if(data.kind==='waiver')waived+=data.amount;else refund+=data.amount;result={ok:true};break;
 default:result={};
 }
 return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:result})})});
const widths=async(p=page)=>{for(const w of [360,390,1440]){await p.setViewportSize({width:w,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'overflow '+w+' '+p.url())}};
async function open(mode){await page.goto(base+'/service-desk?mode='+mode);if(mode==='customer')await page.locator('#sd-key-type').selectOption('vault');await page.locator('#sd-key').fill(key);await page.locator('#sd-open button').click();await page.locator('#sd-root .sd-grid').waitFor()}
try{
 await page.goto(base+'/service-desk');assert.equal(await page.locator('#sd-phrase-list p').count(),0);assert.equal(await page.getByRole('button',{name:'문구 복사',exact:true}).count(),5);
 await open('customer');assert(await page.locator('#sd-root').innerText().then(t=>t.includes('QA only')));await widths();
 await page.locator('.sd-slot-request input').check();await page.locator('.sd-slot-request button').click();await page.locator('[data-act=customer-cancel]').waitFor();assert.equal(state,'requested');
 assert.equal(await page.getByRole('button',{name:'복구키 발급'}).count(),0);await widths();
 await open('partner');await page.locator('[data-action=confirm]').click();await page.getByText('확정',{exact:true}).waitFor();assert.equal(state,'confirmed');await page.locator('#sd-renew input').check();await page.locator('#sd-renew button').click();await page.getByText('갱신 검수 대기',{exact:true}).waitFor();await widths();
 await page.locator('#sd-slot-add [name=date]').fill(new Date(Date.now()+3*86400000).toLocaleDateString('sv-SE',{timeZone:'Asia/Seoul'}));await page.locator('#sd-slot-add [name=time]').selectOption('10:00');await page.locator('#sd-slot-add button').click();await page.locator('[data-act=slot-remove]').waitFor();assert.equal(slots.length,2);
 await page.goto(base+'/service-desk?mode=admin');await page.getByText('관리자 인증 필요',{exact:true}).waitFor();allowAdmin=true;await page.locator('#sd-load').click();await page.getByText('월 검수 총 수수료').waitFor();await page.getByText('최근 성공:',{exact:false}).waitFor();await widths();
 await page.locator('[data-act=admin-renewal][data-action=approve]').click();await page.getByText('갱신 대기 업체가 없습니다.').waitFor();
 await page.locator('.sd-adjust [name=amount]').fill('20');await page.locator('.sd-adjust [name=verified]').check();await page.locator('.sd-adjust button').click();await page.waitForFunction(()=>document.querySelector('.sd-adjust input').max==='180');assert.equal(waived,20);
 await page.locator('[data-act=admin-collect]').click();await page.getByText('반환 기록',{exact:true}).waitFor();assert(collected);
 await page.locator('.sd-adjust [name=amount]').fill('30');await page.locator('.sd-adjust [name=verified]').check();await page.locator('.sd-adjust button').click();await page.waitForFunction(()=>document.querySelector('.sd-adjust input').max==='150');assert.equal(refund,30);await widths();
 fail=true;await page.locator('#sd-refresh').click();await page.locator('.sd-status.error').waitFor();await page.locator('#sd-refresh').click();await page.locator('.sd-status:not(.error)').waitFor();
 await page.goto(base+'/service-desk?mode=recovery');assert.equal(await page.locator('#sd-restore').count(),0);await widths();
 // Fresh independent contexts validate actual locale selection without changing storage during navigation.
 for(const l of ['en','vi']){const c=await browser.newContext({viewport:{width:390,height:844}});await c.addInitScript(l=>localStorage.setItem('kokoway.lang.v1',JSON.stringify(l)),l);const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base+'/service-desk');assert.equal(await p.locator('html').getAttribute('lang'),l);await widths(p);await c.close()}
 assert.deepEqual(errors,[]);assert(!ops.some(o=>['submit','match_accept','admin_auto_settlement'].includes(o.op)));console.log('PASS: customer appointments, recovery held, partner schedule/confirm/renewal, admin auth/renewal/adjustment/collection/refund, failure retry, three languages, 360/390/1440 and no actual outbound traffic.');
}finally{await browser.close();server.close()}
