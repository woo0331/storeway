/* HANPORT private preview fixture only. All entries are fictional. No database access. */
(()=>{"use strict";
const host=location.hostname;
const allowed=host==="localhost"||host==="127.0.0.1"||/^storeway-[a-z0-9-]+-woo0331s-projects\.vercel\.app$/i.test(host);
if(!allowed)return;
const key="hanport.preview-demo.hide.v1";
let hidden=false;try{hidden=localStorage.getItem(key)==="1"}catch{}
const areas=["seoul","gyeonggi","incheon","busan","daegu","daejeon","gwangju","ulsan","jeju","gangwon"];
const primary={internet:"speed",mobile:"sim",rental:"appliance",moving:"move",home:"housing",car:"use",jobs:"job",visa:"task",shopping:"product",used:"item",community:"activity",benefits:"benefit",health:"facility",transit:"transport",education:"course",banking:"institution",food:"shop",neighborhood:"local",travel:"trip"};
const perPrice={moving:90000,car:55000,visa:45000,shopping:12000,used:25000,community:5000,benefits:3000,transit:10000,education:80000,food:9000,neighborhood:25000,travel:40000,mobile:18000};
const monthly={internet:22000,mobile:15000,rental:19000,home:350000,education:90000};
const extra={moving:{price_krw:90000},home:{deposit_krw:3000000,maintenance_krw:45000,broker_krw:100000,other_krw:0,min_days:7,max_days:365,weekly_krw:180000,nightly_krw:45000,station_walk_min:8},jobs:{salary_krw:2300000,hourly_krw:11000,hours_week:40,housing_cost_krw:0},mobile:{data_gb:10,valid_days:30},internet:{cancel_krw:40000},rental:{visit_cycle_months:3,cancel_krw:40000,return_krw:15000},car:{deposit_krw:100000,deductible_krw:200000,mileage_km:10000},shopping:{delivery_krw:3000,delivery_days:3,return_days:7},used:{delivery_krw:5000},community:{capacity:15},benefits:{discount_pct:10},education:{weeks:8},food:{delivery_krw:3000},travel:{duration_hours:4,group_size:8}};
const varies=new Set(["speed","sim","appliance","move","housing","use","job","task","product","item","activity","benefit","facility","transport","course","institution","shop","local","trip","packing","lease","furniture","activation","work","pay_unit","consult_mode","delivery","handover","format","schedule","cuisine","redemption","condition","unit","hours","level"]);
const textFor=(lang,ko,en,vi)=>lang==="ko"?ko:lang==="vi"?vi:en;
const samplePhoto=(cat,s)=>cat==="moving"?({small:"smallmove",full:"fullmove",clean:"cleaning"}[s.move]||cat):cat==="home"?({studio:"studio",apartment:"apartment",share:"shortstay"}[s.housing]||cat):cat==="travel"?({stay:"stay",tour:"jeju",activity:"activity"}[s.trip]||cat):cat;
function rows(cat,schema,name,translate,locale){
 if(hidden||!Object.hasOwn(primary,cat))return [];
 const now=new Date().toISOString(), field=schema.find(f=>f.id===primary[cat]);
 const opts=field?Object.keys(field.options||{}):[];
 return Array.from({length:10},(_,i)=>{
  const n=String(i+1).padStart(2,"0"),province=areas[i],specs={};
  for(const f of schema){
   if(f.kind==="enum"){
    const values=Object.keys(f.options||{});
    if(!values.length)continue;
    if(f.id==="province"){specs[f.id]=province;continue}
    // Avoid falsely associating a fictional provider with an actual carrier, brand, license or public institution.
    if(["carrier","brand"].includes(f.id)&&values.includes("other")){specs[f.id]="other";continue}
    if(f.id==="source_kind"){specs[f.id]=values.includes("partner")?"partner":values[0];continue}
    if(f.id==="qualification"){specs[f.id]=values.includes("information")?"information":values[0];continue}
    specs[f.id]=values[varies.has(f.id)?i%values.length:(i+1)%values.length];
   }else if(f.kind==="number"){
    let v=extra[cat]?.[f.id];
    if(f.id==="price_krw"&&perPrice[cat]!=null)v=perPrice[cat]*(1+i/5);
    if(v!=null)specs[f.id]=Math.min(f.max,Math.max(0,Math.round(v)));
   }
  }
  if(cat==="car"){const u=specs.use;specs.price_unit=({rental:"day",long:"month",buy:"sale",airport:"trip",academy:"session",repair:"service",moto:"day"}[u])||"day";if(u==="buy")specs.price_krw=6500000+i*450000;else if(u==="long")specs.price_krw=300000+i*30000}
  if(cat==="health")specs.department=specs.facility==="pharmacy"?"pharmacy":(i%2?"dental":"general");
  if(cat==="banking"){specs.institution="support";specs.information=i%2?"remittance":"account"}
  const option=field?.options?.[specs[field.id]]||name;
  const label=translate(option)||name[0],category=translate(name)||name[0];
  const desc=textFor(locale,"화면 검수용 가상 업체입니다. 가격·지역·조건은 예시이며 실제 계약이 불가능합니다.","Fictional preview provider. Prices, regions and conditions are illustrative; no actual transactions.","Đơn vị giả lập để xem thử. Giá, khu vực và điều kiện chỉ là ví dụ; không thể giao dịch.");
  return {id:"hp-demo-"+cat+"-"+n,category:cat,demo:true,demo_photo:"/assets/editorial-"+samplePhoto(cat,specs)+".webp",title:"DEMO "+n+" · "+label,provider:"DEMO "+n+" · "+category,description:desc,conditions:desc,region:province==="seoul"?"seoul":["gyeonggi","incheon"].includes(province)?"metro":"other",verified_at:now,terms_verified_at:now,languages:["ko","en",i%2?"vi":"zh-CN"],copy_lang:locale,monthly_krw:monthly[cat]==null?null:monthly[cat]+i*(cat==="home"?40000:3000),setup_krw:["internet","mobile","rental"].includes(cat)?i*5000:null,contract_months:["internet","mobile","rental"].includes(cat)?[1,12,24,36][i%4]:null,specs};
 });
}
function mount(){
 if(!document.body||document.getElementById("hp-demo-banner"))return;
 const section=document.createElement("section");section.id="hp-demo-banner";section.setAttribute("aria-label","Fictional preview data");section.style.cssText="position:relative;z-index:5;display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;padding:10px 15px;background:#102b49;color:white;text-align:center;font:600 13px/1.5 system-ui,sans-serif;overflow-wrap:anywhere";
 const label=document.createElement("span");
 label.textContent=hidden?"HANPORT DEMO · 임시 업체 전체 숨김 / Samples hidden":"HANPORT DEMO · 19개 × 10개 가상 업체 (실제 입점·가격 아님) / Fictional data only";
 const button=document.createElement("button");button.type="button";button.id="hp-demo-toggle";button.textContent=hidden?"전체 샘플 다시 표시 / Show samples":"전체 샘플 숨기기 / Hide samples";button.style.cssText="min-height:44px;border:1px solid #c7d6e7;border-radius:8px;padding:8px 13px;background:#fff;color:#102b49;font:700 12px system-ui,sans-serif;cursor:pointer";button.onclick=()=>{try{localStorage.setItem(key,hidden?"0":"1");location.reload()}catch{label.textContent="브라우저 저장소를 사용할 수 없습니다 / Storage unavailable"}};
 section.append(label,button);document.body.prepend(section);
}
window.HPProviderDemo={rows,hidden,mount};
document.addEventListener("DOMContentLoaded",mount,{once:true});
if(document.readyState!=="loading")mount();
// Never navigate to any real intake, partner, checkout, listing or auth flow from the demo.
document.addEventListener("click",event=>{
 const a=event.target.closest?.("a[href]");if(!a)return;let u;try{u=new URL(a.href,location.href)}catch{return}
 if(u.origin===location.origin&&/^\/(?:ko\/|vi\/)?(?:request|partner-studio|partner-review|partner-launch|account|admin|listing|storefront|checkout)(?:\/|$)/.test(u.pathname)){event.preventDefault();event.stopImmediatePropagation();const b=document.querySelector("#hp-demo-banner span");if(b)b.textContent="DEMO · 실제 신청·거래는 비활성화되어 있습니다 / No live requests or transactions";}
},true);
})();
