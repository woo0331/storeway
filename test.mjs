// Browser smoke tests for the complete KokoWay preview.
// Usage: KOKOWAY_URL=https://preview.example node test.mjs
// Or run locally with Playwright + Chromium installed.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';const {chromium}=createRequire(import.meta.url)('playwright');
import {createServer} from 'node:http';import {readFile,stat} from 'node:fs/promises';import {resolve,extname} from 'node:path';
const MIME={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml'};
const root=resolve('public');let server,base=process.env.KOKOWAY_URL;
if(!base){server=createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost'),f=resolve(root,'.'+u.pathname);if(!f.startsWith(root+'/')&&f!==root)throw Error('outside root');if(u.pathname==='/')f=resolve(root,'index.html');else if(!extname(f))f+='.html';let v=await stat(f);if(!v.isFile())throw Error('not file');res.setHeader('Content-Type',MIME[extname(f)]||'application/octet-stream');res.end(await readFile(f))}catch{res.statusCode=404;res.end('Not found')}});await new Promise(r=>server.listen(0,'127.0.0.1',r));base='http://127.0.0.1:'+server.address().port}
let browser;
try{
browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox']});
const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto(base);assert.equal(await page.locator('.category').count(),12);
await page.locator('#search').fill('SIM card');await page.locator('#search-form button').click();assert.equal(await page.locator('.category').count(),1);
await page.locator('.category').click();await page.waitForURL('**/services/mobile');assert.equal(await page.locator('.category-option').count(),3);
const ids=['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits'];
for(const id of ids){
 await page.goto(base+'/services/'+id);await page.locator('#page-title').waitFor();
 const speed=id==='internet';
 if(speed){await page.locator('[data-usage="heavy"]').click();assert.match(await page.locator('.plan-card.recommended').innerText(),/1 Gbps|1\s+Gbps/);await page.locator('[data-compare="100"]').uncheck();await page.locator('[data-speed="500"]').click();await page.locator('#region').selectOption('gyeonggi')}
 else{assert.equal(await page.locator('.category-option').count(),3);await page.locator('[data-compare="0"]').uncheck();await page.locator('[data-choose="1"]').click();assert.equal(await page.locator('#type-select').inputValue(),'1');await page.locator('[data-pref="0"]').selectOption('0');const calc=page.locator('[data-calc]').first();await calc.fill((await calc.getAttribute('type'))==='date'?'2027-01-01':'2');assert.notEqual(await page.locator('#calc-value').innerText(),'—')}
 await page.locator('#request-form button[type=submit]').click();assert.equal(await page.locator('#draft-result').isVisible(),true);await page.locator('#check-items input').first().check();await page.locator('#save-service').click();assert.equal(await page.locator('#save-service').getAttribute('aria-pressed'),'true');
 const downloadPromise=page.waitForEvent('download');await page.locator('#download-draft').click();const dl=await downloadPromise;assert.match(dl.suggestedFilename(),/HANPORT/);
 await page.reload();assert(await page.locator('#draft-result').isVisible());assert(await page.locator('#check-items input').first().isChecked());assert.equal(await page.locator('#save-service').getAttribute('aria-pressed'),'true');
 for(const width of [390,768,1440]){await page.setViewportSize({width,height:844});for(const code of ['ko','vi','en']){await page.locator('.kw-language-trigger').click();await page.locator('input[name=kw-locale][value='+code+']').check();await page.locator('.kw-locale-apply').click();await page.waitForFunction(code=>document.documentElement.lang===code,code);assert.equal(await page.locator('html').getAttribute('lang'),code);assert.equal(await page.locator('html').evaluate(e=>e.scrollWidth),width)}}
 console.log('PASS',id);
}
await page.goto(base+'/my-plans');assert.equal(await page.locator('.workspace-item').count(),12);await page.locator('#filter').selectOption('plans');assert.equal(await page.locator('.workspace-item').count(),12);await page.locator('#search-plans').fill('Internet');assert.equal(await page.locator('.workspace-item').count(),1);await page.locator('#search-plans').fill('');
const combined=page.waitForEvent('download');await page.locator('#download-all').click();assert.match((await combined).suggestedFilename(),/combined-plans/);
await page.goto(base+'/partners');await page.locator('input[name=name]').fill('Test private draft');await page.locator('textarea[name=desc]').fill('Local test only');await page.locator('input[name=region]').fill('Test region');await page.locator('textarea[name=terms]').fill('Test terms');await page.locator('input[name=languages]').first().check();await page.locator('#partner-form button[type=submit]').click();assert.equal(await page.locator('.partner-cards .workspace-item').count(),1);await page.locator('[data-edit]').click();await page.locator('input[name=name]').fill('Edited private test');await page.locator('#partner-form button[type=submit]').click();assert.equal(await page.locator('.partner-cards h3').innerText(),'Edited private test');const exportPromise=page.waitForEvent('download');await page.locator('#export').click();assert.match((await exportPromise).suggestedFilename(),/partner-drafts/);await page.locator('[data-delete]').click();assert.equal(await page.locator('.partner-cards .workspace-item').count(),0);
assert.deepEqual(errors,[]);console.log('PASS home route/search, 12 pages, comparison, calculation, drafts, checklists, persistence, multilingual responsive layouts, combined plans, partner CRUD/export; no page errors.');
}finally{await browser?.close();server?.close()}
