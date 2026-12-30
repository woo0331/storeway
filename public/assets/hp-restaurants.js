(()=>{'use strict';
const D=window.HPRestaurants,G=window.HPGlobal;if(!D||!G)return;
const $=id=>document.getElementById(id),make=(tag,cl,text)=>{const x=document.createElement(tag);if(cl)x.className=cl;if(text!==undefined)x.textContent=text;return x};
const cities=Object.keys(D.regions),kr=D.regions;
const cityNames={'zh-CN':['首尔','釜山','全州','济州'],'zh-TW':['首爾','釜山','全州','濟州'],ja:['ソウル','釜山','全州','済州'],ru:['Сеул','Пусан','Чонджу','Чеджу'],ar:['سيول','بوسان','جيونجو','جيجو'],ur:['سیول','بوسان','جیونجو','جیجو'],hi:['सियोल','बुसान','जियोनजू','जेजू'],th:['โซล','ปูซาน','จอนจู','เชจู']};
let lang='en',places=[],state='loading',inflight=false,dishFilter='',savedOnly=false,order='source';
const savedKey='hanport.restaurants.saved.v1';let saved=new Set();try{const x=JSON.parse(localStorage.getItem(savedKey)||'[]');if(Array.isArray(x))saved=new Set(x.filter(v=>typeof v==='string').slice(0,100))}catch{}
function save(id){try{const next=new Set(saved);if(next.has(id))next.delete(id);else{if(next.size>=100)return false;next.add(id)}localStorage.setItem(savedKey,JSON.stringify([...next]));saved=next;return true}catch{return false}}
const local=(en,ko,vi)=>lang==='ko'?ko:lang==='vi'?vi:(G.t(en,lang)||en);
const nav=make('nav','hp-food-nav');nav.setAttribute('aria-label','Restaurants');document.querySelector('.hp-rest-filters').before(nav);
const quick=make('div','hp-food-quick'),toolbar=make('div','hp-food-toolbar');document.querySelector('.hp-rest-filters').after(quick);$('hp-rest-summary').before(toolbar);
function controls(){
 nav.replaceChildren();nav.setAttribute('aria-label',t('title'));
 for(const [label,on,action] of [[t('regions'),!savedOnly,()=>{savedOnly=false;dishFilter='';$('hp-rest-region').value='';$('hp-rest-search').value='';render()}],[local('Saved','관심 맛집','Nhà hàng đã lưu'),savedOnly,()=>{savedOnly=!savedOnly;dishFilter='';$('hp-rest-region').value='';$('hp-rest-search').value='';render()}]]){
  const b=make('button','',label);b.type='button';b.setAttribute('aria-pressed',String(on));b.onclick=action;nav.append(b);
 }
 quick.replaceChildren();const chips=make('div','hp-food-dishes');for(const d of ['',...new Set(places.filter(p=>p.dish!=='other').map(p=>p.dish))]){const b=make('button','',d?t(d):local('All','전체 음식','Tất cả món'));b.type='button';b.setAttribute('aria-pressed',String(d===dishFilter));b.onclick=()=>{dishFilter=d;render()};chips.append(b)}quick.append(chips);
 toolbar.replaceChildren();const h=make('strong','',savedOnly?local('Saved','관심 맛집','Nhà hàng đã lưu'):t('title')),label=make('label','',local('Sort','정렬','Sắp xếp')),select=make('select','');select.append(new Option(local('Default','기본순','Mặc định'),'source'),new Option(local('Name','이름순','Tên'),'name'),new Option(local('Region','지역순','Khu vực'),'region'));select.value=order;select.onchange=()=>{order=select.value;render()};label.append(select);toolbar.append(h,label);
}
const t=k=>D.t(k,lang),city=c=>lang==='ko'?kr[c]:cityNames[lang]?.[cities.indexOf(c)]||c;
const normalized=s=>String(s||'').normalize('NFKC').toLocaleLowerCase(lang).trim();
const dishText=p=>p.dish==='other'?(lang==='ko'?p.dish_ko:p.dish_en+' · '+p.dish_ko):t(p.dish);
function accepted(p){if(!p||typeof p.id!=='string'||!Object.hasOwn(kr,p.city)||!['name','ko','district','source_url','checked_on'].every(k=>typeof p[k]==='string')||!/^\d{4}-\d{2}-\d{2}$/.test(p.checked_on))return false;
 if(p.dish==='other'?(typeof p.dish_en!=='string'||typeof p.dish_ko!=='string'):!D.keys.slice(8).includes(p.dish))return false;
 try{const u=new URL(p.source_url);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&['english.visitkorea.or.kr','www.visitbusan.net'].includes(u.hostname)}catch{return false}}
function filters(){const region=$('hp-rest-region'),value=region.value;const active=cities.filter(c=>places.some(p=>p.city===c));region.replaceChildren(new Option(t('regions'),''),...active.map(c=>new Option(city(c)+(lang==='ko'?'':' · '+kr[c]),c)));region.value=active.includes(value)?value:'';}
function render(){const region=$('hp-rest-region').value,q=normalized($('hp-rest-search').value),grid=$('hp-rest-grid'),summary=$('hp-rest-summary');grid.replaceChildren();controls();
 if(state!=='ready'){summary.textContent=t(state);if(state==='unavailable'){const retry=make('button','hp-rest-link',t('retry'));retry.type='button';retry.onclick=load;grid.append(retry)}return}
 const list=places.filter(p=>(!savedOnly||saved.has(p.id))&&(!dishFilter||p.dish===dishFilter)&&(region===''||p.city===region)&&(!q||normalized([p.name,p.ko,p.city,city(p.city),p.district,dishText(p),p.dish_en,p.dish_ko,D.t(p.dish,'en'),D.t(p.dish,'ko')].join(' ')).includes(q)));
 if(order==='name')list.sort((a,b)=>(lang==='ko'?a.ko:a.name).localeCompare(lang==='ko'?b.ko:b.name,lang));if(order==='region')list.sort((a,b)=>city(a.city).localeCompare(city(b.city),lang));
 summary.textContent=list.length?new Intl.NumberFormat(lang).format(list.length)+' / '+places.length:t('empty');
 for(const p of list){const article=make('article','hp-rest-card'),where=make('p','hp-rest-city',city(p.city)),title=make('h2','',lang==='ko'?p.ko:p.name),local=make('p','hp-rest-korean',lang==='ko'?p.name:p.ko),dish=make('p','hp-rest-dish',dishText(p)),district=make('p','hp-rest-district',p.district),source=make('p','hp-rest-source',(new URL(p.source_url).hostname==='www.visitbusan.net'?'Visit Busan':'Visit Korea')+' · '+t('checked')+' '+p.checked_on),button=make('a','hp-rest-link',t('guide'));
 local.lang=lang==='ko'?'en':'ko';local.dir='ltr';district.lang='ko';district.dir='ltr';title.dir='auto';where.dir='auto';dish.dir='auto';button.href=p.source_url;button.target='_blank';button.rel='noopener noreferrer';article.dataset.restaurant=p.id;const toggle=make('button','hp-food-save',saved.has(p.id)?(lang==='ko'?'저장됨':G.t('Saved',lang)):(lang==='ko'?'관심 저장':G.t('Save',lang)));toggle.type='button';toggle.setAttribute('aria-pressed',String(saved.has(p.id)));toggle.onclick=()=>{if(save(p.id))render();else summary.textContent=lang==='ko'?'이 기기에 저장하지 못했습니다.':'Unable to save on this device.'};const actions=make('div','hp-food-card-actions');actions.append(button,toggle);article.append(where,title,local,dish,district,source,actions);grid.append(article);}
}
function apply(){lang=G.lang();const pack=window.KokoLocale?.current();document.documentElement.lang=lang;document.documentElement.dir=['ar','ur'].includes(lang)?'rtl':'ltr';document.title=t('title')+' | HANPORT';document.querySelector('.hp-rest-footer a[href="/privacy"]').textContent=window.HPDetailText?.get('Privacy',lang)||'Privacy';$('hp-rest-home').textContent=pack?.home||'Home';$('hp-rest-home').href=['ko','vi'].includes(lang)?'/'+lang:'/';$('hp-rest-travel').textContent=G.t('Travel',lang);$('hp-rest-travel').href=['ko','vi'].includes(lang)?'/'+lang+'/explore':'/explore';for(const [id,key] of Object.entries({'hp-rest-title':'title','hp-rest-intro':'intro','hp-rest-warning':'warning','hp-rest-search-label':'search'}))$(id).textContent=t(key);
 $('hp-rest-search').placeholder=t('search');$('hp-rest-region-label').textContent=G.t('Region',lang);document.querySelector('.hp-rest-filters').setAttribute('aria-label',G.t('Search',lang));filters();render();}
async function load(){if(inflight)return;inflight=true;state='loading';render();const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
 try{const r=await fetch('/api/restaurants',{method:'POST',headers:{'Content-Type':'application/json'},cache:'no-store',credentials:'same-origin',body:JSON.stringify({op:'public_list',data:{}}),signal:controller.signal});const j=await r.json();if(!r.ok||!Array.isArray(j?.data?.items)||j.data.items.some(p=>!accepted(p)))throw Error('unavailable');places=j.data.items;state='ready';}
 catch{places=[];state='unavailable'}finally{clearTimeout(timer);inflight=false;filters();render()}}
$('hp-rest-search').addEventListener('input',render);$('hp-rest-region').addEventListener('change',render);document.addEventListener('kw:locale',apply);apply();load();
})();

