const {chromium}=require('playwright');
const fs=require('node:fs');
const routes=[
 ['01','internet','/ko/services/internet'],['02','mobile','/ko/services/mobile'],['03','rental','/ko/services/rental'],['04','home','/ko/services/home'],['05','moving','/ko/services/moving'],['06','jobs','/ko/jobs'],['07','visa','/ko/services/visa'],['08','car','/ko/services/car'],['09','transit','/daily?tab=life&topic=transit'],['10','health','/daily?tab=life&topic=health'],['11','education','/daily?tab=life&topic=education'],['12','banking','/daily?tab=life&topic=banking'],['13','neighborhood','/daily?tab=life&topic=neighborhood'],['14','shopping','/ko/services/shopping'],['15','food','/daily?tab=life&topic=food'],['16','used','/ko/market'],['17','benefits','/ko/services/benefits'],['18','community','/ko/services/community'],['19','travel','/explore?tab=stays']];
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});fs.mkdirSync('live-capture',{recursive:true});
 const results=[];let i=0;
 const worker=async()=>{while(i<routes.length){
  const [num,cat,path]=routes[i++];let ctx;
  try{
    ctx=await browser.newContext({viewport:{width:1440,height:960},deviceScaleFactor:1,locale:'ko-KR',timezoneId:'Asia/Seoul',colorScheme:'light',serviceWorkers:'block',reducedMotion:'reduce'});
    await ctx.addInitScript(()=>{localStorage.setItem('kokoway.locale.v2',JSON.stringify('ko'));localStorage.setItem('kokoway.lang.v1',JSON.stringify('ko'));sessionStorage.setItem('hp-intro-seen','1')});
    const page=await ctx.newPage();const errors=[];const api=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().includes('/api/'))api.push({path:new URL(r.url()).pathname,status:r.status()})});
    const url='https://storeway.co.kr'+path;const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:45000});if(!res||res.status()!==200)throw Error('HTTP '+(res?.status()||'no response'));
    if(!await page.locator('script[src*="hp-category-v3.js"]').count())throw Error('Not deployed V3 HTML');
    await page.locator('#kw-fit').waitFor({timeout:30000,state:'visible'});
    await page.locator('#kw-fit .fit-market-section').waitFor({timeout:30000,state:'visible'});
    await page.waitForFunction(()=>{const a=document.querySelector('#kw-fit .fit-market-section');if(!a)return false;return !!a.querySelector('[data-hp-partner-empty],.fit-offer,[data-fit-action="retry"]')},null,{timeout:20000}).catch(()=>{});
    await page.evaluate(async()=>{await document.fonts.ready;const pause=m=>new Promise(r=>setTimeout(r,m));const h=document.documentElement.scrollHeight;for(let y=0;y<h;y+=700){scrollTo(0,y);await pause(100)};await pause(300);scrollTo(0,0);await Promise.all([...document.images].filter(x=>x.complete).map(x=>x.decode().catch(()=>{})))});
    await page.waitForTimeout(700);
    const data=await page.evaluate(()=>({lang:document.documentElement.lang,height:document.documentElement.scrollHeight,width:document.documentElement.scrollWidth,listed:document.querySelectorAll('#kw-fit .fit-offer').length,empty:!!document.querySelector('#kw-fit [data-hp-partner-empty]'),retry:!!document.querySelector('#kw-fit [data-fit-action="retry"]'),title:document.title,body:document.body.innerText.includes('QA ONLY'),hero:[...document.querySelectorAll('main img')].filter(x=>x.complete&&x.naturalWidth===0).map(x=>x.getAttribute('src')).slice(0,10)}));
    if(data.body)throw Error('Unexpected QA fixture in public page');
    if(data.height<600||data.width>1442)throw Error('Unexpected capture geometry '+JSON.stringify(data));
    const file=num+'_HANPORT_'+cat+'_LIVE_PC.png';
    await page.screenshot({path:'live-capture/'+file,fullPage:true,animations:'disabled',timeout:30000});
    results.push({num,cat,url,status:res.status(),file,...data,errors,api});
    console.log('CAPTURED',num,cat,JSON.stringify(data));
  }catch(e){results.push({num,cat,path,error:String(e)});console.log('FAILED',num,cat,String(e))}
  finally{if(ctx)await ctx.close()}
 }};
 try{await Promise.all(Array.from({length:3},worker))}finally{await browser.close();results.sort((a,b)=>+a.num-+b.num);fs.writeFileSync('live-capture/capture-results.json',JSON.stringify({production:'https://storeway.co.kr',results},null,2));console.log('SUMMARY',results.filter(x=>x.file).length,'of',routes.length);if(results.filter(x=>x.file).length!==routes.length)process.exitCode=1}
})().catch(e=>{console.error(e);process.exitCode=1});
