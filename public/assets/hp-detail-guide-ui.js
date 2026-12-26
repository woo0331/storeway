/* A localized, category-specific overview, not a replacement for existing detailed guides. */
(()=>{'use strict';
const D=window.HPDetailGuides,G=()=>window.HPGlobal,T=()=>window.HPDetailText;if(!D||!T())return;
const page=()=>window.HPPagePath||location.pathname;
function category(){
 const body=document.body,route=page(),topic=new URLSearchParams(location.search).get('topic');
 if(D.ids.includes(body.dataset.service))return body.dataset.service;
 if(D.ids.includes(body.dataset.hub))return body.dataset.hub;
 if(route==='/daily'&&D.ids.includes(topic))return topic;
 if(route==='/explore')return 'travel';
 if(route==='/club'||route==='/community')return 'community';
 if(route==='/jobs')return 'jobs';if(route==='/market')return 'used';
 return '';
}
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
let last=null;
function update(){
 const l=T().current(),id=category(),core=['en','ko','vi'].includes(l),existing=document.getElementById('hp-local-guide');
 if(core||!id){existing?.remove();last=null;return}
 // Find the real public content, never account or private operations views.
 const main=document.querySelector('main');if(!main)return;
 if(existing?.isConnected&&existing.dataset.category===id&&existing.lang===l)return;
 existing?.remove();const section=make('section','hp-local-guide');section.id='hp-local-guide';section.dataset.category=id;section.dataset.noBilingual='';section.lang=l;section.dir=['ar','ur'].includes(l)?'rtl':'ltr';
 const heading=make('h2','',window.HPDetailCategoryNames?.names?.[l]?.[id]||G()?.category(id,l)||id),description=make('p','',D.t(id,l));
 const original=make('details',''),summary=make('summary','',T().get('Show original',l)),p=make('p','',D.t(id,'en'));p.lang='en';p.dir='ltr';original.append(summary,p);section.append(heading,description,original);
 const hero=main.querySelector('.detail-hero,.travel-hero,.daily-hero,.kw-hub-hero');
 if(hero&&hero.parentElement===main)hero.insertAdjacentElement('afterend',section);else main.prepend(section);last=section;
}
let scheduled=false;function schedule(){if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;update()})}
document.addEventListener('kw:locale',schedule);window.addEventListener('popstate',schedule);new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true});update();
})();
