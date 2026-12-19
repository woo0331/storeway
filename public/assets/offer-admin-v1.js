"use strict";
(()=>{
if(!window.KWOfferCards)return;
const {api,validPhoto}=window.KWOfferCards, el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x};
async function convert(file){
 if(!file||!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>8*1024*1024)throw Error("JPG·PNG·WebP 8MB 이하 사진만 가능합니다.");
 const img=await createImageBitmap(file);try{const canvas=document.createElement("canvas"), ctx=canvas.getContext("2d");if(img.width<120||img.height<80||img.width*img.height>40000000)throw Error("사진 크기를 확인하세요.");
 for(const size of [640,480,360]){const scale=Math.min(1,size/Math.max(img.width,img.height));canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);for(const quality of [.84,.68,.52]){const j=canvas.toDataURL("image/jpeg",quality).split(",")[1];if(validPhoto(j))return j}}
 throw Error("사진 용량을 줄이지 못했습니다.");
 }finally{img.close()}
}
function mount(form){
 const id=form.dataset.offerId;if(!id||form.querySelector(".kw-media-admin"))return;
 const box=el("section","kw-media-admin"),title=el("h4","","상품 실물 사진 검수"),open=el("button","secondary","사진 관리 열기"),body=el("div");open.type="button";body.hidden=true;box.append(title,open,body);form.append(box);
 const note=el("p","","업체가 제공하고 사용 권한이 확인된 실제 상품·매물 사진만 등록하세요. 얼굴, 신분증, 주소·번호 등 개인정보가 보이는 사진은 금지합니다. JPEG 변환 및 메타데이터 제거 후 저장하며 30일간 공개됩니다.");
 const photo=el("img");photo.hidden=true;photo.alt="검수용 사진";
 const file=el("input");file.type="file";file.accept="image/jpeg,image/png,image/webp";file.setAttribute("aria-label","업체 실물 사진 파일");
 const check=el("input");check.type="checkbox";const label=el("label");label.append(check,el("span","","사진 내용·실물 일치·사용 권한 및 개인정보 제외를 직접 검수했습니다."));
 const buttons=el("div","actions"),save=el("button","","검수 사진 공개"),remove=el("button","secondary","사진 삭제");save.type=remove.type="button";save.disabled=true;const status=el("p");status.setAttribute("role","status");buttons.append(save,remove);body.append(note,photo,file,label,buttons,status);
 let current=null,busy=false;
 function refresh(){save.disabled=busy||!current||!check.checked;remove.disabled=busy}
 check.onchange=refresh;
 const lock=v=>{busy=v;refresh();file.disabled=v;open.disabled=v};
 open.onclick=async()=>{body.hidden=!body.hidden;open.textContent=body.hidden?"사진 관리 열기":"사진 관리 닫기";if(body.hidden)return;lock(true);try{const j=await api("admin_offer_photo_status",{id});if(validPhoto(j?.jpeg)){photo.src="data:image/jpeg;base64,"+j.jpeg;photo.hidden=false;status.textContent="기존 사진 확인일: "+String(j.verified_at).slice(0,10)}else{photo.hidden=true;status.textContent="등록된 사진이 없습니다."}current=null;check.checked=false}catch{status.textContent="사진 상태를 확인하지 못했습니다. 다시 열어 조회하세요."}finally{lock(false)}};
 file.onchange=async()=>{current=null;check.checked=false;lock(true);try{current=await convert(file.files[0]);photo.src="data:image/jpeg;base64,"+current;photo.hidden=false;status.textContent="미리보기입니다. 검수 후 공개 버튼을 눌러 주세요."}catch(e){status.textContent=e.message||"사진을 읽을 수 없습니다."}finally{lock(false)}};
 save.onclick=async()=>{if(!current||!check.checked||busy)return;lock(true);try{await api("admin_offer_photo",{id,action:"save",jpeg:current,verified:true});status.textContent="검수 사진이 저장되었습니다. 공개 승인 상품에만 표시됩니다.";current=null;check.checked=false;file.value=""}catch{status.textContent="사진 저장 실패. 상태를 확인하고 재시도하세요."}finally{lock(false)}};
 remove.onclick=async()=>{if(busy||!confirm("공개 사진을 삭제할까요?"))return;lock(true);try{await api("admin_offer_photo",{id,action:"remove"});photo.hidden=true;photo.removeAttribute("src");current=null;check.checked=false;file.value="";status.textContent="사진을 삭제했습니다."}catch{status.textContent="삭제 요청 실패. 다시 확인하세요."}finally{lock(false)}};
}
function scan(){document.querySelectorAll("form.growth-record[data-offer-id]").forEach(mount)}
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan();
})();
