"use strict";
// Local HTTP and mocked API only, never production.
const {chromium}=require("playwright"), assert=require("node:assert/strict");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
 let p=path.join(root,decodeURIComponent(new URL(req.url,"http://local").pathname));
 if(p.includes("/square/post/"))p=path.join(root,"square","index.html");
 try{if(fs.statSync(p).isDirectory())p=path.join(p,"index.html");}catch{}
 try{res.writeHead(200,{"Content-Type":types[path.extname(p)]||"application/octet-stream"});res.end(fs.readFileSync(p));}catch{res.writeHead(404);res.end();}
});
const id="11111111-1111-4111-8111-111111111111",other="22222222-2222-4222-8222-222222222222";
const posts=[{id,title:"로컬 테스트 글",category:"review",region:"전국",industry:"외식업",createdAt:"2026-12-15T01:00:00Z"},{id:other,title:"다른 업종 로컬 테스트",category:"review",region:"전국",industry:"교육업",createdAt:"2026-12-14T01:00:00Z"}];
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+server.address().port;let browser;
 try{
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:900}}),errors=[];
   page.on("pageerror",e=>errors.push(e.message));
   let outage=false, backup=null;
   const version="33333333-3333-4333-8333-333333333333";
   const stamp=new Date().toISOString();
   const localDay=new Date(Date.now()+32400000).toISOString().slice(0,10);
   const later=new Date(Date.now()+32400000+86400000).toISOString().slice(0,10);
   await page.route("**/api/**",route=>{
    const u=new URL(route.request().url());let result={},status=200;
    if(u.pathname==="/api/session")result={auth:false,signedIn:false,intake:{quote:false,close:true,sell:false,join:false}};
    if(u.pathname==="/api/kamis-feed")result={items:[{kind:"02",name:"테스트 배추",unit:"1kg",price:2300,date:localDay,category:"채소"}],refreshed_at:stamp};
    if(u.pathname==="/api/support-feed")result={items:[{id:"PBLN_000000000000001",title:"검사용 지원공고",period:localDay+" ~ "+later,tags:"전국"}],refreshed_at:stamp};
    if(u.pathname==="/api/daily-backup"){
      if(route.request().method()==="GET")result=backup||{state:null,version:null};
      else {const b=route.request().postDataJSON();if(b.action==="save")backup={version,updatedAt:stamp,state:b.state};else if(b.action==="delete")backup=null;result={version};}
    }
    if(u.pathname==="/api/square-public"||u.pathname==="/api/square"){
     if(outage){status=503;result={message:"테스트 오류"};}
     else if(u.searchParams.get("action")==="detail")result={...posts[0],body:"테스트 본문",comments:[],mine:false,admin:false};
     else result={posts:posts.filter(p=>!u.searchParams.get("category")||p.category===u.searchParams.get("category"))};
    }
    return route.fulfill({status,contentType:"application/json",body:JSON.stringify(result)});
   });
   await page.goto(base+"/");await page.locator(".home-daily-link").click();
   const hub=page.locator("#daily-hub");await hub.waitFor();
   assert.equal(await hub.locator("h1").textContent(),"오늘의 내 가게");
   assert.equal(await page.locator(".catbar").count(),0);
   await hub.getByText("검사용 지원공고",{exact:false}).waitFor();
   if(process.env.DAILY_QA_DIR&&[390,1440].includes(width))await page.screenshot({path:process.env.DAILY_QA_DIR+"/daily-"+width+".png",fullPage:true});
   await hub.locator("[data-daily-task]").first().check();
   assert.equal(await hub.locator("progress").getAttribute("value"),"1");
   await page.reload();await hub.locator('[data-daily-task="0"]:checked').waitFor();
   for(const tab of ["feed","magazine","prices","saved"]){
    await hub.locator('nav a[href*="tab='+tab+'"]').click();
    await hub.locator("#daily-body").waitFor();
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"overflow "+width+" "+tab);
    if(tab==="feed"){
     await hub.locator("#daily-feed").getByText("로컬 테스트 글",{exact:true}).waitFor();
     await hub.locator('input[name=topic][value=review]').check();
     await hub.locator('select[name=industry]').selectOption("외식업");
     await hub.getByRole("button",{name:"관심 설정 저장"}).click();
     await hub.locator("#daily-feed").getByText("로컬 테스트 글",{exact:true}).waitFor();
     assert.equal(await hub.getByText("다른 업종 로컬 테스트",{exact:true}).count(),0);
     await hub.locator('#daily-feed [data-daily-bookmark]').click();
     assert.equal(await hub.locator('#daily-feed [data-daily-bookmark]').getAttribute("aria-pressed"),"true");
    }
    if(tab==="magazine"){
     const first=hub.locator("#daily-guides li").first();await first.waitFor();
     const title=await first.locator("strong").textContent();
     await hub.locator("#daily-guide-search").fill(title);
     await hub.locator("#daily-guides [data-daily-bookmark]").first().click();
     assert.equal(await hub.locator("#daily-guides [data-daily-bookmark]").first().getAttribute("aria-pressed"),"true");
     await hub.locator("#daily-guide-search").fill("없는검색어zzzzzzzz");
     await hub.getByText("검색 결과가 없습니다.",{exact:true}).waitFor();
    }
    if(tab==="prices"){
     await hub.getByText("테스트 배추",{exact:true}).waitFor();
     await hub.locator("#daily-kamis-search").fill("없는품목");await hub.getByText("조건에 맞는 시세가 없습니다.",{exact:true}).waitFor();
     const f=hub.locator("#daily-price-form");await f.locator('[name=name]').fill("원두");await f.locator('[name=qty]').fill("2");await f.locator('[name=total]').fill("40000");await f.getByRole("button").click();
     await hub.getByText("원두 · 20,000원/kg",{exact:true}).waitFor();
     await page.reload();await hub.getByText("원두 · 20,000원/kg",{exact:true}).waitFor();
     await hub.locator('[data-daily-remove-price]').click();await hub.getByText("아직 매입 원가 기록이 없습니다.",{exact:true}).waitFor();
    }
    if(tab==="saved"){
     assert.equal(await hub.locator('[data-daily-bookmark]').count(),2);
     const f=hub.locator("#daily-reminder-form");await f.locator('[name=text]').fill("발주 마감");await f.getByRole("button").click();await hub.getByText("발주 마감",{exact:false}).waitFor();
     assert.equal(await hub.locator(".daily-count").textContent(),"1");
     await hub.locator("[data-daily-done]").check();assert.equal(await hub.locator(".daily-count").count(),0);
     await hub.locator('[data-daily-remove-reminder]').click();
     await hub.locator('[data-daily-bookmark]').first().click();assert.equal(await hub.locator('[data-daily-bookmark]').count(),1);
    }
   }
   outage=true;await hub.locator('nav a[href*="tab=feed"]').click();await hub.getByRole("button",{name:"다시 시도"}).waitFor();outage=false;await hub.getByRole("button",{name:"다시 시도"}).click();await hub.getByText("로컬 테스트 글",{exact:true}).waitFor();
   // Device isolation across account identity keys. Existing auth remains untouched.
   assert(await page.evaluate(()=>!!localStorage.getItem("storeway.daily.v1.guest")));
   await page.evaluate(()=>{window.amAuthUid=()=>"22222222-2222-4222-8222-222222222222";});
   await hub.locator('nav a[href*="tab=today"]').click();
   assert.equal(await hub.locator("progress").getAttribute("value"),"0");
   await hub.locator('[data-daily-task="0"]').check();
   await hub.locator('nav a[href*="tab=saved"]').click();
   page.on("dialog",d=>d.accept());
   await hub.locator('[data-daily-backup="save"]').click();
   await hub.getByText("계정 백업을 저장했습니다.",{exact:true}).waitFor();
   await hub.locator('nav a[href*="tab=today"]').click();
   await hub.locator('[data-daily-task="0"]').uncheck();
   await hub.locator('nav a[href*="tab=saved"]').click();await hub.locator('[data-daily-backup="restore"]').click();
   await hub.locator('nav a[href*="tab=today"]').click();await hub.locator('[data-daily-task="0"]:checked').waitFor();
   await hub.locator('nav a[href*="tab=saved"]').click();await hub.locator('[data-daily-backup="delete"]').click();
   await hub.getByText("계정 백업을 삭제했습니다.",{exact:true}).waitFor();
   await page.evaluate(()=>{window.amAuthUid=()=>"";});await hub.locator('nav a[href*="tab=feed"]').click();await hub.locator('nav a[href*="tab=today"]').click();
   assert.equal(await hub.locator("progress").getAttribute("value"),"1");
   assert.deepEqual(errors,[]);console.log("OK daily hub "+width+"px: persistence, filters, bookmarks, guide search, prices, reminders, outage and identity isolation");await page.close();
  }
  const admin=await browser.newPage({viewport:{width:1440,height:900}});
  const errs=[];admin.on("pageerror",e=>errs.push(e.message));
  await admin.route("**/api/**",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(
    new URL(r.request().url()).pathname==="/api/admin-health"?{ok:true,allReady:false,common:{},byKind:{sos:{},quote:{},partner:{}},kinds:{},db:{store:true,auth:true},daily:{backupSchema:true,supportSchema:true,kamisSchema:true,supportKey:true,kamisKey:false,cronKey:true,ai:false,support:{at:new Date().toISOString(),fresh:true}}}: {}
  )}));
  await admin.goto(base+"/admin.html");
  await admin.waitForFunction(()=>document.getElementById("ad-health")?.textContent.includes("매일 방문 서비스"));
  const health=await admin.locator("#ad-health").textContent();
  assert(health.includes("기업마당 공식 공고")&&health.includes("최근 수집")&&health.includes("API·Cron 설정 필요")&&health.includes("생성형 AI 미설정"));
  assert.deepEqual(errs,[]);await admin.close();console.log("OK admin operational health: snapshot freshness, missing key and AI state");
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
