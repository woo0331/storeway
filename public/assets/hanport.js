(()=>{
  // Preserve the inline icons if either image cannot load.
  function loadServiceArt(selector, src){
    const icons=document.querySelectorAll(selector);
    if(!icons.length)return;
    const art=new Image();
    art.onload=()=>icons.forEach(icon=>icon.classList.add('has-art'));
    art.src=src;
  }
  loadServiceArt('.hp-pop i[data-icon="sim"]','/assets/hanport-sim.svg');
  loadServiceArt('.hp-pop i:not([data-icon="sim"]), #categories, #life-home, #life-summary, #journeys','/assets/kw-3d-icons-v1.webp');
  const copy={
    intro:['A local guide for international residents','외국인을 위한 한국 생활 가이드','Cẩm nang cho người nước ngoài tại Hàn Quốc'],
    title:['Every moment of|life in Korea','한국 생활의|모든 순간','Mọi khoảnh khắc|cuộc sống tại Hàn Quốc'],
    desc:['From your first SIM to finding a home and a job, explore everyday services in your language.','여행부터 유학, 일자리와 집 구하기까지 필요한 정보를 내 언어로 찾아보세요.','Từ du lịch, du học đến tìm việc và nhà ở, khám phá các dịch vụ cho cuộc sống tại Hàn Quốc bằng tiếng Việt.'],
    search:['Search for SIM, housing, jobs…','유심, 집, 일자리 등을 검색하세요','Tìm SIM, nhà ở, việc làm…'],
    trip:['Short stays','단기 여행','Du lịch ngắn ngày'],short:['Travel & activities','여행과 즐길 거리','Du lịch và trải nghiệm'],
    study:['Study, work & settle','유학·취업·정착','Du học, làm việc & định cư'],long:['Mobile, internet & housing','휴대폰, 인터넷, 주거','Điện thoại, internet và nhà ở'],
    popular:['Popular services','인기 서비스','Dịch vụ phổ biến'], all:['View all','전체 보기','Xem tất cả'],
    work:['Jobs in Korea','외국인 구인구직','Việc làm tại Hàn Quốc'],workLink:['Browse job listings','채용 공고 살펴보기','Xem tin tuyển dụng'],
    talk:['Join the conversation','한국 생활 이야기 나누기','Chia sẻ kinh nghiệm sống ở Hàn Quốc'],
    user:['Account','내 계정','Cá nhân'],partner:['Partners','제휴 안내','Đối tác'],inbox:['Inbox','상담 조회','Hộp thư'],
    ask:['Guide','상담','Tư vấn'],sim:['SIM / eSIM','유심 / eSIM','SIM / eSIM'],phone:['Mobile','휴대폰','Điện thoại'],
    wifi:['Internet','인터넷','Internet'],house:['Housing','주거','Nhà ở'],move:['Moving','이사','Chuyển nhà'],visa:['Visa','비자','Visa']
  };
  // The two restored journey cards are fully localized for every selectable language.
  const purposes=Object.fromEntries(`zh-CN|短期旅行|留学、工作与定居
zh-TW|短期旅行|留學、工作與定居
ne|छोटो यात्रा|अध्ययन, काम र बसोबास
km|ដំណើរកម្សាន្តខ្លី|សិក្សា ធ្វើការ និងរស់នៅ
uz|Qisqa sayohat|O‘qish, ish va yashash
fil|Maikling biyahe|Pag-aaral, trabaho at paninirahan
lo|ທ່ອງທ່ຽວໄລຍະສັ້ນ|ຮຽນ, ເຮັດວຽກ ແລະຕັ້ງຖິ່ນຖານ
id|Perjalanan singkat|Studi, kerja & menetap
jv|Lelungan sedhela|Sinau, kerja lan manggon
my|ခရီးတို|ပညာသင်၊ အလုပ်နှင့် နေထိုင်ရေး
th|ท่องเที่ยวระยะสั้น|เรียน ทำงาน และตั้งถิ่นฐาน
mn|Богино аялал|Суралцах, ажиллах, суурьших
si|කෙටි සංචාර|අධ්‍යයනය, රැකියාව සහ පදිංචිය
ja|短期旅行|留学・就職・定住
bn|স্বল্পমেয়াদি ভ্রমণ|পড়াশোনা, কাজ ও বসবাস
ru|Короткая поездка|Учёба, работа и переезд
kk|Қысқа сапар|Оқу, жұмыс және қоныстану
ur|مختصر سفر|تعلیم، کام اور رہائش
hi|छोटी यात्रा|पढ़ाई, काम और बसना
ky|Кыска саякат|Окуу, иш жана жашоо
fr|Court séjour|Étudier, travailler et s’installer
ms|Perjalanan singkat|Belajar, bekerja & menetap
es|Viaje corto|Estudiar, trabajar e instalarse
tr|Kısa seyahat|Eğitim, iş ve yerleşim
de|Kurzreise|Studium, Arbeit & Ankommen
zu|Uhambo olufushane|Ukufunda, ukusebenza nokuhlala
pt|Viagem curta|Estudar, trabalhar e morar
ar|رحلة قصيرة|الدراسة والعمل والإقامة`.split('\n').map(row=>{const [code,...labels]=row.split('|');return [code,labels]}));
  const menu=document.querySelector('#hp-menu');
  function update(){
    const pack=window.KokoLocale.current();
    const i=Math.max(0,['en','ko','vi'].indexOf(pack.code));
    const G=window.HPGlobal, categoryKeys={phone:'mobile',wifi:'internet',house:'home',move:'moving',visa:'visa',work:'jobs',workLink:'jobs',short:'travel',talk:'community'},labelKeys={user:'Account',all:'All',ask:'Consultation'};
    for(const el of document.querySelectorAll('[data-hp]')){const k=el.dataset.hp;if(!pack.full&&k==="desc"&&el.closest("#home"))continue;el.textContent=!pack.full&&G?(categoryKeys[k]?G.category(categoryKeys[k],pack.code):labelKeys[k]?G.t(labelKeys[k],pack.code):copy[k][0]):copy[k][i]||copy[k][0];}
    const purpose=document.querySelector('#hp-purpose'),labels=purposes[pack.code];
    if(purpose){purpose.lang=pack.code;purpose.dir=['ar','ur'].includes(pack.code)?'rtl':'ltr';
      if(labels&&G){for(const [key,value] of Object.entries({trip:labels[0],study:labels[1],short:[G.category('travel'),G.category('transit')].join(' · '),long:[G.category('mobile'),G.category('home')].join(' · ')})){const el=purpose.querySelector('[data-hp="'+key+'"]');if(el)el.textContent=value}}
    }
    if(pack.full){
      const [first,last]=copy.title[i].split('|');
      const accent=document.createElement('span');
      accent.textContent=last;
      document.querySelector('#home h1').replaceChildren(first,accent);
      document.querySelector('#search').placeholder=copy.search[i];
    }
  }
  document.addEventListener('click',e=>{
    if(!menu.contains(e.target)||e.target.closest('a,button'))menu.open=false;
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;menu.firstElementChild.focus()}});
  document.querySelector('#language').addEventListener('change',()=>queueMicrotask(update));
  document.addEventListener('kw:locale',update);
  update();
})();
