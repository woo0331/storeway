"use strict";(()=>{
const $=id=>document.getElementById(id),D=window.HPDirectory, wait=ms=>new Promise(r=>setTimeout(r,ms)),assert=(v,m)=>{if(!v)throw Error(m)};
for(const [id,c] of Object.entries(D.data))$("page").add(new Option(c.title[1],id));$("page").value="internet";
function language(l){localStorage.setItem("kokoway.locale.v2",JSON.stringify(l));localStorage.setItem("kokoway.lang.v1",JSON.stringify(l))}
async function openOnce(path,w,l){language(l);const f=document.createElement("iframe");f.style.width=w+"px";f.src=path;$("frames").replaceChildren(f); for(let i=0;i<100;i++){const d=f.contentDocument;if(d?.querySelector(".hp-simple-main .hp-choice-trigger")&&d.documentElement.lang===l){await wait(100);return [f,d]}await wait(100)}throw Error("Page not ready "+path+" "+l)}
async function open(path,w,l){try{return await openOnce(path,w,l)}catch(e){await wait(150);return openOnce(path,w,l)}}
const change=(f,e,v)=>{e.value=v;e.dispatchEvent(new f.contentWindow.Event("change",{bubbles:true}))};
async function show(){try{const [f,d]=await open(D.href($("page").value),+$("width").value,$("lang").value);const el=d.querySelector(".hp-simple-panel");f.contentWindow.scrollTo(0,el.getBoundingClientRect().top+f.contentWindow.scrollY-92);$("status").textContent="READY "+$("width").value+"px"}catch(e){$("status").textContent="FAIL "+e.message}}
function buttonFor(e){return e.closest("label").parentElement.querySelector(":scope > .hp-choice-trigger")}
function readable(el,label){const r=el.getBoundingClientRect();assert(r.width>0&&r.height>=40,label+" target size");assert(el.scrollWidth<=el.clientWidth+1,label+" horizontal clipping "+el.scrollWidth+"/"+el.clientWidth);assert(el.scrollHeight<=el.clientHeight+2,label+" vertical clipping");}
async function pick(f,d,select,value,label){
 const button=buttonFor(select);assert(button,label+" picker exists");assert(select.hidden,label+" native fallback source hidden");readable(button,label+" closed display");
 assert(button.querySelector(".hp-choice-value").textContent.trim()===select.selectedOptions[0].textContent.trim(),label+" selected display mismatch");
 button.click();const dialog=d.querySelector(".hp-choice-dialog");assert(dialog?.open,label+" dialog open");assert(button.getAttribute("aria-expanded")==="true",label+" expanded");
 const rows=[...dialog.querySelectorAll(".hp-choice-option")];assert(rows.length===select.options.length,label+" all options");
 for(let i=0;i<rows.length;i++){assert(rows[i].textContent===select.options[i].textContent.trim(),label+" full option text");readable(rows[i],label+" option "+i);}
 const option=rows.find(e=>e.dataset.value===value&&!e.disabled);assert(option,label+" choice "+value);
 option.click();await wait(20);assert(!dialog.open,label+" dialog closes");assert(select.value===value,label+" value stored");
 assert(button.querySelector(".hp-choice-value").textContent.trim()===select.selectedOptions[0].textContent.trim(),label+" selected text sync");
 readable(button,label+" chosen display");
}
async function run(){let count=0;const note=x=>{$("status").textContent=x};try{
 const matrix=[];for(const id of Object.keys(D.data)){matrix.push([id,360,"en"],[id,390,"ko"],[id,390,"vi"],[id,1280,"en"])}
 for(const id of ["internet","home","jobs","travel"]){matrix.push([id,1280,"vi"],[id,1280,"ko"])}
 const start=Math.min(matrix.length,Math.max(0,Number(new URLSearchParams(location.search).get('start'))||0));count=start;for(const [id,w,l] of matrix.slice(start)){
  sessionStorage.removeItem("kokoway.fit.v1."+id);localStorage.removeItem("hanport.conditions.v1."+id);
  const [f,d]=await open(D.href(id),w,l),box=d.querySelector("#kw-fit"),main=box.querySelector(".hp-simple-main"),tag=id+" "+w+" "+l;
  assert(main.querySelectorAll("select").length===3,tag+" primary count");assert(main.querySelectorAll(".hp-choice-trigger").length===3,tag+" picker count");
  assert(!box.querySelector(".hp-simple-more").open,tag+" collapsed");assert(d.documentElement.scrollWidth<=f.clientWidth+1,tag+" page overflow");
  for(const el of main.querySelectorAll("select")){const options=[...el.options].filter(o=>o.value&&o.value!=="all"&&!o.disabled);const selected=options.reduce((a,b)=>a.textContent.length>b.textContent.length?a:b);await pick(f,d,el,selected.value,tag+" "+(el.dataset.fitField||el.dataset.marketFilter||el.dataset.simplePreset));assert(!box.querySelector(".fit-active").hidden,tag+" active")}
  const p=box.querySelector("[data-simple-preset]");if(p){const input=box.querySelector('[data-market-filter="'+p.dataset.simplePreset+'"]');assert(input.value===p.value,tag+" exact sync");change(f,input,p.dataset.simplePreset==="contract_months"?"7":"777");assert(buttonFor(p).querySelector(".hp-choice-value").textContent===p.selectedOptions[0].textContent,tag+" custom sync");}
  const detail=box.querySelector(".hp-simple-more");detail.querySelector("summary").click();assert(detail.open,tag+" more open");
  for(const b of detail.querySelectorAll(".hp-choice-trigger"))if(b.getBoundingClientRect().width>0)readable(b,tag+" advanced choice");
  const reply=detail.querySelector("[data-fit-field=reply]");await pick(f,d,reply,"vi",tag+" consultation language");
  assert(d.documentElement.scrollWidth<=f.clientWidth+1,tag+" advanced overflow");
  detail.querySelector("summary").click();assert(!detail.open,tag+" more close");
  const consult=box.querySelector(".hp-simple-consult-details");consult.querySelector("summary").click();for(const b of consult.querySelectorAll(".hp-choice-trigger"))readable(b,tag+" consultation");consult.querySelector("summary").click();
  box.querySelector('[data-fit-action="save-condition"]').click();assert(JSON.parse(f.contentWindow.localStorage.getItem("hanport.conditions.v1."+id))?.conditions,tag+" save");
  box.querySelector('[data-fit-action="clear-chips"]').click();assert(box.querySelector('[data-fit-field="region"]').value==="all",tag+" clear");
  box.querySelector('[data-fit-action="load-condition"]').click();assert(box.querySelector('[data-fit-field="region"]').value!=="all",tag+" load");
  box.querySelector('[data-fit-action="delete-condition"]').click();assert(!f.contentWindow.localStorage.getItem("hanport.conditions.v1."+id),tag+" delete");
  box.querySelector('[data-fit-action="apply-conditions"]').click();assert(box.querySelector(".fit-result-heading")===d.activeElement,tag+" results focus");
  assert(box.querySelector('[data-fit-action="consult"]')?.getAttribute("href")?.includes("category="+id),tag+" consult route");
  count++;note("검수 "+count+"/"+matrix.length+" · "+tag);
 }
 let [f,d]=await open(D.href("internet","carrier","kt"),390,"en"),box=d.querySelector("#kw-fit");
 assert(box.querySelector('[data-fit-action=directory-quick][data-value=kt]').getAttribute("aria-pressed")==="true","KT route");
 await pick(f,d,box.querySelector("[data-fit-field=included]"),"included","included");assert(box.querySelector(".fit-good"),"included suppresses new subscription");
 await pick(f,d,box.querySelector("[data-fit-field=included]"),"excluded","excluded");assert(!box.querySelector(".fit-good"),"not included");
 const region=box.querySelector("[data-fit-field=region]");buttonFor(region).click();let dialog=d.querySelector(".hp-choice-dialog"),input=dialog.querySelector("input");assert(!input.closest("label").hidden,"region search");input.value="nomatch999";input.dispatchEvent(new f.contentWindow.Event("input",{bubbles:true}));assert(!dialog.querySelector(".hp-choice-no-results").hidden,"no options state");input.value="Seoul";input.dispatchEvent(new f.contentWindow.Event("input",{bubbles:true}));assert([...dialog.querySelectorAll(".hp-choice-option")].filter(x=>!x.hidden).length===1,"search filters choices");dialog.querySelector(".hp-choice-close").click();await wait(30);assert(!dialog.open&&d.activeElement===buttonFor(region),"cancel restores focus");
 note("PASS · "+count+"/"+matrix.length+" category/viewport/language checks · full wrapping options · advanced/consultation · save/load/delete · search/cancel · internet safeguard");
 }catch(e){note("FAIL · "+count+" passed · "+e.message)}}
$("show").onclick=show;$("run").onclick=run;show();
})();
