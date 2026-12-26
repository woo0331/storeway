"use strict";
(()=>{
 const {common,maps}=window.KokoWayBilingualData||{};if(!common||!maps)return;
 const sources=[...document.scripts].flatMap(s=>s.dataset.hpSources?s.dataset.hpSources.split(" "):[s.src.split("/").pop()]);
 // Locale strings remain the source of truth. Page-local wording takes precedence.
 const dictionary=Object.assign(Object.create(null),common,...Object.values(maps),...sources.filter(s=>maps[s]).map(s=>maps[s]));
 const normalize=s=>String(s||"").replace(/\s+/g," ").trim();
 const translate=s=>{let k=normalize(s);if(!k||/[가-힣]/.test(k))return "";if(dictionary[k])return dictionary[k];
  const count=k.match(/^(\d+) (options selected|types selected|services selected)$/);if(count)return count[1]+"개 선택됨";
  const progress=k.match(/^(\d+\s*\/\s*\d+) completed$/);if(progress)return progress[1]+" 완료";
  const results=k.match(/^Matching services:\s*(\d+)$/);if(results)return "검색 결과: "+results[1]+"개";
  return "";
 };
 const selector="h1,h2,h3,h4,h5,p,button,a,label,summary,li,dt,dd,th,td,small,strong,span,div";
 const excluded=".kw-bi-pair,.category,.brand,.brand-symbol,.brand-word,svg,script,style,noscript,textarea,input,select,option,[contenteditable],.receipt,.guide-result,[data-no-bilingual]";
 // User-entered message bodies are not translated. Status UI still uses the trusted locale dictionary.
 const messageBody=".message.operator,.message.customer,.message.partner";
 let observer=null,scheduled=false;
 function restore(){
  for(const p of document.querySelectorAll(".kw-bi-pair")){
   const primary=p.querySelector(":scope > .kw-bi-primary");if(primary)p.replaceWith(...primary.childNodes);else p.remove();
  }
  for(const o of document.querySelectorAll("option[data-kw-bi-original]")){
   if(o.textContent===o.dataset.kwBiDisplay)o.textContent=o.dataset.kwBiOriginal;
   delete o.dataset.kwBiOriginal;delete o.dataset.kwBiDisplay;
  }
  document.querySelectorAll(".kw-bi-search-hint").forEach(e=>e.remove());
 }
 function option(o){
  // Native selects do not support a two-line label. Preserve the actual value and English source.
  if(o.dataset.kwBiDisplay&&o.textContent===o.dataset.kwBiDisplay)return;
  const original=o.textContent,ko=translate(original);if(!ko||!o.hasAttribute("value"))return;
  const previous=o.value;o.dataset.kwBiOriginal=original;o.dataset.kwBiDisplay=original+" · "+ko;o.textContent=o.dataset.kwBiDisplay;
  if(o.value!==previous)o.value=previous;
 }
 function wrap(el){
  if(el.closest(excluded)||el.closest(messageBody)||el.querySelector(":scope > .kw-bi-pair"))return;
  // Only direct, trusted locale text; never interpret HTML or translate arbitrary content.
  const nodes=[...el.childNodes].filter(n=>n.nodeType===Node.TEXT_NODE&&normalize(n.textContent)||n.nodeType===Node.ELEMENT_NODE&&n.tagName==="BR");
  if(!nodes.length)return;
  // Do not combine text on either side of a non-BR element: its contents may be a dynamic value.
  const first=nodes[0],last=nodes[nodes.length-1];
  for(let n=first;n&&n!==last;n=n.nextSibling)if(n.nodeType===Node.ELEMENT_NODE&&n.tagName!=="BR")return;
  const original=nodes.map(n=>n.nodeType===Node.TEXT_NODE?n.textContent:" ").join(""),ko=translate(original);if(!ko)return;
  const wrapper=document.createElement("span");wrapper.className="kw-bi-pair";
  const primary=document.createElement("span");primary.className="kw-bi-primary";primary.lang="en";
  const secondary=document.createElement("span");secondary.className="kw-bi-ko";secondary.lang="ko";secondary.textContent=ko.replace(/<br\s*\/?\s*>/gi," ");
  el.insertBefore(wrapper,first);for(const n of nodes)primary.append(n);
  wrapper.append(primary,secondary);
 }
 function apply(){
  scheduled=false;observer?.disconnect();
  try{
   if(document.documentElement.lang!=="en"){restore();return}
   for(const el of document.querySelectorAll(selector))wrap(el);
   for(const o of document.querySelectorAll("select option"))option(o);
   const form=document.querySelector("#search-form"), input=document.querySelector("#search");
   if(form&&input&&!document.querySelector(".kw-bi-search-hint")){const ko=translate(input.placeholder);if(ko){const hint=document.createElement("span");hint.className="kw-bi-search-hint";hint.lang="ko";hint.textContent=ko;form.insertAdjacentElement("afterend",hint)}}
  }finally{observer?.observe(document.body,{subtree:true,childList:true,characterData:true});observer?.observe(document.documentElement,{attributes:true,attributeFilter:["lang"]})}
 }
 observer=new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(apply)}});
 apply();
})();
