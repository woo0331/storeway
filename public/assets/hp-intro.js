/* First-visit brand intro shown over the HANPORT home page.
   Loaded synchronously in <head> so the home page never flashes first. Nothing here is clickable except Skip.
   Preview any time with /?intro=1. Remove the script tag in index.html to turn it off. */
(()=>{'use strict';
const KEY='hanport.intro.v1',root=document.documentElement,force=new URLSearchParams(location.search).get('intro')==='1';
if(!force){
  // Deep links, automated checks and crawlers go straight to the home page.
  if(location.hash||navigator.webdriver||/bot|crawl|spider|slurp|yeti|lighthouse/i.test(navigator.userAgent))return;
  // Without storage we could not remember the visit, so do not show it at all.
  try{if(localStorage.getItem(KEY))return;localStorage.setItem(KEY,'1');if(localStorage.getItem(KEY)!=='1')return}catch{return}
}
const W={
ko:{skip:'건너뛰기',go:'시작하기',
a:['한국에 도착했습니다.','이제 무엇부터 해야 할까요?'],
b:['한포트는 외국인을 위한 한국 생활 플랫폼입니다.','필요한 정보와 서비스를 한곳에서, 내 언어로 찾으세요.'],
c:['생활에 필요한 19가지를 한곳에','31개 언어로 찾고, 비교하고, 상담까지 요청하세요.'],
s:['휴대폰·유심','주거·부동산','일자리','비자·행정','인터넷·TV','가전 렌탈','이사·청소','자동차·이동','쇼핑','중고거래','커뮤니티','혜택·이벤트','병원·약국','대중교통','한국어·교육','금융·송금','외국 식품','동네 생활','숙소·관광'],
g:'한국에서의 매일을, 한포트와 함께.'},
en:{skip:'Skip intro',go:'Enter site',
a:['You’ve arrived in Korea.','So, what comes first?'],
b:['HANPORT is a platform for international residents in Korea.','Find the information and services you need, in your own language.'],
c:['19 everyday needs in one place','Search, compare and ask for help in 31 languages.'],
s:['Mobile & SIM','Housing','Jobs','Visa & admin','Internet & TV','Appliance rental','Moving & cleaning','Cars & mobility','Shopping','Used goods','Community','Benefits & events','Health','Transport','Korean & education','Banking','Groceries','Local area','Stays & tours'],
g:'Every day in Korea, with HANPORT.'},
vi:{skip:'Bỏ qua',go:'Vào trang',
a:['Bạn đã đến Hàn Quốc.','Giờ nên bắt đầu từ đâu?'],
b:['HANPORT là nền tảng cuộc sống tại Hàn Quốc dành cho người nước ngoài.','Tìm thông tin và dịch vụ cần thiết bằng ngôn ngữ của bạn.'],
c:['19 nhu cầu hằng ngày ở một nơi','Tìm, so sánh và yêu cầu tư vấn bằng 31 ngôn ngữ.'],
s:['Điện thoại, SIM','Nhà ở','Việc làm','Thị thực','Internet, TV','Thuê đồ điện','Chuyển nhà','Ô tô, đi lại','Mua sắm','Đồ cũ','Cộng đồng','Ưu đãi','Y tế','Giao thông','Tiếng Hàn','Ngân hàng','Thực phẩm','Khu phố','Du lịch'],
g:'Mỗi ngày tại Hàn Quốc, cùng HANPORT.'}};
const saved=(()=>{try{return JSON.parse(localStorage.getItem('kokoway.locale.v2'))}catch{return null}})();
const want=String(root.dataset.hpLocale||saved||navigator.language||'en').slice(0,2).toLowerCase();
const L=Object.hasOwn(W,want)?want:'en',w=W[L],A='/assets/intro/';
const CSS=`:host{color-scheme:dark;--navy:#082448;--sky:#dcebf8;--serif:"HP Hahmlet","Noto Serif KR",Georgia,serif;--g:max(5vw,20px)}
*{box-sizing:border-box;min-width:0;margin:0}
.film{position:fixed;inset:0;z-index:2147483000;overflow:hidden;transition:opacity .45s;background:var(--navy);color:#fff;font:clamp(17px,1.45vw,22px)/1.6 "Inter Variable","Pretendard Variable",system-ui,sans-serif;cursor:default;user-select:none;-webkit-user-select:none}
.film.out{opacity:0;pointer-events:none}
:lang(ko){word-break:keep-all}
img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
h1,h2{font-family:var(--serif);font-weight:600;font-size:clamp(34px,min(5vw,9vh),76px);line-height:1.17;letter-spacing:-.02em;text-wrap:balance}
p{text-wrap:pretty;max-width:36em}h1+p,h2+p{margin-top:clamp(12px,2vh,22px)}

header{position:fixed;z-index:9;top:0;left:0;right:0;display:flex;justify-content:space-between;align-items:center;padding:clamp(14px,2.6vh,28px) var(--g)}
.logo{display:flex;align-items:center;gap:11px;font:600 clamp(20px,1.8vw,26px) var(--serif);transition:color .8s}
.logo img{width:44px;height:44px}
.film[data-n="1"] .logo{color:var(--navy)}
.skip{display:flex;align-items:center;gap:10px;min-height:48px;padding:0 22px;border-radius:10px;background:#fff;color:var(--navy);font-size:17px;font-weight:650;border:0;font-family:inherit;white-space:nowrap;flex:none;cursor:pointer}
.skip:hover{background:var(--sky)}.skip:focus-visible{outline:3px solid #2187dd;outline-offset:3px}
.skip svg{width:20px;fill:none;stroke:currentColor;stroke-width:2.2}

.s{position:fixed;inset:0;opacity:0;transition:opacity .7s;overflow:hidden;background:var(--navy)}
.s.on{opacity:1}
.bg{position:absolute;inset:0;transform:scale(1.02);transition:transform 0s .8s}
.on .bg{transform:scale(1.1);transition:transform 6s linear}
.t{position:absolute;left:var(--g);right:var(--g);bottom:clamp(64px,12vh,120px);max-width:900px}
.dim::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,#061a35f2 0,#061a35b8 32%,#061a3500 68%)}
.dim .t{z-index:1}
.r{opacity:0;transform:translateY(22px);transition:opacity 0s .7s,transform 0s .7s}
.on .r{opacity:1;transform:none;transition:opacity .6s calc(.25s + var(--d,0)*.3s),transform .6s calc(.25s + var(--d,0)*.3s) cubic-bezier(.2,.7,.2,1)}

/* what we are */
.lite{background:#fdf3e6;color:var(--navy)}
.lite::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#fdf3e6 8%,#fdf3e6d9 36%,#fdf3e600 68%)}
.lite .t{z-index:1;top:0;bottom:0;display:flex;flex-direction:column;justify-content:center;max-width:min(680px,90vw)}
.lite img{object-position:80% 100%}

/* 19 services */
.grid{position:absolute;inset:clamp(78px,12vh,104px) var(--g) clamp(40px,6vh,60px);display:grid;grid-template-columns:repeat(6,1fr);grid-template-rows:repeat(4,minmax(0,1fr));gap:10px}
.grid .h{grid-column:span 5;align-self:center;padding-right:20px}.grid h2{font-size:clamp(28px,min(3.6vw,6.6vh),56px)}.grid .h p{margin-top:6px;max-width:none}
.c{position:relative;border-radius:10px;overflow:hidden}
.on .c{transition-duration:.6s;transition-delay:calc(.3s + var(--i)*.05s)}
.c::after{content:"";position:absolute;inset:40% 0 0;background:linear-gradient(0deg,#061a35e6,#061a3500)}
.c b{position:absolute;z-index:1;left:12px;right:8px;bottom:8px;font-size:clamp(13px,1.15vw,17px);font-weight:600;line-height:1.25}
.end{display:none}


.fin{text-align:center}.fin img{object-position:78% 50%}
.fin .t{z-index:1;inset:0 var(--g);max-width:none;display:flex;flex-direction:column;align-items:center;justify-content:center}
.fin::after{content:"";position:absolute;inset:0;background:#061a3573}
.fin .t img{width:clamp(76px,13vh,120px);height:auto;margin-bottom:26px;filter:none}
.fin .u{font-weight:650;margin-top:26px}

.bar{position:fixed;z-index:9;left:var(--g);right:var(--g);bottom:clamp(18px,3vh,30px);display:flex;gap:6px}
.bar i{flex:1;height:3px;border-radius:2px;background:#8fa3bd80;overflow:hidden}
.bar i::after{content:"";display:block;height:100%;background:#fff;transform:scaleX(0);transform-origin:0 0}
.film[data-n="1"] .bar i::after{background:var(--navy)}
.bar .d::after{transform:none}.bar .p::after{animation:f var(--t) linear forwards}
@keyframes f{to{transform:none}}

@media(max-width:760px),(max-aspect-ratio:1/1){
.lite::after{background:linear-gradient(180deg,#fdf3e6 34%,#fdf3e6cc 50%,#fdf3e600 66%)}
.lite .bg{top:38%}.lite .t{justify-content:flex-start;top:clamp(92px,14vh,150px)}
.grid{grid-template-columns:repeat(4,1fr);grid-template-rows:auto repeat(5,minmax(0,1fr));gap:7px}
.grid .h{grid-column:1/-1;padding:4px 0 8px}.c b{left:7px;right:4px;bottom:6px;font-size:13px}
.end{display:grid;place-items:center;border-radius:10px;background:#143a68}.end img{width:52%;height:auto}
}
@media(max-width:760px) and (max-height:740px){.film{font-size:15.5px;line-height:1.45}h1,h2{font-size:28px}
.lite .bg{top:46%}.lite .t{top:86px}.fin .t img{margin-bottom:16px}}
@media(max-width:420px){.c b{font-size:12px;letter-spacing:-.03em}.logo img{width:38px;height:38px}.skip{padding:0 16px;font-size:16px}}
@media(prefers-reduced-motion:reduce){.bg,.on .bg{transform:none;transition:none}.r,.on .r{transform:none;transition-delay:0s}}`;
try{const f=new FontFace('HP Hahmlet','url('+A+'hahmlet-600.woff2)',{weight:'600'});document.fonts.add(f);f.load().catch(()=>{})}catch{}
const bg=n=>`<div class="bg"><img src="${A+n}.webp" alt=""></div>`,r=(d,x,t='p')=>`<${t} class="r" style="--d:${d}">${x}</${t}>`;
const pics='mobile home jobs visa internet rental moving car shopping used community benefits health transit education banking food neighborhood travel'.split(' ');
// [milliseconds, layout, content]; 0 stays on screen until the visitor enters.
const film=[
[3000,'dim',bg('arrive')+`<div class="t">${r(0,w.a[0],'h2')}${r(2,w.a[1])}</div>`],
[4000,'lite',bg('seoul')+`<div class="t">${r(0,w.b[0],'h2')}${r(1,w.b[1])}</div>`],
[4500,'',`<div class="grid"><div class="h">${r(0,w.c[0],'h2')}${r(1,w.c[1])}</div>${pics.map((p,i)=>`<div class="c r" style="--i:${i}"><img src="${A}s-${p}.webp" alt=""><b>${w.s[i]}</b></div>`).join('')}<div class="end"><img src="/assets/hanport.svg" alt=""></div></div>`],
[0,'fin',bg('night')+`<div class="t"><img class="r" src="/assets/hanport.svg" alt="">${r(.6,w.g,'h2')}<p class="r u" style="--d:1.6">storeway.co.kr</p></div>`]];
const host=document.createElement('div');host.id='hanport-intro';host.lang=L;
const box=host.attachShadow({mode:'open'});
box.innerHTML=`<style>${CSS}</style><div class="film" data-n="0" lang="${L}" role="dialog" aria-modal="true" aria-label="HANPORT">
<header><div class="logo"><img src="/assets/hanport.svg" alt="">HANPORT</div>
<button type="button" class="skip"><span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button></header>
${film.map(f=>`<section class="s ${f[1]}">${f[2]}</section>`).join('')}
<div class="bar" aria-hidden="true">${film.map(()=>'<i></i>').join('')}</div></div>`;
const el=box.querySelector('.film'),S=[...box.querySelectorAll('.s')],B=[...box.querySelector('.bar').children],label=box.querySelector('.skip span');
let timer,open=true;
const show=n=>{if(!open)return;el.dataset.n=n;
  S.forEach((s,i)=>s.classList.toggle('on',i===n));
  B.forEach((b,i)=>{b.className=i<n||!film[i][0]&&i===n?'d':i===n?'p':'';b.style.setProperty('--t',film[i][0]+'ms')});
  label.textContent=film[n][0]?w.skip:w.go;
  if(film[n][0])timer=setTimeout(()=>show(n+1),film[n][0])};
const overflow=root.style.overflow;
const lock=()=>{if(open&&document.body)document.body.inert=true};
const close=()=>{if(!open)return;open=false;clearTimeout(timer);root.style.overflow=overflow;document.body.inert=false;el.classList.add('out');setTimeout(()=>host.remove(),500)};
box.querySelector('.skip').addEventListener('click',close);
addEventListener('keydown',e=>{if(open&&e.key==='Escape')close()});
label.textContent=w.skip;root.style.overflow='hidden';root.append(host);
document.body?lock():document.addEventListener('DOMContentLoaded',lock);
const first=S[0].querySelector('img');
Promise.race([first.decode().catch(()=>{}),new Promise(z=>setTimeout(z,2500))]).then(()=>requestAnimationFrame(()=>show(0)));
})();
