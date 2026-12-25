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
 if(type&&type!=="taxi"){
  change(fit.querySelector('[data-market-filter="price_unit"]'),"");
  change(fit.querySelector('[data-market-filter="use"]'),type);
 }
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
  copy.querySelector(".hp-mobility-search")?.remove();
  const search=node("div","hp-mobility-search"),label=node("label","hp-mobility-region-label",t("region"));
  const region=node("select","hp-mobility-region");region.setAttribute("aria-label",t("region"));
  const actual=fit.querySelector('[data-fit-field="region"]');if(actual){for(const o of actual.options)region.add(new Option(o.textContent,o.value));region.value=actual.value}else{region.add(new Option(t("any"),"all"))}
  region.addEventListener("change",()=>{region.dataset.pending="1"});label.append(region);const submit=button("hp-mobility-primary",t("find"));submit.addEventListener("click",()=>{const value=region.value;delete region.dataset.pending;filter(null,value)});search.append(label,submit);copy.append(search);
 }
 let directory=q("#hp-mobility-directory");
 if(!directory||directory.dataset.locale!==code){
  directory?.remove();directory=node("section","hp-mobility-directory");directory.id="hp-mobility-directory";directory.dataset.locale=code;directory.dataset.noBilingual="";
  const title=node("h2","hp-mobility-heading",t("services")),tiles=node("div","hp-mobility-tiles");
  for(const type of D.types){
   const b=button("hp-mobility-tile","");b.dataset.mobilityType=type;
   const pic=node("img");pic.src="/assets/mobility-"+type+".webp";pic.alt="";pic.loading="lazy";pic.decoding="async";pic.width=380;pic.height=250;
   const label=node("span","hp-mobility-tile-label",t(type));
   b.append(pic,label);b.addEventListener("click",()=>type==="taxi"?focus(q("#hp-mobility-official")):filter(type,q(".hp-mobility-region")?.value));tiles.append(b);
  }
  const photos=node("p","hp-mobility-source",t("image"));
  const official=node("section","hp-mobility-official");official.id="hp-mobility-official";official.tabIndex=-1;
  official.append(node("h2","hp-mobility-heading",t("official")));
  const grid=node("div","hp-mobility-official-grid");
  for(const [name,url,kind] of D.official){
   const a=link("hp-mobility-official-link",name,url);a.target="_blank";a.rel="noopener noreferrer";a.dataset.provider=kind;
   const mark=node("span","hp-mobility-external","↗");mark.setAttribute("aria-hidden","true");a.append(mark);grid.append(a);
  }
  official.append(grid,node("p","hp-mobility-source",t("external")));
  const partner=node("nav","hp-mobility-partner-nav");
  partner.append(link("hp-mobility-guide-link",t("guide"),"#prepare"),link("hp-mobility-outline",t("join"),"/request?kind=partner&category=car"));
  directory.append(title,tiles,photos,official,partner);fit.before(directory);
 }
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
