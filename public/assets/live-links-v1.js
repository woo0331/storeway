"use strict";
(()=>{
const root=location.pathname.replace(/\.html$/,""), category=root.startsWith("/services/")?root.split("/").pop():null;
const where=root==="/partners"?"partner":root==="/my-plans"?"plans":category?"category":"home";
const L=(a,b,c)=>({en:a,ko:b,vi:c}[document.documentElement.lang]||a);
function apply(){
 const main=document.querySelector("main");if(!main)return;
 let box=document.querySelector("#live-intake-banner");const lang=document.documentElement.lang||"en";
 if(!box){box=document.createElement("section");box.id="live-intake-banner";box.className="live-shell "+(where==="home"?"wrap":"");const target=where==="home"?document.querySelector(".top"):where==="category"?document.querySelector(".detail-hero"):main.firstElementChild;if(target&&target.parentElement)target.insertAdjacentElement("afterend",box);else main.prepend(box)}
 if(box.dataset.lang!==lang){
  box.dataset.lang=lang;
  const title=where==="partner"?L("Ready to apply as a partner?","실제 제휴 신청하기","Sẵn sàng đăng ký đối tác?"):where==="plans"?L("Check your submitted requests","실제 상담 진행 현황을 확인하세요","Kiểm tra yêu cầu đã gửi"):L("Need help with this service?","코코웨이 무료 상담 접수","Cần hỗ trợ dịch vụ này?");
  const desc=L("Send a consultation request and check replies in your private inbox. No payment or personal documents required.","상담을 실제 접수하고 비공개 조회키로 답변을 확인하세요. 결제·신분증 정보는 필요하지 않습니다.","Gửi yêu cầu tư vấn và xem phản hồi trong hộp thư riêng. Không cần thanh toán hay giấy tờ.");
  box.replaceChildren();
  const copy=document.createElement("div"),h=document.createElement("strong"),p=document.createElement("p");h.textContent=title;p.textContent=desc;copy.append(h,p);
  const links=document.createElement("div");links.className="live-shell-links";
  const a=document.createElement("a");a.className="live-link";a.href=where==="partner"?"/request?kind=partner":"/request"+(category?"?category="+encodeURIComponent(category):"");a.textContent=where==="partner"?L("Apply to partner","제휴 신청","Đăng ký đối tác"):L("Request consultation","상담 신청","Gửi yêu cầu");
  a.addEventListener("click",()=>{if(category){try{const form=document.querySelector("#request-form");if(form){const lines=[];for(const s of form.querySelectorAll("select")){const label=s.closest("label")?.querySelector(".kw-bi-primary")?.textContent||s.closest("label")?.querySelector("span")?.textContent||s.id;const option=s.selectedOptions[0];const value=option?.dataset.kwBiOriginal||option?.textContent;if(value)lines.push(label+": "+value)};sessionStorage.setItem("kokoway.prefill",JSON.stringify({category,text:lines.join("\n").slice(0,1000)}))}}catch{}}});
  const b=document.createElement("a");b.className="live-link alt";b.href="/inbox";b.textContent=L("My inbox","상담 조회","Hộp thư");const c=document.createElement("a");c.className="live-link alt";c.href=where==="partner"?"/partner-center":where==="plans"?"/account":"/advisor"+(category?"?category="+encodeURIComponent(category):"");c.textContent=where==="partner"?L("Partner center","업체 업무함","Trung tâm đối tác"):where==="plans"?L("My dashboard","내 상담 관리","Bảng quản lý"):L("Smart guide","생활 가이드","Hướng dẫn");links.append(a,b,c);box.append(copy,links)
 }
 const footer=document.querySelector(".footer-inner");if(footer&&footer.querySelector(".live-footer-links")?.dataset.lang!==lang){footer.querySelector(".live-footer-links")?.remove();const div=document.createElement("div");div.className="footer-links live-footer-links";div.dataset.lang=lang;for(const [href,txt] of [["/privacy",L("Privacy & terms","개인정보·이용 안내","Quyền riêng tư")],["/catalog",L("Verified offers","제휴 서비스","Dịch vụ xác minh")],["/inbox",L("My inbox","상담 조회","Hộp thư")],["/account",L("My dashboard","내 상담 관리","Bảng quản lý")],["/partner-center",L("Partner center","제휴업체 센터","Trung tâm đối tác")],["/advisor",L("Smart guide","생활 가이드","Hướng dẫn")]]){const a=document.createElement("a");a.href=href;a.textContent=txt;div.append(a)}footer.append(div)}
}
const ob=new MutationObserver(apply);ob.observe(document.body,{childList:true,subtree:true});apply();
})();
