const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs");
const doc={documentElement:{lang:"ko"},addEventListener(){}};
const window={KokoLocale:{current:()=>({code:doc.documentElement.lang})}};
const ctx=vm.createContext({window,document:doc,Intl,Date,console});
for(const name of ["hp-moving-locales.js","hp-moving-flow.js"])vm.runInContext(fs.readFileSync("public/assets/"+name,"utf8"),ctx);
const flow=window.HPMovingFlow,regions={all:["All","전체","Tất cả"],seoul:["Seoul","서울","Seoul"],gyeonggi:["Gyeonggi","경기","Gyeonggi"]};
const T=a=>a[doc.documentElement.lang==="ko"?1:doc.documentElement.lang==="vi"?2:0];
assert.equal(Object.keys(window.HPMovingLocales.packs).length,28);
assert.equal(window.HPMovingLocales.keys.length,24);
for(const code of ["ko","en","vi",...Object.keys(window.HPMovingLocales.packs)]){
 doc.documentElement.lang=code;let markup=flow.render({T,regions});assert(markup.includes('type="date"')&&markup.includes('data-hp-moving="destination"')&&markup.includes('data-hp-moving="time"'));if(window.HPMovingLocales.packs[code]){assert(markup.includes(window.HPMovingLocales.packs[code]["Preferred moving / cleaning date"]));assert(markup.includes(window.HPMovingLocales.packs[code]["Furniture lift needed"]));assert(markup.includes(window.HPMovingLocales.packs[code]["Studio / one room"]));}
}
doc.documentElement.lang="ko";flow.render({T,regions});
const tomorrow=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date(Date.now()+86400000));
const make=(key,value)=>({dataset:{hpMoving:key},value,checkValidity:()=>true,reportValidity(){}});
const fields=[make("date",tomorrow),make("time","morning"),make("destination","gyeonggi"),make("home","studio"),make("access","stairs"),make("arrival","elevator")];
const box={querySelectorAll:()=>fields};
assert(flow.capture(box));let lines=flow.lines(false);assert(lines.some(x=>x.includes(tomorrow)));assert(lines.some(x=>x.includes("경기")));assert(lines.some(x=>x.includes("계단")));
assert(!flow.lines(true).some(x=>x.includes("도착")));
fields[0].value="2000-01-01";assert.equal(flow.capture(box,false),false);fields[0].value="";assert(flow.capture(box));assert(flow.lines().some(x=>x.includes("미정")));
flow.reset();assert(!flow.lines().some(x=>x.includes("경기")));
console.log("PASS moving flow: 31 language render paths, optional calendar, past date rejection, selected conditions, clean-only omission, reset.");
