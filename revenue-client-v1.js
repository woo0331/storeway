'use strict';
(function(){
 const config=window.REVENUE_CONFIG; if(!config)return;document.documentElement.dataset.revPlatform=config.platform;let enabled=false;
 const $=(s,r=document)=>r.querySelector(s);
 const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
 const req=async(op,p)=>{const h=Object.assign({'Accept':'application/json'},window.amAuthHeaders?window.amAuthHeaders():{});const opt={headers:h,cache:'no-store'};let u='/api/revenue?op='+encodeURIComponent(op);if(p){opt.method='POST';h['Content-Type']='application/json';opt.body=JSON.stringify({op,...p});}const r=await fetch(u,opt);const j=await r.json();if(!r.ok)throw Error(j.error||'연결 실패');return j;};
 function event(ad,kind){fetch('/api/revenue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op:'event',token:ad.token,kind}),keepalive:true}).catch(()=>{});}
 function card(a){const el=node('a',undefined,'rev-banner');try{const u=new URL(a.link);if(u.protocol!=='https:'||u.username||u.password)return null;el.href=u.href;}catch{return null;}el.target='_blank';el.rel='sponsored nofollow noopener noreferrer';const body=node('div',undefined,'rev-copy');body.append(node('small','광고 · '+a.advertiser,'rev-label'),node('strong',a.headline),node('span',a.description),node('b','자세히 보기 →','rev-cta'));el.append(body);if(a.creative&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(a.creative)){const img=node('img');img.src=a.creative;img.alt='';img.loading='lazy';img.onerror=()=>img.remove();el.append(img);}el.addEventListener('click',()=>event(a,'click'));const io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting&&x.intersectionRatio>=.5)){event(a,'view');io.disconnect();}},{threshold:.5});io.observe(el);return el;}
 // Exactly one new paid placement per supported page, immediately before the footer.
 // Keep navigation safe: a delayed response from a previous SPA route cannot render.
 let selected=null;
 function target(){
  const path=location.pathname.replace(/\/$/,'')||'/';
  const category=config.paths[path];
  const placement=path==='/'?'home':category&&config.categories.includes(category)?'category':null;
  const anchor=$(config.bottom);
  return placement&&anchor&&anchor.isConnected?{anchor,path,placement,category:placement==='category'?category:'',wrap:null}:null;
 }
 async function attach(t){
  try{
   const r=await fetch('/api/revenue?op=public&placement='+t.placement+'&category='+encodeURIComponent(t.category),{cache:'no-store'});
   if(!r.ok||selected!==t||!t.anchor.isConnected)return;
   const {items}=await r.json();
   if(selected!==t||location.pathname.replace(/\/$/,'')!==(t.path==='/'?'':t.path)||!t.anchor.isConnected)return;
   enabled=true;mount();
   if(!items?.length)return;
   const c=card(items[0]);if(!c)return;
   const wrap=node('section',undefined,'rev-slot '+config.wrap);wrap.setAttribute('aria-label','유료 광고');wrap.append(c);
   t.wrap=wrap;t.anchor.before(wrap);
  }catch{}
 }
 function mount(){
  const t=target();
  if(!selected||!t||selected.anchor!==t.anchor||selected.path!==t.path){
   if(selected?.wrap)selected.wrap.remove();
   selected=t;
   if(t)attach(t);
  }
  const footer=$(config.footer);
  if(enabled&&footer&&!$('.rev-footer-link',footer)){const a=node('a','광고 문의','rev-footer-link');a.href='/advertising.html';footer.append(a);}
 }
 function message(s,err=false){const m=$('#rev-message');m.textContent=s;m.className=err?'rev-error':'';}
 const labels={home:'메인 하단 배너',category:'카테고리 하단 광고',recommended:'기존 추천 업체 (신규 판매 중지)'};
 const states={pending:'검수 대기',approved:'견적 승인 · 입금 확인 전',live:'집행 승인',rejected:'반려',stopped:'중단'};
 async function list(admin){const x=await req(admin?'admin':'mine');const rows=$('#rev-rows');rows.replaceChildren();if(!x.items.length){rows.append(node('p','등록된 광고가 없습니다.'));return;}
 for(const r of x.items){const block=node('article',undefined,'rev-record');block.append(node('b',r.headline),node('span',r.advertiser+' · '+labels[r.placement]+(r.category?' · '+r.category:'')),node('span',r.starts_on+' ~ '+r.ends_on),node('span',states[r.state]||r.state),node('span','노출 '+r.views+' · 클릭 '+r.clicks+(r.quoted_won?' · 견적 '+Number(r.quoted_won).toLocaleString()+'원':'')));
 if(admin){if(r.creative&&/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(r.creative)){const im=node('img');im.src=r.creative;im.alt='검수할 광고 이미지';im.style.maxWidth='100%';im.style.maxHeight='180px';im.style.objectFit='contain';block.append(im);}const link=node('a','광고 연결 주소 검토');link.href=r.link;link.target='_blank';link.rel='noopener noreferrer';block.append(link);const buttons=node('div',undefined,'rev-actions');const action=(title,op,extra)=>{const b=node('button',title);b.type='button';b.addEventListener('click',async()=>{b.disabled=true;try{const p=extra?extra():{};if(p===null)return;await req(op,{id:r.id,...p});message('처리되었습니다.');await list(true);}catch(e){message(e.message,true);}finally{b.disabled=false;}});buttons.append(b);};if(r.state==='pending'){action('견적 승인','approve',()=>{const a=prompt('협의한 광고료(원)를 입력하세요. 실제 결제는 발생하지 않습니다.');if(a===null)return null;const amount=Number(a);if(!Number.isSafeInteger(amount)||amount<1||amount>100000000)throw Error('금액을 확인하세요.');return {amount};});action('반려','reject',()=>confirm('광고 신청을 반려할까요?')?{}:null);}if(r.state==='approved')action('입금 확인 후 집행','activate',()=>confirm('실제 입금 내역과 광고 소재 및 연결 주소를 확인했습니까? 이 버튼은 결제를 실행하지 않습니다.')?{receipt_confirmed:true}:null);if(['approved','live'].includes(r.state))action('중단','stop',()=>confirm('광고를 중단할까요?')?{}:null);block.append(buttons);}rows.append(block);}
 }
 async function center(){
  document.body.dataset.platform=config.platform;$('#rev-brand').textContent=config.name;const form=$('#rev-form'),category=form.elements.category;
  for(const k of config.categories){const o=node('option',config.categoryNames[k]||k);o.value=k;category.append(o);}
  const place=form.elements.placement;function sync(){category.disabled=place.value!=='category';category.required=!category.disabled;}place.onchange=sync;sync();
  const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());form.elements.starts_on.min=date;form.elements.ends_on.min=date;
  if(!window.amAuthAsk){message('로그인 연결을 확인할 수 없습니다.',true);return;}
  const auth=await window.amAuthAsk();if(!auth||!auth.signedIn){$('#rev-login').hidden=false;message('먼저 기존 계정으로 로그인하세요.');return;}
  $('#rev-login').hidden=true;form.hidden=false;const admin=['admin','staff'].includes(auth.role);
  const toggle=$('#rev-admin');toggle.hidden=!admin;let adminMode=false;toggle.onclick=async()=>{adminMode=!adminMode;form.hidden=adminMode;toggle.textContent=adminMode?'내 광고 보기':'관리자 검수';try{await list(adminMode);}catch(e){message(e.message,true);}};
  try{await list(false);}catch(e){message(e.message,true);}
  form.onsubmit=async e=>{e.preventDefault();const btn=$('button[type=submit]',form);btn.disabled=true;try{const fd=new FormData(form);const p=Object.fromEntries(fd.entries());delete p.image;p.category=category.disabled?'':category.value;p.creative='';const image=form.elements.image.files[0];if(image){if(!['image/jpeg','image/png','image/webp'].includes(image.type)||image.size>299000)throw Error('JPG·PNG·WEBP, 299KB 이하 이미지를 선택하세요.');p.creative=await new Promise((resolve,reject)=>{let r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(image);});}
   await req('submit',p);message('검수 요청이 접수되었습니다. 승인 전 공개되지 않습니다.');form.reset();sync();await list(false);
  }catch(e){message(e.message,true);}finally{btn.disabled=false;}};
 }
 function start(){if($('#rev-center')){center().catch(()=>message('광고주 센터 연결에 실패했습니다.',true));return;}mount();let queued=false;const mo=new MutationObserver(()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;mount();});});mo.observe(document.body,{childList:true,subtree:true});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
