const assert=require('node:assert/strict'),api=require('./api/kokoway.js'),cron=require('./api/kw-maintenance.js');
Object.assign(process.env,{KOKOWAY_DB_URL:'https://example.invalid',KOKOWAY_DB_PUBLIC_KEY:'qa-public',KOKOWAY_DB_GATE:'qa-gate',CRON_SECRET:'qa-cron'});delete process.env.HANPORT_TRANSLATION_ENABLED;
let calls=[],failMarket=false,failSource=false,invalidAI=false;global.fetch=async(url,opt)=>{calls.push({url,headers:opt.headers,body:JSON.parse(opt.body)});if(url.includes('ai-gateway.vercel.sh'))return{ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(invalidAI?{title:'missing'}:{title:'QA',description:'QA details',conditions:'QA terms'})}}]})};if(JSON.parse(opt.body).p_op==='market_translation_source'){if(failSource)return{ok:false,status:403,json:async()=>({message:'forbidden'})};return{ok:true,json:async()=>({source:'ko',target:'en',text:{title:'QA',description:'QA details',conditions:'QA terms'}})}};if(failMarket&&url.endsWith('kokoway_market_hub'))return{ok:false,json:async()=>({message:'error'})};return{ok:true,json:async()=>({ok:true})}};
const h={host:'test.local','content-type':'application/json'},admin={...h,cookie:'__Host-kokoway-admin=qa'};
async function invoke(handler,method,headers,body){let result;await handler({method,headers,body},{setHeader(){},end(x){result={status:this.statusCode,body:JSON.parse(x)}}});return result}
const post=(op,data={},headers=h)=>invoke(api,'POST',headers,{op,data});
(async()=>{assert.equal((await post('admin_market_dashboard')).status,401);assert.equal((await post('admin_market_profile_review')).status,401);assert.equal((await post('market_maintenance')).status,400);assert.equal((await post('market_translation_source')).status,400);assert.equal(calls.length,0);
 assert.equal((await post('market_translate',{title:'QA'})).body.data.mode,'manual');assert.equal(calls.length,0);
 process.env.HANPORT_TRANSLATION_ENABLED='true';process.env.AI_GATEWAY_API_KEY='mock-test-only';failSource=true;
 assert.equal((await post('market_translate',{})).status,403);assert(!calls.some(c=>c.url.includes('ai-gateway.vercel.sh')));
 failSource=false;assert.equal((await post('market_translate',{})).body.data.mode,'draft');assert.equal(calls.at(-2).body.p_op,'market_translation_source');assert(calls.at(-1).url.includes('ai-gateway.vercel.sh'));
 invalidAI=true;assert.equal((await post('market_translate',{})).body.data.mode,'manual');delete process.env.HANPORT_TRANSLATION_ENABLED;delete process.env.AI_GATEWAY_API_KEY;
 assert.equal((await post('market_detail',{id:'QA'})).status,200);assert(calls.at(-1).url.endsWith('kokoway_market_hub'));
 assert.equal((await post('submit',{offer_id:'qa'})).status,200);assert.equal(calls.at(-1).body.p_op,'market_submit');
 assert.equal((await post('submit',{})).status,200);assert(calls.at(-1).url.endsWith('kokoway_dispatch'));
 assert.equal((await post('admin_market_dashboard',{},admin)).status,200);assert.equal(calls.at(-1).headers.Authorization,'Bearer qa');
 assert.equal((await post('market_detail',{}, {...h,origin:'https://other.invalid'})).status,403);
 assert.equal((await invoke(cron,'GET',{authorization:'Bearer wrong'})).status,401);
 assert.equal((await invoke(cron,'GET',{authorization:'Bearer qa-cron'})).status,200);assert.deepEqual(calls.slice(-6).map(c=>c.body.p_op),['plus_maintenance','market_maintenance','daily_maintenance','club_maintenance','maintenance','engagement_maintenance']);
 failMarket=true;assert.equal((await invoke(cron,'GET',{authorization:'Bearer qa-cron'})).status,503);
 console.log('PASS: marketplace RPC scope, legacy compatibility, consented source routing, disabled translation, cron five-part success/failure, auth and Origin.');
})().catch(e=>{console.error(e);process.exitCode=1})
