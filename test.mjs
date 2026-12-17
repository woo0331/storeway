import assert from 'node:assert/strict';
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import { once } from 'node:events';
const server=spawn('python',['-m','http.server','8787','--bind','127.0.0.1','--directory','public'],{stdio:'ignore'});
let browser;
try {
 await new Promise(r=>setTimeout(r,400));
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,headless:true,args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});let errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 await page.goto('http://127.0.0.1:8787/');await page.locator('.category').last().waitFor();
 assert.equal(await page.locator('.category').count(),12);
 assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth),1440);
 await page.screenshot({path:'desktop.png',fullPage:true});
 await page.locator('#search').fill('SIM card');await page.locator('#search-form button').click();assert.equal(await page.locator('.category').count(),1);
 await page.locator('.category').first().click();assert.equal(await page.locator('#modal-title').innerText(),'Mobile · SIM');await page.locator('[data-check]').first().check();await page.locator('[data-save]').click();
 await page.locator('.close').click();await page.reload();await page.locator('.account').click();assert.equal(await page.locator('#modal-title').innerText(),'Your saved services');await page.locator('#modal-content [data-category="mobile"]').click();assert(await page.locator('[data-check]').first().isChecked());await page.locator('.dialog-back').click();assert.equal(await page.locator('#modal-title').innerText(),'Your saved services');await page.locator('.close').click();
 await page.locator('.assistant-cta').click();await page.locator('#assistant-query').fill('I need a SIM card');await page.locator('#assistant-form button').click();assert.equal(await page.locator('#assistant-results [data-category]').count(),1);assert.equal(await page.locator('#assistant-results [data-category]').getAttribute('data-category'),'mobile');await page.locator('.close').click();
 await page.locator('#language').selectOption('ko');assert.equal(await page.locator('.category').first().locator('strong').innerText(),'인터넷·TV');await page.locator('#search').fill('인터넷을 가입하고 싶어요');await page.locator('#search-form button').click();assert.equal(await page.locator('.category').count(),1);await page.locator('#reset-search').click();assert.equal(await page.locator('.category').count(),12);
 await page.locator('#language').selectOption('vi');assert.equal(await page.locator('.category').first().locator('strong').innerText(),'Internet · TV');
 await page.locator('#language').selectOption('en');await page.locator('.journey').first().click();assert.equal(await page.locator('#modal-content [data-category]').count(),3);await page.locator('.close').click();
 await page.locator('[data-action="partner"]').first().click();assert.equal(await page.locator('#modal-title').innerText(),'Connect with new customers in Korea.');await page.keyboard.press('Escape');
 await page.locator('#search').fill('xyzzy');await page.locator('#search-form button').click();assert.equal(await page.locator('.category').count(),0);assert(await page.locator('#search-status').isVisible());await page.locator('#reset-search').click();
 for(const width of [360,390,768]){await page.setViewportSize({width,height:844});await page.goto('http://127.0.0.1:8787/');assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth),width);if(width===390){await page.screenshot({path:'mobile.png',fullPage:true});await page.locator('.bottom-nav .floating-ai').click();assert(await page.locator('#modal').isVisible());await page.screenshot({path:'mobile-dialog.png'});await page.locator('.close').click();}await page.locator('#language').selectOption('vi');assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth),width);await page.locator('#language').selectOption('ko');assert.equal(await page.locator('body').evaluate(e=>e.scrollWidth),width);await page.locator('#language').selectOption('en');}
 assert.deepEqual(errors,[]);
 console.log('PASS: 12 categories; search and empty search; Korean, English, Vietnamese; checklist persistence; save; assistant routing; back navigation; partner info; 360/390/768/1440 layout; no JS/HTTP errors.');
}finally{await browser?.close();server.kill()}
