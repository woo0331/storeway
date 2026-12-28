/* The approved HANPORT category layout: real results first, optional guides expandable.
   Never creates provider records, quotes, bookings or customer data. */
(()=>{"use strict";
const dailyIds=new Set(["health","transit","education","banking","food","neighborhood"]);
const params=new URLSearchParams(location.search),topic=params.get("topic");
const route=()=>window.HPPagePath||location.pathname.replace(/^\/(ko|vi)(?=\/)/,"");
const getCategory=()=>{const b=document.body;return b.dataset.service|| (b.dataset.hub==="jobs"?"jobs":b.dataset.hub==="used"?"used":route()==="/explore"?"travel":route()==="/community"?"community":route()==="/daily"&&params.get("tab")==="life"&&dailyIds.has(topic)?topic:"")};
const local=(key)=>window.HPDetailText?.get(key)||key;
const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
function fold(main,id,keys,label){
 const candidates=keys.map(k=>main.querySelector("#"+k)).filter(n=>n&&n.parentElement===main);
 let node=main.querySelector(':scope > details[data-hp-v3-fold="'+id+'"]');
 if(!node&&candidates.length){
  node=make("details","hp-v3-fold");node.dataset.hpV3Fold=id;
  const title=make("summary");title.dataset.noBilingual="";title.textContent=local(label);node.append(title);
  candidates[0].before(node);
 }
 if(!node)return;
 for(const n of candidates)node.append(n);
 const title=node.querySelector(":scope > summary"),labelText=local(label);
 if(title.textContent!==labelText)title.textContent=labelText;
}
function openTarget(target){
 if(!target)return;
 for(let parent=target.parentElement;parent;parent=parent.parentElement)if(parent.matches("details.hp-v3-fold"))parent.open=true;
}
function followHash(){
 if(!location.hash)return;
 let target;try{target=document.getElementById(decodeURIComponent(location.hash.slice(1)))}catch{}
 if(target){openTarget(target);if(target.closest("details.hp-v3-fold"))requestAnimationFrame(()=>target.scrollIntoView({block:"start"}))}
}
let firstMain=null,scheduled=false;
function apply(){
 const cat=getCategory(),directory=window.HPDirectory;
 if(!cat||!directory?.data[cat])return;
 const body=document.body,main=document.querySelector("main");if(!main)return;
 if(body.dataset.hpCategoryV3!==cat)body.dataset.hpCategoryV3=cat;
 const box=main.querySelector("#kw-fit");
 if(box){
  const consult=box.querySelector(".fit-consult");if(consult&&!consult.id)consult.id="hp-v3-consult";
  // Make general assistance available even when no approved products are listed.
  const bottom=document.querySelector(".detail-bottom .detail-primary");
  if(bottom){if(bottom.getAttribute("href")!=="#hp-v3-consult")bottom.setAttribute("href","#hp-v3-consult");const label=local("Get personalized help");if(bottom.textContent!==label)bottom.textContent=label;}
 }
 if(body.classList.contains("detail-page")){
  fold(main,"types",["plans","calculator","prepare","checklist","hplus-tools","hp-housing-assist","hp-shopping-assist"],"Explore your options");
  fold(main,"faq",["faq"],"FAQ");
  if(box)fold(main,"additional",["live-intake-banner","growth-detail-links"],"Available options");
 }
 if(dailyIds.has(cat)&&route()==="/daily"){
  const hero=main.querySelector(".daily-hero");
  if(hero){
   const language=window.HPDetailText?.current()||"en",name=window.HPDetailCategoryNames?.names?.[language]?.[cat]||window.HPGlobal?.category(cat,language)||directory.data[cat].title[0];
   const title=hero.querySelector("h1"), description=hero.querySelector("p");
   const guidance=window.HPDetailGuides?.t(cat,language);
   if(title&&title.textContent!==name)title.textContent=name;
   if(description&&guidance&&description.textContent!==guidance)description.textContent=guidance;
   if(!hero.querySelector(".hp-v3-daily-photo")){
    const figure=make("figure","hp-v3-daily-photo"),img=make("img");img.alt="";img.src="/assets/editorial-"+cat+".webp";img.decoding="async";
    const caption=make("figcaption");caption.dataset.noBilingual="";figure.append(img,caption);hero.append(figure);
   }
   const caption=hero.querySelector("figcaption");
   const captionText=window.HPDetailText?.from(["AI illustration","AI 참고 이미지","Ảnh minh họa AI"],({ko:"AI 참고 이미지",vi:"Ảnh minh họa AI"})[language]||"AI illustration")||"AI illustration";
   if(caption&&caption.textContent!==captionText)caption.textContent=captionText;
  }
  const layout=main.querySelector("#daily-content .daily-layout"),left=layout?.firstElementChild,panel=left?.querySelector(":scope > .daily-panel");
  if(panel&&!panel.id)panel.id="hp-v3-daily-guide";
  if(left)fold(left,"daily",["hp-v3-daily-guide"],"Before you go");
 }
 if(firstMain!==main){firstMain=main;followHash()}
}
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;apply()})}
document.addEventListener("click",event=>{
 const link=event.target.closest("a[href^='#']"),choose=event.target.closest("[data-choose],#plans [data-usage]");
 if(link){try{
  const id=decodeURIComponent(link.hash.slice(1));const target=document.getElementById(id);openTarget(target);
  if(link.matches(".hp-v4-guide-link")&&target){
   // WebKit can apply native hash scrolling before a localized disclosure has
   // been opened. Open the real target after the next layout pass as well.
   event.preventDefault();history.replaceState(history.state,"","#"+encodeURIComponent(id));
   requestAnimationFrame(()=>{const n=document.getElementById(id);openTarget(n);
    requestAnimationFrame(()=>{const current=document.getElementById(id);openTarget(current);current?.scrollIntoView({block:"start"});});});
  }
 }catch{}}
 if(choose)openTarget(document.getElementById("prepare"));
},true);
window.addEventListener("hashchange",followHash);document.addEventListener("kw:locale",schedule);
new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});apply();
})();
