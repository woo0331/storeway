'use strict';
(()=>{
const root=document.querySelector('#cq-home');if(!root)return;
const E=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function render(){
 const locale=window.KokoLocale?.current()?.code||'en',i=({en:0,ko:1,vi:2})[locale]??0,L=a=>E(a[i]),G=window.HPGlobal;
 let mins=0,done=false;
 try{const s=JSON.parse(localStorage.getItem('hanport.quest.v1')||'{}'),day=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());mins=Math.max(0,Math.min(30,Math.floor(Number(s.days?.[day]?.sec||0)/60)||0));done=!!s.days?.[day]?.complete}catch{}
 const items=[
  {id:'today',href:'/today',img:'discovery-travel.webp',title:['Today in Korea','오늘의 한국 생활','Hôm nay ở Hàn Quốc'],desc:['Reviewed news & daily activities','검수 생활 소식·오늘의 활동','Tin đã duyệt · hoạt động hôm nay']},
  {id:'quest',href:'/quest',img:'discovery-education.webp',title:['30-minute Korean','하루 30분 한국어','Tiếng Hàn 30 phút'],desc:done?['Review today','오늘 학습 복습','Ôn tập hôm nay']:[mins+' / 30 min',mins+' / 30분',mins+' / 30 phút'],progress:true,cat:'education'},
  {id:'used',href:'/market',img:'discovery-used.webp',title:['Secondhand market','외국인 중고마켓','Chợ đồ cũ'],desc:['Find reviewed local listings','검수 지역 매물 찾기','Tìm tin địa phương đã duyệt'],cat:'used'},
  {id:'nearby',href:'/daily?tab=map',img:'discovery-neighborhood.webp',title:['Nearby essentials','내 주변 생활 정보','Tiện ích gần bạn'],desc:['Verified facilities & directions','검수 생활시설·길찾기','Cơ sở đã duyệt · chỉ đường'],cat:'neighborhood'},
  {id:'club',href:'/club',img:'discovery-community.webp',title:['Clubs & activities','모임과 활동','Nhóm & hoạt động'],desc:['Language exchange · sports · travel','언어교환·운동·여행','Trao đổi · thể thao · du lịch'],cat:'community'},
  {id:'deals',href:'/services/benefits',img:'discovery-benefits.webp',title:['Deals & benefits','할인과 생활 혜택','Ưu đãi & quyền lợi'],desc:['See approved offers','승인된 혜택 확인','Xem ưu đãi đã duyệt'],cat:'benefits'},
  {id:'compare',href:'/compare',img:'discovery-internet.webp',title:['Compare services','생활 서비스 비교','So sánh dịch vụ'],desc:['Check prices & conditions','가격·약정·조건 확인','Kiểm tra giá và điều kiện']},
  {id:'advisor',href:'/advisor',img:'discovery-home.webp',title:['Korea life assistant','한국 생활 비서','Trợ lý sống ở Hàn Quốc'],desc:['Ask questions & plan your next step','생활 질문·정착 안내','Hỏi đáp · hướng dẫn định cư']}
 ];
 // Non-core translations remain honest: use reviewed category labels where available, English otherwise.
 const label=x=>i===0&&locale!=='en'&&x.cat&&G?E(G.category(x.cat,locale)):L(x.title);
 root.classList.add('hp-discovery');
 root.innerHTML='<div class="hp-discovery-head"><div><h2>'+L(['Make life in Korea easier, every day','매일 편리해지는 한국 생활','Sống ở Hàn Quốc dễ dàng hơn mỗi ngày'])+'</h2><p>'+L(['Discover what you need today.','오늘 필요한 정보를 먼저 발견하세요.','Khám phá điều bạn cần hôm nay.'])+'</p></div><a href="/today">'+L(['Today’s feed','오늘의 피드','Bảng tin hôm nay'])+' <span aria-hidden="true">›</span></a></div><div class="hp-discovery-grid">'+items.map(x=>'<a class="hp-discovery-card'+(x.id==='quest'?' hp-discovery-quest':'')+'" data-discovery="'+x.id+'" href="'+E(x.href)+'"><img src="/assets/'+E(x.img)+'" width="72" height="72" loading="lazy" decoding="async" alt=""><div class="hp-discovery-copy"><h3>'+label(x)+'</h3><p>'+L(x.desc)+'</p>'+(x.progress?'<div class="hp-discovery-progress" role="progressbar" aria-label="'+L(['Daily study minutes','오늘 학습 시간','Thời gian học hôm nay'])+'" aria-valuemin="0" aria-valuemax="30" aria-valuenow="'+mins+'"><i style="width:'+mins/30*100+'%"></i></div>':'')+'</div><span class="hp-discovery-arrow" aria-hidden="true">›</span></a>').join('')+'</div>';
 for(const [id,t] of [['cq-bottom-quest',['Korean','한국어','Tiếng Hàn']],['cq-bottom-club',['Club','모임','Nhóm']],['cq-nav-quest',['Korean','한국어','Tiếng Hàn']],['cq-nav-club',['Club','모임','Nhóm']]]){const n=document.getElementById(id);if(n)n.textContent=t[i]}
}
render();document.addEventListener('kw:locale',render);window.addEventListener('pageshow',render);
})();
