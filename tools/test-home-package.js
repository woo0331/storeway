"use strict";
// Uses local build and mock HTTP responses only. Never submits a real request.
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
  try {
    const options={headless:true,args:["--no-sandbox"]};
    if(process.env.CHROMIUM_PATH) options.executablePath=process.env.CHROMIUM_PATH;
    browser=await chromium.launch(options);
    for(const width of [320,360,390,768,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      await page.route("**/api/**",route=>{
        const url=new URL(route.request().url());
        let value={};
        if(url.pathname==="/api/session") value={auth:false,signedIn:false,intake:{quote:true,close:true,sell:false,join:false}};
        if(url.pathname==="/api/square-public"||url.pathname==="/api/square") value={posts:[{id:"test-only",title:"로컬 검사용 게시글",category:"question"}]};
        return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify(value)});
      });
      const errors=[];page.on("pageerror",e=>errors.push(e.message));
      await page.goto(base+"/"); await page.locator(".home-opening-links").waitFor();
      await page.locator("#home-square-recent li").waitFor();
      assert.equal(await page.locator(".home-opening-links .launch-main-card").count(),2);
      assert.equal(await page.locator(".home-bid-banner").count(),0);
      assert.equal(await page.locator("#view h1").count(),1);
      const order=await page.locator("#view > section").evaluateAll(els=>els.map(e=>["bhero","square-home","launch-trade","home-request-status","bcal","launch-resources","iind","bstep"].find(c=>e.classList.contains(c))));
      assert.deepEqual(order,["bhero","square-home","launch-trade","home-request-status","bcal","launch-resources","iind","bstep"]);
      assert.equal(await page.locator(".launch-trade a[href='/assets']").count(),1);
      assert.equal(await page.locator(".home-request-status a[href='/my']").count(),1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"home horizontal overflow at "+width);
      assert(await page.locator(".home-opening-links .wp-go").evaluateAll(nodes=>nodes.every(n=>{let r=n.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.height>=44;})),"card CTA clipping or height at "+width);
      await page.locator(".home-opening-links a").first().click();
      await page.locator("#st-ig").waitFor();
      assert.equal(new URL(page.url()).pathname,"/startup");
      await page.locator("#st-ig a[href='/startup/cafe']").first().click();
      const pkg=page.locator("#startup-package");await pkg.waitFor();
      await pkg.locator("[data-package-rows] input").first().waitFor();
      assert.equal(await pkg.locator("[data-package-total]").textContent(),"견적 확인 필요");
      await pkg.locator("[data-field=qty]").first().fill("2");
      await pkg.locator("[data-field=price]").first().fill("120000");
      assert.equal(await pkg.locator("[data-package-total]").textContent(),"240,000원");
      assert.match(await pkg.locator("[data-package-unpriced]").textContent(),/입력 금액만 합산/);
      assert.match(await pkg.locator("[data-package-quote]").getAttribute("href"),/package=1&i=cafe/);
      await page.reload();await pkg.locator("[data-package-rows] input").first().waitFor();
      assert.equal(await pkg.locator("[data-package-total]").textContent(),"240,000원");
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),"package horizontal overflow at "+width);
      assert.deepEqual(errors,[]);
      console.log("PASS "+width+"px: home order, links, package input, persisted total, quote route, no overflow");
      await page.close();
    }
  } finally {if(browser) await browser.close();server.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
