const industries=[
 ["고깃집","외식","점포의 덕트 배출 경로·가스·전력·배수를 계약 전에 확인합니다.","덕트·테이블 후드|가스·전기 공사|주방 급배수","불판·화구|업소용 냉장고|식기세척기|테이블·의자","육류 납품|불판 세척·덕트 청소"],
 ["한식·분식","외식","주방 배기·배수와 식재료 반입 동선을 확인합니다.","주방 후드·배기|가스·전기 공사|주방 급배수","가스레인지|튀김기·떡볶이 조리기|취반기|업소용 냉장고|작업대·싱크|식기세척기","식자재 납품|포장재"],
 ["치킨·피자","외식","후드·가스·전력과 배달 픽업 동선을 확인합니다.","주방 후드·배기|가스·전기 공사","튀김기|피자 오븐|반죽기|업소용 냉장고|보온기","포장재|배달 주문 연동|폐유 수거"],
 ["배달 전문·공유주방","외식","영업 신고 조건과 공유 설비 범위, 기사 픽업 위치를 확인합니다.","주방 후드·배기|주방 급배수","조리기기|업소용 냉장고|포장 작업대","주문 통합|메뉴 촬영|포장재|배달 채널 세팅"],
 ["카페·디저트","식음료","커피머신 전력과 급배수·정수 설비, 바 동선을 확인합니다.","바 급배수|정수 장치|전기 증설","에스프레소 머신|그라인더|제빙기|디저트 쇼케이스|업소용 냉장고","원두·컵 납품|커피머신 정기관리"],
 ["베이커리","식음료","오븐 열 배출, 전력·가스, 반죽·발효 공간을 확인합니다.","오븐 배기|가스·전기 공사","오븐|믹서·발효기|작업대|업소용 냉장고|디저트 쇼케이스","제과 원부자재|포장재"],
 ["주점·바","외식","영업 형태에 따른 신고와 방음·환기·소방 조건을 확인합니다.","방음·환기|바 싱크·급배수|음향·조명","제빙기|주류 냉장고|생맥주 설비|글라스·바 도구","주류 공급 상담|메뉴판"],
 ["미용실·바버숍","미용·서비스","샴푸대 급배수·온수와 시술 동선을 확인합니다.","샴푸대 배관·온수|전기·조명","미용의자·거울|샴푸대|드라이어·열기기|소독기","약제·타월|예약·회원권 관리"],
 ["네일·피부·속눈썹","미용·서비스","소독 공간, 환기·집진, 업태별 신고 범위를 확인합니다.","환기·집진|시술 조명","네일 테이블|집진기|시술 베드|소독기","시술 소모품|예약·고객 관리"],
 ["헬스·PT·필라테스","스포츠·교육","바닥 하중·층간소음, 샤워·탈의실과 층고를 확인합니다.","충격 흡수 바닥|전면 거울|샤워실·락커|방음","운동기구|필라테스 리포머|측정 장비","출입·회원권|기구 배송·조립|장비 정기점검"],
 ["학원·교습소","스포츠·교육","교육시설 등록 조건, 강의실 용도·면적과 피난 동선을 확인합니다.","강의실 칸막이|방음|소방 점검","책상·의자|전자칠판|프로젝터·음향|PC·태블릿","출결·수납|학부모 안내"],
 ["반려동물 미용·호텔","미용·서비스","영업 형태별 등록, 방음·환기·배수와 격리 공간을 확인합니다.","방음·환기|욕조 배관|격리 공간","미용 테이블·욕조|드라이어|케이지|소독기","예약 관리|위생 소모품"],
 ["편의점·일반 소매","소매·판매","상품 입고·창고 동선과 냉장 장비 전력을 확인합니다.","전기 증설|카운터 시공","진열대|냉장 쇼케이스·냉동고|바코드 장비","초도 상품|발주·재고 관리"],
 ["정육·신선식품","소매·판매","판매·가공 방식별 신고와 냉장 보관·세척 공간을 확인합니다.","작업장 배수|저온 저장설비","진열 냉장고|절단기·슬라이서|저울|진공 포장기","원물 납품|냉장 장비 점검"],
 ["무인매장","소매·판매","운영 시간, 출입·비상 대응과 통신 안정성을 확인합니다.","출입·잠금장치|CCTV·원격 알림","키오스크|자동판매기|진열대|냉장 쇼케이스·냉동고","원격 재고 관리|청소·고장 대응"],
 ["숙박·펜션","숙박·사무","숙박 운영 가능 여부와 소방·피난, 급탕 조건을 확인합니다.","급탕·냉난방|객실 도어락|소방 점검","침대·침구|세탁·건조기","객실 와이파이|예약 채널|린넨·객실 청소"],
 ["사무·전문서비스","숙박·사무","회의·상담 공간의 방음과 인터넷 회선, 직종별 개설 요건을 확인합니다.","사무실 네트워크 배선|상담실 방음","사무가구|PC·화상회의|복합기 렌탈","매장 인터넷|전화|문서·출입 보안"],
 ["온라인몰·도소매","소매·판매","창고·작업실과 입출고 동선, 판매 품목별 신고를 확인합니다.","창고 선반·조명 설치|촬영 공간","포장 작업대|저울·라벨프린터|촬영 장비","쇼핑몰·결제|택배·물류|재고·반품 관리"],
 ["세탁·코인빨래방","생활서비스","급배수·온수, 건조기 배기와 전력·가스 용량을 확인합니다.","급배수·온수|건조기 배기|가스·전기 공사","업소용 세탁기·건조기|무인결제","세제·소모품|장비 유지보수"],
 ["자동차 정비·세차","생활서비스","차량 진입 동선, 바닥 하중·폐수와 시설 신고 조건을 확인합니다.","급배수·폐수 설비|리프트 설치|환기","세차기|공구·진단기|리프트","세정제·소모품|폐기물 수거 상담"],
 ["공방·소규모 가공","생활서비스","작업장 용도, 동력 전기, 집진·환기와 민원 조건을 확인합니다.","동력 전기|집진·환기|작업장 방음","작업대|가공 장비|안전 장비","원부자재 공급|장비 수리|폐기물 수거 상담"],
 ["사진관·공간대여","생활서비스","층고·방음·차광과 이용 인원·시간을 확인합니다.","방음·차광|촬영 조명 설치","촬영 장비|배경지·스탠드|공간 집기","시간제 예약|출입·결제"],
 ["기타 업종","생활서비스","준비하는 사업을 알려주시면 용도와 설비 조건부터 함께 확인합니다.","인테리어|전기·조명|급배수·온수|냉난방·환기","업종별 장비 상담|작업대|진열대","정기 납품|예약·고객 관리"]
];
const common={
 "점포·인허가":"상권·입지 상담|점포·상가 찾기|계약 전 시설 확인|업종별 신고·허가 확인|권리금·기존 시설 검토",
 "공사·인테리어":"인테리어|전기·조명|냉난방·환기|간판·어닝|소방 점검",
 "인터넷·결제·보안":"매장 인터넷|매장 전화|와이파이|POS·카드단말기|키오스크·테이블오더|CCTV·보안",
 "오픈·운영 준비":"채용·급여|세무·노무|지도 등록·오픈 홍보|청소·방역|렌탈·구매 비교|배송·설치·유지보수"
};
const split=s=>s.split('|');
const app=document.querySelector('#app');
const cart=new Set();
const groups=['전체',...new Set(industries.map(i=>i[1]))];
const view=new URLSearchParams(location.search).get('view');
const entryView=view==='main'?'market':view==='review'?'review':'home';
const maintenance=['냉장고 수리','POS 점검·교체','장비 렌탈·약정 확인','인터넷 이전 설치','정기 청소·방역'];
const propertyBundle='점포 찾기·계약 전 확인';
const propertyScopes=split(common['점포·인허가']);
const selectedPropertyScopes=new Set();
const all=[...new Set([propertyBundle,...maintenance,...Object.entries(common).filter(([key])=>key!=='점포·인허가').flatMap(([,value])=>split(value)),...industries.flatMap(i=>i.slice(3).flatMap(split))])];
let industry=null,stage='모르는 상태예요',filter='전체',last='home';
let activeServiceGroup='';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,label,extra='',style='')=>`<button type="button" data-action="${action}" ${extra} class="${style}">${label}</button>`;
const chips=items=>items.map(x=>`<span class="tag">${esc(x)}</span>`).join(' ');
function show(html,scroll=true){
 app.innerHTML=html;
 if(scroll)window.scrollTo(0,0);
}
function startView(){
 if(entryView==='review')review();
 else if(entryView==='market')market();
 else {
  const name=new URLSearchParams(location.search).get('industry');
  const index=industries.findIndex(([title])=>title===name);
  if(index<0)home();
  else openIndustry(index);
 }
}
const featured=[0,4,7,12,9,10];
const descriptors=["덕트 · 불판 · 냉장고","머신 · 제빙기 · 정수","샴푸대 · 미용의자","진열대 · 냉장 쇼케이스","운동기구 · 락커","책상 · 출결 · 전자칠판"];
function industryCard(index, description){
 const position=featured.indexOf(index);
 const photo=position<0?'':`<span class="industry-photo photo-${position}" aria-hidden="true"></span>`;
 const caption=`<span class="industry-caption"><strong>${esc(industries[index][0])}</strong><span class="card-arrow" aria-hidden="true">↗</span><small>${esc(description)}</small></span>`;
 return btn('industry',photo+caption,`data-index="${index}"`,'industry-card');
}
function serviceChip(name){
 return btn('search-direct',esc(name),`data-value="${esc(name)}"`);
}
function market(){
 last='market';industry=null;
 show(`<section class="market-hero"><div class="market-copy"><p class="eyebrow">자영업자를 위한 매장 서비스</p>
 <h1>가게에 지금 뭐가<br>필요하세요?</h1><p class="market-lead">인터넷 한 건부터 창업에 필요한 장비까지, 필요한 것만 골라 견적을 받아보세요.</p>
 <form id="search" class="search"><label class="sr-only" for="term">서비스 검색</label><input id="term" name="term" placeholder="인터넷, 냉장고, 철거를 검색하세요" required><button class="primary">찾기</button></form>
 <div class="market-quick">${['매장 인터넷','POS·카드단말기','업소용 냉장고'].map(serviceChip).join('')}${btn('closure','철거')}</div></div><div class="market-photo" aria-hidden="true"></div></section>
 <section class="section market-stages"><h2>지금 어떤 상황인가요?</h2><div class="stage-grid">
 ${btn('startup','<span class="stage-photo startup-photo" aria-hidden="true"></span><span class="stage-copy"><strong>창업 준비</strong><small>업종에 맞는 점포·공사·집기</small></span>','','stage-card')}
 ${btn('operation','<span class="stage-photo operations-photo" aria-hidden="true"></span><span class="stage-copy"><strong>매장 운영</strong><small>장비 수리·교체와 약정 관리</small></span>','','stage-card')}
 ${btn('transfer','<span class="stage-photo transfer-photo" aria-hidden="true"></span><span class="stage-copy"><strong>양도양수</strong><small>매장과 중고 집기 찾기</small></span>','','stage-card')}
 ${btn('closure','<span class="stage-photo closure-photo" aria-hidden="true"></span><span class="stage-copy"><strong>폐업·철거</strong><small>집기 처분과 철거·원상복구</small></span>','','stage-card')}
 </div></section>
 <section class="market-community"><div><h2>사장님 광장</h2><p>오늘 장사 이야기와 매장 운영 고민을 나눠보세요.</p></div><a href="https://storeway.co.kr/square">광장 둘러보기 ↗</a></section>`);
}
function operation(){
 last='operation';industry=null;
 show(`${btn('market','← 메인')}<h1>매장 운영</h1><p>지금 매장에서 해결해야 할 일을 고르세요.</p>
 <div class="grid section">${[
  ['냉장고 수리','장비가 고장 났어요','냉장고 수리 견적을 찾아보세요.'],
  ['업소용 냉장고','장비를 바꾸고 싶어요','새 냉장고의 유형·구매·렌탈 조건을 살펴보세요.'],
  ['장비 렌탈·약정 확인','약정이 곧 끝나요','연장·교체 전에 월 비용과 약정 조건을 확인하세요.'],
  ['인터넷 이전 설치','매장을 옮겨요','인터넷 이전 설치를 견적에 담아보세요.']
 ].map(([value,title,note])=>btn('search-direct',`<strong>${title}</strong><small>${note}</small>`,`data-value="${value}"`,'panel')).join('')}</div>`);
}
function onward(kind){
 const close=kind==='closure';
 show(`${btn('market','← 메인')}<h1>${close?'폐업·철거':'양도양수'}</h1>
 <div class="panel section"><h2>${close?'철거·원상복구 상담':'매장과 중고 집기 찾기'}</h2>
 <p>${close?'정리할 면적과 범위, 희망 일정을 남긴 뒤 상담할 업체와 전달 정보를 확인할 수 있습니다.':'기존 매장과 시설·집기를 둘러보고 인수 조건을 확인할 수 있습니다.'}</p>
 <a href="https://storeway.co.kr/${close?'closure':'transfer'}" class="outbound">현재 운영 페이지에서 보기 ↗</a></div>`);
}
function home(){
last='home';
show(`<div class="startup-shop">
${entryView==='market'?'<div class="actions">'+btn('market','← 메인')+'</div>':''}
<section class="shop-intro"><div><p class="shop-kicker">창업 준비</p><h1>어떤 가게를 여시나요?</h1><p>업종을 고르고, 필요한 장비와 서비스를 한 번에 견적에 담으세요.</p></div>
<form id="search" class="search"><label class="sr-only" for="term">서비스 검색</label><input id="term" name="term" placeholder="인터넷, 냉장고, 간판 검색" required><button class="primary">검색</button></form></section>
<section class="section launch-industries" aria-label="업종 선택"><div class="section-heading"><h2>업종별 준비</h2>${btn('industries','전체 23개 업종 →','','text-button')}</div>
<div class="grid featured-grid">${featured.map((i,j)=>industryCard(i,descriptors[j])).join('')}</div></section>
<section class="shop-direct"><div class="section-heading"><h2>서비스 바로 찾기</h2></div><div class="shop-quick">
${[['업소용 냉장고','fridge'],['제빙기','ice-maker'],['식기세척기','dishwasher'],['키오스크','kiosk']].map(([name,photo])=>btn('equipment-open',`<img src="equipment/${photo}.webp" alt="" width="68" height="54" loading="lazy"><span>${name}</span><span aria-hidden="true">→</span>`,`data-value="${name}"`)).join('')}
${['매장 인터넷','POS·카드단말기','간판'].map(serviceChip).join('')}</div></section>
<section class="consult-banner"><div><h2>창업 준비 상담</h2><p>점포·예산·오픈 일정에 맞춰 준비 순서를 정리해요.</p></div>${btn('consult','상담 시작하기 →','','primary')}</section>
</div>`);
}
function categories(scroll=true){
show(`${btn('home','← 창업 준비')}<h1>업종별로 고르기</h1><p>준비하는 가게를 선택하면 해당 업종의 시설과 장비가 먼저 나옵니다.</p>
<div class="pills">${groups.map(x=>btn('filter',esc(x),`data-value="${esc(x)}" aria-pressed="${x===filter}"`,x===filter?'primary':'')).join('')}</div>
<div class="grid">${industries.map((x,i)=>filter==='전체'||x[1]===filter?btn('industry',`${esc(x[0])}<small>${esc(x[2])}</small>`,`data-index="${i}"`):'').join('')}</div>`,scroll);
}
function choice(x){return `<label class="choice"><input type="checkbox" data-service="${esc(x)}" ${cart.has(x)?'checked':''}>${esc(x)}</label>`;}
function group(title,entries){return `<section class="group panel"><h2>${title}</h2>${entries.map(choice).join('')}</section>`;}
const equipmentPhotos = {
 "불판·화구":"grill","업소용 냉장고":"fridge","식기세척기":"dishwasher",
 "작업대·싱크":"prep-table","작업대":"prep-table","포장 작업대":"prep-table",
 "에스프레소 머신":"espresso","그라인더":"grinder","제빙기":"ice-maker",
 "디저트 쇼케이스":"display-case","진열 냉장고":"display-case",
 "미용의자·거울":"salon-chair","샴푸대":"shampoo-basin","운동기구":"gym",
 "책상·의자":"classroom-desk","튀김기":"fryer","피자 오븐":"pizza-oven",
 "오븐":"pizza-oven","반죽기":"mixer","믹서·발효기":"mixer","진열대":"shelving","선반·포장대":"shelving","키오스크":"kiosk","키오스크·자동판매기":"kiosk",
 "세탁·건조기":"laundry","업소용 세탁기·건조기":"laundry","침대·침구":"bed",
 "복합기 렌탈":"printer","미용 테이블·욕조":"grooming-table","필라테스 리포머":"reformer",
 "촬영 장비":"studio-light","세차기":"pressure-washer"
};
const equipmentNames=new Set(industries.flatMap(i=>split(i[4])));
const equipmentVariants={
 fridge:[['업소용 2도어','fridge-two','수직형 · 조리 공간에 배치'],['업소용 4도어','fridge-four','수직형 · 식재료 구분 보관'],['테이블형 냉장고','fridge-table','하부 냉장 · 상판 작업 공간']],
 espresso:[['1그룹 반자동','espresso-one','소형 바 · 한 그룹헤드'],['2그룹 반자동','espresso-two','두 그룹헤드 · 동시 추출'],['전자동 커피머신','espresso-auto','자동 추출 · 주문 동선 단순화']],
 grill:[['가스식 불판',null,'가스 공급과 배기 조건 확인'],['전기식 불판',null,'테이블 위치와 전력 용량 확인']],
 dishwasher:[['카운터 아래 설치형',null,'하부 공간과 급·배수 확인'],['후드형',null,'작업대 동선과 전력 조건 확인']],
 'display-case':[['탁상형',null,'카운터 폭과 깊이 확인'],['독립형',null,'진열 위치와 문 열림 방향 확인']],
 kiosk:[['스탠드형',null,'설치 면적과 대기 동선 확인'],['카운터형',null,'카운터 폭과 기존 POS 연동 확인']]
};
const equipmentPreferences=new Map();
let catalogItem='';
function equipmentBrowse(name,body,extra=''){
 return btn('equipment-open',body,`data-value="${esc(name)}" ${extra}`,'equipment-browse');
}
function selectedConditions(name){
 if(name===propertyBundle) return [...selectedPropertyScopes].join(' · ');
 const prefs=equipmentPreferences.get(name);
 return prefs?[prefs.type,prefs.method].filter(Boolean).join(' · '):'';
}
function equipmentGroup(title, entries){
 const pictured=entries.filter(name=>equipmentPhotos[name]);
 const other=entries.filter(name=>!equipmentPhotos[name]);
 return `<section class="group equipment-group"><div class="equipment-heading"><h2>${title}</h2><p>장비를 눌러 유형을 살펴보거나 바로 견적에 담을 수 있어요.</p></div>
 ${pictured.length?`<div class="equipment-grid">${pictured.map(name=>`<article class="equipment-card">
   ${equipmentBrowse(name,`<span class="equipment-photo"><img src="equipment/${equipmentPhotos[name]}.webp" alt="" loading="lazy" width="288" height="210"></span><span class="equipment-name">${esc(name)} <span aria-hidden="true">↗</span></span>`,`aria-label="${esc(name)} 유형 보기"`)}
   <label class="equipment-label"><span>견적에 담기</span><input aria-label="${esc(name)} 담기" type="checkbox" data-service="${esc(name)}" ${cart.has(name)?'checked':''}></label>
 </article>`).join('')}</div>`:''}
 ${other.length?`<div class="panel equipment-extra">${other.map(name=>`<div class="equipment-row">${choice(name)}${equipmentBrowse(name,'조건 보기',`aria-label="${esc(name)} 조건 보기"`)}</div>`).join('')}</div>`:''}</section>`;
}
function catalog(name){
 catalogItem=name;
 const photo=equipmentPhotos[name];
 const selected=equipmentPreferences.get(name)||{};
 const variants=equipmentVariants[photo]||[];
 const methods=['구매·렌탈 비교','구매','렌탈'];
 const pictures=variants.some(([,image])=>image);
 show(`<section class="catalog">${btn('back','← 장비 목록')}<h1>${esc(name)}</h1>
 <p class="muted">장비 유형 예시입니다. 실제 모델·가격·렌탈 가능 여부는 견적에서 확인합니다.</p>
 <form id="equipment-request">
 ${variants.length?`<fieldset class="variant-field"><legend>원하는 유형</legend><div class="variant-grid">${variants.map(([title,image,desc])=>`<label class="variant-card">
 ${pictures?`<span class="equipment-photo"><img src="equipment/${image}.webp" alt=""></span>`:''}
 <span class="variant-copy"><strong>${esc(title)}</strong><small>${esc(desc)}</small></span>
 <input type="radio" name="type" value="${esc(title)}" ${selected.type===title?'checked':''}></label>`).join('')}</div>
 <label class="choice"><input type="radio" name="type" value="" ${selected.type?'':'checked'}>아직 정하지 않았어요</label></fieldset>`:''}
 <label class="field request-method">견적 방식<select name="method">${methods.map(method=>`<option ${selected.method===method?'selected':''}>${method}</option>`).join('')}</select></label>
 <div class="actions"><button class="primary">${cart.has(name)?'선택 조건 저장':'이 조건으로 견적에 담기'}</button></div>
 </form></section>`);
}
function bar(){return `<div class="bar"><strong id="count" aria-live="polite">${cart.size}개 선택</strong>${btn('quote','견적 신청으로',cart.size?'':'disabled','primary')}</div>`;}
const unique=entries=>[...new Set(entries)];
function industryGroups(selectedIndustry=industry, selectedStage=stage){
 const [,,,setup,equip,operate]=selectedIndustry;
 const sections={
  place:{label:'점포·인허가',entries:[propertyBundle]},
  work:{label:'공사·설치',entries:unique([...split(setup),...split(common['공사·인테리어'])])},
  equipment:{label:'집기·장비',entries:split(equip)},
  systems:{label:'인터넷·결제',entries:split(common['인터넷·결제·보안'])},
  launch:{label:'오픈·운영',entries:unique([...split(operate),...split(common['오픈·운영 준비'])])}
 };
 const keys=selectedStage==='계약했어요'?['work','equipment','systems','place','launch']:Object.keys(sections);
 return keys.map(key=>({key,...sections[key]}));
}
function serviceTabs(sections){
 return `<nav class="service-tabs" aria-label="준비 서비스 분류">${sections.map(({key,label,entries})=>{
   const count=entries.filter(name=>cart.has(name)).length;
   return btn('service-group',`${label}<span class="tab-count" data-count-group="${key}" ${count?'':'hidden'}>${count}</span>`,
     `data-value="${key}" aria-pressed="${key===activeServiceGroup}" aria-controls="industry-services"`);
 }).join('')}</nav>`;
}
function propertyCard(){
 return `<section class="group panel property-bundle" aria-labelledby="property-bundle-title">
 <h2 id="property-bundle-title">${propertyBundle}</h2>
 <p>상권, 매장 조건, 권리금과 신고·허가까지 한 건의 상담으로 요청할 수 있어요.</p>
 ${choice(propertyBundle)}
 <details ${selectedPropertyScopes.size?'open':''}><summary>필요한 범위 고르기 (선택)</summary>
 <div class="service-grid">${propertyScopes.map(name=>`<label class="choice"><input type="checkbox" data-property-scope="${esc(name)}" ${selectedPropertyScopes.has(name)?'checked':''}>${esc(name)}</label>`).join('')}</div>
 </details></section>`;
}
function serviceTiles({label,entries}){
 return `<section class="group service-group"><div class="equipment-heading"><h2>${label}</h2><p>견적에 담을 항목을 골라주세요.</p></div>
 <div class="service-grid">${entries.map(choice).join('')}</div></section>`;
}
let stageOpen=false;
function openIndustry(index){
 industry=industries[index];
 activeServiceGroup='';
 stageOpen=false;
 last='detail';
 detail();
}
function detail(scroll=true){
 const [name,,check]=industry;
 const sections=industryGroups();
 const selected=sections.find(section=>section.key===activeServiceGroup)||sections.find(section=>section.key==='equipment');
 activeServiceGroup=selected.key;
 const photo=featured.indexOf(industries.indexOf(industry));
 show(`<div class="industry-detail shop-detail">${btn('industries','← 업종 목록','','text-button')}
 <div class="shop-industry-heading"><div><p class="shop-kicker">업종별 창업 준비</p><h1>${esc(name)}</h1></div>${photo<0?'':`<span class="industry-photo photo-${photo}" aria-hidden="true"></span>`}</div>
 ${serviceTabs(sections)}
 <div id="industry-services">${selected.key==='equipment'?equipmentGroup('업종별 집기·장비',selected.entries):selected.key==='place'?propertyCard():serviceTiles(selected)}</div>
 <details class="shop-site" ${stageOpen?'open':''}><summary>점포·계약 전에 확인할 사항</summary>
 <div class="industry-intro"><label class="field">점포는 정하셨나요?<select id="stage">${['모르는 상태예요','아직 찾는 중이에요','계약했어요'].map(x=>`<option ${x===stage?'selected':''}>${x}</option>`).join('')}</select></label>
 <div class="check"><strong>계약·공사 전 확인</strong><p>${esc(check)}</p></div></div>
 </details>
 <div class="actions industry-consult">${btn('consult','무엇부터 할지 모르겠어요 · 창업 상담')}</div>${bar()}</div>`,scroll);
}
function results(term){
last='search';currentTerm=term;
const normalized=term.replace(/\s/g,'').toLowerCase();
const hits=all.filter(x=>x.replace(/\s/g,'').toLowerCase().includes(normalized)||
 (x===propertyBundle&&propertyScopes.some(scope=>scope.replace(/\s/g,'').includes(normalized))));
const products=hits.filter(x=>equipmentNames.has(x));
const services=hits.filter(x=>!equipmentNames.has(x));
show(`${btn(entryView==='market'?'market':'home',entryView==='market'?'← 메인':'← 창업 준비')}<h1>‘${esc(term)}’ 검색 결과</h1>${hits.length?(products.length?equipmentGroup('장비·집기',products):'')+(services.includes(propertyBundle)?propertyCard():'')+(services.some(x=>x!==propertyBundle)?group('서비스',services.filter(x=>x!==propertyBundle)):''):'<p>일치하는 서비스가 없습니다. 업종별 목록에서 찾거나 창업 상담을 선택해 주세요.</p>'}
<div class="actions">${btn('industries','업종별로 고르기')}${btn('consult','창업 준비 상담')}</div>${bar()}`);
}
let currentTerm='';
let activeRequestItems=[];
let sampleRequest=false;
function requestCondition(name){
 return sampleRequest&&name==='업소용 냉장고'?'업소용 4도어 · 구매':selectedConditions(name);
}
function quote(consult, sampleSelection){
sampleRequest=!!sampleSelection;
activeRequestItems=consult?['창업 준비 상담']:sampleSelection||[...cart];
const chosen=industry?.[0]||'';
show(`<div class="request">${btn('back','← 서비스 선택')}<h1>${consult?'창업 준비 상담':'견적 신청'}</h1>
${consult?'<div class="panel"><h2>상담에서 함께 정리할 것</h2><p>점포 계약 전 확인 사항, 오픈까지의 준비 순서, 예산을 잡아야 할 항목과 먼저 받을 견적을 정리합니다.</p></div>':`<div class="panel"><h2>선택한 품목 ${activeRequestItems.length}개</h2>${chips(activeRequestItems)}<ul class="equipment-review">${activeRequestItems.filter(x=>requestCondition(x)).map(x=>`<li>${esc(x)} · ${esc(requestCondition(x))}</li>`).join('')}</ul></div>`}
<p class="muted section">화면 체험용입니다. 실제 개인정보를 입력하지 마세요. 입력값은 저장·전송되지 않습니다.</p>
<form id="request"><div class="split">
<label class="field">업종<select name="industry"><option value="">미정 또는 해당 없음</option>${industries.map(i=>`<option ${i[0]===chosen?'selected':''}>${esc(i[0])}</option>`).join('')}</select></label>
<label class="field">점포 상태<select name="stage">${['미정','아직 찾는 중이에요','계약했어요'].map(x=>`<option ${x===stage?'selected':''}>${x}</option>`).join('')}</select></label></div>
<label class="field">희망 지역 또는 매장 주소<input name="address" placeholder="예시: 경기 안양시" required></label>
<div class="split"><label class="field">희망 오픈일 (선택)<input type="date" name="date"></label>
<label class="field">예산 범위 (선택)<input name="budget" placeholder="예시: 3,000만 원"></label></div>
<label class="field">연락처 예시<input name="phone" inputmode="tel" placeholder="예시: 010-0000-0000" required></label>
${consult?'<label class="field">지금 가장 궁금한 점<textarea name="help" rows="3" placeholder="예: 점포를 계약하기 전에 무엇을 확인해야 하나요?"></textarea></label>':`<details><summary>품목별 조건 추가 (선택)</summary>${activeRequestItems.map(x=>`<label class="field">${esc(x)}<input name="detail" placeholder="예: 설치 날짜, 용량, 구매 또는 렌탈"></label>`).join('')}</details>`}
<div class="actions"><button class="primary">${consult?'상담 신청 화면 체험':'한 번에 신청하기 · 체험'}</button></div></form></div>`);
}
const sampleItems=['덕트·테이블 후드','업소용 냉장고','매장 인터넷'];
const screenDirectory=[
 ['home','창업 준비 첫 화면','서비스 바로 찾기, 대표 업종, 창업 상담'],
 ['industries','업종 목록','분야별 필터와 전체 23개 업종'],
 ['sample-industry','업종 상세','고깃집의 점포·공사·장비·인터넷·운영 탭'],
 ['sample-equipment','장비 유형 비교','냉장고 2도어·4도어·테이블형과 구매·렌탈'],
 ['sample-single','한 품목 견적','매장 인터넷 한 건을 바로 신청하는 예시'],
 ['sample-quote','여러 품목 견적','덕트·냉장고·인터넷의 조건과 공통 매장 정보'],
 ['consult','창업 준비 상담','업종 미정, 지역, 점포, 예산과 고민'],
 ['sample-progress','견적 진행 화면','한 신청의 품목별 상태와 선택한 조건'],
 ['operation','매장 운영','수리, 교체, 렌탈 약정, 인터넷 이전'],
 ['transfer','양도양수 안내','매장과 집기 찾기 연결'],
 ['closure','폐업·철거 안내','현장 상담과 기존 운영 페이지 연결']
];
let reviewQuery='';
function matchText(text,query){return text.toLowerCase().replace(/\s/g,'').includes(query.toLowerCase().replace(/\s/g,''));}
function reviewMatches(){
 const items=all.filter(name=>matchText(name,reviewQuery)||(name===propertyBundle&&propertyScopes.some(x=>matchText(x,reviewQuery))));
 return items.length?`<ul class="review-services">${items.map(name=>`<li>${btn('review-service',esc(name),`data-value="${esc(name)}"`)}</li>`).join('')}</ul>`:'<p role="status">일치하는 서비스가 없습니다.</p>';
}
function review(){
 last='review';industry=null;
 show(`<section class="review-intro"><p class="eyebrow">인수인계 리뉴얼 검토</p><h1>창업 준비 전체 화면</h1>
 <p>화면을 바로 열어보거나, 업종별 준비 목록과 전체 서비스를 살펴보세요. 이 시안에서 입력한 정보는 전송되지 않습니다.</p></section>
 <section class="section"><h2>화면별로 보기</h2><div class="grid review-grid">
 ${screenDirectory.map(([action,title,description])=>btn(action,`<strong>${title}</strong><small>${description}</small>`)).join('')}
 <a class="review-link" href="https://storeway.co.kr/"><strong>현재 운영 메인 ↗</strong><small>기존 인수인계 메인을 그대로 사용합니다.</small></a>
 <a class="review-link" href="https://storeway.co.kr/square"><strong>사장님 광장 ↗</strong><small>현재 운영 중인 글·댓글·투표</small></a>
 </div></section>
 <section class="section"><h2>전체 업종 ${industries.length}개</h2><div class="review-industries">
 ${industries.map((item,index)=>`<details class="panel"><summary>${esc(item[0])}</summary><p class="muted">${esc(item[2])}</p>
 <dl>${industryGroups(item).map(({label,entries})=>`<dt>${label}</dt><dd>${entries.map(esc).join(' · ')}</dd>`).join('')}</dl>
 ${btn('industry','선택 화면 열기',`data-index="${index}"`)}</details>`).join('')}</div></section>
 <section class="section"><h2>전체 서비스 ${all.length}개</h2><label class="field review-search">서비스 목록에서 찾기<input type="search" id="review-query" value="${esc(reviewQuery)}" placeholder="예: 냉장고, 권리금, 매장 인터넷"></label>
 <div id="review-services">${reviewMatches()}</div></section>`);
}
function sampleQuote(multiple){quote(false,multiple?sampleItems:['매장 인터넷']);}
function done(sample=false){
 const items=sample?sampleItems:activeRequestItems;
 const states=[
  ['요청 확인 중','담당자가 선택하신 품목과 희망 일정을 확인하는 단계예요.'],
  ['견적 준비 중','공급 조건과 설치 비용을 비교하는 단계예요.'],
  ['설치 가능일 확인 중','주소와 희망 일정에 맞는 방문 날짜를 알아보는 단계예요.']
 ];
 show(`<section class="request"><h1>내 견적 진행</h1><p class="muted">접수 후 화면 예시입니다. 실제 상담이나 예약은 생성되지 않았습니다.</p>
 <div class="progress-items">${items.map((name,index)=>{
  const [status,note]=states[index%states.length];const condition=sample&&name==='업소용 냉장고'?'업소용 4도어 · 구매':sample?selectedConditions(name):requestCondition(name);
  return `<article class="panel progress-item"><div class="row"><h2>${esc(name)}</h2><span class="tag">${status}</span></div>
    ${condition?`<p class="condition">${esc(condition)}</p>`:''}<p>${note}</p></article>`;
 }).join('')}</div>
 <div class="actions">${btn(entryView,entryView==='market'?'메인으로 돌아가기':entryView==='review'?'전체 화면 보기':'창업 준비 처음으로','','primary')}</div></section>`);
}
app.addEventListener('click',e=>{
const b=e.target.closest('[data-action]');if(!b)return;
switch(b.dataset.action){
case 'review':review();break;
case 'review-service':results(b.dataset.value);break;
case 'sample-industry':openIndustry(0);break;
case 'sample-equipment':last='review';catalog('업소용 냉장고');break;
case 'sample-single':sampleQuote(false);break;
case 'sample-quote':sampleQuote(true);break;
case 'sample-progress':done(true);break;
case 'market':market();break;
case 'startup':
case 'home': industry=null;home();break;
case 'operation':operation();break;
case 'transfer':
case 'closure':onward(b.dataset.action);break;
case 'industries': last='industries';categories();break;
case 'filter':filter=b.dataset.value;categories(false);break;
case 'industry':openIndustry(Number(b.dataset.index));break;
case 'service-group':
 activeServiceGroup=b.dataset.value;
 stageOpen=app.querySelector('.shop-site').open;
 detail(false);
 app.querySelector('.service-tabs [aria-pressed="true"]')?.focus({preventScroll:true});
 break;
case 'search-direct':industry=null;results(b.dataset.value);break;
case 'equipment-open':catalog(b.dataset.value);break;
case 'quote':if(cart.size)quote(false);break;
case 'consult':quote(true);break;
case 'back':if(last==='detail')detail();else if(last==='search')results(currentTerm);else if(last==='industries')categories();else if(last==='market')market();else if(last==='operation')operation();else if(last==='review')review();else home();break;
}});
app.addEventListener('change',e=>{
if(e.target.id==='stage'){stage=e.target.value;stageOpen=true;detail(false);document.querySelector('#stage').focus();return;}
const scope=e.target.dataset.propertyScope;
const x=e.target.dataset.service;
if(!x&&!scope)return;
if(scope){
 if(e.target.checked){
  selectedPropertyScopes.add(scope);
  cart.add(propertyBundle);
  app.querySelector('.property-bundle [data-service]').checked=true;
 }else{
  selectedPropertyScopes.delete(scope);
 }
}else if(e.target.checked){
 cart.add(x);
}else{
 cart.delete(x);
}
document.querySelector('#count').textContent=cart.size+'개 선택';
document.querySelector('.bar button').disabled=!cart.size;
if(app.querySelector('.service-tabs')){
 for(const {key,entries} of industryGroups()){
  const count=entries.filter(name=>cart.has(name)).length;
  const badge=app.querySelector(`[data-count-group="${key}"]`);
  badge.textContent=count;
  badge.hidden=count===0;
 }
}
});
app.addEventListener('submit',e=>{
e.preventDefault();
if(e.target.id==='search'){industry=null;results(new FormData(e.target).get('term').trim());}
if(e.target.id==='equipment-request'){
 const data=new FormData(e.target);
 equipmentPreferences.set(catalogItem,{type:data.get('type')||'',method:data.get('method')});
 cart.add(catalogItem);
 if(last==='review'){quote(false);}
 else if(last==='detail'){detail(false);app.querySelector(`[data-action="equipment-open"][data-value="${CSS.escape(catalogItem)}"]`)?.focus();}
 else if(last==='search')results(currentTerm);
}
if(e.target.id==='request')done();
});
app.addEventListener('input',e=>{
 if(e.target.id!=='review-query')return;
 reviewQuery=e.target.value.trim();
 app.querySelector('#review-services').innerHTML=reviewMatches();
});
startView();
