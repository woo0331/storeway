"use strict";
(()=>{
const D=window.HPDirectory,S=window.KWMarketSchema;if(!D||!S)return;
const G=()=>window.HPGlobal;
const code=()=>G()?.lang()||document.documentElement.lang||"en";
const T=a=>a[code()==="ko"?1:code()==="vi"?2:0]||a[0];
const L=(a,b,c)=>T([a,b,c]);
const make=(tag,cl,txt)=>{let e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e};
const link=(url,cl,text)=>{let a=make("a",cl,text);a.href=url;return a};
const catNow=()=>document.body.dataset.service||document.body.dataset.hub||((document.documentElement.dataset.hpRoute||location.pathname)==="/explore"?"travel":(document.documentElement.dataset.hpRoute||location.pathname)==="/daily"?new URLSearchParams(location.search).get("topic"):(document.documentElement.dataset.hpRoute||location.pathname)==="/club"?"community":"");
const norm=s=>G()?.normalize(s)||String(s||"").toLowerCase();
let bar,dialog,opener,query,results,filterGroup="",activeCode="",pending=false;
const catLabel=id=>["en","ko","vi"].includes(code())?T(D.data[id].title):G()?.category(id)||D.data[id].title[0];
function buildBar(){
 const wrap=make("div","hp-directory-inner"),open=make("button","hp-dir-open");
 open.type="button";open.setAttribute("aria-haspopup","dialog");open.setAttribute("aria-expanded",String(!!dialog?.open));open.append(make("span","hp-dir-grid-icon","☷"),make("span","",L("All services","전체 서비스","Tất cả dịch vụ")),make("span","hp-dir-chevron","⌄"));open.addEventListener("click",()=>show(open));
 const items=make("div","hp-dir-mainlinks");for(const id of ["internet","mobile","rental","moving","home","jobs","shopping","community","travel"]){let a=link(D.path(id),"hp-dir-mainlink",catLabel(id));if(id===catNow())a.setAttribute("aria-current","page");items.append(a)}
 wrap.append(open,items);bar.replaceChildren(wrap);
}
function matches(id,q){const d=D.data[id];let text=[...d.title,catLabel(id),...(S[id]||[]).filter(f=>d.fields.includes(f.id)).flatMap(f=>Object.values(f.options||{}).flat())].join(" ");return !q||norm(text).includes(q)||(G()?.find(q)||[]).includes(id)}
function content(){
 const q=norm(query.value.trim());results.replaceChildren();
 const visible=D.groups.filter(g=>!filterGroup||g.id===filterGroup);
 let total=0;
 for(const g of visible){
  const ids=g.cats.filter(id=>matches(id,q));if(!ids.length)continue;
  const sec=make("section","hp-dir-group");sec.append(make("h3","hp-dir-group-title",T(g.label)));
  for(const id of ids){
   total++;const d=D.data[id],card=make("div","hp-dir-category"),head=link(D.href(id),"hp-dir-category-head");
   const img=make("img","hp-dir-icon");img.src="/assets/"+d.icon;img.alt="";img.width=40;img.height=40;img.loading="lazy";
   const text=make("span","hp-dir-category-name",catLabel(id));if(code()!=="ko")text.append(make("small","",d.title[1]));
   head.append(img,text,make("span","hp-dir-arrow","›"));card.append(head);
   const items=make("div","hp-dir-sub-links");
   const first=(S[id]||[]).find(f=>f.id===d.fields[0]);
   if(first)for(const [value,label] of Object.entries(first.options)){items.append(link(D.href(id,first.id,value),"hp-dir-sub",T(label)))}
   if(d.extra)for(const x of d.extra)items.append(link(x[3],"hp-dir-sub hp-dir-extra",T(x.slice(0,3))));
   card.append(items);sec.append(card)
  }results.append(sec)
 }
 if(!total){results.append(make("p","hp-dir-empty",L("No services found. Try another word.","검색 결과가 없습니다. 다른 검색어를 입력하세요.","Không tìm thấy dịch vụ. Thử từ khóa khác.")))}
 dialog.querySelector(".hp-dir-result-count").textContent=L(total+" services",total+"개 서비스",total+" dịch vụ");
}
function rebuildDialog(){
 const was=dialog?.open;if(was)dialog.close();if(dialog)dialog.remove();
 dialog=make("dialog","hp-dir-dialog");dialog.dataset.noBilingual="";dialog.setAttribute("aria-labelledby","hp-dir-title");
 const top=make("div","hp-dir-top"),title=make("div","hp-dir-heading");title.append(make("h2","",L("Explore all services","생활 서비스 전체보기","Khám phá tất cả dịch vụ")));title.firstChild.id="hp-dir-title";title.append(make("p","",L("Find a category, then compare reviewed products and providers.","필요한 서비스를 선택하고 검수된 상품·업체를 비교하세요.","Chọn dịch vụ rồi so sánh sản phẩm và nhà cung cấp đã duyệt.")));
 const close=make("button","hp-dir-close","×");close.type="button";close.setAttribute("aria-label",L("Close menu","전체 메뉴 닫기","Đóng menu"));close.addEventListener("click",()=>dialog.close());top.append(title,close);
 const search=make("div","hp-dir-search-row");query=make("input","hp-dir-search");query.type="search";query.maxLength=80;query.placeholder=L("Search services, e.g. KT, studio, SIM","서비스 검색: KT, 원룸, 유심","Tìm dịch vụ: KT, studio, SIM");query.setAttribute("aria-label",L("Search all services","전체 서비스 검색","Tìm tất cả dịch vụ"));query.addEventListener("input",content);search.append(query,make("span","hp-dir-result-count"));
 const filters=make("nav","hp-dir-groups");filters.setAttribute("aria-label",L("Service groups","서비스 그룹","Nhóm dịch vụ"));filterGroup="";
 for(const g of [{id:"",label:["All","전체","Tất cả"]},...D.groups]){const b=make("button","hp-dir-group-btn",T(g.label));b.type="button";b.dataset.group=g.id;b.setAttribute("aria-pressed",String(g.id===filterGroup));b.addEventListener("click",()=>{filterGroup=g.id;for(const x of filters.children)x.setAttribute("aria-pressed",String(x.dataset.group===filterGroup));content()});filters.append(b)}
 results=make("div","hp-dir-results");dialog.append(top,search,filters,results);document.body.append(dialog);content();
 dialog.addEventListener("close",()=>{bar?.querySelector(".hp-dir-open")?.setAttribute("aria-expanded","false");opener?.focus()});
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 if(was)dialog.showModal();
}
function show(b){opener=b;const first=!dialog;if(first)rebuildDialog();query.value="";filterGroup="";for(const x of dialog.querySelectorAll(".hp-dir-group-btn"))x.setAttribute("aria-pressed",String(x.dataset.group===""));if(!first)content();dialog.showModal();b.setAttribute("aria-expanded","true");query.focus()}
function init(){
 const header=document.querySelector("header");if(!header||!document.body)return;const l=code();
 if(!bar?.isConnected||bar.previousElementSibling!==header){bar?.remove();bar=make("nav","hp-directory-bar");bar.dataset.noBilingual="";bar.setAttribute("aria-label",L("Service navigation","전체 서비스 탐색","Điều hướng dịch vụ"));header.insertAdjacentElement("afterend",bar);activeCode=""}
 if(activeCode!==l){activeCode=l;buildBar();if(dialog)rebuildDialog()}
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;init()})}
document.addEventListener("kw:locale",schedule);new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});init();
})();
