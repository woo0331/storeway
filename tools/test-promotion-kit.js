// Run locally without network access. Account and generation providers are replaced.
const assert = require("node:assert/strict");
let signed=false, shop={}, calls=0;
require("../api/_auth").session=async()=>({ok:signed,sub:"account"});
require("../api/_db").dbCallService=async(fn,{who,action,payload})=>{
  assert.equal(who,"account");
  if(action==="save")shop={profile:payload};
  if(action==="claim"&&shop.profile.consent&&!shop.result)shop.lease="pending";
  if(action==="finish")shop.result=payload.result;
  if(action==="delete")shop={};
  return {ok:true,data:shop};
};
const api=require("../api/_my_shop");
process.env.OPENAI_API_KEY="fake-test";
process.env.STOREWAY_MARKETING_AI="1";
global.fetch=async(url,opts)=>{
  calls++;
  const body=JSON.parse(opts.body);
  assert(!body.store&&!opts.body.includes("PRIVATE"));
  const obj=Object.fromEntries(body.response_format.json_schema.schema.required.map(key=>[key,"mock-"+key]));
  return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(obj)}}]})};
};
const send=(action,profile)=>api({method:"POST",headers:{"content-type":"application/json"},body:{action,profile,who:"invalid"}},
  {setHeader(){},status(status){return {json:body=>({status,body})}}});
(async()=>{
  const p={name:"카페",area:"안양",ind:"cafe",records:"PRIVATE"};
  assert.equal((await send("generate")).status,401);
  signed=true;
  assert.equal((await send("save",{})).status,400);
  await send("save",p);
  assert.equal((await send("generate")).status,409);
  assert.equal(calls,0);
  await send("save",{...p,consent:true});
  assert.equal((await send("generate")).body.result.posts.length,8);
  await send("generate");
  assert.equal(calls,1);
  assert.equal((await send("delete")).status,200);
  console.log("PASS mock account, consent, eight posts, cache, deletion");
})().catch(e=>{console.error(e);process.exitCode=1});
