'use strict';
(()=>{const el=document.querySelector('#today-home');if(!el)return;const E=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const entries=[
 ['/today?tab=food','editorial-food.webp',['Food & daily deals','식품·오늘의 특가','Thực phẩm & ưu đãi'],['Verified offers','검수 상품 보기','Tin đã duyệt']],
 ['/today?tab=used','editorial-used.webp',['Secondhand finds','중고 상품 찾기','Đồ đã qua sử dụng'],['Local listings','지역 매물 보기','Tin địa phương']],
 ['/today?tab=jobs','editorial-jobs.webp',['New jobs','새로운 일자리','Việc làm mới'],['Browse opportunities','채용 공고 보기','Xem cơ hội']],
 ['/today?tab=community','editorial-community.webp',['Around you','우리 동네 소식','Quanh bạn'],['Questions & meetups','질문·모임 정보','Hỏi đáp & gặp gỡ']]
];function render(){const i=({en:0,ko:1,vi:2})[window.KokoLocale?.current()?.code]??0,L=a=>E(a[i]);el.innerHTML='<div class="td-home-head"><h2>'+L(['Today in Korea','오늘의 한국 생활','Hôm nay ở Hàn Quốc'])+'</h2><a href="/today">'+L(['See today’s feed','오늘의 피드 전체','Xem bảng tin'])+' →</a></div><div class="td-home-nav">'+entries.map(([url,img,title,sub])=>'<a href="'+url+'"><img src="/assets/'+img+'" alt=""><span>'+L(title)+'<small>'+L(sub)+'</small></span></a>').join('')+'</div><div class="td-home-foot"><span>'+L(['Save your interests and check new listings anytime.','관심 조건을 저장하고 새로운 상품·소식을 확인하세요.','Lưu sở thích và xem tin mới bất cứ lúc nào.'])+'</span><a href="/today?tab=alerts">'+L(['My alerts','내 관심 알림','Thông báo của tôi'])+' →</a></div>';}render();document.addEventListener('kw:locale',render)})();
