"use strict";
// Real browser with isolated listing transport fixtures; never sends to production.
const {chromium}=require("playwright"),assert=require("node:assert/strict");
const http=require("node:http"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const mime={".html":"text/html",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".jpg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".svg":"image/svg+xml"};
const server=http.createServer((req,res)=>{
 let file=path.join(root,decodeURIComponent(new URL(req.url,"http://local").pathname));
 try{if(fs.statSync(file).isDirectory())file=path.join(file,"index.html");}catch{}
 try{res.writeHead(200,{"Content-Type":mime[path.extname(file)]||"application/octet-stream"});res.end(fs.readFileSync(file));}catch{res.writeHead(404);res.end();}
});
const A="L111111111111",B="L222222222222",C="L333333333333",id="11111111-1111-4111-8111-111111111111";
const fixtures=[
 {slug:A,kind:"store",title:"검사용 카페 매물",industry:"cafe",region:"gyeonggi",gu:"안양시",pyeong:18,deposit:1000,rent:100,premium:0,with_equip:true,deal:"transfer",images:[]},
 {slug:B,kind:"store",title:"검사용 식당 매물",industry:"restaurant",region:"seoul",gu:"강남구",pyeong:45,deposit:5000,rent:330,premium:2000,deal:"lease",images:[]},
 {slug:C,kind:"store",title:"검사용 다른 카페",industry:"cafe",region:"gyeonggi",gu:"안양시",pyeong:60,deposit:9000,rent:600,premium:null,deal:"transfer",images:[]}
];
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
 try{
 for(const width of [320,390,1440]){
  const p=await b.newPage({viewport:{width,height:900}});let errs=[],submitted=[],outage=false,role="customer",resolution=false;
  p.on("pageerror",e=>errs.push(e.message));
  await p.addInitScript(()=>localStorage.setItem("am.auth.v1",JSON.stringify({access_token:"LOCALTEST",refresh_token:"LOCAL",at:Date.now()+3600000})));
  await p.route("**/*",r=>{
   const u=new URL(r.request().url());if(u.origin!==base)return r.abort();
   if(!u.pathname.startsWith("/api/"))return r.continue();
   let data={},status=200;
   if(u.pathname==="/api/session")data={auth:true,signedIn:true,role,kakao:true,listing:true,intake:{quote:true,close:true,sell:true,join:true}};
   if(u.pathname==="/api/me")data={auth:true,signedIn:true,role,requests:[],deals:[],audits:[],name:"로컬 검수"};
   if(u.pathname==="/api/listing"){
    if(r.request().method()==="POST"){
     const x=r.request().postDataJSON();submitted.push(x);
     if(x.action==="submit")data={ok:true,duplicate:false};
     if(x.action==="mine")data={owned:[{slug:A,title:fixtures[0].title,state:"live"}],items:[{id,slug:A,title:fixtures[0].title,kind:"report",reason:"outdated",state:"open",created_at:new Date().toISOString()}]};
     if(x.action==="queue")data={items:resolution?[]:[{id,slug:A,title:fixtures[0].title,listing_state:"live",kind:"edit",reason:"modify",note:"월세 조정",request_no:"SW-TEST",created_at:new Date().toISOString()}]};
     if(x.action==="resolve"){resolution=true;data={ok:true};}
    }else if(u.searchParams.has("id")){
      const row=fixtures.find(x=>x.slug===u.searchParams.get("id"));
      if(outage){status=502;data={error:"unavailable"};}
      else if(row)data={ready:true,listing:row};else{status=404;data={ready:true};}
    }else data={ready:true,listings:u.searchParams.get("kind")==="store"?fixtures:[]};
   }
   return r.fulfill({status,contentType:"application/json",body:JSON.stringify(data)});
  });
  const rows=()=>p.locator(".store-feed-row");
  const noOverflow=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"overflow "+width+" "+p.url());
  await p.goto(base+"/stores?i=cafe&pm=z");
  await rows().first().waitFor();
  assert.equal(await rows().count(),1);assert.match(await rows().first().innerText(),/권리금 0만원/);
  assert.equal(await p.locator("#fil-i").inputValue(),"cafe");
  assert.equal(await p.locator("#fil-pm").inputValue(),"z");
  await noOverflow();
  await p.locator(".store-filter-reset").click();await rows().last().waitFor();
  assert.equal(await rows().count(),3);
  await p.locator("#fil-i").selectOption("cafe");await p.waitForFunction(()=>document.querySelectorAll(".store-feed-row").length===2);
  await p.locator(".store-filter-more summary").click();
  await p.locator("#fil-py").selectOption("a");await p.waitForFunction(()=>document.querySelectorAll(".store-feed-row").length===0);
  await p.goto(base+"/listing?id="+A);await p.getByRole("heading",{name:fixtures[0].title,exact:true}).waitFor();
  await p.locator("[data-listing-id]").first().click();assert.equal(await p.locator("[data-listing-id]").first().getAttribute("aria-pressed"),"true");
  assert.match(await p.locator(".listing-tools a[target=_blank]").getAttribute("href"),/map\.kakao\.com\/link\/search/);
  await p.locator(".listing-tools button").last().click();
  await p.locator("#listing-feedback select").selectOption("outdated");
  await p.locator("#listing-feedback textarea").fill("거래 상태 확인 요청");
  await p.locator("#listing-feedback button[type=submit]").click();
  await p.waitForFunction(()=>document.querySelector("#listing-feedback [role=status]")?.textContent.includes("접수했습니다"));
  assert(submitted.some(x=>x.action==="submit"&&x.payload.slug===A&&x.payload.kind==="report"));
  await noOverflow();
  await p.goto(base+"/my?v=records#saved-listings");await p.locator(".listing-saved-list").waitFor();
  assert.match(await p.locator(".listing-saved-list").innerText(),/검사용 카페 매물/);
  await p.locator(".listing-saved-list button").click();assert.equal(await p.locator(".listing-saved-list").count(),0);
  await p.goto(base+"/my");await p.locator("#listing-review-mine").waitFor();
  await p.locator("#listing-review-mine > button").click();await p.locator("#listing-review-mine details").waitFor();
  await p.locator("#listing-review-mine details summary").click();await p.locator("#listing-review-mine textarea").fill("월세 변경");
  await p.locator("#listing-review-mine button[type=submit]").click();
  await p.waitForFunction(()=>document.querySelector("#listing-review-mine form [role=status]")?.textContent.includes("접수했습니다"));
  assert(submitted.some(x=>x.action==="submit"&&x.payload.kind==="edit"));
  await noOverflow();
  role="staff";await p.reload();await p.locator("#listing-review-queue").waitFor();
  await p.locator("#listing-review-queue > button").click();await p.locator("[data-resolution=reviewed]").waitFor();
  p.once("dialog",d=>d.accept());await p.locator("[data-resolution=reviewed]").click();await p.waitForFunction(()=>document.querySelector("#listing-review-queue .listing-feedback-results")?.textContent.includes("해당 내역이 없습니다"));
  assert(submitted.some(x=>x.action==="resolve"));
  await noOverflow();
  outage=true;await p.goto(base+"/listing?id="+B);await p.locator("#listing-retry").waitFor();assert.match(await p.locator("#lst-gone").innerText(),/내려갔다는 뜻은 아닙니다/);
  outage=false;await p.locator("#listing-retry").click();await p.getByRole("heading",{name:fixtures[1].title,exact:true}).waitFor();
  assert.deepEqual(errs,[]);
  await p.close();console.log("PASS "+width+"px filters, zero premium, regional map, saved listing, report, owner request, staff resolution, failure retry");
 }
 }finally {await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
