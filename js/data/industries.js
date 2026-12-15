/* ════════════════════════════════════════════════════════════════════
   Industry — 업종 (§6 · §12 · §41)

   **이 파일이 플랫폼의 개인화를 혼자 담당합니다.** 카페 창업자와
   미용실 창업자에게 서로 다른 것이 보이는 이유가 여기 있습니다.

   | 칸 | 무엇 |
   |---|---|
   | `equip`   | 이 업종에만 있는 **장비** (§12) |
   | `startup` | 창업 때 앞에 세울 카테고리 차례 (§41) |
   | `closure` | 폐업 때 앞에 세울 카테고리 차례 (§41) |
   | `stock`   | 이 업종의 **재고** 가 무엇인지 (§25) |

   ⚠️ **업종을 코드에 박지 마세요** (§54). 화면은 이 배열만 읽습니다.
   관리자에서 추가·삭제·정렬할 수 있게 하려고 데이터로 둔 것입니다.
   ⚠️ `startup` · `closure` 에 적는 key 는 `catalog.js` 의 카테고리
   key 입니다. 없는 key 를 적으면 **조용히 빠집니다** — 새 업종을
   넣을 때 `node build-pages.js` 가 어긋난 key 를 잡습니다.
   ⚠️ **없는 업종을 지어내지 마세요.** "기타" 를 두는 이유는 여기
   없는 업종으로 오신 분을 빈손으로 돌려보내지 않기 위해서입니다.
   ════════════════════════════════════════════════════════════════════ */

