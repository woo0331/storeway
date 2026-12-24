'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.png':'image/png','.jpg':'image/jpeg','.json':'application/json'};
function serve(dir){return http.createServer((req,res)=>{const u=new URL(req.url,'http://localhost');if(u.pathname.startsWith('/api/')){res.writeHead(200,{'Content-Type':'application/json'});return res.end('{"data":[]}')}let f=path.resolve(dir,u.pathname==='/'?'index.html':u.pathname.slice(1));if(!path.extname(f))f+='.html';if(!f.startsWith(dir+path.sep))return res.end();fs.readFile(f,(e,b)=>{res.writeHead(e?404:200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(e?'Not found':b)})})}
(async()=>{const servers=[serve(path.resolve(process.env.HANPORT_BASELINE||'/vercel/hanport-baseline')),serve(path.resolve('dist'))],bases=await Promise.all(servers.map(s=>new Promise(r=>s.listen(0,'127.0.0.1',()=>r('http://127.0.0.1:'+s.address().port))))),b=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{const results={};for(const [label,viewport] of [['PC',{width:1280,height:900}],['Mobile',{width:390,height:844}]]){
 const runs=[[],[]];for(let i=0;i<5;i++)for(const j of i%2?[1,0]:[0,1]){
  const ctx=await b.newContext({viewport,deviceScaleFactor:1,isMobile:label==='Mobile',hasTouch:label==='Mobile',locale:'en-US'}),p=await ctx.newPage();await ctx.route('**/*',r=>r.request().url().startsWith(bases[j])?r.continue():r.abort());
  await p.goto(bases[j]+'/',{waitUntil:'load'});await p.waitForSelector('[data-discovery=quest]');await p.waitForTimeout(200);
  const v=await p.evaluate(()=>{const nav=performance.getEntriesByType('navigation')[0];const rr=performance.getEntriesByType('resource');return{load:Math.round(nav.loadEventEnd),dcl:Math.round(nav.domContentLoadedEventEnd),bytes:rr.reduce((s,r)=>s+r.transferSize,nav.transferSize),top:rr.sort((a,b)=>b.transferSize-a.transferSize).slice(0,12).map(r=>[new URL(r.name).pathname,r.transferSize])}});
  // Load all eight discovery thumbnails, including below-the-fold.
  await p.locator('[data-discovery=advisor]').scrollIntoViewIfNeeded();await p.waitForFunction(()=>[...document.querySelectorAll('.hp-discovery-card img')].every(x=>x.complete&&x.naturalWidth>0));v.discovery=await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>[...document.querySelectorAll('.hp-discovery-card img')].some(x=>x.src===r.name)).reduce((s,r)=>s+r.decodedBodySize,0));runs[j].push(v);await ctx.close();
 }
 const median=(a,k)=>a.map(v=>v[k]).sort((x,y)=>x-y)[2];results[label]=runs.map(a=>({load:median(a,'load'),dcl:median(a,'dcl'),bytes:median(a,'bytes'),discovery:median(a,'discovery'),top:a[0].top}));}
 console.log(JSON.stringify(results));fs.writeFileSync('/tmp/hp3-speed.json',JSON.stringify(results,null,2));
 }finally{await b.close();for(const s of servers)s.close()}})().catch(e=>{console.error(e);process.exitCode=1});
