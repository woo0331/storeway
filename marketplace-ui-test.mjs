import {createRequire} from 'node:module';const require=createRequire(import.meta.url),{chromium}=require('playwright'),sharp=require('sharp');
import {createServer} from 'node:http';import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';
const policy=JSON.parse(await fs.readFile('vercel.json','utf8')).headers[0].headers;
const server=createServer(async(req,res)=>{let p=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';if(!path.extname(p))p+='.html';try{for(const h of policy)res.setHeader(h.key,h.value);res.setHeader('Content-Type',{'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'}[path.extname(p)]||'application/octet-stream');res.end(await fs.readFile(path.join('public',p)))}catch{res.statusCode=404;res.end('not found')}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true,args:['--no-sandbox']});
const ctx=await browser.newContext({viewport:{width:1440,height:1000}}),page=await ctx.newPage(),errors=[],ops=[];
page.on('pageerror',e=>errors.push(e.message));
const stamp=new Date().toISOString(),titles={
home:['원룸 임대 안내','오피스텔 매물 안내','투룸 주거 상담'],
jobs:['전자부품 생산직 채용','물류센터 근무 안내','다국어 고객지원 채용'],
mobile:['단기 체류 유심 요금제','eSIM 데이터 안내','휴대폰 개통 상담'],
education:['초급 한국어 주말반','직장인 회화 수업','한국어 집중 과정'],
health:['의료기관 운영정보 안내','약국 이용 안내','다국어 응대 안내'],
travel:['한옥 숙박 안내','문화 체험 일정','지역 관광 서비스']};
const paths=[...['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits'].map(c=>[c,'/services/'+c]),...['health','transit','education','banking','food','neighborhood'].map(c=>[c,'/daily?tab=life&topic='+c]),['travel','/explore'],['jobs','/jobs'],['used','/market'],['community','/community']];
const ids=[1,2,3].map(n=>'12345678-0000-4000-8000-00000000000'+n);
const photos={};for(const c of ['home','jobs','mobile','education']){photos[c]=[];for(const key of (c==='home'?['studio','apartment','shortstay']:[c,c,c])){const j=await sharp('public/assets/editorial-'+key+'.webp').resize(430,270,{fit:'cover'}).jpeg({quality:76}).toBuffer();photos[c].push(j.toString('base64'));assert(photos[c].at(-1).length<80000)}}
let active='home',empty=false,fail=false;
const results=c=>ids.map((id,i)=>({id,category:c,title:'[검수용 예시] '+(titles[c]||['서비스 상품 A','서비스 상품 B','서비스 상품 C'])[i],provider:'테스트 업체 '+['가','나','다'][i],description:c==='home'?['수원 지역의 주거 매물 예시입니다. 보증금·관리비·입주 일정은 실제 업체 확인 필요.','경기 지역 오피스텔 안내 예시입니다.','주거 조건을 비교하기 위한 테스트 정보입니다.'][i]:c==='jobs'?'실제 채용공고가 아닌 기능 검수용 예시입니다. 근무조건과 체류 자격은 별도 확인이 필요합니다.':'실제 판매·거래와 무관한 기능 검수용 예시입니다. 이용 조건은 별도 확인 필요.',region:i===1?'seoul':'metro',verified_at:stamp,terms_verified_at:stamp,languages:i===1?['en']:['ko','vi'],monthly_krw:['home','mobile','education','internet'].includes(c)?[450000,340000,510000][i]:null,setup_krw:null,contract_months:null,conditions:'검수용 조건 예시 · 실제 계약 및 비용을 의미하지 않습니다.'}));
await ctx.route('**/*',async r=>{const u=new URL(r.request().url());if(u.origin!==base)return r.abort();if(u.pathname!=='/api/kokoway')return r.continue();const {op,data}=r.request().postDataJSON();ops.push(op);let result;if(op==='catalog_compare'){if(fail)return r.fulfill({status:503,contentType:'application/json',body:'{"error":"unavailable"}'});active=data.category;result=empty?[]:results(data.category)}
 else if(op==='offer_cards'){result=data.ids.map(id=>({id,partner_ready:false,jpeg:photos[active]?.[ids.indexOf(id)]||null,photo_checked_at:stamp,review_count:null,review_score:null}));}
 else result={};
 return r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({data:result})})});
