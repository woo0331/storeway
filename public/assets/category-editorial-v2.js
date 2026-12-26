"use strict";
(()=>{
const L=a=>window.HPDetailText?.from(a,a[{en:0,ko:1,vi:2}[document.documentElement.lang]??0])??a[{en:0,ko:1,vi:2}[document.documentElement.lang]??0],text=["AI illustration","AI 참고 이미지","Ảnh minh họa AI"];
const E=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function caption(node){let cap=node.querySelector(".kw-editorial-caption");if(!cap){cap=document.createElement("span");cap.className="kw-editorial-caption";cap.dataset.noBilingual="";node.append(cap)}const str=L(text);if(cap.textContent!==str)cap.textContent=str}
const guideMap={home:["studio","apartment","shortstay"],moving:["smallmove","fullmove","cleaning"]};
const dailyMap=new Set(["health","transit","education","banking","food","neighborhood"]);
const travelMap={hanbok:"activity",hanokstay:"stay",festivals:"benefits"};
function guide(node,key,extra=""){
 if(!node||!key)return;
 let fig=node.querySelector(":scope > .kw-guide-photo");if(!fig){fig=document.createElement("figure");fig.className="kw-guide-photo "+extra;const img=document.createElement("img");img.alt="";img.loading="lazy";img.decoding="async";img.src="/assets/editorial-"+key+".webp";fig.append(img);node.prepend(fig)}
 caption(fig);
}
function apply(){
 const category=document.body.dataset.service;
 if(guideMap[category])document.querySelectorAll("#category-options .category-option").forEach((c,i)=>guide(c,guideMap[category][i]));
 for(const c of document.querySelectorAll(".daily-topic-card[data-topic]"))if(dailyMap.has(c.dataset.topic))guide(c,c.dataset.topic);
 const topic=new URLSearchParams(location.search).get("topic");
 if(dailyMap.has(topic))guide(document.querySelector("#daily-content .daily-panel"),topic,"daily-topic-photo-full");
 for(const c of document.querySelectorAll(".travel-card")){const id=c.querySelector("[data-detail]")?.dataset.detail;if(travelMap[id])guide(c,travelMap[id])}

 const photo=document.querySelector(".detail-hero-photo");if(photo)caption(photo);
 const hero=document.querySelector(".kw-hub-hero,.community-hero,.travel-hero");
 if(hero){
 let copy=hero.querySelector(":scope > .kw-editorial-copy");if(!copy){copy=document.createElement("div");copy.className="kw-editorial-copy";for(const n of [...hero.children])if(!n.matches(".kw-editorial-image"))copy.append(n);hero.prepend(copy)}
 let img=hero.querySelector(":scope > .kw-editorial-image");if(!img){img=document.createElement("div");img.className="kw-editorial-image";img.setAttribute("role","img");hero.append(img)}const alt=L(["Illustration of this service category","서비스 카테고리 참고 이미지","Ảnh minh họa cho danh mục"]);if(img.getAttribute("aria-label")!==alt)img.setAttribute("aria-label",alt);caption(img);
 if(hero.matches(".travel-hero")){
 const tab=new URLSearchParams(location.search).get("tab")||"sights";if(hero.dataset.editorialTab!==tab)hero.dataset.editorialTab=tab;
 const nav=document.querySelector(".travel-tabs");if(nav&&hero.nextElementSibling!==nav)hero.after(nav);

 }
 }
}
const observer=new MutationObserver(apply);observer.observe(document.body,{childList:true,subtree:true});document.addEventListener("kw:locale",apply);window.addEventListener("popstate",apply);apply();
})();
