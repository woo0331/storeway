(()=>{
  // Preserve the inline icons if either image cannot load.
  function loadServiceArt(selector, src){
    const icons=document.querySelectorAll(selector);
    if(!icons.length)return;
    const art=new Image();
    art.onload=()=>icons.forEach(icon=>icon.classList.add('has-art'));
    art.src=src;
  }
  const belowFold=()=>loadServiceArt('#categories, #life-home, #life-summary, #journeys','/assets/kw-3d-icons-v1.webp');
  if(!document.querySelector('.hp-quick-icon')){
    loadServiceArt('.hp-pop i[data-icon="sim"]','/assets/hanport-sim.svg');
    loadServiceArt('.hp-pop i:not([data-icon="sim"])','/assets/kw-3d-icons-v1.webp');
  }
  if(window.IntersectionObserver){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();belowFold()}
    },{rootMargin:'420px'});
    document.querySelectorAll('#life-home,#journeys').forEach(el=>observer.observe(el));
  }else belowFold();
  const copy={
    intro:['A local guide for international residents','외국인을 위한 한국 생활 가이드','Cẩm nang cho người nước ngoài tại Hàn Quốc'],
    title:['Life in Korea,|made easier.','한국 생활을|더 쉽게.','Sống ở Hàn Quốc|dễ dàng hơn.'],
    desc:['From your first SIM to finding a home and a job, explore everyday services in your language.','여행부터 유학, 일자리와 집 구하기까지 필요한 정보를 내 언어로 찾아보세요.','Từ du lịch, du học đến tìm việc và nhà ở, khám phá các dịch vụ cho cuộc sống tại Hàn Quốc bằng tiếng Việt.'],
    search:['Search for SIM, housing, jobs…','유심, 집, 일자리 등을 검색하세요','Tìm SIM, nhà ở, việc làm…'],
    trip:['Short stays','단기 여행','Du lịch ngắn ngày'],short:['Travel & activities','여행과 즐길 거리','Du lịch và trải nghiệm'],
    study:['Study & work','유학·취업','Du học & làm việc'],long:['Mobile, internet & housing','휴대폰, 인터넷, 주거','Điện thoại, internet và nhà ở'],
    popular:['Popular services','인기 서비스','Dịch vụ phổ biến'], all:['View all','전체 보기','Xem tất cả'],
    work:['Jobs in Korea','외국인 구인구직','Việc làm tại Hàn Quốc'],workLink:['Browse job listings','채용 공고 살펴보기','Xem tin tuyển dụng'],
    talk:['Join the conversation','한국 생활 이야기 나누기','Chia sẻ kinh nghiệm sống ở Hàn Quốc'],
    user:['Account','내 계정','Cá nhân'],partner:['Partners','제휴 안내','Đối tác'],inbox:['Inbox','상담 조회','Hộp thư'],
    ask:['Guide','상담','Tư vấn'],sim:['SIM / eSIM','유심 / eSIM','SIM / eSIM'],phone:['Mobile','휴대폰','Điện thoại'],
    wifi:['Internet','인터넷','Internet'],house:['Housing','주거','Nhà ở'],move:['Moving','이사','Chuyển nhà'],visa:['Visa','비자','Visa']
  };
  const menu=document.querySelector('#hp-menu');
  function update(){
    const pack=window.KokoLocale.current();
    const i=Math.max(0,['en','ko','vi'].indexOf(pack.code));
    const G=window.HPGlobal, categoryKeys={phone:'mobile',wifi:'internet',house:'home',move:'moving',visa:'visa',work:'jobs',workLink:'jobs',short:'travel',talk:'community'},labelKeys={user:'Account',all:'All',ask:'Consultation'};
    for(const el of document.querySelectorAll('[data-hp]')){const k=el.dataset.hp;const label=!pack.full&&G?(categoryKeys[k]?G.category(categoryKeys[k],pack.code):labelKeys[k]?G.t(labelKeys[k],pack.code):copy[k][0]):copy[k][i]||copy[k][0];if(el.textContent!==label)el.textContent=label;}
    if(pack.full){
      const [first,last]=copy.title[i].split('|');
      const accent=document.createElement('span');
      accent.textContent=last;
      const title=document.querySelector('#home h1');if(title.textContent!==first+last)title.replaceChildren(first,accent);
      document.querySelector('#search').placeholder=copy.search[i];
    }
  }
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)||e.target.closest('a,button'))menu.open=false;
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.firstElementChild.focus()}});
  document.querySelector('#language').addEventListener('change',()=>queueMicrotask(update));
  document.addEventListener('kw:locale',update);
  const banner=document.querySelector('#live-intake-banner');
  if(banner)document.querySelector('#partners').before(banner);
  update();
})();
