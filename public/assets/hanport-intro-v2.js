(() => {
  'use strict';
  const words = {
    ko:{intro:'외국인을 위한 한국 생활 플랫폼',title1:'낯선 한국을,',title1b:'더 가까이.',desc1:'한포트는 여행부터 유학, 취업, 정착까지 외국인이 한국에서 필요한 생활 정보와 서비스를 만나는 플랫폼입니다.',services:'19개 생활 서비스',title2:'한국 생활에 필요한',title2b:'19개 서비스.',desc2:'내 언어로 정보를 찾고, 서비스 조건을 비교하고, 필요한 상담을 요청할 수 있습니다.',mobile:'연결과 이동',mobileDesc:'휴대폰·인터넷·교통·자동차',home:'주거와 생활',homeDesc:'집·이사·렌탈·쇼핑',jobs:'공부와 취업',jobsDesc:'유학·한국어·일자리·비자',care:'일상의 모든 것',careDesc:'의료·금융·음식·여행·혜택',settle:'한국에서의 새로운 시작',arrival:'공항에 도착하는 순간부터',title3:'한국에서의 매일을, 한포트와 함께.',desc3:'생활 정보부터 한국어 학습, 중고마켓과 모임까지. 내일도 다시 찾아올 이유가 있는 한포트.',study:'하루 30분 한국어',market:'외국인 중고마켓',daily:'오늘의 한국 생활과 모임',skip:'건너뛰기',enter:'한포트 시작하기'},
    en:{intro:'Your everyday companion in Korea',title1:'A new country,',title1b:'a little closer.',desc1:'HANPORT brings together everyday services and useful information for visitors, students, workers and long-term residents in Korea.',services:'19 everyday service categories',title2:'Everything for life',title2b:'in Korea.',desc2:'Find information in your language, compare service conditions and request the help you need.',mobile:'Stay connected & on the move',mobileDesc:'Phone · Internet · Transport · Cars',home:'Make yourself at home',homeDesc:'Housing · Moving · Rental · Shopping',jobs:'Study & work',jobsDesc:'Study · Korean · Jobs · Visa',care:'Everyday essentials',careDesc:'Health · Banking · Food · Travel · Benefits',settle:'A new start in Korea',arrival:'From the moment you arrive',title3:'Every day in Korea, with HANPORT.',desc3:'Daily information, Korean lessons, secondhand finds and meetups — reasons to come back tomorrow.',study:'30 minutes of Korean',market:'Secondhand marketplace',daily:'Daily life & meetups',skip:'Skip intro',enter:'Enter HANPORT'},
    vi:{intro:'Nền tảng hỗ trợ cuộc sống tại Hàn Quốc',title1:'Hàn Quốc xa lạ,',title1b:'trở nên gần gũi.',desc1:'HANPORT kết nối thông tin và dịch vụ thiết yếu cho người nước ngoài khi du lịch, du học, làm việc và định cư tại Hàn Quốc.',services:'19 nhóm dịch vụ đời sống',title2:'Mọi điều cần thiết',title2b:'cho cuộc sống tại Hàn Quốc.',desc2:'Tìm thông tin bằng ngôn ngữ của bạn, so sánh dịch vụ và gửi yêu cầu tư vấn khi cần.',mobile:'Kết nối và di chuyển',mobileDesc:'Điện thoại · Internet · Giao thông · Ô tô',home:'Nhà ở và sinh hoạt',homeDesc:'Nhà ở · Chuyển nhà · Thuê đồ · Mua sắm',jobs:'Học tập và việc làm',jobsDesc:'Du học · Tiếng Hàn · Việc làm · Thị thực',care:'Tiện ích mỗi ngày',careDesc:'Y tế · Tài chính · Ăn uống · Du lịch · Ưu đãi',settle:'Khởi đầu mới tại Hàn Quốc',arrival:'Ngay từ lúc bạn đến sân bay',title3:'Mỗi ngày tại Hàn Quốc, cùng HANPORT.',desc3:'Thông tin đời sống, học tiếng Hàn, chợ đồ cũ và các buổi gặp gỡ — những lý do để quay lại ngày mai.',study:'30 phút học tiếng Hàn',market:'Chợ đồ cũ',daily:'Cuộc sống và gặp gỡ',skip:'Bỏ qua giới thiệu',enter:'Vào HANPORT'}
  };
  const intro=document.querySelector('.intro'), scenes=[...document.querySelectorAll('.scene')], bars=[...document.querySelectorAll('.bar')], skip=document.getElementById('skip'), chapter=document.getElementById('chapter');
  const param=new URLSearchParams(location.search).get('lang');
  const lang=Object.hasOwn(words,param)?param:'ko';
  document.documentElement.lang=lang;
  const locale=words[lang];
  document.querySelectorAll('[data-copy]').forEach(el=>{if(locale[el.dataset.copy])el.textContent=locale[el.dataset.copy]});
  skip.href='https://storeway.co.kr/'+lang;
  document.documentElement.classList.add('js');
  // Reduced-motion users see all content statically instead of timed transitions.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let index=0, timer;
  const hold=[6000,7200,0];
  function show(n){
    index=n;
    intro.dataset.scene=String(n+1);
    chapter.textContent=String(n+1).padStart(2,'0');
    scenes.forEach((s,i)=>{s.classList.toggle('active',i===n);s.setAttribute('aria-hidden',String(i!==n))});
    bars.forEach((bar,i)=>{bar.className='bar'+(i<n||n===2&&i===2?' done':i===n?' play':'');bar.style.setProperty('--duration',hold[n]+'ms')});
    skip.querySelector('[data-copy]').textContent=n===2?locale.enter:locale.skip;
    clearTimeout(timer);
    if (hold[n]) timer=setTimeout(()=>show(index+1),hold[n]);
  }
  show(0);
})();
