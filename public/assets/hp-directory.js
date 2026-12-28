"use strict";
(()=>{
const D=window.HPDirectory,S=window.KWMarketSchema;if(!D||!S)return;
const G=()=>window.HPGlobal;
const restaurantLabel=()=>window.HPRestaurants?.t("title",code())||"Restaurants to visit";
const code=()=>G()?.lang()||document.documentElement.lang||"en";
const T=a=>a[code()==="ko"?1:code()==="vi"?2:0]||a[0];
const L=(a,b,c)=>T([a,b,c]);
const core=()=>["en","ko","vi"].includes(code());
const U=k=>G()?.directory(k)||k;
const groupLabel=g=>g.id?U(g.id):G()?.t("All")||T(g.label);
const localeDir=()=>["ar","ur"].includes(code())?"rtl":"ltr";
const make=(tag,cl,txt)=>{let e=document.createElement(tag);if(cl)e.className=cl;if(txt!==undefined)e.textContent=txt;return e};
const link=(url,cl,text)=>{let a=make("a",cl,text);a.href=url;return a};
const catNow=()=>{
 const route=(window.HPPagePath||location.pathname).replace(/^\/(ko|vi)(?=\/|$)/,"");
 return document.body.dataset.service||document.body.dataset.hub||({"/explore":"travel","/restaurants":"travel","/community":"community","/club":"community","/market":"used","/jobs":"jobs"}[route])||(route==="/daily"?new URLSearchParams(location.search).get("topic"):"");
};
const norm=s=>G()?.normalize(s)||String(s||"").toLowerCase();
let bar,dialog,opener,query,results,filterGroup="",activeCode="",pending=false,barObserver;
const catLabel=id=>["en","ko","vi"].includes(code())?T(D.data[id].title):G()?.category(id)||D.data[id].title[0];
// Revenue-driving services first, followed by settling in, daily essentials and discovery.
// Every category keeps the original destination and complete accessible name.
const barOrder=["internet","rental","mobile","moving","home","car","jobs","visa","health","transit","banking","education","shopping","food","used","benefits","neighborhood","community","travel"];
const barShort={
 ko:["인터넷·TV","가전렌탈","휴대폰","이사·청소","주거·부동산","자동차","일자리","비자·행정","병원·약국","교통","금융·송금","한국어·교육","쇼핑","식품","중고거래","혜택","동네생활","모임","숙소·여행"],
 en:["Internet & TV","Appliance rental","Mobile & SIM","Moving & cleaning","Housing","Cars & mobility","Jobs","Visa & admin","Health","Transport","Banking","Korean & education","Shopping","Food","Secondhand","Benefits","Local life","Community","Travel"],
 vi:["Internet","Thuê đồ","Điện thoại","Chuyển nhà","Nhà ở","Xe","Việc làm","Visa","Y tế","Giao thông","Ngân hàng","Giáo dục","Mua sắm","Thực phẩm","Đồ cũ","Ưu đãi","Khu phố","Cộng đồng","Du lịch"]
};
const localPath=url=>["ko","vi"].includes(code())?"/"+code()+url:url;
function buildBar(){
 bar.lang=code();bar.dir=localeDir();bar.setAttribute("aria-label",U("all"));
 const wrap=make("div","hp-directory-inner"),open=make("button","hp-dir-open");
 open.type="button";open.setAttribute("aria-haspopup","dialog");open.setAttribute("aria-expanded",String(!!dialog?.open));open.setAttribute("aria-label",U("all"));
 const grid=make("span","hp-dir-grid-icon","☷"),chevron=make("span","hp-dir-chevron","⌄");grid.setAttribute("aria-hidden","true");chevron.setAttribute("aria-hidden","true");
 open.append(grid,make("span","hp-dir-open-label",G()?.t("All")||U("all")),chevron);open.addEventListener("click",()=>show(open));
 const items=make("div","hp-dir-mainlinks");items.id="hp-category-navigation";items.tabIndex=0;items.setAttribute("aria-label",U("all"));
 for(const [i,id] of barOrder.entries()){
  const full=catLabel(id),label=barShort[code()]?.[i]||full,a=link(localPath(D.path(id)),"hp-dir-mainlink",label);
  a.dataset.hpNavId=id;a.setAttribute("aria-label",full);a.title=full;
  if(id===catNow())a.setAttribute("aria-current","page");items.append(a);
 }
 const controls=make("div","hp-dir-scroll-controls"),prev=make("button","hp-dir-scroll","‹"),next=make("button","hp-dir-scroll","›");
 for(const [b,key,step] of [[prev,"Back",-1],[next,"Next",1]]){
  b.type="button";b.setAttribute("aria-label",G()?.t(key)||key);b.setAttribute("aria-controls",items.id);
  b.addEventListener("click",()=>items.scrollBy({left:step*(bar.dir==="rtl"?-1:1)*Math.max(120,items.clientWidth*.68),behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"}));
 }
 controls.append(prev,next);wrap.append(open,items,controls);bar.replaceChildren(wrap);
 const sync=()=>{
  const r=items.getBoundingClientRect(),first=items.firstElementChild?.getBoundingClientRect(),last=items.lastElementChild?.getBoundingClientRect();if(!first||!last)return;
  const rtl=bar.dir==="rtl",overflow=items.scrollWidth>items.clientWidth+2;
  controls.dataset.overflow=String(overflow);
  prev.disabled=!overflow||(rtl?first.right<=r.right+2:first.left>=r.left-2);
  next.disabled=!overflow||(rtl?last.left>=r.left-2:last.right<=r.right+2);
 };
 items.addEventListener("scroll",sync,{passive:true});barObserver?.disconnect();if(window.ResizeObserver){barObserver=new ResizeObserver(sync);barObserver.observe(items)}
 requestAnimationFrame(()=>{
  const active=items.querySelector("[aria-current=page]");
  if(active){const a=active.getBoundingClientRect(),r=items.getBoundingClientRect();if(a.left<r.left)items.scrollBy({left:a.left-r.left-5});else if(a.right>r.right)items.scrollBy({left:a.right-r.right+5})}
  sync();
 });
}

function matches(id,q){const d=D.data[id];let text=[...d.title,catLabel(id),...(id==="travel"?[restaurantLabel(),"restaurant","restaurants","식당","맛집"]:[]),...(S[id]||[]).filter(f=>d.fields.includes(f.id)).flatMap(f=>Object.values(f.options||{}).flat())].join(" ");return !q||norm(text).includes(q)||(G()?.find(q)||[]).includes(id)}
function content(){
 const q=norm(query.value.trim());results.replaceChildren();
 const visible=D.groups.filter(g=>!filterGroup||g.id===filterGroup);
 let total=0;
 for(const g of visible){
  const ids=g.cats.filter(id=>matches(id,q));if(!ids.length)continue;
  const sec=make("section","hp-dir-group");sec.append(make("h3","hp-dir-group-title",groupLabel(g)));
  for(const id of ids){
   total++;const d=D.data[id],card=make("div","hp-dir-category"),head=link(D.href(id),"hp-dir-category-head");
   const img=make("img","hp-dir-icon");img.src="/assets/"+d.icon;img.alt="";img.loading="lazy";
   const text=make("span","hp-dir-category-name",catLabel(id));if(code()!=="ko"){const sub=make("small","",d.title[1]);sub.lang="ko";sub.dir="ltr";text.append(sub)}
   head.append(img,text,make("span","hp-dir-arrow","›"));card.append(head);
   const items=make("div","hp-dir-sub-links");
   const first=(S[id]||[]).find(f=>f.id===d.fields[0]);
   const subLink=(url,cl,label)=>{const txt=window.HPDetailText?.from(label,T(label))??T(label),a=link(url,cl,txt);if(!core()){a.lang=txt!==label[0]?code():"en";a.dir=txt!==label[0]?localeDir():"ltr";if(label[1]&&label[1]!==label[0]){const k=make("small","",label[1]);k.lang="ko";a.append(k)}}return a};
   if(first)for(const [value,label] of Object.entries(first.options)){items.append(subLink(D.href(id,first.id,value),"hp-dir-sub",label))}
   if(d.extra)for(const x of d.extra)items.append(subLink(x[3],"hp-dir-sub hp-dir-extra",x.slice(0,3)));
   if(id==="travel"){const r=link("/restaurants","hp-dir-sub hp-dir-extra",restaurantLabel());r.lang=code();r.dir=localeDir();items.append(r)}
   card.append(items);sec.append(card)
  }results.append(sec)
 }
 if(!total){results.append(make("p","hp-dir-empty",U("empty")))}
 const count=dialog.querySelector(".hp-dir-result-count");count.textContent=core()?L(total+" services",total+"개 서비스",total+" dịch vụ"):new Intl.NumberFormat(code()).format(total)+" / "+Object.keys(D.data).length;
 count.setAttribute("aria-label",U("all")+" "+count.textContent);results.scrollTop=0;
}
function rebuildDialog(){
 const was=dialog?.open;if(was)dialog.close();if(dialog)dialog.remove();
 dialog=make("dialog","hp-dir-dialog");dialog.dataset.noBilingual="";dialog.lang=code();dialog.dir=localeDir();dialog.setAttribute("aria-labelledby","hp-dir-title");
 const top=make("div","hp-dir-top"),title=make("div","hp-dir-heading");title.append(make("h2","",U("title")));title.firstChild.id="hp-dir-title";const intro=make("p","",core()?L("Find a category, then compare reviewed products and providers.","필요한 서비스를 선택하고 검수된 상품·업체를 비교하세요.","Chọn dịch vụ rồi so sánh sản phẩm và nhà cung cấp đã duyệt."):U("notice"));if(!core()){const help=link("/global","hp-dir-language-help",G()?.t("Language help")||"Language help");intro.append(make("span",""," "),help)}title.append(intro);
 const close=make("button","hp-dir-close","×");close.type="button";close.setAttribute("aria-label",U("close"));close.addEventListener("click",()=>dialog.close());top.append(title,close);
 const search=make("div","hp-dir-search-row");query=make("input","hp-dir-search");query.type="search";query.maxLength=80;query.placeholder=core()?L("Search services, e.g. KT, studio, SIM","서비스 검색: KT, 원룸, 유심","Tìm dịch vụ: KT, studio, SIM"):(window.KokoLocale?.current()?.search||G()?.t("Search")||"Search");query.setAttribute("aria-label",G()?.t("Search")||"Search");query.dir="auto";query.addEventListener("input",content);const count=make("span","hp-dir-result-count");count.setAttribute("role","status");search.append(query,count);
 const filters=make("nav","hp-dir-groups");filters.setAttribute("aria-label",U("title"));filterGroup="";
 for(const g of [{id:"",label:["All","전체","Tất cả"]},...D.groups]){const b=make("button","hp-dir-group-btn",groupLabel(g));b.type="button";b.dataset.group=g.id;b.setAttribute("aria-pressed",String(g.id===filterGroup));b.addEventListener("click",()=>{filterGroup=g.id;for(const x of filters.children)x.setAttribute("aria-pressed",String(x.dataset.group===filterGroup));content()});filters.append(b)}
 results=make("div","hp-dir-results");dialog.append(top,search,filters,results);document.body.append(dialog);content();
 dialog.addEventListener("close",()=>{bar?.querySelector(".hp-dir-open")?.setAttribute("aria-expanded","false");opener?.setAttribute("aria-expanded","false");opener?.focus()});
 dialog.addEventListener("click",e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});
 if(was)dialog.showModal();
}
function show(b,initialQuery="",initialGroup=""){opener=b;if(!dialog)rebuildDialog();query.value=String(initialQuery).slice(0,80);filterGroup=D.groups.some(g=>g.id===initialGroup)?initialGroup:"";for(const x of dialog.querySelectorAll(".hp-dir-group-btn"))x.setAttribute("aria-pressed",String(x.dataset.group===filterGroup));content();if(!dialog.open)dialog.showModal();b.setAttribute("aria-expanded","true");query.focus()}

let homeBound=false, homeGroup="";
function applyHomeGroup(grid,bar){const g=D.groups.find(x=>x.id===homeGroup);let n=0;for(const group of grid.querySelectorAll(".hp-catalog-group")){const hidden=!!g&&group.dataset.group!==g.id;if(group.hidden!==hidden)group.hidden=hidden}for(const a of grid.querySelectorAll("a.hp-home-category")){const show=!g||g.cats.includes(a.dataset.hpHomeId);if(a.hidden===show)a.hidden=!show;if(show)n++}for(const b of bar.querySelectorAll("button[data-hp-home-group]")){const on=b.dataset.hpHomeGroup===homeGroup;if(b.getAttribute("aria-pressed")!==String(on))b.setAttribute("aria-pressed",String(on))}grid.dataset.visibleCount=String(n);grid.dataset.restaurantVisible=String(!g||g.id==="enjoy");grid.classList.toggle("hp-single-group",!!g);const count=bar.querySelector(".hp-home-count");if(count)homeText(count,new Intl.NumberFormat(code()).format(n)+" / "+Object.keys(D.data).length)}
function homeText(el,value){if(el&&el.textContent!==value)el.textContent=value}
function buildHome(){
 if(!document.body.classList.contains("home-page"))return;
 const grid=document.querySelector("#categories"),form=document.querySelector("#search-form"),input=document.querySelector("#search");
 if(!grid||!form||!input)return;
 const lang=code();
 const topLabels={today:document.querySelector('[data-discovery="today"] h3')?.textContent||L("Today in Korea","오늘의 한국 생활","Hôm nay ở Hàn Quốc"),compare:G()?.t("Compare")||"Compare",partner:window.HPDetailText?.packs?.[lang]?.["Apply as a partner"]||L("Partner application","업체 입점 신청","Đăng ký đối tác")};
 for(const a of document.querySelectorAll("[data-hp-top-link]")){
  const key=a.dataset.hpTopLink,value=topLabels[key];if(value)homeText(a,value);a.lang=lang;a.dir="auto";
  if(key==="today"){const route=localPath("/today");if(a.getAttribute("href")!==route)a.setAttribute("href",route)}
 }
 for(const [id,route] of [["cq-nav-quest","/quest"],["cq-nav-club","/club"]]){const a=document.getElementById(id);if(a&&a.getAttribute("href")!==localPath(route))a.setAttribute("href",localPath(route))}
 if(grid.dataset.hpHomeLocale!==lang||grid.querySelectorAll("a.hp-home-category").length!==Object.keys(D.data).length){
  const nodes=D.groups.map(g=>{
   const group=make("section","hp-catalog-group");group.dataset.group=g.id;group.dataset.count=g.cats.length+(g.id==="enjoy"?1:0);group.lang=lang;group.dir=localeDir();
   const heading=make("h3","hp-catalog-title"),photo=make("img");photo.src="/assets/"+D.data[g.cats[0]].icon;photo.alt="";photo.width=48;photo.height=48;photo.loading="lazy";heading.append(photo,make("span","",groupLabel(g)));
   const items=make("div","hp-catalog-items");
   for(const id of g.cats){const d=D.data[id],a=link(D.path(id),"category hp-home-category");a.lang=lang;a.dir=localeDir();a.dataset.hpHomeId=id;
    const im=make("img","hp-home-category-image");im.src="/assets/"+d.icon;im.alt="";im.width=56;im.height=56;im.loading="lazy";im.decoding="async";
    a.append(im,make("strong","",catLabel(id)));items.append(a)}
   if(g.id==="enjoy"){const a=link("/restaurants","category hp-restaurant-home");a.lang=lang;a.dir=localeDir();const im=make("img","hp-home-category-image");im.src="/assets/editorial-food.webp";im.alt="";im.width=56;im.height=56;im.loading="lazy";im.decoding="async";a.append(im,make("strong","",restaurantLabel()));items.append(a)}
   group.append(heading,items);return group;
  });grid.dataset.hpHomeLocale=lang;grid.dir=localeDir();grid.replaceChildren(...nodes);
 }
 const select=document.querySelector("#hp-search-category");
 if(select&&select.dataset.locale!==lang){const prior=select.value;select.dataset.locale=lang;select.lang=lang;select.dir=localeDir();select.setAttribute("aria-label",U("all"));
   select.replaceChildren(...[{id:"",label:["All","전체","Tất cả"]},...D.groups].map(g=>{const o=make("option","",g.id?groupLabel(g):U("all"));o.value=g.id;return o}));select.value=prior;
 }
 const display=document.querySelector(".hp-search-category-value");if(select&&display){const sync=()=>homeText(display,select.selectedOptions[0]?.textContent||U("all"));sync();if(!select.dataset.hpBound){select.dataset.hpBound="1";select.addEventListener("change",sync)}}
 const groupBar=document.querySelector("#hp-home-groups");
 if(groupBar){
   if(groupBar.dataset.locale!==lang||!groupBar.querySelector("button")){
     groupBar.dataset.locale=lang;groupBar.lang=lang;groupBar.dir=localeDir();
     const controls=make("div","hp-home-group-controls");controls.setAttribute("role","group");controls.setAttribute("aria-label",U("all"));
     for(const g of [{id:"",label:["All","전체","Tất cả"]},...D.groups]){const b=make("button","hp-home-group",groupLabel(g));b.type="button";b.dataset.hpHomeGroup=g.id;b.setAttribute("aria-pressed",String(g.id===homeGroup));b.addEventListener("click",()=>{homeGroup=g.id;applyHomeGroup(grid,groupBar)});controls.append(b)}
     const count=make("span","hp-home-count");count.setAttribute("role","status");groupBar.replaceChildren(controls,count);
   }applyHomeGroup(grid,groupBar)
 }
 for(const label of document.querySelectorAll("[data-hp-home-category]")){label.lang=lang;label.dir=localeDir();homeText(label,catLabel(label.dataset.hpHomeCategory))}
 homeText(document.querySelector("[data-hp-home-title]"),core()?L("Start here","여기서 시작하세요","Bắt đầu tại đây"):U("title"));
 homeText(document.querySelector("[data-hp-home-all]"),U("all")+" · "+new Intl.NumberFormat(lang).format(Object.keys(D.data).length));
 homeText(document.querySelector("#services .section-heading h2"),U("all"));const sub=document.querySelector("#services .section-heading p");if(sub&&sub.hidden===core())sub.hidden=!core();homeText(document.querySelector(".hp-primary-browse"),U("all"));homeText(document.querySelector(".hp-search-submit [data-t=searchButton]"),G()?.t("Search")||"Search");
 input.setAttribute("aria-label",G()?.t("Search")||"Search");input.placeholder=core()?L("Search services","서비스 검색","Tìm dịch vụ"):(G()?.t("Search")||"Search");input.dir="auto";
 if(!homeBound){
  homeBound=true;
  const browse=document.querySelector("[data-hp-home-browse]");
  if(browse){browse.setAttribute("aria-haspopup","dialog");browse.addEventListener("click",e=>{e.preventDefault();show(browse)})}
  const submit=form.querySelector('button[type="submit"]');
  if(submit)submit.setAttribute("aria-haspopup","dialog");
  form.addEventListener("submit",e=>{e.preventDefault();e.stopImmediatePropagation();show(submit||input,input.value.trim(),select?.value||"")},true);
 }
}
function init(){
 const header=document.querySelector("header");if(!header||!document.body)return;const l=code();
 if(!bar?.isConnected||bar.previousElementSibling!==header){bar?.remove();bar=make("nav","hp-directory-bar");bar.dataset.noBilingual="";bar.setAttribute("aria-label",L("Service navigation","전체 서비스 탐색","Điều hướng dịch vụ"));header.insertAdjacentElement("afterend",bar);buildBar()}
 if(activeCode!==l){activeCode=l;buildBar();rebuildDialog()}buildHome()
}
function schedule(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;init()})}
document.addEventListener("kw:locale",schedule);new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});init();
})();
