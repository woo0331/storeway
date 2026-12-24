/* Respect previously selected languages; browser is a first-visit preference, not nationality. */
(()=>{'use strict';const supported=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
const explicit=document.documentElement.dataset.hpLocale, route=document.documentElement.dataset.hpRoute;
window.HPPagePath=route||location.pathname;
if(['ko','vi'].includes(explicit)){try{localStorage.setItem('kokoway.locale.v2',JSON.stringify(explicit));localStorage.setItem('kokoway.lang.v1',JSON.stringify(explicit))}catch{};return;}
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
function resolve(raw){let tag=String(raw||'').replace(/_/g,'-').toLowerCase();if(tag.startsWith('zh'))return /(?:hant|tw|hk|mo)(?:-|$)/.test(tag)?'zh-TW':'zh-CN';let base=tag.split('-')[0];if(base==='tl')base='fil';if(base==='in')base='id';return supported.includes(base)?base:null}
try{if(!supported.includes(read('kokoway.locale.v2'))&&!supported.includes(read('kokoway.lang.v1'))&&!(location.pathname==='/request'&&new URLSearchParams(location.search).get('kind')==='partner')){const locale=(navigator.languages||[navigator.language]).map(resolve).find(Boolean)||'en';localStorage.setItem('kokoway.locale.v2',JSON.stringify(locale));localStorage.setItem('kokoway.lang.v1',JSON.stringify(['en','ko','vi'].includes(locale)?locale:'en'));}}catch{}
})();
