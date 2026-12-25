'use strict';
// First-visit intro: shown once on the home page, never on deep links, and Skip reveals the page beneath.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http'),{chromium}=require('playwright');
const root=path.resolve(process.env.HP_TEST_ROOT||'dist'),mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png'};
const headers=JSON.parse(fs.readFileSync('vercel.json')).headers[0].headers,shots=process.env.HP_SCREEN_DIR;
const server=http.createServer((q,s)=>{const u=new URL(q.url,'http://x');headers.forEach(h=>s.setHeader(h.key,h.value));if(u.pathname.startsWith('/api/')){s.setHeader('Content-Type','application/json');return s.end('{"data":[]}')}
let f=path.join(root,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!path.extname(f))f+='.html';if(!fs.existsSync(f)){s.statusCode=404;return s.end()}s.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');s.end(fs.readFileSync(f))});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({headless:true,args:['--no-sandbox','--disable-blink-features=AutomationControlled'],...(process.env.HP_CHROMIUM?{executablePath:process.env.HP_CHROMIUM}:{})});
const intro=p=>p.locator('#hanport-intro').count(),errors=[];
const visit=async(locale,url,viewport={width:1440,height:810},extra={})=>{const c=await browser.newContext({locale,viewport,userAgent:'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36',...extra});await c.route('**/*',r=>r.request().url().startsWith(base)?r.continue():r.abort());
const p=await c.newPage();p.on('pageerror',e=>errors.push(locale+url+' '+e.message));p.on('console',m=>{if(/Content Security Policy/.test(m.text()))errors.push(m.text())});p.on('response',r=>{if(r.url().includes('/intro/')&&r.status()!==200)errors.push('missing '+r.url())});await p.goto(base+url,{waitUntil:'load'});return p};
try{await Promise.all([...[
['en-US','/','You’ve arrived in Korea.','en','/'],['ko-KR','/','You’ve arrived in Korea.','ko','/'],['vi-VN','/','You’ve arrived in Korea.','vi','/'],['ja-JP','/','You’ve arrived in Korea.','en','/'],['en-US','/ko','You’ve arrived in Korea.','ko','/ko']
].map(async([locale,url,title,lang,after])=>{const p=await visit(locale,url);
 assert.equal(await intro(p),1);assert.equal(await p.locator('#hanport-intro h2').first().textContent(),title);
 assert.equal(await p.evaluate(()=>document.body.inert),true);
 assert.equal(await p.locator('#hanport-intro a, #hanport-intro button').count(),1);
 await p.locator('#hanport-intro .skip').click();await p.waitForFunction(()=>!document.querySelector('#hanport-intro'));
 assert.equal(new URL(p.url()).pathname,after);
 const st=await p.evaluate(()=>({inert:document.body.inert,over:document.documentElement.style.overflow,y:(scrollTo({top:400,behavior:'instant'}),scrollY)}));assert.deepEqual({inert:st.inert,over:st.over},{inert:false,over:''});assert.ok(st.y>0);
 await p.reload();assert.equal(await intro(p),0,'second visit '+locale);
 await p.goto(base+'/?intro=1');assert.equal(await intro(p),1,'forced preview');await p.keyboard.press('Escape');await p.waitForFunction(()=>!document.querySelector('#hanport-intro'));
}),
...['/jobs','/services/mobile','/#services'].map(async u=>assert.equal(await intro(await visit('en-US',u)),0,u)),
(async()=>assert.equal(await intro(await visit('en-US','/',undefined,{userAgent:'Mozilla/5.0 (compatible; Googlebot/2.1)'})),0))()]);
await Promise.all([...[[1440,810],[1280,620],[390,844],[360,640]].map(async([width,height])=>{const p=await visit('en-US','/',{width,height});
 for(let n=0;n<4;n++){await p.waitForFunction(n=>document.querySelector('#hanport-intro').shadowRoot.querySelector('.film').dataset.n==n,n,{timeout:15000,polling:50});await p.waitForTimeout(1700);
  const bad=await p.evaluate(()=>{const r=document.querySelector('#hanport-intro').shadowRoot,k=r.querySelector('.skip').getBoundingClientRect();return [...r.querySelectorAll('.on h2,.on p,.on b')].filter(e=>{const b=e.getBoundingClientRect();return b.right>innerWidth+1||b.bottom>innerHeight-20||b.top<0||(e.clientWidth&&e.scrollWidth>e.clientWidth+2)||(b.right>k.left&&b.top<k.bottom&&b.bottom>k.top)}).map(e=>e.textContent)});assert.deepEqual(bad,[],width+' scene '+n);
  if(shots)await p.screenshot({path:path.join(shots,`site_${width}_${n}.png`)})}
 assert.equal(await p.locator('#hanport-intro .skip').innerText(),'Enter site');assert.ok(await p.evaluate(()=>[...document.fonts].some(f=>/HP Hahmlet/.test(f.family)&&f.status==='loaded')));
 if(shots){await p.locator('#hanport-intro .skip').click();await p.waitForTimeout(900);await p.screenshot({path:path.join(shots,`site_${width}_home.png`)})}})]);
assert.deepEqual(errors,[]);console.log('PASS: intro on first visit only, English for every locale, skip, deep links, crawler, 4 screen sizes');
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exit(1)});
