"use strict";(()=>{
const $=i=>document.getElementById(i),D=window.HPDirectory,wait=ms=>new Promise(r=>setTimeout(r,ms));
const issues=[],errors=[],widths=[320,360,390,430,768,1280],langs=['en','vi','ko'];
const describe=e=>e.tagName+(e.id?'#'+e.id:'')+(typeof e.className==="string"&&e.className.trim()?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):'');
function audit(f,id,l,w,phase){const d=f.contentDocument,v=f.contentWindow,root=d.documentElement;
const visible=e=>{const r=e.getBoundingClientRect(),s=v.getComputedStyle(e);return r.width>2&&r.height>2&&s.display!=='none'&&s.visibility!=='hidden'&&s.opacity!=='0'&&!e.closest('[hidden],[aria-hidden=true],dialog:not([open]),.fit-sr-only,.sr-only,.visually-hidden,.hp-choice-native,.skip-link')};
const rows=[];const check=(e)=>{if(!visible(e))return;if(e.children.length>0&&!['A','BUTTON','LABEL','SUMMARY'].includes(e.tagName))return;if(!e.textContent.trim()||['SCRIPT','STYLE','SELECT','OPTION','TEXTAREA','INPUT','SVG'].includes(e.tagName)||e.clientWidth<6||e.clientHeight<6)return;const s=v.getComputedStyle(e),r=e.getBoundingClientRect(),text=e.textContent.trim().replace(/\s+/g,' ').slice(0,160);
const x=e.scrollWidth>e.clientWidth+2&&['hidden','clip'].includes(s.overflowX),y=e.scrollHeight>e.clientHeight+2&&['hidden','clip'].includes(s.overflowY);
const off=(r.right>w+2||r.left<-2)&&!(()=>{let a=e.parentElement;while(a&&a!==d.body){const s=v.getComputedStyle(a);if(['auto','scroll','hidden','clip'].includes(s.overflowX)&&a.scrollWidth>a.clientWidth+1)return true;a=a.parentElement}return false})();
if(x||y||off)rows.push({el:describe(e),text,x,y,off,sw:e.scrollWidth,cw:e.clientWidth,sh:e.scrollHeight,ch:e.clientHeight});};
d.querySelectorAll('body *').forEach(check);if(root.scrollWidth>w+1||rows.length||root.lang!==l)issues.push({id,l,w,phase,pageWidth:root.scrollWidth,lang:root.lang,rows:rows.slice(0,35)});
}
async function open(id,l){localStorage.setItem('kokoway.locale.v2',JSON.stringify(l));localStorage.setItem('kokoway.lang.v1',JSON.stringify(l));const f=document.createElement('iframe');f.style.width='390px';f.src=id==='landing'?'/':D.href(id);$('frames').replaceChildren(f);for(let n=0;n<120;n++){const d=f.contentDocument;if(d?.documentElement.lang===l&&(id==='landing'?d.querySelector('.home-page main'):d.querySelector('#kw-fit .hp-simple-main .hp-choice-trigger'))){await Promise.race([d.fonts.ready,wait(900)]);return f;}await wait(100)}throw Error('not ready '+id+' '+l)}
async function run(){ $('run').disabled=true;issues.length=0;errors.length=0;let count=0;const ids=[...Object.keys(D.data),'landing'],total=ids.length*langs.length*widths.length;
const save=()=>{$('report').textContent=JSON.stringify({checks:count,issues,errors},null,2);$('status').textContent='검수 '+count+'/'+total+' · 문제 항목 '+issues.length+' · 실패 '+errors.length};
for(const l of langs)for(const id of ids){try{const f=await open(id,l);for(const w of widths){f.style.width=w+'px';await wait(60);audit(f,id,l,w,'main');count++}if(id!=='landing'){f.style.width='320px';await wait(60);const d=f.contentDocument,box=d.querySelector('#kw-fit');box.querySelector('.hp-simple-more summary')?.click();box.querySelector('.hp-simple-consult-details summary')?.click();await wait(60);audit(f,id,l,320,'advanced');for(const e of box.querySelectorAll('.hp-choice-trigger'))if(e.getBoundingClientRect().width>0&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2))errors.push({id,l,reason:'picker clipped '+e.textContent});}save()}catch(e){errors.push({id,l,reason:e.message});save()}}
$('status').textContent='DONE · '+count+'/'+total+' · 문제 항목 '+issues.length+' · 실패 '+errors.length;$('run').disabled=false;
}
$('run').onclick=run;
})();