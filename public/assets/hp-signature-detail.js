/* Shared, idempotent visual layer. Existing feature handlers, data and URLs remain authoritative. */
(()=>{'use strict';
 const paths={mobile:'/services/mobile',jobs:'/jobs',home:'/services/home',banking:'/daily?tab=life&topic=banking',internet:'/services/internet',rental:'/services/rental',moving:'/services/moving',visa:'/services/visa',car:'/services/car',education:'/daily?tab=life&topic=education',food:'/restaurants',used:'/market',community:'/services/community',travel:'/explore'};
 const labels={mobile:['Mobile · SIM','휴대폰·유심','Điện thoại · SIM'],jobs:['Jobs','일자리','Việc làm'],home:['Housing','주거·부동산','Nhà ở'],banking:['Banking · remittance','금융·송금','Ngân hàng · chuyển tiền'],internet:['Internet · TV','인터넷·TV','Internet · TV'],rental:['Furniture · appliances','가구·가전','Nội thất · gia dụng'],moving:['Moving · cleaning','이사·청소','Chuyển nhà · dọn dẹp'],visa:['Visa · admin','비자·행정','Visa · hành chính'],car:['Cars · mobility','자동차·이동','Xe · di chuyển'],education:['Korean · education','한국어·교육','Tiếng Hàn · giáo dục'],food:['Korean restaurants','한국 맛집','Nhà hàng Hàn Quốc'],used:['Secondhand','중고거래','Đồ cũ'],community:['Meetups · friends','모임·친구','Gặp gỡ · bạn bè'],travel:['Stay · travel','숙소·여행','Lưu trú · du lịch']};
 const path=location.pathname.replace(/^\/(ko|vi)(?=\/|$)/,'').replace(/\.html$/,'');
 const params=new URLSearchParams(location.search);
 const category=path==='/daily'&&params.get('tab')==='life'&&['banking','education'].includes(params.get('topic'))?params.get('topic'):Object.keys(paths).find(k=>paths[k]===path);
 if(!category)return;
 const body=document.body;body.dataset.hpSignatureDetail=category;
 const lang=()=>window.HPGlobal?.lang()||document.documentElement.lang||'en';
 const langPath=url=>['ko','vi'].includes(lang())&&url!='/restaurants'?'/'+lang()+url:url;
 const label=id=>{const l=lang();return ['ko','vi','en'].includes(l)?labels[id][l==='ko'?1:l==='vi'?2:0]:id==='food'?(window.HPRestaurants?.t('title',l)||labels[id][0]):window.HPGlobal?.category(id,l)||labels[id][0]};
 // Dining was the only category without the common service rail.
 function restaurantRail(){
  const header=body.querySelector('header');if(!header)return;
  let rail=body.querySelector('.hp-sd-rail');if(!rail){rail=document.createElement('nav');rail.className='hp-sd-rail';header.after(rail)}
  const l=lang();if(rail.dataset.locale===l)return;
  rail.dataset.locale=l;rail.dir=['ar','ur'].includes(l)?'rtl':'ltr';rail.setAttribute('aria-label',window.HPGlobal?.t('All services',l)||'All services');
  const row=document.createElement('div');row.className='hp-sd-rail-inner';
  for(const id of Object.keys(paths)){const a=document.createElement('a');a.className='hp-sd-rail-link';a.href=langPath(paths[id]);a.textContent=label(id);if(id===category)a.setAttribute('aria-current','page');row.append(a)}rail.replaceChildren(row)
 }
 function apply(){
  for(const link of body.querySelectorAll('header a.brand,header a.kw-hub-brand,header a:has(>.hp-mark),header nav a'))link.style.setProperty('color','#fff','important');
  if(category==='food'){const image=body.querySelector('.hp-rest-hero>img');if(image&&image.getAttribute('src')!=='/assets/hp-hd-food.webp'){image.src='/assets/hp-hd-food.webp';image.width=736;image.height=516}restaurantRail()}
  if(['education','banking'].includes(category)){
   const figure=body.querySelector('.hp-v3-daily-photo'),image=figure?.querySelector('img'),src='/assets/hp-hd-'+category+'.webp';
   if(image&&image.getAttribute('src')!==src){image.src=src;image.width=736;image.height=516}
   if(category==='education'&&figure&&!figure.querySelector('.hp-sd-screen-text')){const span=document.createElement('span');span.className='hp-sd-screen-text';span.textContent='가 나 다';span.lang='ko';span.setAttribute('aria-hidden','true');figure.append(span)}
  }
 }
 let pending=false;const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;apply()})};
 document.addEventListener('kw:locale',schedule);
 if(['food','education','banking'].includes(category))new MutationObserver(schedule).observe(body,{childList:true,subtree:true});
 apply();
})();