const box=page.locator('#kw-fit'),cards=box.locator('.fit-offer');let checks=0;
async function goto(c,url){await page.goto(base+url);await box.waitFor();await cards.first().waitFor();assert.equal(await cards.count(),3);assert.match(await box.locator('h2').first().textContent(),/\S/);assert.equal(active,c)}
async function width(w){await page.setViewportSize({width:w,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),page.url()+' overflow '+w);checks++}
try{
 await page.goto(base);await page.evaluate(()=>localStorage.setItem('kokoway.lang.v1',JSON.stringify('ko')));
 for(const [c,u] of paths){await goto(c,u);for(const w of [360,390,1440])await width(w);assert.equal(await cards.first().locator('[data-fit-action=detail]').count(),1);assert(await box.locator('.fit-results').evaluate(n=>n.getBoundingClientRect().top<document.querySelector('.fit-consult').getBoundingClientRect().top))}
 await goto('home','/services/home');await box.locator('[data-fit-field=region]').selectOption('gyeonggi');assert.equal(await cards.count(),2);
 await box.locator('[data-fit-field=reply]').selectOption('vi');await box.locator('[data-fit-strict]').check();assert.equal(await cards.count(),2);
 await box.locator('[data-fit-action=save]').first().click();await box.locator('[data-fit-saved]').check();assert.equal(await cards.count(),1);await page.reload();await cards.first().waitFor();assert.equal(await cards.count(),1);await box.locator('[data-fit-saved]').uncheck();assert.equal(await cards.count(),2);
 await box.locator('[data-fit-action=compare]').first().click();await box.locator('[data-fit-action=compare]').last().click();assert.equal(await box.locator('.fit-comparison-grid>div').count(),2);assert.match(await box.locator('.fit-comparison').textContent(),/450,000/);
 await box.locator('[data-fit-action=clear-compare]').click();assert(await box.locator('.fit-comparison').isHidden());
 await box.locator('[data-fit-action=detail]').first().click();assert(await cards.first().locator('.fit-card-detail').isVisible());
 await cards.first().locator('[data-fit-action=provider]').click();assert.equal(await cards.count(),1);await box.locator('[data-fit-query]').fill('');
 await cards.first().locator('[data-fit-offer]').click();await page.locator('#intake-form').waitFor();assert.equal(await page.locator('[name=category]').inputValue(),'home');assert.match(await page.locator('[name=detail]').inputValue(),/테스트 업체/);assert.equal(await page.locator('[name=consent]').isChecked(),false);
 await page.goto(base+'/request?kind=partner&category=education');await page.locator('#intake-form').waitFor();assert.equal(await page.locator('[name=category]').inputValue(),'education');assert.equal(await page.locator('[name=category] option[value=education]').count(),1);assert.equal(await page.locator('[name=category] option[value=travel]').count(),1);
 await goto('health','/daily?tab=life&topic=health');assert(await box.locator('.fit-category-note').isVisible());await cards.first().locator('[data-fit-offer]').click();await page.locator('#intake-form').waitFor();assert.equal(await page.locator('[name=category]').inputValue(),'health');assert.equal(await page.locator('[name=consent]').isChecked(),false);
 await page.goto(base+'/services/internet');await box.waitFor();await box.locator('[data-fit-field=included]').selectOption('included');assert.equal(await cards.count(),0);assert(await box.locator('.fit-good').isVisible());
 empty=true;await page.goto(base+'/daily?tab=life&topic=food');await box.locator('.fit-empty').filter({hasText:/현재 공개된|No verified/}).waitFor();empty=false;fail=true;await page.reload();await box.locator('[data-fit-action=retry]').waitFor();fail=false;await box.locator('[data-fit-action=retry]').click();await cards.first().waitFor();
 // Example images are from the repository's own illustrative art; QA screenshot only, never production data.
 if(process.env.SHOT_DIR){await fs.mkdir(process.env.SHOT_DIR,{recursive:true});
 for(const [c,u,w,file] of [['home','/services/home',1440,'HANPORT-부동산-상품목록-PC.png'],['jobs','/jobs',390,'HANPORT-일자리-상품목록-모바일.png'],['mobile','/services/mobile',390,'HANPORT-통신-상품목록-모바일.png'],['education','/daily?tab=life&topic=education',1440,'HANPORT-교육-상품목록-PC.png']]){
 await page.setViewportSize({width:w,height:900});await page.evaluate(()=>sessionStorage.clear());await goto(c,u);await box.locator('[data-fit-action=reset]').click();await cards.first().scrollIntoViewIfNeeded();await cards.first().locator('.kw-offer-photo img').waitFor();await page.locator('#kw-fit [data-fit-field=region]').blur();await box.screenshot({path:path.join(process.env.SHOT_DIR,file),animations:'disabled',style:'header, .detail-bottom, .kw-hub-bottom, .daily-bottom{visibility:hidden!important}'});
 }}
 assert.deepEqual(errors,[]);assert(!ops.includes('submit'));console.log('PASS marketplace: 19 categories and direct hub routes, '+checks+' viewport checks, save/persist, compare, details, provider search, offer prefill, actual partner intake categories, no-match/retry/privacy.');
}finally{await browser.close();server.close()}