window.AM_INDUSTRIES = [
  { key:"restaurant", name:"음식점", icon:"utensils", tone:"t9",
    lead:"한식 · 중식 · 일식 · 양식 · 분식 · 고깃집",
    equip:[
      { key:"kitchen-eq", name:"주방기기" },
      { key:"fridge",     name:"냉장 · 냉동" },
      { key:"cook-eq",    name:"조리기기" },
      { key:"hood",       name:"후드 · 닥트" },
      { key:"food-eq",    name:"업종 전용 장비" }
    ],
    stock:["식자재","주류","포장재","소모품"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","waste","tax","labor","contract","law","support"] },

  { key:"cafe", name:"카페 · 디저트", icon:"cup", tone:"t10",
    lead:"카페 · 베이커리 · 디저트 · 브런치",
    equip:[
      { key:"espresso", name:"커피머신" },
      { key:"grinder",  name:"그라인더" },
      { key:"ice",      name:"제빙기" },
      { key:"showcase", name:"쇼케이스" },
      { key:"fridge",   name:"냉장 · 냉동" },
      { key:"bake-eq",  name:"제빵 · 제과 장비" }
    ],
    stock:["원두","부재료","포장재","소모품"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","waste","tax","labor","contract","support"] },

  { key:"bar", name:"주점 · 바", icon:"glass", tone:"t6",
    lead:"호프 · 이자카야 · 와인바 · 칵테일바",
    equip:[
      { key:"kitchen-eq", name:"주방기기" },
      { key:"fridge",     name:"냉장 · 냉동" },
      { key:"beer",       name:"생맥주 · 주류 설비" },
      { key:"sound",      name:"음향 · 조명" }
    ],
    stock:["주류","식자재","포장재"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","waste","tax","labor","contract","support"] },

  { key:"hair", name:"미용 · 헤어", icon:"scissors", tone:"t8",
    /* ⚠️⚠️ **"미용실" 이 맨 앞입니다.** 전에는 "헤어샵 · 바버샵 ·
       두피관리" 였는데, 자기 가게를 **미용실**이라고 부르는 사장님이
       화면에서 그 낱말을 한 번도 못 봤습니다 — 업종 이름도
       "미용 · 헤어" 라서요. 지시서 PART 2 4-4 가 이름까지 적은
       낱말입니다 (2026-10-09). */
    lead:"미용실 · 헤어샵 · 바버샵 · 두피관리",
    equip:[
      { key:"salon-chair", name:"미용의자" },
      { key:"shampoo",     name:"샴푸대" },
      { key:"salon-eq",    name:"미용기기" },
      { key:"sterilize",   name:"소독 · 위생장비" }
    ],
    stock:["헤어제품","소모품","판매상품"],
    startup:["item","store","area","interior","equip","furniture","it","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","tax","labor","contract","support"] },

  { key:"beauty", name:"네일 · 뷰티", icon:"sparkle", tone:"t3",
    lead:"네일 · 속눈썹 · 왁싱 · 피부관리",
    equip:[
      { key:"beauty-bed", name:"관리 베드 · 의자" },
      { key:"nail-eq",    name:"네일 장비" },
      { key:"skin-eq",    name:"피부 관리기기" },
      { key:"sterilize",  name:"소독 · 위생장비" }
    ],
    stock:["시술 재료","소모품","판매상품"],
    startup:["item","store","area","interior","equip","furniture","it","admin","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","tax","labor","contract","support"] },

  { key:"gym", name:"헬스 · PT", icon:"dumbbell", tone:"t1",
    lead:"헬스장 · PT샵 · 필라테스 · 요가",
    equip:[
      { key:"fitness",  name:"운동기구" },
      { key:"locker",   name:"락커 · 탈의실" },
      { key:"shower",   name:"샤워시설" },
      { key:"sound",    name:"음향 · 영상" }
    ],
    stock:["보충제","운동용품","판매상품"],
    startup:["item","store","area","interior","equip","furniture","it","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","demolish","restore","waste","tax","labor","contract","support"] },

  { key:"academy", name:"학원 · 교육", icon:"grad", tone:"t11",
    lead:"교습소 · 공부방 · 예체능 · 직업교육",
    equip:[
      { key:"desk",     name:"책상 · 의자" },
      { key:"board",    name:"전자칠판 · 칠판" },
      { key:"av",       name:"음향 · 영상" },
      { key:"pc",       name:"PC · 태블릿" }
    ],
    stock:["교재","학습자재","소모품"],
    startup:["item","store","area","interior","equip","furniture","it","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","demolish","restore","tax","labor","contract","support"] },

  { key:"pet", name:"반려동물", icon:"paw", tone:"t2",
    /* ⚠️ 전에는 "펫샵 · 미용 · 호텔 · 유치원 · 동물병원" 이었습니다.
       `미용` · `호텔` · `유치원` 은 이 사이트에서 **미용 · 헤어** ·
       **숙박** · **학원**을 뜻하는 말이라, 검색이 반려동물로 보내면
       엉뚱한 데로 가는 자리였습니다 — 애견을 붙여 갈랐습니다
       (2026-10-09 · checkIndGroups 가 잡았습니다). */
    lead:"펫샵 · 애견미용 · 애견호텔 · 동물병원",
    equip:[
      { key:"pet-groom", name:"미용장비" },
      { key:"cage",      name:"케이지 · 사육장" },
      { key:"pet-hotel", name:"호텔 시설" },
      { key:"sterilize", name:"소독 · 위생장비" }
    ],
    stock:["사료","용품","판매상품"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","tax","labor","contract","support"] },

  { key:"retail", name:"소매 · 편의점", icon:"bag", tone:"t12",
    lead:"편의점 · 마트 · 전문소매 · 잡화",
    equip:[
      { key:"showcase",  name:"쇼케이스 · 진열냉장" },
      { key:"shelf",     name:"진열대 · 선반" },
      { key:"fridge",    name:"냉장 · 냉동" },
      { key:"counter",   name:"카운터" }
    ],
    stock:["상품 재고","포장재","소모품"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","tax","labor","contract","support"] },

  { key:"unmanned", name:"무인매장", icon:"scan", tone:"t5",
    lead:"무인카페 · 무인점포 · 스터디카페 · 셀프세탁",
    equip:[
      { key:"vending",  name:"자동판매 · 무인기기" },
      { key:"kiosk-eq", name:"키오스크 · 결제" },
      { key:"cctv-eq",  name:"CCTV · 보안" },
      { key:"door",     name:"출입 · 잠금장치" }
    ],
    stock:["상품 재고","소모품"],
    startup:["item","store","area","interior","equip","it","admin","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","tax","contract","support"] },

  { key:"stay", name:"숙박", icon:"bed", tone:"t7",
    lead:"모텔 · 펜션 · 게스트하우스 · 공유숙박",
    equip:[
      { key:"bed-eq",   name:"침구 · 침대" },
      { key:"laundry",  name:"세탁 · 건조" },
      { key:"hvac",     name:"냉난방 · 급탕" },
      { key:"door",     name:"출입 · 잠금장치" }
    ],
    stock:["어메니티","침구","소모품"],
    startup:["item","store","area","interior","equip","furniture","it","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","waste","tax","labor","contract","support"] },

  { key:"office", name:"사무 · 전문서비스", icon:"briefcase", tone:"t13",
    lead:"사무실 · 상담소 · 공유오피스 · 전문직",
    equip:[
      { key:"desk",   name:"사무가구" },
      { key:"pc",     name:"PC · 네트워크" },
      { key:"print",  name:"복합기 · 출력" },
      { key:"meeting",name:"회의 · 화상장비" }
    ],
    stock:["사무용품","소모품"],
    startup:["item","store","area","interior","furniture","it","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","demolish","restore","tax","labor","contract","support"] },

  { key:"online", name:"온라인 · 판매", icon:"laptop", tone:"t14",
    lead:"온라인몰 · 스마트스토어 · 라이브 · 도소매",
    equip:[
      { key:"studio",  name:"촬영 · 스튜디오" },
      { key:"pack-eq", name:"포장 · 물류장비" },
      { key:"shelf",   name:"보관 · 선반" },
      { key:"pc",      name:"PC · 네트워크" }
    ],
    stock:["상품 재고","포장재","소모품"],
    startup:["item","interior","equip","it","supply","admin","marketing","fund"],
    closure:["asset","stock","tax","contract","support"] },

  { key:"etc", name:"기타", icon:"grid", tone:"t4",
    lead:"여기 없는 업종도 그대로 적어 주시면 됩니다",
    equip:[],
    stock:["사업장 재고"],
    startup:["item","store","area","interior","equip","furniture","it","supply","admin","staff","marketing","clean","fund"],
    closure:["transfer","asset","stock","demolish","restore","waste","tax","labor","contract","law","support"] }
];

window.amIndustry = function(key){
  var r = (window.AM_INDUSTRIES||[]).filter(function(x){ return x.key === key; });
  return r.length ? r[0] : null;
};
window.amIndustryName = function(key){
  var i = amIndustry(key); return i ? i.name : "";
};

/* 장비 key → 이름. ⚠️ 매물 화면이 `a.sub` 를 그대로 찍으면 화면에
   **`espresso` 같은 영문 key** 가 나옵니다 — 포트폴리오에서 `gyeonggi`
   가 그대로 나왔던 것과 똑같은 사고입니다. 자산이 0건이라 아직
   아무도 못 봤습니다. 장비는 업종마다 따로 적혀 있어서 전부 훑습니다
   (`catalog.js` 의 `amSubName()` 과 같은 짜임새입니다).

   ⚠️⚠️ **쓰는 쪽에 `typeof amEquipName === "function"` 같은 방어가
   걸려 있습니다.** 그래서 이 함수가 없어지면 에러 없이 **딱지만 조용히
   사라집니다** — 실제로 `git checkout -- js/data/` 한 번에 날아갔고
   빌드도 통과했습니다. 지우지 마세요. */
window.amEquipName = function(key){
  if(!key) return "";
  var hit = "";
  (window.AM_INDUSTRIES||[]).some(function(i){
    return (i.equip||[]).some(function(e){
      if(e.key === key){ hit = e.name; return true; }
      return false;
    });
  });
  return hit;
};

/* 창업 예산용 기본 집기와 운영 방식에 따라 추가할 후보. 시설 기준과 브랜드 자료는 원문에서 확인합니다. */
window.AM_STARTUP_PACKAGES = {
  restaurant: {
    base:"가스레인지 또는 인덕션|업소용 냉장고|업소용 냉동고|스테인리스 작업대|세척 싱크대|후드·덕트|식재료 보관 선반|밀폐용기·밧드|칼·도마|냄비·팬|식기 세트|음식물 수거통|POS·카드 단말기",
    options:{
      "한식·국밥":"업소용 밥솥|보온고|육수통|대형 국솥",
      "고깃집":"테이블 화로|테이블별 배기 설비|고기 숙성고|육절기|고기 접시·집게",
      "분식·치킨":"튀김기|튀김유 여과기|떡볶이 조리기|보온 진열대|오일 보관통",
      "중식·면 요리":"중화레인지|면 삶는 기계|반죽기|제면기|대형 웍",
      "양식·피자":"컨벡션 오븐|피자 오븐|도우 믹서|샐러드 작업 냉장고",
      "홀 운영":"홀 테이블·의자|식기세척기|서빙 카트|손님용 정수기|웨이팅 단말기",
      "배달·포장":"포장 작업대|포장용기·배달봉투|밀봉기|주문 프린터|배달 주문 단말기"
    }, sources:["food","kyochon"]
  },
  cafe: {
    base:"에스프레소 머신|그라인더|정수 필터|제빙기|테이블 냉장고|세척 싱크대|바 작업대|온수기|스팀 피처·탬퍼|넉박스|전자저울|컵·뚜껑|POS·카드 단말기",
    options:{
      "디저트 진열":"냉장 쇼케이스|냉동고|케이크 진열판|디저트 포장 상자",
      "매장 제빵":"컨벡션 오븐|반죽기|발효기|냉각 랙|제빵 팬",
      "아이스·블렌딩 음료":"블렌더|아이스빈|시럽 펌프|컵 밀봉기",
      "홀·스페셜티":"홀 테이블·의자|머그·유리잔|디카페인용 그라인더|드립 주전자·드리퍼"
    }, sources:["food","mega"]
  },
  bar: {
    base:"음료 냉장고|제빙기|바 작업대|세척 싱크대|글라스·행주|병·잔 수납장|아이스빈|POS·카드 단말기",
    options:{
      "칵테일 바":"셰이커·지거·스트레이너|스피드랙|얼음 보관통|가니시 트레이",
      "호프·안주 조리":"생맥주 디스펜서·냉각기|케그 보관대|튀김기|후드·덕트|업소용 냉동고",
      "와인바":"와인셀러|와인 오프너|와인 디캔터|와인잔 랙",
      "홀 운영":"바 의자|테이블·의자|음향 장비|잔 세척기"
    }, sources:["food"]
  },
  hair: {
    base:"시술 의자|거울·시술대|샴푸대|이동식 트롤리|드라이어|미용 가위·빗|미용기구 소독 장비|타월·커트보|청결·사용 집기 구분 보관함",
    options:{"염색·펌":"염색볼·브러시|디지털 펌기|롤·핀|열처리기","이발·바버":"클리퍼·트리머|이발 의자|면도 도구 보관함","매장 운영":"온수기|세탁기·건조기|대기 의자|예약·결제 단말기"},
    sources:["hygiene"]
  },
  beauty: {
    base:"시술 조명|시술 의자|이동식 트롤리|타월·일회용 위생용품|미용기구 소독 장비|청결·사용 집기 구분 보관함",
    options:{"네일":"네일 테이블|집진기|젤 램프|네일 드릴|페디 시술 의자|니퍼·파일","피부관리":"관리 베드|스툴|온장고|화장품 보관장","속눈썹·메이크업":"시술 베드|핀셋|확대 조명|메이크업 거울|브러시 세트"},
    sources:["hygiene"]
  },
  gym: {
    base:"운동 바닥재|덤벨·랙|운동 매트|벤치|전신 거울|소도구 보관대|청소·소독 도구",
    options:{"웨이트·PT":"파워랙|바벨·중량 원판|케이블 머신|레그프레스|스트레칭 도구","유산소":"러닝머신|실내 자전거|로잉머신|기구용 바닥 매트","필라테스":"리포머|캐딜락|체어|바렐","회원 시설":"사물함|탈의 벤치|샤워 비품|출입·회원관리 단말기"},
    sources:["sports"]
  },
  academy: {
    base:"학생 책상·의자|교사용 책상|화이트보드|교재 수납장|시계·타이머|청소용품",
    options:{"강의형":"프로젝터·스크린|스피커·마이크|프린터|출결 단말기","컴퓨터·코딩":"교육용 PC|모니터·키보드|네트워크 장비|충전·보관함","미술·음악":"이젤|재료 수납장|건조대|전자피아노|헤드폰","유아·체험":"낮은 책상·의자|안전 매트|교구 보관함|신발장"},
    sources:["academy"]
  },
  pet: {
    base:"청소·소독 도구|위생용품 보관장|환기 설비|접수대|미끄럼 방지 바닥재",
    options:{"동물미용":"미용 테이블|반려동물 욕조|드라이어|클리퍼·미용가위|대기 케이지","위탁관리·호텔":"개별 돌봄 공간|배변 트레이|급수기·급식기|격리 공간 집기|안전 펜스|세탁기","용품 판매":"진열대|재고 선반|가격표|카드 단말기"},
    sources:["animals"]
  },
  retail: {
    base:"상품 진열 선반|카운터|재고 선반|가격 표시 도구|POS·카드 단말기|바코드 스캐너|영수증 프린터|포장 봉투",
    options:{"편의점·식료품":"음료 냉장 쇼케이스|냉동 평대|즉석식품 온장고|전자레인지|상품용 온도계","정육점":"육류 냉장 진열장|보관용 냉장·냉동고|육절기|절단 작업대|전자저울|진공포장기|위생 세척 설비","의류·잡화":"행거|마네킹|전신 거울|피팅룸 집기|도난 방지 태그"},
    sources:["cu","meat"]
  },
  unmanned: {
    base:"셀프 결제기|바코드 스캐너|상품 진열대|안내 사인|네트워크 공유기|원격 확인 장비|상품·재고 관리 도구",
    options:{"무인 식품·아이스크림":"냉동 평대|냉장 쇼케이스|온도 기록계|온도 이상 알림","무인 세탁":"상업용 세탁기·건조기|세제 디스펜서|빨래 접이대|카트|급배수·환기 설비","무인 스터디":"좌석·칸막이|출입 제어기|공용 와이파이 장비|충전 콘센트|보관함"},
    sources:[]
  },
  stay: {
    base:"침대·매트리스|침구 여벌 세트|타월|객실 수납장|객실 잠금장치|욕실 비품|청소 카트|린넨 보관장|폐기물 수거함",
    options:{"일반 객실":"미니 냉장고|TV|전자 주전자|헤어드라이어|수하물 거치대","생활숙박·취사형":"취사대·싱크대|조리기기|냉장고|냄비·식기|취사 공간 환기 설비","프런트·공용시설":"접수 데스크|예약관리 단말기|세탁기·건조기|공용 와이파이 장비"},
    sources:["hygiene"]
  },
  office: {
    base:"책상·업무 의자|PC·모니터|네트워크 공유기|문서 수납장|콘센트·멀티탭",
    options:{"대면 상담":"상담 테이블·의자|대기 의자|복합기|파쇄기|문서 잠금함","촬영·디자인":"색상 검수용 모니터|촬영 조명|카메라·삼각대|외장 저장장치","공유 오피스":"회의용 화면|화상회의 장비|출입 관리 장비|사물함|공용 비품 수납장"},
    sources:[]
  },
  online: {
    base:"업무 PC|포장 작업대|상품 보관 선반|저울|라벨 프린터|박스·완충재|테이프 디스펜서",
    options:{"자체 촬영·라이브":"촬영 조명|촬영 배경|카메라·삼각대|마이크","자체 출고":"바코드 스캐너|피킹 카트|상품 보관함|검수 테이블|반품 분리 진열대","냉장·냉동 상품 배송":"보냉 박스|아이스팩|냉장·냉동 보관 장비|온도계"},
    sources:[]
  },
  etc: {
    base:"작업대|수납 선반|청소·위생용품",
    options:{"고객 응대 공간":"접수대|대기 의자|카드 단말기","포장·출고 공간":"포장 작업대|저울|포장재|라벨 프린터"},
    sources:[]
  }
};

window.AM_STARTUP_PACKAGE_SOURCES = {
  food:["식품위생법 시행규칙 별표 14","https://www.law.go.kr/LSW/lsLinkCommonInfo.do?chrClsCd=010202&lspttninfSeq=115900"],
  hygiene:["공중위생관리법 시행규칙 제2조·별표 1","https://www.law.go.kr/법령/공중위생관리법시행규칙"],
  animals:["동물보호법 시행규칙 별표 11","https://www.law.go.kr/법령/동물보호법시행규칙"],
  sports:["체육시설의 설치·이용에 관한 법률 시행규칙 별표 4","https://www.law.go.kr/법령/체육시설의설치이용에관한법률시행규칙"],
  academy:["안양과천교육지원청 학원·교습소 민원 안내","https://goeay.goeay.kr/goeay/cm/cntnts/cntntsView.do?cntntsId=1471&mi=10350"],
  meat:["축산물 위생관리법 시행규칙 별표 10 · 정육점","https://www.law.go.kr/법령/축산물위생관리법시행규칙"],
  mega:["메가MGC커피 개설비용·장비 사례","https://www.mega-mgccoffee.com/startup/cost/"],
  kyochon:["교촌치킨 개설비용 사례","https://kyochonfnb.com/business/domestic.do"],
  cu:["CU 가맹유형별 집기 투자 사례","https://cuopen.bgfretail.com/introduction.jsp"],
  ksic:["통계청 한국표준산업분류 11차 개정 고시","https://law.go.kr/LSW/flDownload.do?flSeq=136717831"],
  disclosure:["공정거래위원회 가맹사업 정보공개서 데이터 안내","https://www.data.go.kr/tcs/eds/selectCoreDataList.do"]
};
