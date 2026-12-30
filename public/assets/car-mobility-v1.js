"use strict";
(()=>{
const D=window.HPMobilityData;if(!D||document.body.dataset.service!=="car")return;
const q=s=>document.querySelector(s);
const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text)el.textContent=text;return el};
const button=(cls,text)=>{const b=node("button",cls,text);b.type="button";return b};
const link=(cls,text,href)=>{const a=node("a",cls,text);a.href=href;return a};
const focus=(el)=>{if(!el)return;el.scrollIntoView({block:"start",behavior:"instant"});if(!el.hasAttribute("tabindex"))el.tabIndex=-1;el.focus({preventScroll:true})};
const carFit=()=>q("#kw-fit");
function filter(type,region){
 const fit=carFit();if(!fit)return;const heroRegion=q(".hp-mobility-region");if(heroRegion)delete heroRegion.dataset.pending;
 const change=(sel,value)=>{if(sel&&[...sel.options].some(o=>o.value===value)&&sel.value!==value){sel.value=value;sel.dispatchEvent(new Event("change",{bubbles:true}))}};
 if(region!==undefined)change(fit.querySelector('[data-fit-field="region"]'),region);
 fit.querySelector('[data-fit-action="apply-conditions"]')?.click();
}
function mount(){
 const hero=q(".detail-hero"),fit=carFit();if(!hero||!fit)return;
 const code=D.locale(),t=k=>D.t(k,code);
 if(hero.dataset.mobilityLocale!==code||!hero.querySelector(".hp-mobility-search")){
  const copy=hero.querySelector(".detail-hero-copy");if(!copy)return;
  hero.classList.add("hp-mobility-hero");hero.dataset.mobilityLocale=code;hero.dataset.noBilingual="";
  const heading=copy.querySelector("h1");if(heading)heading.textContent=t("title");
  const p=copy.querySelector("p");if(p)p.textContent=t("subtitle");
  let market=copy.querySelector(".hp-auto-wordmark");if(!market){market=node("span","hp-auto-wordmark","HANPORT AUTO");copy.prepend(market)}
  
  copy.querySelector(".hp-mobility-search")?.remove();
  const search=node("div","hp-mobility-search"),label=node("label","hp-mobility-region-label",t("region"));
  const region=node("select","hp-mobility-region");region.setAttribute("aria-label",t("region"));
  const actual=fit.querySelector('[data-fit-field="region"]');if(actual){for(const o of actual.options)region.add(new Option(o.textContent,o.value));region.value=actual.value}else{region.add(new Option(t("any"),"all"))}
  region.addEventListener("change",()=>{region.dataset.pending="1"});label.append(region);const submit=button("hp-mobility-primary",t("find"));submit.addEventListener("click",()=>{const value=region.value;delete region.dataset.pending;filter("buy",value)});search.append(label,submit);copy.append(search);
  copy.querySelector(".hp-auto-hero-note")?.remove();
  const note=node("p","hp-auto-hero-note",code==="ko"?"자동차 · 오토바이 · 스쿠터":code==="vi"?"Ô tô · Xe máy · Xe tay ga":"Cars · Motorcycles · Scooters");copy.append(note);
 }
 // The car category is a used-vehicle purchase storefront. Do not show transport directories.
 q("#hp-mobility-directory")?.remove();
 const region=q(".hp-mobility-region"),actual=fit.querySelector('[data-fit-field="region"]');
 if(region&&actual&&region.value!==actual.value&&!region.dataset.pending)region.value=actual.value;
}
let scheduled=false;
function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;mount()})}
new MutationObserver(schedule).observe(q("#app")||document.body,{childList:true,subtree:true});
document.addEventListener("change",e=>{if(e.target.matches('#kw-fit [data-fit-field="region"]')){const heroRegion=q('.hp-mobility-region');if(heroRegion)delete heroRegion.dataset.pending;schedule()}});
document.addEventListener("kw:locale",schedule);window.addEventListener("kw:locale",schedule);
schedule();
})();

