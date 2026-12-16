"use strict";
// Local browser -> actual session/quote/retry API -> actual SQL migrations -> UI.
// Auth and external messaging are deliberately simulated; DB is in-memory
// PGlite. Only known local test URLs are accepted by the server fetch adapter.
const {chromium}=require("playwright"),{PGlite}=require("@electric-sql/pglite");
const assert=require("node:assert/strict"), fs=require("node:fs"), path=require("node:path"), http=require("node:http");
const root=path.resolve(__dirname,".."),web=path.join(root,"restore-public");
const types={".html":"text/html;charset=utf-8",".js":"text/javascript",".css":"text/css",".jpg":"image/jpeg",".webp":"image/webp",".png":"image/png",".svg":"image/svg+xml",".woff2":"font/woff2",".json":"application/json"};
(async()=>{
 const db=new PGlite();let browser,server,posted=[],hooks=[],failDelivery=true,n=0;
 const q=async(s,a=[]) => (await db.query(s,a)).rows;
 const x=async(s,a=[])=>Object.values((await q(s,a))[0]||{})[0];
 const exec=s=>db.exec(s),pass=s=>console.log("PASS",++n,s);
 try{
  await exec(fs.readFileSync(path.join(root,"db/test/00_stub_auth.sql"),"utf8"));await exec("alter role service_role bypassrls");
  const dir=path.join(root,"db/migrations");
  for(const f of fs.readdirSync(dir).filter(f=>/^\d{4}_.+\.sql$/.test(f)&&!f.endsWith("_down.sql")).sort())await exec(fs.readFileSync(path.join(dir,f),"utf8"));
  // No inherited remote env. All delivery transports are local simulation.
  for(const k of Object.keys(process.env))if(/^(SUPABASE_|STOREWAY_|VERCEL|AUTH_|KAKAO_|INTAKE_|ORDER_|QUOTE_|PARTNER_|SOS_|CUSTOMER_|RESEND_|BIZINFO_|KAMIS_|OPENAI_|CRON_SECRET)/.test(k))delete process.env[k];
  delete process.env.NODE_ENV;
  const baseDb="https://qa-storeway.invalid", service="local-service",anon="local-anon",secret="local-cron";
  Object.assign(process.env,{SUPABASE_URL:baseDb,SUPABASE_SERVICE_KEY:service,SUPABASE_ANON_KEY:anon,STOREWAY_INTAKE_OPEN:"quote,close,sell,join",STOREWAY_ACCOUNTS_OPEN:"1",INTAKE_WEBHOOK_URL:"https://qa-notify.invalid/webhook",CRON_SECRET:secret});
  const reqs=[];let queue=Promise.resolve();
  global.fetch=(url,opt={})=>{
   const run=async()=>{
    const u=new URL(url);
    if(u.origin==="https://qa-notify.invalid"){
     assert.equal(u.pathname,"/webhook"); hooks.push(JSON.parse(opt.body));return new Response("{}",{status:failDelivery?503:200});
    }
    assert.equal(u.origin,baseDb,"unexpected outbound request blocked");
    assert.equal(opt.headers.authorization,"Bearer "+service);
    reqs.push(u.pathname);
    await exec("set role service_role");
    try{
     let data;
     if(u.pathname==="/rest/v1/request"&&opt.method==="GET"){
      if(u.searchParams.has("tel_key")){
       assert.equal(u.searchParams.get("select"),"no,tel,offer_id,cat,idem,created_at");
       data=await q("select no,tel,offer_id,cat,idem,created_at from request where tel_key=$1 and created_at >= $2::timestamptz order by created_at desc limit 20",[u.searchParams.get("tel_key").slice(3),u.searchParams.get("created_at").slice(4)]);
      }else if(u.searchParams.has("no")){
       data=await q("select state from request where no=$1",[u.searchParams.get("no").slice(3)]);
      }else if(u.searchParams.has("id")){
       const id=u.searchParams.get("id").slice(3);
       data=await q("select no,form,email from request where id=$1",[id]);
      }else throw Error("unknown request read");
     }else if(u.pathname.startsWith("/rest/v1/rpc/")){
      const name=u.pathname.split("/").pop(),p=JSON.parse(opt.body||"{}");
      if(name==="submit_intake")data=await x("select submit_intake($1::jsonb)",[JSON.stringify(p.p)]);
      else if(name==="note_intake_meta"){await q("select note_intake_meta($1,$2,$3)",[p.p_no,p.p_channel,p.p_src]);data=null;}
      else if(name==="claim_notify")data=await x("select claim_notify($1)",[p.p_job]);
      else if(name==="finish_notify")data=await x("select finish_notify($1,$2,$3,$4,$5)",[p.p_job,p.p_claim,p.p_ok,p.p_err,p.p_uncertain]);
      else if(name==="due_notify")data=await q("select * from due_notify($1)",[p.p_limit]);
      else throw Error("unexpected RPC "+name);
     }else throw Error("unexpected DB path "+u.pathname);
     return Response.json(data);
    }catch(e){console.error("QA adapter:",u.pathname,e.message);return Response.json({message:e.message,code:e.code||"local"},{status:400});}
    finally{await exec("reset role")}
   };const pending=queue.then(run);queue=pending.catch(()=>{});return pending;
  };
  const handlers={"/api/quote":require("../api/quote"),"/api/session":require("../api/session"),"/api/upload":require("../api/upload"),"/api/notify-retry":require("../api/notify-retry")};
  server=http.createServer(async(req,res)=>{
   try{
    const u=new URL(req.url,"http://127.0.0.1");
    if(handlers[u.pathname]){
     let chunks=[];for await(const c of req)chunks.push(c);
     const body=chunks.length?JSON.parse(Buffer.concat(chunks).toString("utf8")):undefined;
     if(u.pathname==="/api/quote")posted.push(body);
     return await handlers[u.pathname]({method:req.method,headers:req.headers,query:Object.fromEntries(u.searchParams),body},{setHeader:(k,v)=>res.setHeader(k,v),status(code){res.statusCode=code;return this},json(data){res.setHeader("Content-Type","application/json");res.end(JSON.stringify(data));}});
    }
    if(u.pathname.startsWith("/api/")){res.setHeader("Content-Type","application/json");res.end("{}");return}
    let file=path.join(web,decodeURIComponent(u.pathname));
    if(!file.startsWith(web+"/")&&file!==web)throw Error("bad path");
    if(fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,"index.html");
    if(!fs.existsSync(file)){res.statusCode=404;res.end();return}
    res.setHeader("Content-Type",types[path.extname(file)]||"application/octet-stream");res.end(fs.readFileSync(file));
   }catch(e){res.statusCode=500;res.end(JSON.stringify({error:String(e.message)}));}
  });
  await new Promise(r=>server.listen(0,"127.0.0.1",r));
  const url="http://127.0.0.1:"+server.address().port;
  browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:["--no-sandbox"]});
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));
  await page.route("**/*",route=>new URL(route.request().url()).origin===url?route.continue():route.abort());
  await page.goto(url+"/",{waitUntil:"load"});
  await page.locator('.launch-main-card[href="/startup#st-ig"]').click();
  await page.locator('#st-ig .startup-picker-card[href="/startup/cafe"]').click();
  const pkg=page.locator("#startup-package");await pkg.waitFor();
  await pkg.locator("[name=item]").fill("로컬 설치 품목");await pkg.locator("[data-package-add] button").click();
  const row=pkg.locator("[data-item]").filter({hasText:"로컬 설치 품목"});
  await row.locator("[data-field=qty]").fill("2");await row.locator("[data-field=price]").fill("120000");
  assert.match(await pkg.locator("[data-package-total]").textContent(),/240,000/);
  await pkg.locator("[data-package-quote]").click();await page.locator("#q-q").waitFor({state:"attached"});
  assert.match(await page.locator("#q-q").inputValue(),/로컬 설치 품목 × 2/);
  pass("real deployed-build homepage -> industry picker -> editable package -> quote memo");
  await page.selectOption("#q-reg",{index:1});await page.fill("#q-gu","안양시");
  await page.fill("#q-name","로컬검사"); await page.fill("#q-tel","01000000000");
  await page.check("#q-ag");
  const waiting=page.waitForResponse(r=>r.url()===url+"/api/quote"&&r.request().method()==="POST");
  await page.locator("#q-f button[type=submit]").click();
  const received=await waiting;const payload=await received.json();
  assert.equal(received.status(),200,JSON.stringify(payload));assert.match(payload.no,/^SW-/);
  await page.waitForFunction(no=>document.body.innerText.includes(no),payload.no,{timeout:5000});
  const actual=(await q("select no,body,cat,user_id,channel from request"))[0];
  assert.equal(actual.no,payload.no);assert.match(actual.body,/로컬 설치 품목 × 2/);assert.equal(actual.cat,"equip");assert.equal(actual.channel,"quote");assert.equal(actual.user_id,null);
  assert.equal(await x("select count(*)::int from consent_record"),1);
  assert.equal(await x("select count(*)::int from request_item"),1);
  pass("real browser submits actual API; SQL persists exact package, consent, item, channel; receipt rendered");
  assert.equal(hooks.length,1);assert(!JSON.stringify(hooks).includes("01000000000")&&!JSON.stringify(hooks).includes("로컬검사")&&!JSON.stringify(hooks).includes("로컬 설치 품목"));
  assert.equal(await x("select count(*)::int from notify_job where status='failed'"),1);
  pass("mock webhook failure is recorded, receipt remains valid, notification has no contact or package details");
  const repeat=await page.evaluate(async b=>{const r=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});return r.json()},posted[0]);
  assert.equal(repeat.no,payload.no);assert.equal(repeat.dup,true);assert.equal(await x("select count(*)::int from request"),1);assert.equal(hooks.length,1);
  pass("identical browser retry returns same receipt and no duplicate request or notification");
  await exec("update notify_job set next_at=now()-interval '1 min' where status='failed'");
  failDelivery=false;
  const retry=await page.evaluate(async secret=>{const r=await fetch("/api/notify-retry",{headers:{Authorization:"Bearer "+secret}});return {status:r.status,body:await r.json()}},secret);
  assert.equal(retry.status,200);assert.equal(retry.body.sent,1,JSON.stringify(retry.body));assert.equal(hooks.length,2);
  assert.equal(await x("select count(*)::int from notify_job where status='sent'"),1);
  assert.deepEqual(errors,[]);
  pass("real retry API replays failed job once, confirms mock receipt, no browser JS errors");
  console.log("PASS",n,"browser/API/local SQL boundaries");
 }finally{if(browser)await browser.close();if(server)await new Promise(r=>server.close(r));await db.close();}
})().catch(e=>{console.error(e?.stack||e);process.exitCode=1});
