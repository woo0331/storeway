"use strict";
// Support feed screen test using mock notices and no external data.
const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const http=require("node:http"), fs=require("node:fs"), path=require("node:path");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,"http://local").pathname);
  let file=path.join(root,pathname);
  try { if(fs.statSync(file).isDirectory()) file=path.join(file,"index.html"); } catch {}
  try { res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});res.end(fs.readFileSync(file)); }
  catch { res.writeHead(404);res.end(); }
});
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const base="http://127.0.0.1:"+server.address().port;
  let browser;
  try{
    const opt={headless:true,args:["--no-sandbox"]};
    if(process.env.CHROMIUM_PATH)opt.executablePath=process.env.CHROMIUM_PATH;
    browser=await chromium.launch(opt);
    for(const width of [390,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      let unavailable=false;
      const notice={id:"PBLN_000000000000001",title:"로컬 테스트 창업 공고",org:"검증용 기관",period:"원문 확인",audience:"예비창업",tags:"안양,창업",url:"https://www.bizinfo.go.kr/web/lay1/bbs/S1T122C128/AS/74/view.do?pblancId=PBLN_000000000000001"};
      await page.route("**/api/**",route=>{
        const url=new URL(route.request().url());
        if(url.pathname==="/api/support-feed"){
          return route.fulfill({status:unavailable?503:200,contentType:"application/json",body:JSON.stringify(unavailable?{}:{items:[notice],refreshed_at:new Date(Date.now()-3*86400000).toISOString()})});
        }
        return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({auth:false,signedIn:false,intake:{quote:false,close:false,sell:false,join:false}})});
      });
      const errors=[]; page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+"/support?side=start");
      const panel=page.locator("#support-feed");
      await panel.locator("[data-save-notice]").waitFor();
      assert.match(await panel.locator("[data-support-status]").textContent(),/갱신이 지연 중/);
      await panel.locator("[data-support-search]").fill("없는 검색어");
      assert.equal(await panel.locator("[data-save-notice]").count(),0);
      await panel.locator("[data-support-search]").fill("안양");
      await panel.locator("[data-save-notice]").click();
      await panel.locator("[data-support-saved]").click();
      assert.equal(await panel.locator("[data-save-notice]").count(),1);
      assert.equal(await panel.locator("[data-save-notice]").getAttribute("aria-pressed"),"true");
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      unavailable=true;await page.reload();
      await page.waitForFunction(()=>document.querySelector("[data-support-status]").textContent.includes("불러오지 못했습니다"));
      await panel.locator("[data-support-saved]").click();
      assert.equal(await panel.locator("[data-save-notice]").count(),1);
      assert.match(await panel.locator("[data-support-list]").textContent(),/저장 당시 정보/);
      assert.deepEqual(errors,[]);
      console.log("PASS "+width+"px: search, bookmark persistence, stale warning and unavailable fallback");
      await page.close();
    }
  }finally{if(browser)await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
