"use strict";
(()=>{
const lang=()=>document.documentElement.lang, L=(en,ko,vi)=>window.HPDetailText?.from([en,ko,vi],lang()==="ko"?ko:lang()==="vi"?vi:en)??(lang()==="ko"?ko:lang()==="vi"?vi:en);
const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
const uuid=x=>typeof x==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
const validPhoto=x=>typeof x==="string"&&x.length>=100&&x.length<=80000&&/^\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(x);
const api=async(op,data)=>{let r=await fetch("/api/kokoway",{method:"POST",headers:{"Content-Type":"application/json"},credentials:"same-origin",cache:"no-store",body:JSON.stringify({op,data}),signal:AbortSignal.timeout(15000)}),j=await r.json();if(!r.ok)throw Error(j.error||"unavailable");return j.data};
const money=x=>Number.isFinite(x)&&x>=0?"₩"+x.toLocaleString("ko-KR"):null;
const localeName=x=>window.KokoLocale?.locales?.find(l=>l.code===x)?.name||x;
let waiting=new Set(),pending=false,cache=new Map(),tracked=new WeakSet();
function draw(card,data,failed=false){
 if(!card.isConnected)return;
 let box=card.querySelector(":scope > .kw-offer-trust");if(!box){box=el("div","kw-offer-trust");card.prepend(box)}
 box.replaceChildren();
 if(data&&validPhoto(data.jpeg)){let fig=el("figure","kw-offer-photo"),img=el("img");img.alt=L("Photo reviewed by the operations team","운영자가 검수한 상품 사진","Ảnh sản phẩm đã duyệt");img.loading="lazy";img.decoding="async";img.src="data:image/jpeg;base64,"+data.jpeg;img.onerror=()=>fig.replaceChildren(el("small","",L("Photo unavailable","사진 조회 불가","Không tải được ảnh")));fig.append(img,el("figcaption","",L("Reviewed photo","검수 사진","Ảnh đã duyệt")+(data.photo_checked_at?" · "+String(data.photo_checked_at).slice(0,10):"")));box.append(fig)}
 const facts=el("div","kw-offer-facts");
 if(failed){facts.append(el("span","",L("Additional verification unavailable","추가 검수 정보 확인 불가","Không tải được xác minh bổ sung")))}
 else if(!data){facts.append(el("span","",L("Listing no longer verified · please refresh","공개 상태 재확인 필요 · 새로고침","Cần kiểm tra lại tin · làm mới")))}
 else{
  facts.append(el("span","kw-fact-ok",L("Operator reviewed","운영 검수","Đã duyệt")));
  if(!validPhoto(data.jpeg))facts.append(el("span","",L("No reviewed photo","검수 사진 미등록","Chưa có ảnh đã duyệt")));
  facts.append(el("span",data.partner_ready?"kw-fact-ok":"",data.partner_ready?L("Partner connection enabled · conditions apply","업체 연결 준비 · 조건 확인","Có thể kết nối · cần xác nhận"):L("Ask HANPORT · partner availability unconfirmed","한포트 상담 · 업체 가능 여부 확인","Hỏi HANPORT · chưa xác nhận đối tác")));
  if(Number.isInteger(data.review_count)&&data.review_count>=3&&Number.isFinite(Number(data.review_score))&&Number(data.review_score)>=1&&Number(data.review_score)<=5)facts.append(el("span","",L("Provider rating","업체 거래 후기","Đánh giá nhà cung cấp")+" "+Number(data.review_score).toFixed(1)+"/5 ("+data.review_count+")"));
  else facts.append(el("span","",L("Not enough verified reviews","검증 거래 후기 집계 전","Chưa đủ đánh giá đã xác minh")));
  if(!card.matches(".fit-offer")&&data.terms_verified_at){
   let details=[];const m=money(data.monthly_krw),s=money(data.setup_krw);
   if(m)details.push(L("Monthly","월 요금","Phí tháng")+" "+m);if(s)details.push(L("Setup","초기비","Phí đầu")+" "+s);
   if(Number.isInteger(data.contract_months))details.push(L("Contract","약정","Hợp đồng")+" "+data.contract_months+" "+L("months","개월","tháng"));
   if(Array.isArray(data.languages)&&data.languages.length)details.push(L("Languages","지원 언어","Ngôn ngữ")+": "+data.languages.map(localeName).join(" · "));
   if(details.length)box.append(el("p","kw-offer-terms",details.join(" | ")));
  }
 }
 box.append(facts);
}
async function flush(){pending=false;let cards=[...waiting];waiting.clear();let ids=[...new Set(cards.map(c=>c.dataset.kwOfferId))];for(let i=0;i<ids.length;i+=8){let batch=ids.slice(i,i+8);try{const data=await api("offer_cards",{ids:batch});if(!Array.isArray(data))throw Error();for(let id of batch)cache.set(id,{data:data.find(x=>x.id===id)||null,at:Date.now()});}catch{for(let id of batch)cache.set(id,{failed:true,at:Date.now()})}for(let c of cards.filter(c=>batch.includes(c.dataset.kwOfferId))){const v=cache.get(c.dataset.kwOfferId);draw(c,v.data,v.failed)}}}
function queue(card){const id=card.dataset.kwOfferId,v=cache.get(id);if(v&&Date.now()-v.at<60000){draw(card,v.data,v.failed);return}waiting.add(card);if(!pending){pending=true;setTimeout(flush,35)}}
const io="IntersectionObserver" in window?new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);queue(e.target)}},{rootMargin:"180px"}):null;
function scan(){for(const card of document.querySelectorAll("[data-kw-offer-id]")){if(!uuid(card.dataset.kwOfferId)||tracked.has(card))continue;tracked.add(card);if(io)io.observe(card);else queue(card)}}
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});document.addEventListener("kw:locale",()=>{for(const c of document.querySelectorAll("[data-kw-offer-id]")){const v=cache.get(c.dataset.kwOfferId);if(v)draw(c,v.data,v.failed)}scan()});scan();
window.KWOfferCards={api,validPhoto};
})();
