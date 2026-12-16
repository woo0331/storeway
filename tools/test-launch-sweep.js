"use strict";
// Full local page sweep; no live network calls or production writes.
const {chromium}=require("playwright");
const http=require("node:http"), fs=require("node:fs"), path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const types={".html":"text/html;charset=utf-8",".js":"text/javascript",".css":"text/css",".webp":"image/webp",".jpg":"image/jpeg",".jpeg":"image/jpeg",".png":"image/png",".woff2":"font/woff2",".woff":"font/woff",".svg":"image/svg+xml",".ico":"image/x-icon",".json":"application/json",".xml":"application/xml"};
const config=require("../vercel.json");
const routes=new Set(["/"]);
function walk(dir){
 for(const f of fs.readdirSync(dir,{withFileTypes:true})) {
  if(!f.isDirectory()||[".git","dist","node_modules","api","css","js","db","img","fonts","docs","app","restore-public"].includes(f.name))continue;
  const abs=path.join(dir,f.name);
  if(fs.existsSync(path.join(abs,"index.html")))routes.add("/"+path.relative(root,abs).split(path.sep).join("/"));
  walk(abs);
 }
}
walk(root);
const variants=["/operation?marketing=1","/operation?daily=1","/operation?daily=1&tab=feed","/operation?daily=1&tab=magazine","/operation?daily=1&tab=prices","/operation?daily=1&tab=saved","/startup#st-ig","/startup/cafe","/stores?i=cafe","/assets?i=gym","/quote?c=interior&i=cafe&r=gyeonggi&side=start","/sell?t=asset","/square?tab=diary","/square?tab=question&write=1","/search?q=카페","/search?q=zzzzzzzzz","/my?v=records","/support?side=close","/support?side=start","/admin.html"];
const pagePaths=[...new Set([...routes,...variants])].sort();
const matchRule=(src,actual)=>new RegExp("^"+src.replace(/:[a-z]+/gi,"[^/]+")+"$").test(actual);
function resolve(url){
 const u=new URL(url,"http://localhost");let s=decodeURIComponent(u.pathname);
 const redir=config.redirects?.find(r=>matchRule(r.source,s));
 if(redir)return {redirect:redir.destination.replace(/:([a-z]+)/gi,(_,x)=>s.split("/").at(-1))+u.search};
 const rewrite=config.rewrites?.find(r=>!r.source.startsWith("/api/")&&matchRule(r.source,s));if(rewrite)s=rewrite.destination;
 let f=path.resolve(root,"."+s);
 if(!f.startsWith(root+path.sep)&&f!==root)return {};
 try {if(fs.statSync(f).isDirectory())f=path.join(f,"index.html");}catch{if(fs.existsSync(f+".html"))f+=".html";}
 return fs.existsSync(f)&&fs.statSync(f).isFile()?{file:f}:{};
}
const server=http.createServer((req,res)=>{
 const {file,redirect}=resolve(req.url);
 if(redirect){res.writeHead(308,{Location:redirect});return res.end();}
 if(!file){res.writeHead(404);return res.end();}
 res.writeHead(200,{"Content-Type":types[path.extname(file)]||"application/octet-stream"});res.end(fs.readFileSync(file));
});
const issues=[],links=new Set(),screens=process.env.SCREEN_DIR;
let visited=0;
const needed=new Set(["/","/startup","/startup/cafe","/operation","/operation?daily=1","/operation?daily=1&tab=feed","/operation?daily=1&tab=prices","/stores","/closure","/providers","/square","/support","/tools","/quote","/my","/admin.html"]);
const safeName=s=>s==="/"? "home":s.slice(1).replace(/[^a-z0-9]+/gi,"-");
async function test(context,items,width,base){
 const p=await context.newPage();let errors=[],miss=[];
 p.on("pageerror",e=>errors.push(e.message));
 p.on("response",r=>{if(r.status()>=400&&r.url().startsWith(base)&&!r.url().includes("/api/"))miss.push(r.status()+" "+new URL(r.url()).pathname)});
 await p.route("**/*",r=>{
  const u=new URL(r.request().url());
  if(u.origin!==base)return r.abort();
  if(!u.pathname.startsWith("/api/"))return r.continue();
  let data={};
  if(u.pathname==="/api/session")data={auth:true,signedIn:false,kakao:true,listing:true,intake:{quote:true,close:true,sell:true,join:true},lookup:false,conf:{url:"https://example.invalid",anon:"test"}};
  if(u.pathname.includes("square"))data={posts:[],items:[],votes:[]};
  if(u.pathname==="/api/listing")data={ready:true,listings:[]};
  // External feeds deliberately unavailable, exercising honest empty state.
  if(/support-feed|kamis-feed/.test(u.pathname))return r.fulfill({status:503,contentType:"application/json",body:'{}'});
  return r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(data)});
 });
 await p.addInitScript(()=>{document.addEventListener("DOMContentLoaded",()=>{
  const s=document.createElement("style");s.textContent="[data-rv]{opacity:1!important;transform:none!important;transition:none!important}";document.head.append(s);
 },{once:true})});
 for(const u of items){
  errors=[];miss=[];
  try{
   const response=await p.goto(base+u,{waitUntil:"load",timeout:15000});
   await p.waitForFunction(()=>document.querySelector("#view h1")||document.querySelector("body h1")||location.pathname.startsWith("/admin"),{},{timeout:5000}).catch(()=>{});
   await p.evaluate(()=>document.fonts.ready).catch(()=>{});
   const v=await p.evaluate(()=>{
    const area=document.querySelector("#view")||document.body;
    const vis=e=>e.getClientRects().length>0&&getComputedStyle(e).visibility!=="hidden"&&getComputedStyle(e).display!=="none";
    const h1=[...area.querySelectorAll("h1")].filter(vis).map(e=>e.textContent.trim());
    const broken=[...area.querySelectorAll("img")].filter(e=>vis(e)&&e.complete&&e.naturalWidth===0).map(e=>e.getAttribute("src"));
    const hrefs=[...document.querySelectorAll("a[href]")].map(a=>a.getAttribute("href")).filter(h=>h?.startsWith("/")&&!h.startsWith("//"));
    const outside=[...area.querySelectorAll("a,button,input,select,textarea,h1,h2,h3")].filter(e=>vis(e)&&e.getBoundingClientRect().width>1&&e.getBoundingClientRect().right>innerWidth+3&&!e.closest('[style*="overflow"],.pk-scroll,.table-scroll')).map(e=>({text:e.textContent.trim().slice(0,45),c:String(e.className).slice(0,90),right:Math.round(e.getBoundingClientRect().right)})).slice(0,6);
    const bad=(area.innerText||"").match(/(?:\bundefined\b|\bNaN\b|\[object Object\]|FIXME|TODO)/g)||[];
    return {h1,broken,hrefs,over:Math.max(document.documentElement.scrollWidth,document.body.scrollWidth)-innerWidth,outside,bad,len:area.innerText.trim().length};
   });
   v.hrefs.forEach(h=>links.add(h));
   const bad=[];
   if(response&&response.status()>=400)bad.push("HTTP "+response.status());
   if(u!=="/admin.html"&&(v.h1.length!==1||v.len<40))bad.push("h1/body "+JSON.stringify(v.h1)+" len "+v.len);
   if(v.over>2)bad.push("overflow "+v.over+" "+JSON.stringify(v.outside));
   if(v.broken.length)bad.push("images "+JSON.stringify(v.broken));
   if(v.bad.length)bad.push("render text "+v.bad.join(","));
   if(errors.length)bad.push("JS "+errors.join(" | "));
   if(miss.length)bad.push("assets "+[...new Set(miss)].join(" | "));
   if(bad.length)issues.push({width,u,bad});
   if(screens&&needed.has(u)&&[390,1440].includes(width))await p.screenshot({path:path.join(screens,safeName(u)+"-"+width+".png"),animations:"disabled"});
  }catch(e){issues.push({width,u,bad:[String(e.message).slice(0,300)]});}
  visited++;
  if(visited%100===0)console.log("visited",visited);
 }
 await p.close();
}
(async()=>{
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const base="http://127.0.0.1:"+server.address().port;
 const viewWidths=(process.env.WIDTHS||"320,390,768,1440").split(",").map(Number);
 const selected=process.env.ONLY_EQ?pagePaths.filter(u=>u===process.env.ONLY_EQ):process.env.ONLY?pagePaths.filter(u=>u.startsWith(process.env.ONLY)):pagePaths;
 if(screens)fs.mkdirSync(screens,{recursive:true});
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
 try{
  // Bound concurrency by width; avoid thousands of browser processes.
  await Promise.all(viewWidths.map(async width=>{
   const context=await b.newContext({viewport:{width,height:900},reducedMotion:"reduce"});
   await test(context,selected,width,base);await context.close();
  }));
  const dead=[...links].filter(h=>{const r=resolve(h);return !r.file&&!r.redirect;});
  const report={routes:selected.length,widths:viewWidths,visited,links:links.size,dead,issues};
  fs.writeFileSync(process.env.REPORT||"/tmp/storeway-launch-sweep.json",JSON.stringify(report,null,2));
  console.log(JSON.stringify({routes:selected.length,widths:viewWidths,visited,links:links.size,dead,issueCount:issues.length,examples:issues.slice(0,15)},null,2));
  if(issues.length||dead.length)process.exitCode=1;
 }finally{await b.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
