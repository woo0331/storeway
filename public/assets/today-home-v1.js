'use strict';
(()=>{const el=document.querySelector('#today-home');if(!el)return;const E=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entries=[
 ['/today?tab=food',['Food & deals','식품·특가','Thực phẩm & ưu đãi']],
 ['/today?tab=used',['Secondhand','중고 상품','Đồ đã qua sử dụng']],
 ['/today?tab=jobs',['Job openings','채용 공고','Việc làm']],
 ['/today?tab=community',['Local news','우리 동네 소식','Tin địa phương']],
 ['/today?tab=alerts',['My alerts','내 관심 알림','Thông báo của tôi']]
];function render(){const i=({en:0,ko:1,vi:2})[window.KokoLocale?.current()?.code]??0,L=a=>E(a[i]);el.classList.add('hp-today-compact');el.innerHTML='<div class="td-home-head"><h2>'+L(['Today’s quick links','오늘의 생활 바로가기','Liên kết hôm nay'])+'</h2><a href="/today">'+L(['All updates','전체 소식','Tất cả tin'])+' →</a></div><nav class="hp-today-links" aria-label="'+L(['Today’s quick links','오늘의 생활 바로가기','Liên kết hôm nay'])+'">'+entries.map(([url,title])=>'<a href="'+url+'">'+L(title)+' <span aria-hidden="true">›</span></a>').join('')+'</nav>';}render();document.addEventListener('kw:locale',render)})();
