const assert=require("node:assert/strict");
const api=require("./api/kokoway.js");
Object.assign(process.env,{KOKOWAY_DB_URL:"https://example.invalid",KOKOWAY_DB_PUBLIC_KEY:"qa-public",KOKOWAY_DB_GATE:"qa-gate"});
let calls=[];
global.fetch=async(url,options)=>{calls.push({url,body:JSON.parse(options.body),headers:options.headers});return{ok:true,json:async()=>({rows:[]})}};
function invoke(op,data={},additional={}){let result;const res={setHeader(){},statusCode:0,end(x){result={status:this.statusCode,body:JSON.parse(x)}}};return Promise.resolve(api({method:"POST",headers:{host:"test.local","content-type":"application/json",...additional},body:{op,data}},res)).then(()=>result)}
(async()=>{
 for(const op of ["admin_moving_list","admin_moving_confirm","admin_moving_cancel"])assert.equal((await invoke(op)).status,401);
 assert.equal(calls.length,0);
 assert.equal((await invoke("moving_customer_list",{},{"origin":"https://other.invalid"})).status,403);
 for(const op of ["moving_partner_list","moving_partner_propose","moving_partner_cancel","moving_customer_list","moving_customer_agree","moving_customer_cancel"]){assert.equal((await invoke(op)).status,200);assert(calls.at(-1).url.endsWith("/hanport_moving_reservations"));assert.equal(calls.at(-1).body.p_op,op);assert.equal(calls.at(-1).headers.Authorization,undefined)}
 assert.equal((await invoke("admin_moving_confirm",{},{"cookie":"__Host-kokoway-admin=test-admin"})).status,200);assert.equal(calls.at(-1).headers.Authorization,"Bearer test-admin");
 assert.equal((await invoke("moving_customer_confirm")).status,400);
 console.log("PASS: known operations, no client admin confirmation, cookie forwarding, cross-origin deny, separate reservation RPC routing.");
})().catch(e=>{console.error(e);process.exitCode=1});
