"use strict";
(()=>{
const D=window.KWFitData?.categories;if(!D)return;
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const read=(k,def,local=false)=>{try{return JSON.parse((local?localStorage:sessionStorage).getItem(k))??def}catch{return def}};
const cat=document.body.dataset.service||(document.body.dataset.hub==="jobs"?"jobs":document.body.dataset.hub==="used"?"used":document.body.classList.contains("travel-page")?"benefits":document.querySelector("#community-app")?"community":null);
if(document.body.dataset.page==="request"){
 try{const p=read("kokoway.fit.reply.v1",null);sessionStorage.removeItem("kokoway.fit.reply.v1");const a=document.querySelector("#intake-form [name=reply_language]"),c=document.querySelector("#intake-form [name=category]");if(p&&a&&c&&c.value===p.category&&[...a.options].some(o=>o.value===p.code))a.value=p.code}catch{}return;
}
if(!D[cat])return;
const detail=!!document.body.dataset.service, data=D[cat], key="kokoway.fit.v1."+cat;
const lang=()=>["en","ko","vi"].includes(document.documentElement.lang)?document.documentElement.lang:"en";
const T=a=>a[{en:0,ko:1,vi:2}[lang()]];
const L=(en,ko,vi)=>T([en,ko,vi]);
const bi=a=>'<span class="fit-bi"><span>'+E(T(a))+'</span>'+(lang()!=="ko"?'<small lang="ko">'+E(a[1])+'</small>':"")+'</span>';
const regions={all:["All Korea / not sure","전국·미정","Toàn quốc / chưa rõ"],seoul:["Seoul","서울","Seoul"],busan:["Busan","부산","Busan"],daegu:["Daegu","대구","Daegu"],incheon:["Incheon","인천","Incheon"],gwangju:["Gwangju","광주","Gwangju"],daejeon:["Daejeon","대전","Daejeon"],ulsan:["Ulsan","울산","Ulsan"],sejong:["Sejong","세종","Sejong"],gyeonggi:["Gyeonggi","경기","Gyeonggi"],gangwon:["Gangwon","강원","Gangwon"],chungbuk:["Chungbuk","충북","Chungbuk"],chungnam:["Chungnam","충남","Chungnam"],jeonbuk:["Jeonbuk","전북","Jeonbuk"],jeonnam:["Jeonnam","전남","Jeonnam"],gyeongbuk:["Gyeongbuk","경북","Gyeongbuk"],gyeongnam:["Gyeongnam","경남","Gyeongnam"],jeju:["Jeju","제주","Jeju"]};
const group=r=>r==="all"?"unknown":r==="seoul"?"seoul":["gyeonggi","incheon"].includes(r)?"metro":"other";
const rg={seoul:["Seoul","서울","Seoul"],metro:["Gyeonggi / Incheon","경기·인천","Gyeonggi / Incheon"],other:["Other regions · confirm city","그 외 지역 · 시군 확인","Vùng khác · xác nhận thành phố"],unknown:["Area not verified","지역 미확인","Chưa xác minh khu vực"]};
const localeList=()=>window.KokoLocale?.locales||[{code:"en",name:"English",english:"English"},{code:"ko",name:"한국어",english:"Korean"},{code:"vi",name:"Tiếng Việt",english:"Vietnamese"}];
const localeDefault=()=>window.KokoLocale?.current()?.code||lang();
const life=read("kokoway.life.v3",{},true)||{}, previous=read(key,{})||{};
const state={region:Object.hasOwn(regions,previous.region)?previous.region:Object.hasOwn(regions,life.region)?life.region:"all",reply:typeof previous.reply==="string"?previous.reply:"",strict:previous.strict===true,q:typeof previous.q==="string"?previous.q.slice(0,80):"",fields:{},expanded:previous.expanded===true};
for(const f of data.fields){const v=previous.fields?.[f.id];state.fields[f.id]=Object.hasOwn(f.values,v)?v:cat==="internet"&&f.id==="included"&&Object.hasOwn(f.values,life.internet)?life.internet:""}
let offers=[], status="idle", generation=0, shown=4;
const selectedLang=()=>localeList().some(l=>l.code===state.reply)?state.reply:localeDefault();
const persist=()=>store(key,state);
const unselected=()=>L("Any / not sure","무관·미정","Bất kỳ / chưa rõ");
const opt=(v,label,current)=>'<option value="'+E(v)+'"'+(v===current?' selected':'')+'>'+E(label)+'</option>';
const labelOptions=(o,v,empty=true)=>(empty?opt("",unselected(),v):"")+Object.entries(o).map(([k,a])=>opt(k,T(a),v)).join("");
const included=()=>cat==="internet"&&state.fields.included==="included";
const money=v=>Number.isFinite(v)&&v>=0?new Intl.NumberFormat(lang()==="ko"?"ko-KR":lang()==="vi"?"vi-VN":"en-US",{style:"currency",currency:"KRW",maximumFractionDigits:0}).format(v):null;
const langName=code=>localeList().find(x=>x.code===code)?.name||code;
const verified=o=>o&&o.category===cat&&typeof o.id==="string"&&typeof o.title==="string"&&o.title.trim()&&typeof o.provider==="string";
function prefill(o){
 const lines=[data.name[1]+" / "+data.name[0],"지역 / Region: "+regions[state.region][1]+(lang()==="ko"?"":" ("+T(regions[state.region])+")"),"희망 상담 언어 / Language: "+langName(selectedLang())+" ("+selectedLang()+")"];
 for(const f of data.fields){const val=f.values[state.fields[f.id]];if(val)lines.push(f.label[1]+": "+val[1]+(lang()==="ko"?"":" / "+T(val)))}
 if(included())lines.push("집에 인터넷 포함: 신규가입 권유 제외 / Internet included: no new subscription recommendation.");
 if(o)lines.push("문의 상품 / Selected offer: "+String(o.title).slice(0,100)+" · "+String(o.provider).slice(0,100)+" · "+String(o.id).slice(0,40));
 const ok=store("kokoway.prefill",{category:cat,region:group(state.region),text:lines.join("\n").slice(0,950)});
 store("kokoway.fit.reply.v1",{category:cat,code:selectedLang()});
 return ok;
}
function matches(o){
 if(state.region!=="all"&&o.region!==group(state.region))return false;
 if(state.strict&&(!Array.isArray(o.languages)||!o.languages.includes(selectedLang())||!o.terms_verified_at))return false;
 if(state.q.trim()&&![o.title,o.provider,o.description,o.conditions].filter(v=>typeof v==="string").join(" ").toLocaleLowerCase().includes(state.q.trim().toLocaleLowerCase()))return false;
 return true;
}
function offer(o){
 const prices=[],monthly=money(o.monthly_krw),setup=money(o.setup_krw);
 if(["internet","mobile","rental"].includes(cat)&&o.terms_verified_at){
 if(monthly)prices.push(L("Monthly","월 요금","Mỗi tháng")+": "+monthly);
 if(setup)prices.push(L("Setup","설치·초기비","Phí ban đầu")+": "+setup);
 if(Number.isInteger(o.contract_months))prices.push(L("Contract","약정","Hợp đồng")+": "+o.contract_months+" "+L("months","개월","tháng"));
 }
 const checked=typeof o.verified_at==="string"&&/^\d{4}-\d{2}-\d{2}/.test(o.verified_at)?o.verified_at.slice(0,10):"";
 const labels=o.terms_verified_at&&Array.isArray(o.languages)&&o.languages.length?o.languages.map(langName).join(" · "):L("Ask provider about language","언어 지원 문의","Hỏi về ngôn ngữ");
 return '<article class="fit-offer"><div class="fit-offer-meta"><span>'+E(L("Reviewed listing","검수된 입점 정보","Tin đã duyệt"))+'</span><span>'+E(T(rg[o.region]||rg.unknown))+'</span></div><h3>'+E(o.title)+'</h3><p class="fit-provider">'+E(o.provider)+'</p><p>'+E(String(o.description||"").slice(0,500))+'</p>'+(prices.length?'<p class="fit-price">'+E(prices.join(" · "))+'</p>':"")+(o.terms_verified_at&&o.conditions?'<p>'+E(String(o.conditions).slice(0,600))+'</p>':"")+'<p class="fit-offer-meta">'+E(labels)+(checked?' · '+E(L("Checked","확인일","Ngày kiểm tra"))+" "+checked:"")+'</p><a class="fit-btn fit-offer-link" href="/request?category='+cat+'" data-fit-offer="'+E(o.id)+'">'+bi(["Ask about this service","이 서비스 상담하기","Hỏi về dịch vụ này"])+'</a></article>';
}
function draw(box){
 const list=box.querySelector(".fit-result-content");if(!list)return;
 if(included()){
 list.innerHTML='<div class="fit-empty fit-good"><strong>'+E(L("Internet is already included","인터넷이 이미 포함되어 있어요","Internet đã bao gồm"))+'</strong><p>'+E(L("We do not suggest a new subscription. Ask the landlord about access, speed or extra fees. Consultation is available for help with the existing connection.","신규 가입을 권유하지 않습니다. 집주인에게 사용 방법·속도·추가 비용을 확인하세요. 기존 인터넷 이용 상담은 가능합니다.","Không đề xuất hợp đồng mới. Hỏi chủ nhà cách sử dụng, tốc độ và phụ phí. Có thể yêu cầu hỗ trợ kết nối hiện tại."))+'</p></div>';return;
 }
 if(status==="loading"||status==="idle"){list.innerHTML='<div class="fit-empty">'+E(L("Loading approved partner listings…","검수된 입점 상품 조회 중…","Đang tải tin đã duyệt…"))+'</div>';return}
 if(status==="failed"){list.innerHTML='<div class="fit-empty"><strong>'+E(L("Could not load listings","입점 상품을 불러오지 못했습니다","Không tải được tin"))+'</strong><p>'+E(L("You can retry or continue with a consultation.","다시 조회하거나 맞춤 상담을 이용하세요.","Thử lại hoặc tiếp tục tư vấn."))+'</p><button class="fit-btn fit-secondary" type="button" data-fit-action="retry">'+bi(["Retry","다시 조회","Thử lại"])+'</button></div>';return}
 const found=offers.filter(matches);
 if(!found.length){list.innerHTML='<div class="fit-empty"><strong>'+E(offers.length?L("No listings match these search filters","검색 조건에 맞는 입점 정보가 없습니다","Không có tin phù hợp"):L("No verified listings published yet","현재 공개된 검수 상품이 없습니다","Chưa có tin đã duyệt được công bố"))+'</strong><p>'+E(L("Send your conditions to KokoWay for review; no booking or availability is guaranteed.","희망 조건을 코코웨이에 상담으로 전달할 수 있습니다. 거래·예약·이용 가능 여부는 확정되지 않습니다.","Gửi điều kiện cho KokoWay xem xét; chưa đảm bảo đặt chỗ hoặc dịch vụ."))+'</p>'+(offers.length?'<button class="fit-btn fit-secondary" type="button" data-fit-action="clear-search">'+bi(["Clear search filters","검색 조건 초기화","Xóa bộ lọc"])+'</button>':"")+'</div>';return}
 list.innerHTML='<p class="fit-count">'+E(L(found.length+" results",found.length+"개 결과",found.length+" kết quả"))+'</p><div class="fit-offer-grid">'+found.slice(0,shown).map(offer).join("")+'</div>'+(shown<found.length?'<button class="fit-btn fit-secondary fit-more" type="button" data-fit-action="more">'+bi(["Show more","더 보기","Xem thêm"])+'</button>':"");
}
async function load(){if(!detail)return;const g=++generation;status="loading";const box=document.querySelector("#kw-fit");if(box)draw(box);
 try{const r=await fetch("/api/kokoway",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"catalog_compare",data:{category:cat}}),cache:"no-store",credentials:"same-origin"});const j=await r.json();if(!r.ok||!Array.isArray(j.data))throw Error();if(g!==generation)return;offers=j.data.filter(verified);status="ready"}catch{if(g!==generation)return;offers=[];status="failed"}const current=document.querySelector("#kw-fit");if(current)draw(current)
}
function render(box){
 box.dataset.lang=lang();box.dataset.locale=localeDefault();
 const select=(name,label,options)=>'<label class="fit-label">'+bi(label)+'<select data-fit-field="'+name+'">'+options+'</select></label>';
 const localeOptions=localeList().map(l=>opt(l.code,l.name,selectedLang())).join("");
 box.innerHTML='<div class="fit-head"><h2 id="kw-fit-title">'+bi(["Find what suits you","나에게 맞는 조건으로 찾기","Tìm theo nhu cầu của bạn"])+'</h2><p>'+E(L("Choose what matters to you. You can skip any question; no private information is needed.","외국인에게 필요한 조건만 선택하세요. 모르는 항목은 건너뛰어도 됩니다.","Chọn các điều kiện quan trọng. Có thể bỏ qua; không cần thông tin riêng tư."))+'</p></div><div class="fit-fields">'+select("region",["Your area","희망 지역","Khu vực"],labelOptions(regions,state.region,false))+select("reply",["Preferred consultation language","희망 상담 언어","Ngôn ngữ tư vấn"],localeOptions)+data.fields.map(f=>select(f.id,f.label,labelOptions(f.values,state.fields[f.id]))).join("")+'</div><div class="fit-actions"><a class="fit-btn fit-primary" href="/request?category='+cat+'" data-fit-action="consult">'+bi(["Continue to personalized consultation","내 조건으로 맞춤 상담하기","Tiếp tục tư vấn theo nhu cầu"])+'</a><button type="button" class="fit-btn fit-secondary" data-fit-action="reset">'+bi(["Reset conditions","조건 초기화","Đặt lại điều kiện"])+'</button></div><p class="fit-form-note">'+E(L("Your selections stay in this session. Nothing is submitted until you review and consent on the request page. Language support varies.","선택은 이 브라우저 세션에만 저장됩니다. 상담 화면에서 내용을 확인하고 동의한 후 접수됩니다. 언어 지원은 별도 확인이 필요합니다.","Lựa chọn chỉ lưu trong phiên này. Chỉ gửi sau khi xem và đồng ý trên trang tư vấn. Hỗ trợ ngôn ngữ cần xác nhận."))+'</p><p class="fit-local-status" role="status"></p>'+
 '<details class="fit-phrase"'+(state.expanded?' open':'')+'><summary>'+bi(["Useful Korean question","바로 쓸 수 있는 한국어 문장","Câu tiếng Hàn hữu ích"])+'</summary>'+(lang()==="ko"?"":'<p>'+E(T(data.question))+'</p>')+'<div class="fit-phrase-inner"><strong lang="ko">'+E(data.question[1])+'</strong><button type="button" class="fit-btn fit-secondary" data-fit-action="copy">'+E(L("Copy","복사","Sao chép"))+'</button></div><p class="fit-copy-status" role="status"></p></details>'+
 (detail?'<div class="fit-results"><h3>'+bi(["Approved local services","검수된 입점 상품·서비스","Dịch vụ đã duyệt"])+'</h3><p class="fit-form-note">'+E(L("Search actual published listings by registered regional group, keyword and verified language. Other selected conditions are sent for consultation, not guaranteed listing matches.","공개 승인된 상품을 등록 광역권·검색어·검증된 언어로 찾습니다. 나머지 희망 조건은 상담에 전달되며 일치 상품을 보장하지 않습니다.","Tìm tin đã công bố theo vùng, từ khóa và ngôn ngữ đã xác minh. Điều kiện khác được gửi để tư vấn, không đảm bảo phù hợp."))+'</p><div class="fit-search"><label class="fit-label">'+bi(["Search listing text","상품명·업체·내용 검색","Tìm tên dịch vụ / đơn vị / nội dung"])+'<input type="search" maxlength="80" data-fit-query value="'+E(state.q)+'" placeholder="'+E(L("e.g. studio, SIM, moving","예: 원룸, 유심, 포장이사","Ví dụ: studio, SIM, chuyển nhà"))+'"></label><label class="fit-check"><input type="checkbox" data-fit-strict '+(state.strict?'checked':'')+'>'+bi(["Only listings with verified support for my language","희망 언어 지원이 확인된 상품만","Chỉ tin đã xác minh ngôn ngữ của tôi"])+'</label></div><div class="fit-result-content" aria-live="polite"></div></div>':"");
 if(detail)draw(box);
}
function apply(){
 const hero=document.querySelector(".detail-hero,.kw-hub-hero,.community-hero,.travel-hero");if(!hero)return;
 let box=document.querySelector("#kw-fit");if(!box){box=document.createElement("section");box.id="kw-fit";box.className="kw-fit";box.dataset.noBilingual="";box.setAttribute("aria-labelledby","kw-fit-title");hero.insertAdjacentElement("afterend",box)}
 if(box.dataset.lang!==lang()||box.dataset.locale!==localeDefault())render(box);
}
document.addEventListener("change",ev=>{
 const a=ev.target,box=a.closest("#kw-fit");if(!box)return;
 const k=a.dataset.fitField;if(k){if(k==="region"&&Object.hasOwn(regions,a.value))state.region=a.value;else if(k==="reply"&&localeList().some(l=>l.code===a.value))state.reply=a.value;else if(data.fields.some(f=>f.id===k&&(!a.value||Object.hasOwn(f.values,a.value))))state.fields[k]=a.value;persist();shown=4;draw(box)}
 if(a.matches("[data-fit-strict]")){state.strict=a.checked;persist();shown=4;draw(box)}
});
document.addEventListener("input",ev=>{if(ev.target.matches("#kw-fit [data-fit-query]")){state.q=ev.target.value.slice(0,80);shown=4;persist();draw(ev.target.closest("#kw-fit"))}});
document.addEventListener("toggle",ev=>{if(ev.target.matches?.("#kw-fit .fit-phrase")){state.expanded=ev.target.open;persist()}},true);
document.addEventListener("click",async ev=>{
 const a=ev.target.closest("#kw-fit [data-fit-action],#kw-fit [data-fit-offer]");if(!a)return;const box=a.closest("#kw-fit"),act=a.dataset.fitAction;
 if(act==="consult"||a.dataset.fitOffer){const o=a.dataset.fitOffer?offers.find(v=>v.id===a.dataset.fitOffer):null;if((a.dataset.fitOffer&&!o)||!prefill(o)){ev.preventDefault();box.querySelector(".fit-local-status").textContent=L("Could not prepare these conditions. Enable session storage and retry.","조건을 준비하지 못했습니다. 브라우저 저장을 허용하고 다시 시도하세요.","Không chuẩn bị được điều kiện. Bật lưu phiên và thử lại.")}return}
 if(act==="reset"){state.region="all";state.reply="";state.strict=false;state.q="";state.fields=Object.fromEntries(data.fields.map(f=>[f.id,""]));shown=4;persist();render(box);box.querySelector("[data-fit-field=region]").focus()}
 else if(act==="clear-search"){state.region="all";state.strict=false;state.q="";shown=4;persist();render(box);box.querySelector("[data-fit-query]").focus()}
 else if(act==="more"){shown+=4;draw(box)}
 else if(act==="retry")load();
 else if(act==="copy"){try{await navigator.clipboard.writeText(data.question[1]);box.querySelector(".fit-copy-status").textContent=L("Copied Korean text.","한국어 문장을 복사했습니다.","Đã sao chép tiếng Hàn.")}catch{box.querySelector(".fit-copy-status").textContent=L("Copy unavailable. Select the text manually.","복사할 수 없습니다. 문장을 직접 선택하세요.","Không sao chép được. Chọn câu thủ công.")}}
});
new MutationObserver(apply).observe(document.body,{childList:true,subtree:true});
document.addEventListener("kw:locale",apply);apply();if(detail)load();
})();
