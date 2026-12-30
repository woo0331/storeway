"use strict";
(()=>{
const D=window.KWFitData?.categories;if(!D)return;
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const store=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v));return true}catch{return false}};
const read=(k,def,local=false)=>{try{return JSON.parse((local?localStorage:sessionStorage).getItem(k))??def}catch{return def}};
const dailyTopic=new URLSearchParams(location.search).get("tab")==="life"&&document.querySelector("#daily-app")?new URLSearchParams(location.search).get("topic"):null;
const cat=dailyTopic||document.body.dataset.service||(document.body.dataset.hub==="jobs"?"jobs":document.body.dataset.hub==="used"?"used":document.body.classList.contains("travel-page")?"travel":document.querySelector("#community-app")?"community":null);
if(document.body.dataset.page==="request"){
 try{const p=read("kokoway.fit.reply.v1",null);sessionStorage.removeItem("kokoway.fit.reply.v1");const a=document.querySelector("#intake-form [name=reply_language]"),c=document.querySelector("#intake-form [name=category]");if(p&&a&&c&&c.value===p.category&&[...a.options].some(o=>o.value===p.code))a.value=p.code}catch{}return;
}
if(!D[cat])return;
const detail=true, data=D[cat], key="kokoway.fit.v1."+cat;
const schema=window.KWMarketSchema?.[cat]||[];
const ux=window.HPServiceReadiness?.[cat];
const monthlyCats=['internet','mobile','rental','home','education'];
const numericFields=[...schema.filter(f=>f.kind==='number'&&!['min_days','max_days','map_lat_100','map_lng_100'].includes(f.id))];
if(monthlyCats.includes(cat))numericFields.unshift({id:'monthly_krw',kind:'number',label:["Monthly fee","월 비용","Chi phí tháng"],max:1000000000,unit:'₩',direction:'max',legacy:true});
if(['internet','mobile','rental'].includes(cat))numericFields.push({id:'contract_months',kind:'number',label:["Contract months","약정 개월","Tháng hợp đồng"],max:120,unit:'',direction:'max',legacy:true});
const enumFields=schema.filter(f=>f.kind==='enum'&&f.id!=='province'),searchFields=[...enumFields,...numericFields];
const carLock={use:"buy",condition:"used",price_unit:"sale"},carFilters=new Set(["vehicle","price_krw","mileage_km"]);
const carBrands=[
 ["hyundai","Hyundai","현대",["hyundai","현대"]],["kia","Kia","기아",["kia","기아"]],
 ["genesis","Genesis","제네시스",["genesis","제네시스"]],["renault","Renault","르노",["renault","르노","삼성자동차"]],
 ["kgm","KGM","KG모빌리티",["kgm","kg모빌리티","쌍용","ssangyong"]],["chevrolet","Chevrolet","쉐보레",["chevrolet","쉐보레"]],
 ["bmw","BMW","BMW",["bmw","비엠더블유"]],["mercedes","Mercedes-Benz","벤츠",["mercedes","benz","벤츠"]],
 ["audi","Audi","아우디",["audi","아우디"]],["toyota","Toyota","토요타",["toyota","토요타","도요타"]],
 ["honda","Honda","혼다",["honda","혼다"]],["yamaha","Yamaha","야마하",["yamaha","야마하"]],
 ["suzuki","Suzuki","스즈키",["suzuki","스즈키"]],["kawasaki","Kawasaki","가와사키",["kawasaki","가와사키","카와사키"]]
];
const carBrandMatch=(query,haystack,normalize)=>{
 const q=normalize(query.trim()),brand=carBrands.find(b=>[b[0],b[1],b[2],...b[3]].some(v=>normalize(v)===q));
 const hay=normalize(haystack);
 return brand?brand[3].some(v=>hay.includes(normalize(v))):hay.includes(q);
};
const carFixed=f=>cat==="car"&&!carFilters.has(f.id);
const lang=()=>["en","ko","vi"].includes(document.documentElement.lang)?document.documentElement.lang:"en";
const mobility=cat==="car"?window.HPMobilityData:null;
const M=k=>mobility?.t(k)||"";
const T=a=>{const l=window.KokoLocale?.current()?.code||lang();if(["Apply as a partner","Register products (approved partners)","Provider details will appear here after HANPORT approval.","Service area / supported languages"].includes(a[0])&&window.HPDetailText?.packs?.[l]?.[a[0]])return window.HPDetailText.packs[l][a[0]];if(mobility){const k=mobility.keys.find(x=>mobility.packs.en[x]===a[0]);if(k)return mobility.t(k,l)}if(cat==="moving"){const translated=window.HPMovingLocales?.get(a[0],l);if(translated)return translated}if(window.HPDetailText?.active())return window.HPDetailText.get(a[0],l);return ["en","ko","vi"].includes(l)?a[{en:0,ko:1,vi:2}[l]]:window.HPGlobal?.t(a[0],l)||a[0]};
const L=(en,ko,vi)=>T([en,ko,vi]);
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(v);
const copyLang=()=>window.KokoLocale?.current()?.code||lang();
const copy=(o,key)=>o.terms_verified_at&&typeof o.translations?.[copyLang()]?.[key]==='string'?o.translations[copyLang()][key]:o[key];
const originalOnly=o=>o.copy_lang&&o.copy_lang!==copyLang()&&!o.translations?.[copyLang()];
const bi=(a,suffix="")=>'<span class="fit-bi"><span>'+E(T(a)+suffix)+'</span>'+(lang()!=="ko"?'<small lang="ko">'+E(a[1]+suffix)+'</small>':"")+'</span>';
const regions={all:["All Korea / not sure","전국·미정","Toàn quốc / chưa rõ"],seoul:["Seoul","서울","Seoul"],busan:["Busan","부산","Busan"],daegu:["Daegu","대구","Daegu"],incheon:["Incheon","인천","Incheon"],gwangju:["Gwangju","광주","Gwangju"],daejeon:["Daejeon","대전","Daejeon"],ulsan:["Ulsan","울산","Ulsan"],sejong:["Sejong","세종","Sejong"],gyeonggi:["Gyeonggi","경기","Gyeonggi"],gangwon:["Gangwon","강원","Gangwon"],chungbuk:["Chungbuk","충북","Chungbuk"],chungnam:["Chungnam","충남","Chungnam"],jeonbuk:["Jeonbuk","전북","Jeonbuk"],jeonnam:["Jeonnam","전남","Jeonnam"],gyeongbuk:["Gyeongbuk","경북","Gyeongbuk"],gyeongnam:["Gyeongnam","경남","Gyeongnam"],jeju:["Jeju","제주","Jeju"]};
const group=r=>r==="all"?"unknown":r==="seoul"?"seoul":["gyeonggi","incheon"].includes(r)?"metro":"other";
const rg={seoul:["Seoul","서울","Seoul"],metro:["Gyeonggi / Incheon","경기·인천","Gyeonggi / Incheon"],other:["Other regions · confirm city","그 외 지역 · 시군 확인","Vùng khác · xác nhận thành phố"],unknown:["Area not verified","지역 미확인","Chưa xác minh khu vực"]};
const localeList=()=>window.KokoLocale?.locales||[{code:"en",name:"English",english:"English"},{code:"ko",name:"한국어",english:"Korean"},{code:"vi",name:"Tiếng Việt",english:"Vietnamese"}];
const localeDefault=()=>window.KokoLocale?.current()?.code||lang();
const preferenceKey="hanport.conditions.v1."+cat;
const savedProfile=()=>{const x=read(preferenceKey,null,true);return x&&typeof x==="object"&&!Array.isArray(x)&&x.version===1?x:null};
const life=read("kokoway.life.v3",{},true)||{}, previous=read(key,null)||savedProfile()?.conditions||{};
const state={region:Object.hasOwn(regions,previous.region)?previous.region:Object.hasOwn(regions,life.region)?life.region:"all",reply:typeof previous.reply==="string"?previous.reply:"",strict:previous.strict===true,q:typeof previous.q==="string"?previous.q.slice(0,80):"",fields:{},expanded:previous.expanded===true,sort:["recent","name","provider","recommended"].includes(previous.sort)?previous.sort:"recent",savedOnly:previous.savedOnly===true};
for(const f of data.fields){const v=previous.fields?.[f.id];state.fields[f.id]=Object.hasOwn(f.values,v)?v:cat==="internet"&&f.id==="included"&&Object.hasOwn(f.values,life.internet)?life.internet:""}
state.specs={};state.marketExpanded=previous.marketExpanded===true;state.view=["cards","list"].includes(previous.view)?previous.view:(["home","shopping","food","used","benefits","community","travel","education","car"].includes(cat)?"cards":"list");state.grouping=previous.grouping==="region"?"region":"overall";
let travelTab=null;
for(const f of searchFields){const v=previous.specs?.[f.id];if(f.kind==='enum'&&Object.hasOwn(f.options,v))state.specs[f.id]=v;else if(f.kind==='number'&&typeof v==='string'&&/^\d{1,10}$/.test(v)&&Number(v)<=f.max)state.specs[f.id]=v}
if(["price_low","price_high",...(cat==="car"?["mileage_low"]:[]),...(cat==="home"?["deposit_low","cash_low"]:[])].includes(previous.sort))state.sort=previous.sort;
if(cat==="home"&&new URLSearchParams(location.search).get("housing")==="share")state.specs.housing="share";
const directoryParams=new URLSearchParams(location.search);
const directoryMatch=directoryParams.get("fit")?.match(/^([a-z_]{1,40}):([a-z0-9_]{1,40})$/);
const directoryField=directoryMatch&&searchFields.find(f=>f.id===directoryMatch[1]&&f.kind==="enum"&&Object.hasOwn(f.options,directoryMatch[2]));
if(directoryParams.get("browse")==="1"||directoryField){
 state.specs={};state.q="";state.savedOnly=false;
 if(cat==="home")state.fields.stay_days="";
 if(directoryField){state.specs[directoryField.id]=directoryMatch[2];state.marketExpanded=false;}
}

const enforceCarPurchase=()=>{if(cat!=="car")return;state.specs=Object.fromEntries(Object.entries(state.specs).filter(([id])=>carFilters.has(id)));Object.assign(state.specs,carLock);state.fields.purpose="buy";delete state.fields.period;};
enforceCarPurchase();
const compareKey='hanport.compare.session.v2.'+cat;
const initialCompare=read(compareKey,[]);
let activeProvider="", lastLoaded=0, offers=[], status="idle", generation=0, shown=6, compared=new Set(Array.isArray(initialCompare)?initialCompare.filter(uuid).slice(0,3):[]),openCards=new Set();
const persistCompare=()=>store(compareKey,[...compared]);
const recurring=['internet','mobile','rental'].includes(cat);
const priorMonths=read(compareKey+'.months',12);
let compareMonths=Number.isInteger(priorMonths)&&priorMonths>=1&&priorMonths<=60?priorMonths:12;
const cost=(o,m)=>{if(!o.terms_verified_at||!Number.isInteger(o.monthly_krw)||o.monthly_krw<0||!Number.isInteger(o.setup_krw)||o.setup_krw<0)return null;return o.monthly_krw*m+o.setup_krw;};
const savedKey="hanport.marketplace.saved.v1."+cat;
let saved=new Set((()=>{const v=read(savedKey,[],true);return Array.isArray(v)?v.filter(x=>typeof x==="string").slice(0,50):[]})());
const saveLocal=()=>{try{localStorage.setItem(savedKey,JSON.stringify([...saved]));return true}catch{return false}};
const names={
 internet:["Plans & providers","인터넷 상품·업체","Gói cước & nhà cung cấp"],mobile:["Phones, SIMs & plans","휴대폰·유심 상품","Điện thoại, SIM & gói cước"],rental:["Appliances & rental plans","가전·렌탈 상품","Thiết bị & gói thuê"],moving:["Moving & cleaning services","이사·청소 서비스","Dịch vụ chuyển nhà & vệ sinh"],home:["Homes & real estate agencies","주거 매물·부동산","Nhà ở & bất động sản"],car:["Vehicles & mobility services","차량·이동 서비스","Xe & dịch vụ di chuyển"],jobs:["Jobs & employers","채용공고·구인 기업","Việc làm & doanh nghiệp"],visa:["Administration & visa assistance","비자·행정 상담 업체","Hỗ trợ visa & hành chính"],shopping:["Products & shops","쇼핑 상품·판매업체","Sản phẩm & cửa hàng"],used:["Secondhand listings","중고거래 상품","Tin đồ cũ"],community:["Groups & local activities","모임·지역 활동","Nhóm & hoạt động địa phương"],benefits:["Benefits & events","혜택·이벤트","Ưu đãi & sự kiện"],health:["Facilities & public information","의료기관·약국 안내","Cơ sở y tế & thông tin"],transit:["Transport services","교통 서비스·업체","Dịch vụ giao thông"],education:["Korean classes & schools","한국어 교육 과정·기관","Tiếng Hàn & khóa học"],banking:["Institutions & official information","금융기관·이용 안내","Tổ chức & thông tin chính thức"],food:["Food shops & restaurants","외국 식품점·식당","Cửa hàng thực phẩm & nhà hàng"],neighborhood:["Local services & organizations","지역 생활서비스·기관","Dịch vụ & tổ chức địa phương"],travel:["Stays, tours & experiences","숙소·여행·체험 상품","Lưu trú, tour & trải nghiệm"]
};

// Dedicated service workspaces: each shortcut maps to a verified catalogue enum.
const professionalCategories={
 mobile:{all:["All mobile plans","전체 요금제","Tất cả gói di động"],saved:["Saved plans","관심 요금제","Gói đã lưu"],consult:["Activation help","가입·개통 상담","Tư vấn kích hoạt"],results:["Compare mobile plans","휴대폰·유심 요금제 비교","So sánh gói di động"],keyword:["Carrier, plan or phone","통신사·요금제·휴대폰 검색","Nhà mạng, gói hoặc máy"],quick:[["activation","prepaid"],["activation","postpaid"],["voice_sms","data"],["arrival_activation","before"]]},
 jobs:{all:["All jobs","전체 채용공고","Tất cả việc làm"],saved:["Saved jobs","관심 공고","Việc đã lưu"],consult:["Job search help","구직 상담","Tư vấn tìm việc"],results:["Find verified job listings","검수된 채용공고 찾기","Tìm tin tuyển dụng đã duyệt"],keyword:["Job or employer","직무·기업명 검색","Việc làm hoặc công ty"],quick:[["work","full"],["work","part"],["work","shift"],["accommodation","yes"],["eligibility_check","confirmed"]]},
 home:{all:["All homes","전체 매물","Tất cả nhà"],saved:["Saved homes","관심 매물","Nhà đã lưu"],consult:["Housing help","주거 상담","Tư vấn nhà ở"],results:["Find a home","주거·부동산 매물 찾기","Tìm nhà ở"],keyword:["Area, address or listing","지역·매물명·업체명 검색","Khu vực, tin nhà hoặc đơn vị"],quick:[["lease","monthly"],["lease","jeonse"],["lease","short"],["foreign_contract","yes"],["furniture","full"]]},
 banking:{all:["All institutions","전체 금융기관","Tất cả tổ chức"],saved:["Saved information","관심 금융정보","Thông tin đã lưu"],consult:["Information help","금융 이용 안내 상담","Hỏi thông tin tài chính"],results:["Banks & remittance information","은행·해외송금 기관 찾기","Tìm ngân hàng và chuyển tiền"],keyword:["Institution or service","금융기관·서비스명 검색","Tổ chức hoặc dịch vụ"],quick:[["information","account"],["information","remittance"],["branch_access","remote"],["fee_info","yes"]],link:["/global?category=banking#hg-currency","Currency converter","환율·통화 계산","Đổi tiền"]},
 internet:{all:["All internet plans","전체 인터넷 상품","Tất cả gói Internet"],saved:["Saved plans","관심 상품","Gói đã lưu"],consult:["Subscription help","인터넷 가입 상담","Tư vấn đăng ký"],results:["Compare internet & TV plans","인터넷·TV 요금제 비교","So sánh Internet và TV"],keyword:["Carrier or plan","통신사·상품명 검색","Nhà mạng hoặc gói"],quick:[["speed","100"],["speed","500"],["speed","1000"],["router","included"]]},
 rental:{all:["All products","전체 가구·가전","Tất cả sản phẩm"],saved:["Saved products","관심 상품","Sản phẩm đã lưu"],consult:["Product help","상품·렌탈 상담","Tư vấn sản phẩm"],results:["Find furniture & appliances","가구·가전 상품 찾기","Tìm nội thất và thiết bị"],keyword:["Brand or product","브랜드·제품명 검색","Thương hiệu hoặc sản phẩm"],quick:[["product_condition","new"],["product_condition","refurbished"],["install","included"],["ownership","own"]]},
 moving:{all:["All services","전체 이사·청소","Tất cả dịch vụ"],saved:["Saved providers","관심 업체","Đơn vị đã lưu"],consult:["Request a quote consultation","이사·청소 견적 상담","Tư vấn báo giá"],results:["Compare moving & cleaning services","이사·청소 업체 비교","So sánh chuyển nhà và vệ sinh"],keyword:["Company or service","업체명·서비스 검색","Đơn vị hoặc dịch vụ"],quick:[["move","small"],["move","full"],["move","clean"],["route_scope","intercity"],["quote_type","fixed"]]},
 visa:{all:["All guidance","전체 비자·행정 안내","Tất cả hướng dẫn"],saved:["Saved guidance","관심 안내","Hướng dẫn đã lưu"],consult:["Visa & admin inquiry","비자·행정 상담","Hỏi về visa và hành chính"],results:["Find visa & administration support","비자·행정 안내기관 찾기","Tìm hỗ trợ visa và hành chính"],keyword:["Topic or provider","비자·행정 업무·기관 검색","Chủ đề hoặc đơn vị"],quick:[["task","registration"],["task","extension"],["task","translation"],["qualification","qualified"]],link:["https://www.hikorea.go.kr/","Official HiKorea","하이코리아 공식 안내","HiKorea chính thức"]},
 education:{all:["All courses","전체 교육 과정","Tất cả khóa học"],saved:["Saved courses","관심 수업","Khóa học đã lưu"],consult:["Course help","수강 상담","Tư vấn khóa học"],results:["Find Korean & education courses","한국어·교육 과정 찾기","Tìm khóa học tiếng Hàn"],keyword:["Course or school","수업·학원명 검색","Khóa học hoặc trường"],quick:[["level","beginner"],["level","intermediate"],["level","advanced"],["format","online"],["schedule","weekend"]],link:["/quest","Daily Korean practice","하루 30분 한국어","Luyện tiếng Hàn mỗi ngày"]},
 used:{all:["All secondhand items","전체 중고상품","Tất cả đồ cũ"],saved:["Saved items","관심 상품","Đồ đã lưu"],consult:["Item inquiry","중고상품 문의","Hỏi về đồ cũ"],results:["Browse secondhand listings","중고거래 매물 찾기","Tìm đồ cũ"],keyword:["Item or seller","물건·판매업체 검색","Món đồ hoặc người bán"],quick:[["handover","pickup"],["handover","delivery"],["condition","good"],["sale_status","available"]],link:["/market#hp-social-root","Member marketplace","회원 중고마켓","Chợ đồ cũ thành viên"]},
 community:{all:["All activities","전체 모임·활동","Tất cả hoạt động"],saved:["Saved groups","관심 모임","Nhóm đã lưu"],consult:["Group inquiry","모임 문의","Hỏi về nhóm"],results:["Find local groups & activities","모임·친구 활동 찾기","Tìm nhóm và hoạt động"],keyword:["Group or activity","모임명·활동 검색","Nhóm hoặc hoạt động"],quick:[["activity","language"],["activity","sports"],["activity","hobby"],["activity","culture"],["activity","student"]],link:["/club","Member clubs","회원 모임·친구 찾기","Nhóm thành viên"]},
 travel:{all:["All travel offers","전체 숙소·여행","Tất cả du lịch"],saved:["Saved stays & tours","관심 여행 상품","Du lịch đã lưu"],consult:["Travel help","숙소·여행 상담","Tư vấn du lịch"],results:["Find stays, tours & experiences","숙소·여행·체험 상품 찾기","Tìm lưu trú, tour và trải nghiệm"],keyword:["Place, stay or activity","지역·숙소·체험명 검색","Địa điểm, chỗ ở hoặc hoạt động"],quick:[["trip","stay"],["trip","tour"],["trip","activity"],["cancel","free"]],link:["/explore?tab=plan","My travel plan","나의 여행 계획","Kế hoạch du lịch"]}
};
const professional=professionalCategories[cat]||null;
const proLabel=k=>{
 const a=professional?.[k];if(!a)return "";
 const l=copyLang();if(["en","ko","vi"].includes(l))return T(a);
 const exact=T(a);if(exact!==a[0])return exact;
 const localized=(en,ko,vi)=>L(en,ko,vi);
 if(k==="all")return localized("All","전체","Tất cả");
 if(k==="saved")return localized("Saved","저장","Đã lưu");
 if(k==="consult")return localized("Consultation","상담","Tư vấn");
 if(k==="results")return window.HPGlobal?.category(cat,l)||T(names[cat]);
 if(k==="keyword")return localized("Search","검색","Tìm kiếm");
 return exact;
};


const selectedLang=()=>localeList().some(l=>l.code===state.reply)?state.reply:localeDefault();
const persist=()=>{enforceCarPurchase();return store(key,state)};
const conditions=()=>({region:state.region,reply:selectedLang(),strict:state.strict,sort:state.sort,view:state.view,grouping:state.grouping,specs:{...state.specs},fields:{...state.fields},marketExpanded:state.marketExpanded});
const clearConditionState=()=>{activeProvider="";state.region="all";state.reply="";state.strict=false;state.savedOnly=false;state.sort="recent";state.q="";state.specs={};state.marketExpanded=false;state.fields=Object.fromEntries(data.fields.map(f=>[f.id,""]));};
function applyProfile(raw){
 if(!raw||typeof raw!=="object"||Array.isArray(raw))return false;
 clearConditionState();
 if(Object.hasOwn(regions,raw.region))state.region=raw.region;
 if(localeList().some(x=>x.code===raw.reply))state.reply=raw.reply;
 state.strict=raw.strict===true;state.sort=["recent","name","provider","recommended","price_low","price_high",...(cat==="car"?["mileage_low"]:[]),...(cat==="home"?["deposit_low","cash_low"]:[])].includes(raw.sort)?raw.sort:"recent";state.view=raw.view==="cards"?"cards":"list";state.grouping=raw.grouping==="overall"?"overall":"region";
 for(const f of data.fields)if(Object.hasOwn(f.values,raw.fields?.[f.id]))state.fields[f.id]=raw.fields[f.id];
 for(const f of searchFields){const v=raw.specs?.[f.id];if(f.kind==="enum"&&Object.hasOwn(f.options,v))state.specs[f.id]=v;else if(f.kind==="number"&&typeof v==="string"&&/^\d{1,10}$/.test(v)&&Number(v)<=f.max)state.specs[f.id]=v;}
 state.marketExpanded=raw.marketExpanded===true;enforceCarPurchase();return true;
}
function updatePreference(action){
 try{if(action==="save-condition")localStorage.setItem(preferenceKey,JSON.stringify({version:1,conditions:conditions()}));else localStorage.removeItem(preferenceKey);return true}catch{return false}
}

// One optional region + two plain-language choices, with precise filters preserved below.
const simpleConfig={
 internet:{fields:["speed","contract_months"],quick:"carrier",labels:{speed:["How will you use internet?","인터넷을 어떻게 쓰나요?","Bạn dùng Internet để làm gì?"],contract_months:["Max. contract length","최대 약정 기간","Thời hạn hợp đồng tối đa"]}},
 mobile:{fields:["sim","monthly_krw"],quick:"carrier",labels:{sim:["What do you need?","무엇이 필요한가요?","Bạn cần gì?"]}},
 rental:{fields:["appliance","monthly_krw"],quick:"brand",labels:{appliance:["What do you need at home?","어떤 가전이 필요한가요?","Bạn cần thiết bị gì?"]}},
 moving:{fields:["move","price_krw"],labels:{move:["What help do you need?","어떤 도움이 필요한가요?","Bạn cần hỗ trợ gì?"]}},
 home:{fields:["stay_days","monthly_krw"],quick:"housing",labels:{stay_days:["How long will you stay?","얼마나 머무르나요?","Bạn ở bao lâu?"]}},
 car:{fields:["vehicle","price_krw","mileage_km"],labels:{price_krw:["Vehicle budget (KRW)","최대 차량 구매 예산(원)","Ngân sách mua xe (KRW)"],mileage_km:["Maximum mileage (km)","최대 주행거리(km)","Số km tối đa"]}},
 jobs:{fields:["job","work"],labels:{job:["What work do you want?","어떤 일을 찾나요?","Bạn muốn làm công việc gì?"],work:["What work schedule do you prefer?","어떤 근무 형태를 원하나요?","Bạn muốn làm theo hình thức nào?"]}},
 visa:{fields:["task","qualification"],labels:{task:["What do you need help with?","무엇을 도와드릴까요?","Bạn cần hỗ trợ gì?"],qualification:["What kind of help?","어떤 안내가 필요한가요?","Bạn cần loại hỗ trợ nào?"]}},
 shopping:{fields:["product","price_krw"],labels:{product:["What are you shopping for?","무엇을 사고 싶나요?","Bạn muốn mua gì?"]}},
 used:{fields:["item","price_krw"],labels:{item:["What are you looking for?","어떤 물건을 찾나요?","Bạn đang tìm đồ gì?"]}},
 community:{fields:["activity","format"],labels:{activity:["What would you like to do?","무엇을 함께 하고 싶나요?","Bạn muốn làm gì?"],format:["How do you want to meet?","어떻게 만나고 싶나요?","Bạn muốn gặp theo cách nào?"]}},
 benefits:{fields:["benefit","price_krw"],labels:{benefit:["What interests you?","어떤 혜택이 필요한가요?","Bạn quan tâm ưu đãi nào?"]}},
 health:{fields:["facility","interpretation"],labels:{facility:["Where do you need to go?","어디를 찾나요?","Bạn cần đến đâu?"],interpretation:["Need interpretation?","통역이 필요한가요?","Bạn cần phiên dịch không?"]}},
 transit:{fields:["transport","fare_unit"],labels:{transport:["What transport do you need?","어떤 이동이 필요한가요?","Bạn cần di chuyển thế nào?"]}},
 education:{fields:["course","level"],labels:{course:["What do you want to learn?","무엇을 배우고 싶나요?","Bạn muốn học gì?"],level:["Your learning level","현재 학습 수준","Trình độ của bạn"]}},
 banking:{fields:["information","institution"],labels:{information:["What do you need to do?","어떤 금융 안내가 필요한가요?","Bạn cần làm gì?"],institution:["Where to get help?","어디에서 안내받을까요?","Bạn muốn được hỗ trợ ở đâu?"]}},
 food:{fields:["shop","service"],labels:{shop:["What food or shop do you need?","무엇을 찾나요?","Bạn đang tìm gì?"],service:["How do you want to receive it?","어떻게 이용할까요?","Bạn muốn sử dụng thế nào?"]}},
 neighborhood:{fields:["local","service"],labels:{local:["What do you need nearby?","동네에서 무엇이 필요한가요?","Bạn cần gì gần nhà?"],service:["How can we help?","어떤 도움이 필요한가요?","Bạn cần hỗ trợ thế nào?"]}},
 travel:{fields:["trip","unit"],labels:{trip:["What do you want to do?","어떤 여행을 원하나요?","Bạn muốn trải nghiệm gì?"],unit:["How is the price charged?","어떤 가격 기준으로 볼까요?","Bạn muốn xem giá theo đơn vị nào?"]}}
};
const simple=simpleConfig[cat];
// Category-specific discovery: expose the practical conditions already supported
// by the verified catalogue schema, rather than inventing new options or offers.
const focusFields={
 internet:["speed","contract_months","monthly_krw"],
 mobile:["monthly_krw","data_gb","activation"],
 rental:["monthly_krw","contract_months","install"],
 moving:["price_krw","quote_type"],
 home:["lease","stay_days","monthly_krw","deposit_krw"],
 car:["price_krw","mileage_km"],
 jobs:["work","pay_unit","salary_krw","hourly_krw","accommodation","eligibility_check"],
 visa:["qualification","consult_mode","document_guide"],
 shopping:["price_krw","delivery","return_policy"],
 used:["price_krw","condition","handover","sale_status"],
 community:["format","schedule_type","registration"],
 benefits:["redemption","eligibility","source_kind"],
 health:["department","interpretation","hours"],
 transit:["schedule","fare_unit","luggage"],
 education:["level","format","schedule"],
 banking:["institution","branch_access","document_check"],
 food:["cuisine","dietary_info","service"],
 neighborhood:["service","source_kind","hours"],
 travel:["unit","cancel","availability_check"]
};
const categoryMode=["internet","mobile","rental","shopping","used"].includes(cat)?"catalogue":
 ["moving","home","car","jobs"].includes(cat)?"quote":
 ["visa","health","transit","banking","food","neighborhood"].includes(cat)?"guide":"activity";
const dailyGuide=["health","transit","education","banking","food","neighborhood"].includes(cat);

const simpleOptions={
 speed:{100:["Basic use · 100 Mbps","검색·메신저 · 100 Mbps","Cơ bản · 100 Mbps"],500:["Video & multiple devices · 500 Mbps","영상·여러 기기 · 500 Mbps","Xem video, nhiều thiết bị · 500 Mbps"],1000:["Heavy use · 1 Gbps","고용량·빠른 연결 · 1 Gbps","Nhu cầu cao · 1 Gbps"]},
 sim:{esim:["Digital SIM (eSIM)","휴대폰에 바로 등록(eSIM)","SIM điện tử (eSIM)"],sim:["Physical SIM card","넣어서 쓰는 유심","Thẻ SIM vật lý"],device:["Phone and mobile plan","휴대폰과 요금제","Điện thoại và gói cước"]},
 move:{small:["Few boxes / single room","적은 짐·혼자 이사","Ít đồ / phòng đơn"],full:["Pack and move my belongings","포장부터 운반까지","Đóng gói và chuyển đồ"],clean:["Clean my home","집 청소만","Dọn dẹp nhà"]},
 housing:{studio:["Private studio (one room)","혼자 사는 원룸","Phòng studio riêng"],share:["Shared home","함께 사는 집","Nhà ở chung"],officetel:["Studio apartment (officetel)","독립형 오피스텔","Căn hộ officetel"],apartment:["Apartment","아파트","Căn hộ"]},
 job:{manufacturing:["Factory / production","공장·생산","Nhà máy / sản xuất"],logistics:["Warehouse / delivery","물류·창고","Kho vận / giao hàng"],service:["Shop / restaurant / service","매장·음식점·서비스","Cửa hàng / nhà hàng / dịch vụ"],office:["Office / IT","사무·IT","Văn phòng / IT"]},
 work:{full:["Full-time","하루 종일 근무","Toàn thời gian"],part:["Part-time","시간제 근무","Bán thời gian"],shift:["Shift work","교대 근무","Làm theo ca"]},
 use:{rental:["Rent a car","필요한 기간만 빌리기","Thuê xe"],long:["Long-term rental","장기간 빌리기","Thuê dài hạn"],buy:["Buy a car","차량 구매","Mua xe"]},
 interpretation:{yes:["Yes, confirmed support","통역 지원 필요","Có, cần phiên dịch"],no:["No interpretation available","통역 미지원 시설","Không có phiên dịch"]},
 qualification:{qualified:["Qualified professional","자격을 갖춘 전문가","Chuyên gia đủ điều kiện"],information:["Information / guidance","일반 정보·안내","Thông tin / hướng dẫn"]},
 information:{account:["Open or use a bank account","계좌 개설·이용 안내","Mở / dùng tài khoản"],remittance:["Send money abroad","해외로 돈 보내기 안내","Chuyển tiền ra nước ngoài"]}
};
const simpleLabel=(f)=>simple?.labels?.[f.id]|| (f.id==="monthly_krw"?cat==="home"?["Monthly rent budget","한 달 월세 예산","Ngân sách thuê tháng"]:["Monthly budget","한 달 예산","Ngân sách mỗi tháng"]:f.id==="price_krw"?(cat==="moving"?["Maximum base quote","기본 견적 예산","Báo giá cơ bản tối đa"]:cat==="car"?["Maximum listed price","표시 가격 예산","Giá niêm yết tối đa"]:cat==="transit"?["Maximum fare","이용 요금 예산","Giá cước tối đa"]:["Maximum price","최대 상품 가격","Giá tối đa"]):f.label);
const presetValues=f=>cat==="car"&&f.id==="price_krw"?[500000,1000000,2000000,3000000,5000000,7000000,10000000,15000000,20000000,30000000,50000000]:cat==="car"&&f.id==="mileage_km"?[5000,10000,20000,30000,50000,80000,100000,150000,200000]:f.id==="deposit_krw"?[0,500000,1000000,3000000,5000000,10000000,30000000]:f.id==="contract_months"?[1,3,6,12,24,36]:f.id==="monthly_krw"?(cat==="home"?[300000,500000,700000,1000000,1500000]:[10000,20000,30000,50000,100000]):[10000,30000,50000,100000,300000,500000,1000000,3000000,10000000];
const presetText=(f,v)=>f.id==="mileage_km"?new Intl.NumberFormat(localeDefault()).format(Number(v))+" km "+L("or less","이하","trở xuống"):f.id==="contract_months"?v+" "+L(Number(v)===1?"month or less":"months or less","개월 이하","tháng trở xuống"):money(Number(v))+" "+L("or less","이하","trở xuống");
function syncSimple(box){
 for(const e of box.querySelectorAll("[data-simple-preset]")){const f=searchFields.find(x=>x.id===e.dataset.simplePreset);if(!f)continue;const v=state.specs[f.id]||"";if(v&&![...e.options].some(x=>x.value===v))e.add(new Option(presetText(f,v),v));e.value=v}
}

// Fully readable choice controls on small displays. Keep original <select> values and
// change events so exact filters, saved profiles and consultation continue to work.
let choiceDialog=null, choiceSource=null, choiceTrigger=null, choiceKey=null;
const choiceAttrs=["data-hp-moving","data-fit-field","data-market-filter","data-simple-preset","data-fit-result-region","data-fit-sort","data-fit-grouping","data-fit-months"];
const choiceIdentity=select=>choiceAttrs.find(k=>select.hasAttribute(k));
function choiceReplacement(){
 if(choiceSource?.isConnected)return choiceSource;
 if(!choiceKey)return null;
 const box=document.querySelector("#kw-fit");if(!box)return null;
 return [...box.querySelectorAll("select["+choiceKey.attr+"]")].find(s=>s.getAttribute(choiceKey.attr)===choiceKey.value)||null;
}
const choiceButton=select=>select?.closest("label")?.parentElement?.querySelector(":scope > .hp-choice-trigger")||null;
function focusFit(select){(choiceButton(select)||select)?.focus({preventScroll:true})}
function choiceQuestion(select){
 const label=select.closest("label"), bi=label?.querySelector(".fit-bi > span");
 if(bi)return bi.textContent.trim();
 const explicit=select.getAttribute("aria-label");if(explicit)return explicit;
 const copy=label?.cloneNode(true);copy?.querySelectorAll("select").forEach(e=>e.remove());
 return copy?.textContent.trim()||L("Choose an option","옵션 선택","Chọn một mục");
}
function syncChoiceControls(box){
 if(typeof window.HTMLDialogElement!=="function"||typeof window.HTMLDialogElement.prototype.showModal!=="function")return;
 for(const select of box.querySelectorAll("select")){
  let button=choiceButton(select);
  if(!select.classList.contains("hp-choice-native")){
   const label=select.closest("label");if(!label||select.parentElement!==label)continue;
   const wrap=document.createElement("div");wrap.className=(label.className+" hp-choice-field").trim();
   label.before(wrap);label.className="hp-choice-label";wrap.append(label);
   if(select.hasAttribute("data-hp-moving")&&label.hidden){wrap.hidden=true;label.hidden=false}
   button=document.createElement("button");button.type="button";button.className="hp-choice-trigger";
   button.setAttribute("aria-haspopup","dialog");button.setAttribute("aria-expanded","false");
   button.dataset.noBilingual="";
   const value=document.createElement("span");value.className="hp-choice-value";
   const arrow=document.createElement("span");arrow.className="hp-choice-chevron";arrow.setAttribute("aria-hidden","true");
   button.append(value,arrow);wrap.append(button);
   select.classList.add("hp-choice-native");select.hidden=true;
   button.addEventListener("click",()=>openChoice(select,button));
   label.addEventListener("click",ev=>{if(ev.target===select)return;ev.preventDefault();button.click()});
  }
  if(!button)continue;
  const selected=select.selectedOptions[0]?.textContent.trim()||unselected();
  const textNode=button.querySelector(".hp-choice-value");
  if(textNode.textContent!==selected)textNode.textContent=selected;
  button.setAttribute("aria-label",choiceQuestion(select)+": "+selected);
  button.disabled=select.disabled;
 }
}
function finishChoice(){
 const trigger=choiceTrigger,target=choiceReplacement();
 trigger?.setAttribute("aria-expanded","false");
 choiceSource=null;choiceTrigger=null;choiceKey=null;
 if(target)focusFit(target);
}
function closeChoice(dialog){
 if(!dialog.open)return;
 dialog.close();
 finishChoice();
}
function createChoiceDialog(){
 const dialog=document.createElement("dialog");dialog.className="hp-choice-dialog";dialog.dataset.noBilingual="";
 dialog.setAttribute("aria-labelledby","hp-choice-title");
 dialog.innerHTML='<div class="hp-choice-sheet"><header class="hp-choice-header"><div><h2 id="hp-choice-title"></h2><p class="hp-choice-subtitle"></p></div><button type="button" class="hp-choice-close"></button></header><label class="hp-choice-search" hidden><span></span><input type="search" autocomplete="off" maxlength="80"></label><div class="hp-choice-options" role="group" aria-labelledby="hp-choice-title"></div><p class="hp-choice-no-results" hidden></p></div>';
 dialog.querySelector(".hp-choice-close").addEventListener("click",()=>closeChoice(dialog));
 dialog.addEventListener("click",ev=>{if(ev.target===dialog)closeChoice(dialog)});
 dialog.addEventListener("cancel",ev=>{ev.preventDefault();closeChoice(dialog)});
 // The native close event may be queued until the next frame; never clear a newly
 // opened choice or leave aria-expanded stale after rapid consecutive selections.
 dialog.addEventListener("close",()=>{if(!dialog.open&&choiceSource)finishChoice()});
 dialog.querySelector("input").addEventListener("input",ev=>{
  const q=ev.target.value.trim().toLocaleLowerCase(),rows=[...dialog.querySelectorAll(".hp-choice-option")];let found=false;
  for(const row of rows){row.hidden=q&&!row.textContent.toLocaleLowerCase().includes(q);if(!row.hidden)found=true}
  dialog.querySelector(".hp-choice-no-results").hidden=found;
 });
 document.body.append(dialog);return dialog;
}
function openChoice(select,trigger){
 if(!select.isConnected||select.disabled)return;
 const dialog=choiceDialog||(choiceDialog=createChoiceDialog());
 if(dialog.open)return;
 choiceSource=select;choiceTrigger=trigger;
 const attr=choiceIdentity(select);choiceKey=attr?{attr,value:select.getAttribute(attr)}:null;
 dialog.querySelector("#hp-choice-title").textContent=choiceQuestion(select);
 dialog.querySelector(".hp-choice-subtitle").textContent=L("Tap one option. You can change it anytime.","옵션 하나를 선택하세요. 언제든 변경할 수 있습니다.","Chọn một mục. Bạn có thể đổi bất cứ lúc nào.");
 const close=dialog.querySelector(".hp-choice-close");close.textContent=L("Close","닫기","Đóng");
 const search=dialog.querySelector(".hp-choice-search"),input=search.querySelector("input");
 search.hidden=select.options.length<12;search.querySelector("span").textContent=L("Search options","옵션 검색","Tìm lựa chọn");
 input.placeholder=L("Type to search","검색어 입력","Nhập để tìm");input.value="";
 const noResults=dialog.querySelector(".hp-choice-no-results");noResults.hidden=true;noResults.textContent=L("No matching options. Try another word.","일치하는 옵션이 없습니다. 다른 검색어를 입력하세요.","Không có mục phù hợp. Thử từ khác.");
 const rows=dialog.querySelector(".hp-choice-options");rows.replaceChildren();
 for(const opt of select.options){
  const button=document.createElement("button");button.type="button";button.className="hp-choice-option";
  button.textContent=opt.textContent.trim();button.disabled=opt.disabled||opt.parentElement?.disabled===true;
  button.setAttribute("aria-pressed",String(opt.selected));button.dataset.value=opt.value;
  button.addEventListener("click",()=>{
   const source=choiceReplacement();if(!source||!source.isConnected){closeChoice(dialog);return}
   const actual=[...source.options].find(o=>o.value===button.dataset.value&&!o.disabled);
   if(!actual){closeChoice(dialog);return}
   if(source.value!==actual.value){source.value=actual.value;source.dispatchEvent(new Event("change",{bubbles:true}));}
   closeChoice(dialog);
  });
  rows.append(button);
 }
 trigger.focus({preventScroll:true});trigger.setAttribute("aria-expanded","true");dialog.showModal();
 const selected=rows.querySelector('[aria-pressed="true"]:not(:disabled)');
 (selected||close).focus({preventScroll:true});
 selected?.scrollIntoView({block:"nearest"});
}

const unselected=()=>L("Any / not sure","상관없음 / 잘 모름","Bất kỳ / chưa rõ");
const opt=(v,label,current)=>'<option value="'+E(v)+'"'+(v===current?' selected':'')+'>'+E(label)+'</option>';
const labelOptions=(o,v,empty=true)=>(empty?opt("",unselected(),v):"")+Object.entries(o).map(([k,a])=>opt(k,T(a),v)).join("");
const included=()=>cat==="internet"&&state.fields.included==="included";
const money=v=>Number.isFinite(v)&&v>=0?new Intl.NumberFormat(lang()==="ko"?"ko-KR":lang()==="vi"?"vi-VN":"en-US",{style:"currency",currency:"KRW",maximumFractionDigits:0}).format(v):null;
const langName=code=>localeList().find(x=>x.code===code)?.name||code;
const unitField={car:'price_unit',travel:'unit',transit:'fare_unit',visa:'fee_unit'}[cat];
if(unitField&&!state.specs[unitField])delete state.specs.price_krw;
const normalizeJobPay=()=>{if(cat!=="jobs")return;if(state.specs.pay_unit!=="hour")delete state.specs.hourly_krw;if(state.specs.pay_unit!=="month")delete state.specs.salary_krw;};normalizeJobPay();
const priceSortable=()=>!!mainField()&&(!unitField||!!state.specs[unitField])&&(cat!=='jobs'||!!state.specs.pay_unit);
const specValue=(o,f)=>{if(!o.terms_verified_at)return null;const v=f.legacy?o[f.id]:o.specs?.[f.id];return f.kind==='enum'?(typeof v==='string'&&Object.hasOwn(f.options,v)?v:null):(Number.isInteger(v)&&v>=0&&v<=f.max?v:null)};
const provinceField=schema.find(f=>f.id==='province');
const exactProvince=o=>provinceField&&specValue(o,provinceField);
const areaKey=o=>exactProvince(o)||(o.region==='seoul'?'seoul':'wide:'+ (Object.hasOwn(rg,o.region)?o.region:'unknown'));
const areaTitle=k=>k.startsWith('wide:')?T(rg[k.slice(5)]||rg.unknown)+(k!=='wide:unknown'?' · '+L('confirm exact area','상세 지역 확인','Xác nhận khu vực'):''):T(regions[k]||rg.unknown);
const areaLabel=o=>areaTitle(areaKey(o));
const mainField=()=>{if(monthlyCats.includes(cat))return numericFields.find(f=>f.id==='monthly_krw');if(cat==='jobs')return numericFields.find(f=>f.id===(state.specs.pay_unit==='hour'?'hourly_krw':'salary_krw'));return numericFields.find(f=>f.id==='price_krw')};
const formatValue=(v,f)=>f.kind==='enum'?T(f.options[v]):f.unit==='₩'?money(v):v+(f.unit?' '+(f.unit==='weeks'?L('weeks','주','tuần'):f.unit==='days'?L('days','일','ngày'):f.unit):'');
const rowMainField=o=>cat==='jobs'?numericFields.find(f=>f.id===(homeSpec(o,'pay_unit')==='hour'?'hourly_krw':'salary_krw')):mainField();
const facts=(o,limit=Infinity)=>{
 const fields=schema.filter(f=>!['province','map_lat_100','map_lng_100'].includes(f.id)&&f.id!==rowMainField(o)?.id);
 const priority=cat==="home"?["housing","lease","deposit_krw","maintenance_krw","furniture","foreign_contract"]:cat==="moving"?["move","packing","quote_type","route_scope"]:cat==="car"?["vehicle","mileage_km","condition","price_krw"]:null;
 if(priority&&Number.isFinite(limit))fields.sort((a,b)=>{const rank=f=>priority.includes(f.id)?priority.indexOf(f.id):priority.length+schema.indexOf(f);return rank(a)-rank(b)});
 return fields.map(f=>{const v=specValue(o,f);return v===null?'':'<div><dt>'+E(T(f.label))+'</dt><dd>'+E(formatValue(v,f))+'</dd></div>'}).filter(Boolean).slice(0,limit).join('');
};
const homeSpec=(o,id)=>{const f=schema.find(f=>f.id===id);return f?specValue(o,f):null};
const homeCash=o=>{if(cat!=="home"||!o.terms_verified_at)return null;const lease=homeSpec(o,"lease");if(lease!=="monthly")return null;const rent=specValue(o,mainField()),values=[rent,...["deposit_krw","maintenance_krw","broker_krw","other_krw"].map(k=>homeSpec(o,k))];return values.every(Number.isInteger)?values.reduce((a,b)=>a+b,0):null};
const homeMonthly=o=>{const a=homeSpec(o,"maintenance_krw"),b=specValue(o,mainField());return homeSpec(o,"lease")==="monthly"&&Number.isInteger(a)&&Number.isInteger(b)?a+b:null};
const verified=o=>o&&o.category===cat&&typeof o.id==="string"&&typeof o.title==="string"&&o.title.trim()&&typeof o.provider==="string"&&(!o.public_until||Date.parse(o.public_until)>Date.now())&&(cat!=='car'||(!!o.terms_verified_at&&o.specs?.use==='buy'&&o.specs?.condition==='used'&&o.specs?.price_unit==='sale'));
function prefill(o){
 const moving=cat==="moving"?window.HPMovingFlow:null;
 if(moving&&!moving.capture(document.querySelector("#kw-fit")))return false;
 const lines=[data.name[1]+" / "+data.name[0],"지역 / Region: "+regions[state.region][1]+(lang()==="ko"?"":" ("+T(regions[state.region])+")"),"희망 상담 언어 / Language: "+langName(selectedLang())+" ("+selectedLang()+")"];
 if(moving)lines.push(...moving.lines(state.specs.move==="clean"));
 for(const f of data.fields){if(moving&&["size","date"].includes(f.id))continue;const val=f.values[state.fields[f.id]];if(val)lines.push(f.label[1]+": "+val[1]+(lang()==="ko"?"":" / "+T(val)))}
 for(const f of searchFields){const v=state.specs[f.id];if(v)lines.push(T(f.label)+": "+(f.kind==="enum"?T(f.options[v]):v));}
 if(included())lines.push("집에 인터넷 포함: 신규가입 권유 제외 / Internet included: no new subscription recommendation.");
 if(o)lines.push("문의 상품 / Selected offer: "+String(o.title).slice(0,100)+" · "+String(o.provider).slice(0,100)+" · "+String(o.id).slice(0,40));
 const ok=store("kokoway.prefill",{category:cat,region:group(state.region),text:lines.join("\n").slice(0,950),offer_id:o&&uuid(o.id)?o.id:null});
 store("kokoway.fit.reply.v1",{category:cat,code:selectedLang()});
 return ok;
}
function matches(o,ignoreRegion=false){
 if(state.savedOnly&&!saved.has(o.id))return false;
 if(cat==='home'&&state.fields.stay_days){const n=Number(state.fields.stay_days),lo=specValue(o,schema.find(f=>f.id==='min_days')),hi=specValue(o,schema.find(f=>f.id==='max_days'));if(lo===null||hi===null||lo<1||hi<lo||n<lo||n>hi)return false;}
 if(!ignoreRegion&&state.region!=="all"){const province=provinceField&&specValue(o,provinceField);if(province?province!==state.region:o.region!==group(state.region))return false}
 for(const f of searchFields){const wanted=state.specs[f.id];if(!wanted)continue;if(f.id==='price_krw'&&unitField&&!state.specs[unitField])continue;const v=specValue(o,f);if(v===null)return false;if(f.kind==='enum'&&v!==wanted)return false;if(f.kind==='number'&&(f.direction==='min'?v<Number(wanted):v>Number(wanted)))return false;}
 if(state.strict&&(!Array.isArray(o.languages)||!o.languages.includes(selectedLang())||!o.terms_verified_at))return false;
 const normalize=window.HPGlobal?.normalize||((s)=>String(s||'').toLocaleLowerCase());if(state.q.trim()){const haystack=[o.title,o.provider,o.description,o.terms_verified_at?o.conditions:'',...(o.terms_verified_at?Object.values(o.translations||{}).flatMap(x=>[x?.title,x?.description,x?.conditions]):[])].filter(v=>typeof v==="string").join(" ");if(cat==="car"?!carBrandMatch(state.q,haystack,normalize):!normalize(haystack).includes(normalize(state.q.trim())))return false;}
 return true;
}
function offer(o){
 const prices=[],monthly=money(o.monthly_krw),setup=money(o.setup_krw);
 if(["internet","mobile","rental","home","moving","shopping","used","travel","education","transit","food","car","neighborhood"].includes(cat)&&o.terms_verified_at){
 if(monthly&&!monthlyCats.includes(cat))prices.push(L("Monthly cost","월 이용료","Chi phí tháng")+": "+monthly);
 if(setup)prices.push(L("Initial cost","초기 비용","Chi phí ban đầu")+": "+setup);
 if(Number.isInteger(o.contract_months)&&o.contract_months>0)prices.push(L("Contract","약정","Hợp đồng")+": "+o.contract_months+" "+L("months","개월","tháng"));
 }
 const checked=typeof o.verified_at==="string"&&/^\d{4}-\d{2}-\d{2}/.test(o.verified_at)?o.verified_at.slice(0,10):"";
 const labels=o.terms_verified_at&&Array.isArray(o.languages)&&o.languages.length?o.languages.map(langName).join(" · "):L("Language support unconfirmed","언어 지원 확인 필요","Chưa xác nhận ngôn ngữ");
 const desc=String(copy(o,"description")||""),isOpen=openCards.has(o.id);
 const main=rowMainField(o),v=main?specValue(o,main):null;
 const fallback=main?.legacy&&['mobile','education'].includes(cat)?schema.find(f=>f.id==='price_krw'):cat==='home'?schema.find(f=>f.id==='weekly_krw'&&specValue(o,f)!==null)||schema.find(f=>f.id==='nightly_krw'&&specValue(o,f)!==null)||schema.find(f=>f.id==='deposit_krw'):null, fv=fallback?specValue(o,fallback):null;
 const priceHtml=main?'<div class="fit-market-price"><small>'+E(cat==="car"?L("Purchase price","판매가","Giá bán"):T((v===null&&fv!==null?fallback:main).label))+'</small><strong>'+E(v!==null?formatValue(v,main):fv!==null?formatValue(fv,fallback):(cat==='jobs'?L("Ask about salary","급여 확인","Hỏi lương"):L("Ask for price","가격 문의","Hỏi giá")))+'</strong></div>':'';
 const factsHtml=facts(o,cat==="home"?6:4),fullFacts=facts(o);
 const homeCostHtml=cat==="home"?'<div class="fit-home-cost"><div><small>'+E(L("Rent + management / month","월세 + 관리비","Thuê + phí quản lý / tháng"))+'</small><b>'+E(homeMonthly(o)===null?L("Confirm","확인 필요","Cần xác nhận"):money(homeMonthly(o)))+'</b></div><div><small>'+E(L("Confirmed initial cash subtotal","확인된 초기 자금 소계","Tổng tiền ban đầu đã xác nhận"))+'</small><b>'+E(homeCash(o)===null?L("Confirm","확인 필요","Cần xác nhận"):money(homeCash(o)))+'</b></div></div>':'';
 const btn=(act,on,off,active)=>'<button type="button" class="fit-mini'+(active?' selected':'')+'" data-fit-action="'+act+'" data-id="'+E(o.id)+'" aria-pressed="'+active+'">'+E(active?on:off)+'</button>';
 return '<article class="fit-offer" data-kw-offer-id="'+E(o.id)+'"><div class="fit-offer-body"><div class="hp-v3-offer-copy"><div class="fit-offer-meta"><span>'+E(L("Reviewed listing","검수된 입점 정보","Tin đã duyệt"))+'</span><span>'+E(areaLabel(o))+'</span></div><h3>'+E(copy(o,'title'))+'</h3>'+(originalOnly(o)?'<small class="fit-copy-note">'+E(L('Original language · translation not yet reviewed','원문 · 번역 검수 전','Bản gốc · chưa duyệt bản dịch'))+'</small>':'')+'<p class="fit-provider"><button type="button" class="fit-provider-link" data-fit-action="provider" data-id="'+E(o.id)+'">'+E(o.provider)+'</button>'+(uuid(o.id)?' <a class="fit-store-link" href="/storefront?id='+E(o.id)+'">'+E(L('Store','업체관','Gian hàng'))+' →</a>':'')+'</p>'+(factsHtml?'<dl class="fit-market-facts">'+factsHtml+'</dl>':'')+'<p class="fit-description">'+E(desc.slice(0,180))+(desc.length>180?'…':'')+'</p>'+(prices.length?'<p class="fit-price">'+E(prices.join(" · "))+'</p>':'')+'<p class="fit-offer-meta">'+E(labels)+(checked?' · '+E(L("Checked","확인일","Ngày kiểm tra"))+" "+checked:"")+'</p><div class="fit-card-tools">'+btn("save",L("Saved","저장됨","Đã lưu"),L("Save","저장","Lưu"),saved.has(o.id))+btn("compare",L("Selected","비교 선택됨","Đã chọn"),L("Compare","비교","So sánh"),compared.has(o.id))+'<button type="button" class="fit-mini" data-fit-action="detail" data-id="'+E(o.id)+'" aria-expanded="'+isOpen+'">'+E(isOpen?L("Hide details","상세 접기","Ẩn chi tiết"):L("View details","상세 보기","Xem chi tiết"))+'</button></div><div class="fit-card-detail" '+(isOpen?'':'hidden')+'><p>'+E(desc)+'</p>'+(fullFacts?'<dl class="fit-market-facts hp-v3-full-facts">'+fullFacts+'</dl>':'')+(o.terms_verified_at&&o.conditions?'<p><b>'+E(L("Verified terms","검수 조건","Điều kiện đã duyệt"))+'</b><br>'+E(String(copy(o,'conditions')))+'</p>':'<p>'+E(L("Detailed conditions require confirmation.","상세 조건은 별도 확인이 필요합니다.","Cần xác nhận điều kiện chi tiết."))+'</p>')+'</div>'+(cat==="home"?'<a class="fit-full-detail" href="/request?category=home" data-fit-action="home-report" data-id="'+E(o.id)+'">'+E(L("Report or ask about this listing","이 매물 문제 신고·문의","Báo lỗi / hỏi về tin"))+' →</a>':"")+(uuid(o.id)?'<a class="fit-full-detail" href="/listing?id='+E(o.id)+'">'+E(L('Full listing & terms','상품 상세·전체 조건','Chi tiết và điều kiện'))+' →</a>':'')+'</div><div class="hp-v3-offer-actions">'+priceHtml+homeCostHtml+'<a class="fit-btn fit-offer-link" href="/request?category='+cat+'" data-fit-offer="'+E(o.id)+'">'+bi(cat==="car"?mobility.triplet("consult"):professional?professional.consult:["Ask about this listing","이 상품·업체 문의","Hỏi về tin này"])+'</a></div></div></article>';
}
function comparison(box){
 const target=box.querySelector(".fit-comparison");if(!target)return;
 const rows=offers.filter(o=>compared.has(o.id));
 const priceLine=o=>{if(!o.terms_verified_at||!['internet','mobile','rental','home','moving','shopping','used','travel','education','transit','food','car','neighborhood'].includes(cat))return '';const rows=[];if(money(o.monthly_krw)&&!monthlyCats.includes(cat))rows.push(L('Monthly cost','월 이용료','Chi phí tháng')+': '+money(o.monthly_krw));if(money(o.setup_krw))rows.push(L('Initial cost','초기 비용','Chi phí ban đầu')+': '+money(o.setup_krw));if(Number.isInteger(o.contract_months)&&o.contract_months>0)rows.push(L('Contract','약정','Hợp đồng')+': '+o.contract_months+' '+L('months','개월','tháng'));return rows.length?'<p class="fit-price">'+E(rows.join(' · '))+'</p>':''};
 if(included()||status!=="ready"||!rows.length){target.replaceChildren();target.hidden=true;return}
 target.hidden=false;
 const costControls=recurring?'<div class="fit-cost-tools"><label>'+E(L('Compare known costs over','확인된 비용 합산 기간','Thời gian so sánh chi phí'))+' <select data-fit-months aria-label="'+E(L('Months','개월','Tháng'))+'">'+[...new Set([1,3,6,12,24,36,60,compareMonths])].sort((a,b)=>a-b).map(m=>opt(String(m),m+' '+L('months','개월','tháng'),String(compareMonths))).join('')+'</select></label><p>'+E(L('Monthly fee × months + initial fee only. Extra charges and cancellation fees are excluded; not a final quote.','월 이용료 × 기간 + 초기 비용만 합산합니다. 추가 비용·위약금 제외, 최종 견적이 아닙니다.','Chỉ phí tháng × số tháng + phí ban đầu. Không gồm phụ phí hay phí hủy; không phải báo giá cuối.'))+'</p></div>':'';
 const costBlock=o=>{if(cat==="home")return '<div class="fit-cost-block"><small>'+E(L("Confirmed initial cash subtotal","확인된 초기 자금 소계","Tổng tiền ban đầu đã xác nhận"))+'</small><strong>'+E(homeCash(o)===null?L("Confirm","확인 필요","Cần xác nhận"):money(homeCash(o)))+'</strong></div>';if(!recurring)return '';const total=cost(o,compareMonths),short=Number.isInteger(o.contract_months)&&o.contract_months>compareMonths;return '<div class="fit-cost-block"><small>'+E(L('Known cost subtotal','확인된 비용 소계','Tạm tính chi phí'))+'</small><strong>'+E(total===null?L('Need fee confirmation','비용 확인 필요','Cần xác nhận phí'):money(total))+'</strong>'+(short?'<p>'+E(L('Contract exceeds selected period. Confirm early cancellation fees.','약정이 선택 기간보다 깁니다. 중도 해지 비용을 확인하세요.','Hợp đồng dài hơn thời gian chọn. Xác nhận phí hủy sớm.'))+'</p>':!Number.isInteger(o.contract_months)?'<p>'+E(L('Contract period not verified.','약정 기간 미확인','Chưa xác nhận thời hạn'))+'</p>':'')+'</div>'};
 target.innerHTML='<div class="fit-comparison-head"><strong>'+E(L("Compare selected listings","선택 상품 비교","So sánh các tin đã chọn"))+' ('+rows.length+'/3)</strong><button class="fit-mini" type="button" data-fit-action="clear-compare">'+E(L("Clear","초기화","Xóa"))+'</button></div>'+costControls+'<div class="fit-comparison-grid">'+rows.map(o=>'<div><b>'+E(copy(o,'title'))+'</b><p>'+E(o.provider)+'</p>'+costBlock(o)+priceLine(o)+(rowMainField(o)&&specValue(o,rowMainField(o))!==null?'<p class="fit-price">'+E(T(rowMainField(o).label))+': '+E(formatValue(specValue(o,rowMainField(o)),rowMainField(o)))+'</p>':'')+(facts(o)?'<dl class="fit-market-facts">'+facts(o)+'</dl>':'')+'<p>'+E(areaLabel(o))+'</p><p>'+E(o.terms_verified_at&&Array.isArray(o.languages)&&o.languages.length?o.languages.map(langName).join(" · "):L("Language unconfirmed","언어 미확인","Chưa xác nhận ngôn ngữ"))+'</p><p>'+E(o.terms_verified_at&&o.conditions?String(copy(o,"conditions")).slice(0,600):L("Terms unconfirmed","상세 조건 미확인","Chưa xác nhận điều kiện"))+'</p><a class="fit-btn fit-secondary" href="/request?category='+cat+'" data-fit-offer="'+E(o.id)+'">'+E(L("Ask","문의","Hỏi"))+'</a></div>').join("")+'</div>';
}
function filterChips(box){
 syncSimple(box);
 const out=box.querySelector('.fit-active');if(!out)return;
 const entries=[];
 if(state.region!=="all")entries.push(["region",T(regions[state.region])]);
 if(state.strict)entries.push(["strict",L("Language","언어","Ngôn ngữ")+": "+langName(selectedLang())]);
 if(state.q.trim())entries.push(["query",state.q.trim()]);
 if(state.savedOnly)entries.push(["saved",L("Saved only","저장한 상품","Đã lưu")]);
 if(included())entries.push(["included",L("Internet included","인터넷 포함","Internet đã bao gồm")]);
 if(cat==="home"&&state.fields.stay_days)entries.push(["stay_days",T(data.fields.find(f=>f.id==="stay_days").values[state.fields.stay_days])]);
 for(const f of searchFields){if(carFixed(f))continue;const v=state.specs[f.id];if(v!==undefined&&v!=="")entries.push(["spec:"+f.id,T(f.label)+(f.kind==="number"?(f.direction==="min"?" ≥ ":" ≤ "):": ")+formatValue(f.kind==="number"?Number(v):v,f)])}
 out.hidden=!entries.length;
 out.innerHTML=entries.map(([id,label])=>'<button class="fit-chip" type="button" data-fit-action="remove-chip" data-chip="'+E(id)+'" aria-label="'+E(label+" · "+L("Remove","삭제","Xóa"))+'">'+E(label)+' <span aria-hidden="true">×</span></button>').join("")+(entries.length?'<button type="button" class="fit-chip-reset" data-fit-action="clear-chips">'+E(L("Clear all","전체 해제","Xóa tất cả"))+'</button>':"");
 const count=box.querySelector('.fit-selection-count');if(count)count.textContent=entries.length?String(entries.length):"";
 if(cat==="home")for(const b of box.querySelectorAll('[data-fit-action^="home-"]')){const k=b.dataset.fitAction==="home-deposit"?"deposit_krw":b.dataset.fitAction==="home-rent"?"monthly_krw":b.dataset.key;b.setAttribute("aria-pressed",String((state.specs[k]||"")===b.dataset.value))}
 for(const b of box.querySelectorAll('[data-fit-action="directory-quick"],[data-fit-action="pro-quick"]'))b.setAttribute("aria-pressed",String((state.specs[b.dataset.key]||"")===b.dataset.value));
 const v=box.querySelector('[data-fit-action="view-list"]');const c=box.querySelector('[data-fit-action="view-cards"]');v?.setAttribute("aria-pressed",String(state.view==="list"));c?.setAttribute("aria-pressed",String(state.view==="cards"));
}
function regionNavigator(box){
 const target=box.querySelector('.fit-region-nav');if(!target)return;
 target.hidden=included()||status!=="ready"||!offers.length;
 if(target.hidden)return;
 const candidates=offers.filter(o=>matches(o,true)),choices=["all","seoul","gyeonggi","incheon","busan"];
 const counts=Object.fromEntries(Object.keys(regions).map(k=>[k, candidates.filter(o=>k==="all"||(exactProvince(o)?exactProvince(o)===k:o.region===group(k))).length]));
 const label=k=>k==="all"?L("Nationwide","전국","Toàn quốc"):T(regions[k]);
 const note=L("Region counts include broader-area listings requiring confirmation. Counts cover the listings loaded here.","지역별 수에는 상세 지역 확인이 필요한 광역 등록 상품이 포함됩니다. 현재 조회된 상품 기준입니다.","Số lượng có thể gồm tin khu vực rộng cần xác nhận; tính trên tin đã tải.");
 target.innerHTML='<div class="fit-area-top"><strong>'+E(L("Browse by region","지역별 보기","Xem theo khu vực"))+'</strong><label class="fit-region-select"><span class="fit-sr-only">'+E(L("Select region","지역 선택","Chọn khu vực"))+'</span><select data-fit-result-region>'+Object.keys(regions).map(k=>opt(k,label(k)+" ("+counts[k]+")",state.region)).join("")+'</select></label></div><div class="fit-area-chips">'+choices.map(k=>'<button type="button" data-fit-action="region-jump" data-region="'+k+'" aria-pressed="'+(state.region===k)+'">'+E(label(k))+' <small>'+counts[k]+'</small></button>').join("")+'</div><p class="fit-area-note">'+E(note)+'</p>';
}
// The names are derived solely from the public, category-scoped approved offers.
 // A display-name group is not a claim that different legal entities share an identity.
function providerDirectory(rows){
 const names=new Map();
 for(const o of rows){if(o.provider.trim()&&!names.has(o.provider))names.set(o.provider,o.id)}
 if(!names.size)return "";
 const heading=L("Approved providers","승인 입점업체","Nhà cung cấp đã duyệt");
 const button=(name,id)=>'<button type="button" class="fit-provider-chip" data-fit-action="provider-directory" data-id="'+E(id)+'" aria-pressed="'+(activeProvider===name)+'">'+E(name||L("All","전체","Tất cả"))+'</button>';
 return '<section class="fit-provider-directory" aria-label="'+E(heading)+'"><h4>'+E(heading)+'</h4><div class="fit-provider-chips">'+button("","")+[...names].map(([name,id])=>button(name,id)).join("")+'</div></section>';
}
function groupedListings(found){
 if(state.grouping==="overall")return found.slice(0,shown).map(offer).join("");
 const groups=new Map();for(const o of found){const k=areaKey(o);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 // Keep the user-selected sort within each region; exact areas appear before broad-area matches.
 const ordered=[...groups].sort((a,b)=>Number(a[0].startsWith("wide:"))-Number(b[0].startsWith("wide:")));
 let remaining=shown,html="";
 for(const [k,rows] of ordered){if(remaining<=0)break;const visible=rows.slice(0,remaining);remaining-=visible.length;
  html+='<h4 class="fit-region-heading" data-fit-region-group="'+E(k)+'"><span>'+E(areaTitle(k))+'</span><small>'+E(L(rows.length+" listings",rows.length+"개",rows.length+" tin"))+'</small></h4>'+visible.map(offer).join("");
 }
 return html;
}
function partnerEntry(){
 const join='/request?kind=partner&category='+encodeURIComponent(cat)+(cat==='car'&&state.specs.use?'&service='+encodeURIComponent(state.specs.use):'');
 return '<a class="fit-btn fit-secondary fit-partner-apply" href="'+E(join)+'">'+E(L("Apply as a partner","업체 입점 신청","Đăng ký làm đối tác"))+'</a><a class="fit-btn fit-secondary fit-partner-register" href="/partner-studio?category='+E(encodeURIComponent(cat))+'">'+E(L("Register products (approved partners)","상품 등록 (승인 업체)","Đăng sản phẩm (đối tác đã duyệt)"))+'</a>';
}
function partnerFooter(){return '<div class="fit-partner-footer" data-hp-partner-tools="'+E(cat)+'">'+partnerEntry()+'</div>'}
function draw(box){
 enforceCarPurchase();normalizeJobPay();
 if(cat==="moving")window.HPMovingFlow?.setClean(box,state.specs.move==="clean");
 const list=box.querySelector(".fit-result-content");if(!list)return;filterChips(box);comparison(box);regionNavigator(box);if(cat==="home"&&status!=="ready")document.dispatchEvent(new CustomEvent("hp:housing-results",{detail:{rows:[],status,loaded:false,conditions:conditions()}}));
 const sort=box.querySelector('[data-fit-sort]');if(sort){for(const opt of sort.options)if(["price_low","price_high"].includes(opt.value)){opt.disabled=!priceSortable();if(mainField())opt.textContent=T(mainField().label)+" · "+(opt.value==="price_low"?L("low to high","낮은 순","tăng dần"):L("high to low","높은 순","giảm dần"))}if(!priceSortable()&&["price_low","price_high"].includes(state.sort)){state.sort="recommended";persist();sort.value=state.sort}}
 syncChoiceControls(box);
 const count=box.querySelector('.fit-result-count');const titleCount=n=>{if(count){const formatted=new Intl.NumberFormat(localeDefault()).format(n);count.textContent=L("Published listings","공개 정보","Tin đã công bố")+" "+formatted;}};
 for(const t of box.querySelectorAll('.fit-view-group,.fit-list-tools'))t.hidden=status!=='ready'||(cat!=='car'&&!professional&&!offers.length)||included();
 if(professional){for(const b of box.querySelectorAll('[data-fit-action="pro-all"],[data-fit-action="pro-saved"]'))b.setAttribute("aria-pressed",String(b.dataset.fitAction==="pro-saved"?state.savedOnly:!state.savedOnly));}
 if(cat==="car"){for(const b of box.querySelectorAll('[data-fit-action="car-all"],[data-fit-action="car-saved"]'))b.setAttribute("aria-pressed",String(b.dataset.fitAction==="car-saved"?state.savedOnly:!state.savedOnly));for(const b of box.querySelectorAll('[data-fit-action="car-brand"]'))b.setAttribute("aria-pressed",String(b.dataset.value===state.q));}
 for(const priceLimit of box.querySelectorAll('[data-market-filter=price_krw],[data-simple-preset=price_krw]'))if(unitField){priceLimit.disabled=!state.specs[unitField];if(priceLimit.disabled)priceLimit.value="";priceLimit.closest('label')?.classList.toggle('hp-unit-unavailable',priceLimit.disabled);}
 if(cat==="jobs")for(const [id,u] of [["salary_krw","month"],["hourly_krw","hour"]])for(const el of box.querySelectorAll('[data-market-filter="'+id+'"],[data-simple-preset="'+id+'"]')){el.disabled=state.specs.pay_unit!==u;if(el.disabled)el.value="";el.closest("label")?.classList.toggle("hp-unit-unavailable",el.disabled)}
 syncChoiceControls(box);
 if(count)count.textContent=status==="loading"||status==="idle"?L("Loading","조회 중","Đang tải"):status==="failed"?L("Lookup failed","조회 실패","Tải thất bại"):"";

 if(included()){
 titleCount(0);list.innerHTML='<div class="fit-empty fit-good"><strong>'+E(L("Internet is already included","인터넷이 이미 포함되어 있어요","Internet đã bao gồm"))+'</strong><p>'+E(L("We do not suggest a new subscription. Ask the landlord about access, speed or extra fees. Consultation is available for help with the existing connection.","신규 가입을 권유하지 않습니다. 집주인에게 사용 방법·속도·추가 비용을 확인하세요. 기존 인터넷 이용 상담은 가능합니다.","Không đề xuất hợp đồng mới. Hỏi chủ nhà cách sử dụng, tốc độ và phụ phí. Có thể yêu cầu hỗ trợ kết nối hiện tại."))+'</p></div>';return;
 }
 if(status==="loading"||status==="idle"){list.innerHTML='<div class="fit-empty">'+E(L("Loading approved partner listings…","검수된 입점 상품 조회 중…","Đang tải tin đã duyệt…"))+'</div>';return}
 if(status==="failed"){list.innerHTML='<div class="fit-empty"><strong>'+E(L("Could not load listings","입점 상품을 불러오지 못했습니다","Không tải được tin"))+'</strong><p>'+E(L("You can retry or continue with a consultation.","다시 조회하거나 맞춤 상담을 이용하세요.","Thử lại hoặc tiếp tục tư vấn."))+'</p><button class="fit-btn fit-secondary" type="button" data-fit-action="retry">'+bi(["Retry","다시 조회","Thử lại"])+'</button></div>';return}
 const eligible=offers.filter(o=>matches(o));if(activeProvider&&!eligible.some(o=>o.provider===activeProvider))activeProvider="";const found=activeProvider?eligible.filter(o=>o.provider===activeProvider):eligible.slice();titleCount(found.length);if(offers.length>=100&&count)count.textContent+=" · "+L("loaded listings","조회 기준","tin đã tải");if(state.sort==="recommended"){const score=o=>{let n=0;if(o.terms_verified_at&&o.languages?.includes?.(selectedLang()))n+=4;if(state.region!=="all"&&provinceField&&specValue(o,provinceField)===state.region)n+=3;const duration=state.fields.stay||state.fields.period||life.duration,limit=duration==='week'?1:duration==='short'?6:duration==='year'?12:null,term=specValue(o,{id:'contract_months',legacy:true,kind:'number',max:120});if(limit!==null&&term!==null&&term<=limit)n+=2;for(const f of searchFields)if(state.specs[f.id]&&specValue(o,f)!==null)n++;return n};found.sort((a,b)=>score(b)-score(a)||Date.parse(b.verified_at)-Date.parse(a.verified_at))}else if(state.sort==="name")found.sort((a,b)=>a.title.localeCompare(b.title,lang()));else if(state.sort==="provider")found.sort((a,b)=>a.provider.localeCompare(b.provider,lang()));
 else if(cat==="car"&&state.sort==="mileage_low"){const f=schema.find(f=>f.id==="mileage_km");found.sort((a,b)=>{const x=specValue(a,f),y=specValue(b,f);return x===null?(y===null?0:1):y===null?-1:x-y})}
 else if(cat==="home"&&["deposit_low","cash_low"].includes(state.sort)){const amount=o=>state.sort==="deposit_low"?homeSpec(o,"deposit_krw"):homeCash(o);found.sort((a,b)=>{const x=amount(a),y=amount(b);return x===null?(y===null?0:1):y===null?-1:x-y})}
 else if(["price_low","price_high"].includes(state.sort)&&priceSortable()){const f=mainField();found.sort((a,b)=>{const x=specValue(a,f),y=specValue(b,f);return x===null?(y===null?0:1):y===null?-1:(state.sort==="price_low"?x-y:y-x)})}
 if(cat==="home")document.dispatchEvent(new CustomEvent("hp:housing-results",{detail:{rows:found.map(o=>({id:o.id,title:copy(o,"title"),provider:o.provider,province:exactProvince(o),area:areaLabel(o),lat:homeSpec(o,"map_lat_100"),lng:homeSpec(o,"map_lng_100"),monthly:specValue(o,mainField()),deposit:homeSpec(o,"deposit_krw"),lease:homeSpec(o,"lease"),checked:o.verified_at,verified:o.terms_verified_at,video:homeSpec(o,"video_tour")})),loaded:offers.length<100,status:status,query:!!state.q.trim(),conditions:conditions()}}));
 if(!found.length&&!offers.length){
  const slotLabel=L("Approved listings","승인된 입점 상품","Tin đã duyệt");
  const isMobility=cat==='car'&&mobility;
  const emptyTitle=isMobility?M("empty"):L("No approved listings yet","아직 승인된 업체·상품이 없습니다","Chưa có tin đã duyệt");
  if(professional){list.innerHTML='<div class="fit-empty fit-partner-empty hp-pro-empty" data-hp-partner-empty="'+E(cat)+'"><img src="/assets/hp-hd-'+E(cat)+'.webp" alt="" width="104" height="78"><div class="fit-partner-empty-copy"><strong>'+E(emptyTitle)+'</strong><p>'+E(L("Provider details will appear here after HANPORT approval.","한포트에서 입점을 승인하면 업체 정보와 상품이 이곳에 표시됩니다.","Thông tin nhà cung cấp sẽ xuất hiện tại đây sau khi HANPORT duyệt."))+'</p><div class="fit-partner-empty-actions"><a class="fit-btn fit-primary" href="/request?category='+E(cat)+'" data-fit-action="consult">'+E(proLabel("consult"))+'</a>'+partnerEntry()+'</div></div></div>';return}
 if(isMobility){list.innerHTML='<div class="fit-empty fit-partner-empty hp-auto-empty" data-hp-partner-empty="'+E(cat)+'"><div class="hp-auto-empty-art" aria-hidden="true"><span></span></div><div class="fit-partner-empty-copy"><strong>'+E(emptyTitle)+'</strong><p>'+E(L("Provider details will appear here after HANPORT approval.","한포트에서 입점을 승인하면 업체 정보와 상품이 이곳에 표시됩니다.","Thông tin nhà cung cấp sẽ xuất hiện tại đây sau khi HANPORT duyệt."))+'</p><p>'+E(L("Tell us the vehicle you need, or register your dealership.","원하는 차량을 먼저 상담하거나 중고차·이륜차 판매업체로 입점할 수 있습니다.","Hãy yêu cầu tư vấn mua xe hoặc đăng ký đại lý."))+'</p><div class="fit-partner-empty-actions"><a class="fit-btn fit-primary" href="/request?category=car" data-fit-action="consult">'+E(M("consult"))+'</a>'+partnerEntry()+'</div></div></div>';return}
  list.innerHTML='<div class="fit-empty fit-partner-empty'+(isMobility?' hp-mobility-empty':'')+'" data-hp-partner-empty="'+E(cat)+'"><div class="fit-partner-slot"><div class="fit-partner-slot-top"><span class="fit-partner-mark" aria-hidden="true"><span></span></span><span class="fit-partner-slot-label">'+E(slotLabel)+'</span></div><ul class="fit-partner-fields"><li>'+E(L("Provider","업체명","Nhà cung cấp"))+'</li><li>'+E(L("Pricing / eligibility","가격·이용 조건","Giá / điều kiện"))+'</li><li>'+E(L("Service area / supported languages","서비스 지역·지원 언어","Khu vực phục vụ / ngôn ngữ hỗ trợ"))+'</li></ul></div><div class="fit-partner-empty-copy"><strong>'+E(emptyTitle)+'</strong><p>'+E(L("Provider details will appear here after HANPORT approval.","한포트에서 입점을 승인하면 업체 정보와 상품이 이곳에 표시됩니다.","Thông tin nhà cung cấp sẽ xuất hiện tại đây sau khi HANPORT duyệt."))+'</p><div class="fit-partner-empty-actions">'+(isMobility?'<a class="fit-btn fit-primary" href="/request?category=car" data-fit-action="consult">'+E(M("consult"))+'</a>':'')+''+partnerEntry()+'</div></div></div>';return
 }
 if(!found.length&&cat==="car"&&mobility){list.innerHTML='<div class="fit-empty hp-mobility-empty"><strong>'+E(M(offers.length?"nomatch":"empty"))+'</strong><p>'+E(M("approved"))+'</p><div class="hp-mobility-empty-actions">'+(offers.length?'<button class="hp-mobility-outline" type="button" data-fit-action="clear-search">'+E(M("clear"))+'</button>':'')+'<a class="hp-mobility-primary" href="/request?category=car" data-fit-action="consult">'+E(M("consult"))+'</a><a class="hp-mobility-outline" href="/request?kind=partner&category=car'+(state.specs.use?'&service='+encodeURIComponent(state.specs.use):'')+'">'+E(M("join"))+'</a><a class="hp-mobility-outline fit-partner-register" href="/partner-studio?category=car">'+E(L("Register products (approved partners)","상품 등록 (승인 업체)","Đăng sản phẩm (đối tác đã duyệt)"))+'</a></div></div>';return}
 if(!found.length){list.innerHTML='<div class="fit-empty"><strong>'+E(offers.length?L("No listings match these search filters","검색 조건에 맞는 입점 정보가 없습니다","Không có tin phù hợp"):L("No verified results published yet","현재 공개된 검수 정보가 없습니다","Chưa có kết quả đã duyệt được công bố"))+'</strong><p>'+E(L("Send your conditions to HANPORT for review; no booking or availability is guaranteed.","희망 조건을 한포트에 상담으로 전달할 수 있습니다. 거래·예약·이용 가능 여부는 확정되지 않습니다.","Gửi điều kiện cho HANPORT xem xét; chưa đảm bảo đặt chỗ hoặc dịch vụ."))+'</p>'+(offers.length?'<button class="fit-btn fit-secondary" type="button" data-fit-action="clear-search">'+bi(["Clear search filters","검색 조건 초기화","Xóa bộ lọc"])+'</button>':"")+'</div>'+partnerFooter();return}
 list.innerHTML=providerDirectory(eligible)+(state.sort==='recommended'?'<p class="fit-rec-note">'+E(L('Sorted by verified language, selected region and known stay/contract fit. Not a guarantee or paid ranking.','검증된 언어·지역·체류 기간과 확인된 약정 조건을 기준으로 정렬합니다. 이용 가능 여부를 보장하지 않으며 광고 순위가 아닙니다.','Sắp theo ngôn ngữ, khu vực và thời hạn đã xác minh. Không đảm bảo dịch vụ; không phải quảng cáo.'))+'</p>':'')+'<div class="fit-offer-grid" data-view="'+E(state.view)+'">'+groupedListings(found)+'</div>'+(shown<found.length?'<button class="fit-btn fit-secondary fit-more" type="button" data-fit-action="more">'+bi(["Show more","더 보기","Xem thêm"])+'</button>':"")+partnerFooter();
}
async function load(){if(!detail||status==="loading")return;const g=++generation;status="loading";const box=document.querySelector("#kw-fit");if(box)draw(box);
 try{let j;for(let attempt=0;attempt<2;attempt++){const c=new AbortController(),timer=setTimeout(()=>c.abort(),12000);
  try{const r=await fetch("/api/kokoway",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"catalog_compare",data:{category:cat}}),cache:"no-store",credentials:"same-origin",signal:c.signal});
   if([502,503,504].includes(r.status)&&attempt===0){await new Promise(resolve=>setTimeout(resolve,350));continue}
   if(!r.ok)throw Error("catalog "+r.status);j=await r.json();if(!Array.isArray(j.data))throw Error("invalid catalog response");break;
  }finally{clearTimeout(timer)}
 }if(!j||g!==generation)return;offers=j.data.filter(verified);status="ready";lastLoaded=Date.now();compared=new Set([...compared].filter(id=>offers.some(o=>o.id===id)));persistCompare()}catch{if(g!==generation)return;offers=[];status="failed"}const current=document.querySelector("#kw-fit");if(current)draw(current)
}

function render(box){
 enforceCarPurchase();
 box.dataset.lang=lang();box.dataset.locale=localeDefault();box.dataset.hpCategoryMode=categoryMode;if(professional)box.dataset.hpProfessional=cat;
 const select=(name,label,options)=>'<label class="fit-label">'+bi(label)+'<select data-fit-field="'+name+'">'+options+'</select></label>';
 const localeOptions=cat==="car"||professional?opt("",M("any")||L("Any","전체","Tất cả"),state.strict?selectedLang():"")+localeList().map(l=>opt(l.code,l.name,state.strict?selectedLang():"")).join(""):localeList().map(l=>opt(l.code,l.name,selectedLang())).join("");
 const fieldHtml=f=>select(f.id,f.label,labelOptions(f.values,state.fields[f.id]));
 const specFilter=f=>'<label class="fit-label">'+bi(f.label,f.kind==='number'?(f.direction==='min'?' ≥':' ≤'):"")+(f.kind==='enum'?'<select data-market-filter="'+f.id+'">'+labelOptions(f.options,state.specs[f.id]||"")+'</select>':'<input data-market-filter="'+f.id+'" type="number" inputmode="numeric" min="0" max="'+f.max+'" step="1" value="'+E(state.specs[f.id]||"")+'" placeholder="'+E(L("Any","무관","Bất kỳ"))+'">')+'</label>';
 const homeQuick=cat==="home"?'<div class="fit-home-quick"><div><strong>'+E(L("Quick deposit filter","보증금 빠른 검색","Lọc tiền cọc nhanh"))+'</strong><div class="fit-home-pills">'+[["",L("Any","전체","Tất cả")],["0",L("No deposit","무보증금","Không cọc")],["500000",L("₩500k or less","50만원 이하","Tối đa 500.000₩")],["1000000",L("₩1m or less","100만원 이하","Tối đa 1 triệu₩")],["3000000",L("₩3m or less","300만원 이하","Tối đa 3 triệu₩")],["5000000",L("₩5m or less","500만원 이하","Tối đa 5 triệu₩")]].map(([v,l])=>'<button type="button" data-fit-action="home-deposit" data-value="'+v+'" aria-pressed="'+((state.specs.deposit_krw||"")===v)+'">'+E(l)+'</button>').join("")+'</div></div><div><strong>'+E(L("Quick monthly rent filter","월세 빠른 검색","Lọc tiền thuê tháng"))+'</strong><div class="fit-home-pills">'+[["",L("Any","전체","Tất cả")],["300000",L("₩300k or less","30만원 이하","Tối đa 300.000₩")],["500000",L("₩500k or less","50만원 이하","Tối đa 500.000₩")],["700000",L("₩700k or less","70만원 이하","Tối đa 700.000₩")],["1000000",L("₩1m or less","100만원 이하","Tối đa 1 triệu₩")]].map(([v,l])=>'<button type="button" data-fit-action="home-rent" data-value="'+v+'" aria-pressed="'+((state.specs.monthly_krw||"")===v)+'">'+E(l)+'</button>').join("")+'</div></div><div><strong>'+E(L("Foreigner-friendly options","외국인 맞춤 옵션","Tiện ích cho người nước ngoài"))+'</strong><div class="fit-home-pills">'+[["foreign_contract","yes",L("Foreign residents accepted","외국인 계약 가능","Cho người nước ngoài thuê")],["furniture","full",L("Fully furnished","풀옵션","Đầy đủ nội thất")],["internet","yes",L("Internet included","인터넷 포함","Có Internet")],["remote_consult","yes",L("Before arrival","입국 전 상담","Tư vấn trước khi đến")],["address_consult","yes",L("Address registration help","주소 등록 상담","Hỏi đăng ký địa chỉ")],["available_now","yes",L("Move-in consultation","즉시 입주 상담","Hỏi vào ở ngay")],["video_tour","yes",L("Video tour consultation","영상 집 구경","Hỏi xem nhà qua video")],["station","yes",L("Near station","역세권","Gần ga")],["pets","yes",L("Pets","반려동물","Thú cưng")],["parking","yes",L("Parking","주차","Đỗ xe")]].map(([id,v,l])=>'<button type="button" data-fit-action="home-option" data-key="'+id+'" data-value="'+v+'" aria-pressed="'+(state.specs[id]===v)+'">'+E(l)+'</button>').join("")+'</div></div></div>':"";
 const primaryFields=focusFields[cat]||simple.fields;
 const carNav=cat==="car"?'<nav class="hp-auto-market-nav" aria-label="'+E(L("Vehicle marketplace","중고차 마켓","Chợ xe cũ"))+'"><button type="button" data-fit-action="car-all" aria-pressed="'+(!state.savedOnly)+'">'+E(L("All listings","전체 매물","Tất cả tin"))+'</button><button type="button" data-fit-action="car-saved" aria-pressed="'+state.savedOnly+'">'+E(L("Saved vehicles","관심 매물","Xe đã lưu"))+'</button><a href="/request?category=car" data-fit-action="consult">'+E(L("Buying help","구매 상담","Tư vấn mua"))+'</a><a href="/request?category=car" data-fit-action="car-sell">'+E(L("Selling help","내 차 판매 상담","Tư vấn bán xe"))+'</a><a class="hp-auto-join" href="/request?kind=partner&category=car&service=buy">'+E(L("Dealer registration","판매업체 입점","Đăng ký đại lý"))+' <span aria-hidden="true">→</span></a></nav><button type="button" class="hp-auto-filter-toggle" data-fit-action="car-toggle" aria-controls="hp-auto-search-panel" aria-expanded="'+(box.dataset.carFilterOpen==="1")+'">'+E(L("Search filters","검색 조건 설정","Bộ lọc tìm kiếm"))+' <span aria-hidden="true">⌄</span></button>':"";
 const proNav=professional?'<nav class="hp-pro-nav" aria-label="'+E(proLabel("results"))+'"><button data-fit-action="pro-all" type="button" aria-pressed="'+(!state.savedOnly)+'">'+E(proLabel("all"))+'</button><button data-fit-action="pro-saved" type="button" aria-pressed="'+state.savedOnly+'">'+E(proLabel("saved"))+'</button><a href="/request?category='+E(cat)+'" data-fit-action="consult">'+E(proLabel("consult"))+'</a>'+(professional.link?'<a href="'+E(professional.link[0])+'"'+(professional.link[0].startsWith("https:")?' target="_blank" rel="noopener noreferrer"':'')+'>'+E(T(professional.link.slice(1)))+'</a>':'')+'<a class="hp-pro-join" href="/request?kind=partner&category='+E(cat)+'">'+E(L("Apply as a partner","업체 입점 신청","Đăng ký đối tác"))+' →</a></nav><button type="button" class="hp-pro-toggle" data-fit-action="pro-toggle" aria-controls="hp-pro-filters" aria-expanded="'+(box.dataset.proFilterOpen==="1")+'">'+E(L("Search filters","검색 조건 설정","Bộ lọc tìm kiếm"))+' <span aria-hidden="true">⌄</span></button>':'';
 const proQuick=professional?'<div class="hp-pro-quick"><strong>'+E(L("Quick filters","빠른 조건 검색","Bộ lọc nhanh"))+'</strong><div>'+professional.quick.map(([id,v])=>{const f=searchFields.find(x=>x.id===id&&x.kind==="enum");if(!f?.options[v])return "";const label=Object.keys(f.options).length===2?T(f.label)+' · '+T(f.options[v]):T(f.options[v]);return '<button type="button" data-fit-action="pro-quick" data-key="'+E(id)+'" data-value="'+E(v)+'" aria-pressed="'+(state.specs[id]===v)+'">'+E(label)+'</button>'}).join("")+'</div></div>':'';
 const carBrandControl=cat==="car"?'<div class="hp-auto-brands"><strong>'+E(L("Popular makes","제조사 빠른 검색","Hãng xe phổ biến"))+'</strong><div class="hp-auto-brand-grid">'+carBrands.map(b=>'<button type="button" data-fit-action="car-brand" data-value="'+E(b[0])+'" aria-pressed="'+(state.q===b[0])+'">'+E(localeDefault()==="ko"?b[2]:b[1])+'</button>').join("")+'</div></div>':"";
 const primary=primaryFields.map(id=>{
  const f=searchFields.find(x=>x.id===id);
  if(id==="stay_days"){const d=data.fields.find(x=>x.id===id);return select(id,simple.labels[id],labelOptions(d.values,state.fields[id]));}
  if(!f)return "";
  if(f.kind==="number"&&f.direction==="min")return specFilter(f);
  const label=bi(cat==="car"&&id==="mileage_km"&&!["en","ko","vi"].includes(localeDefault())?f.label:cat==="car"&&id==="price_krw"&&!["en","ko","vi"].includes(localeDefault())?f.label:cat==="car"&&id==="use"&&mobility?mobility.triplet("type"):simpleLabel(f));
  if(f.kind==="enum"){const options=Object.fromEntries(Object.entries(f.options).map(([v,a])=>[v,(cat==="car"&&id==="use"?a:simpleOptions[id]?.[v]||a)]));return '<label class="fit-label">'+label+'<select data-market-filter="'+id+'">'+labelOptions(options,state.specs[id]||"")+'</select></label>';}
  const v=state.specs[id]||"",values=[...new Set([...presetValues(f).map(String),...(v?[v]:[])])].sort((a,b)=>Number(a)-Number(b));
  return '<label class="fit-label">'+label+'<select data-simple-preset="'+id+'">'+opt("",unselected(),v)+values.map(x=>opt(x,presetText(f,x),v)).join("")+'</select></label>';
 }).join("");
 const typeKey=cat==="home"?"housing":cat==="internet"?"service":simple.fields[0];
 const typeField=enumFields.find(f=>f.id===typeKey);
 const categoryTabs=typeField?'<nav class="hp-v3-category-tabs" aria-label="'+E(T(typeField.label))+'">'+[["",L("Any / not sure","전체","Tất cả")],...Object.entries(typeField.options).map(([v,a])=>[v,T(simpleOptions[typeKey]?.[v]||a)])].map(([v,label])=>'<button type="button" data-fit-action="directory-quick" data-key="'+E(typeKey)+'" data-value="'+E(v)+'" aria-pressed="'+((state.specs[typeKey]||"")===v)+'">'+E(label)+'</button>').join("")+'</nav>':"";
 const quickField=enumFields.find(f=>f.id===simple.quick&&f.id!==typeKey);
 const carrierLogos={sk:"/assets/carrier-skt.png",kt:"/assets/carrier-kt.png",lg:"/assets/carrier-lguplus.png"};
 const mobileCarriers=cat==="mobile"&&quickField?.id==="carrier";
 const quickEntries=quickField?[["",["Any","상관없음","Bất kỳ"]],...Object.entries(quickField.options)]:[];
 const quickButton=([v,a],logo=false)=>'<button type="button"'+(logo?' class="hp-mobile-carrier-button"':'')+' data-fit-action="directory-quick" data-key="'+E(quickField.id)+'" data-value="'+E(v)+'" aria-pressed="'+((state.specs[quickField.id]||"")===v)+'">'+(logo?'<span class="hp-mobile-carrier-logo"><img src="'+E(carrierLogos[v])+'" alt="" decoding="async" width="112" height="40"></span>':'')+(logo?'<span>'+E(T(simpleOptions[quickField.id]?.[v]||a))+'</span>':E(T(simpleOptions[quickField.id]?.[v]||a)))+'</button>';
 const quickChoices=mobileCarriers?'<div class="hp-mobile-carrier-options"><div class="hp-mobile-carrier-grid" role="group" aria-label="'+E(T(quickField.label))+'">'+["sk","kt","lg"].map(v=>quickEntries.find(([k])=>k===v)).filter(Boolean).map(e=>quickButton(e,true)).join("")+'</div><div class="hp-simple-chips hp-mobile-carrier-other">'+quickEntries.filter(([v])=>!Object.hasOwn(carrierLogos,v)).map(e=>quickButton(e)).join("")+'</div></div>':'<div class="hp-simple-chips">'+quickEntries.map(e=>quickButton(e)).join("")+'</div>';
 const brandDiscovery=quickField?'<div class="hp-simple-shortcuts'+(mobileCarriers?' hp-mobile-carriers':'')+'"><strong>'+E(cat==="home"?L("Home type (optional)","원하는 집 (선택)","Loại nhà (tùy chọn)"):cat==="rental"?L("Brand (optional)","브랜드 (선택)","Thương hiệu (tùy chọn)"):L("Provider (optional)","원하는 통신사 (선택)","Nhà mạng (tùy chọn)"))+'</strong>'+quickChoices+(cat!=="home"?'<small>'+E(L("Search choices only; not confirmed partners.","검색 기준이며 확정 제휴업체가 아닙니다.","Tiêu chí tìm kiếm, không phải đối tác đã xác nhận."))+'</small>':'')+'</div>':"";
 const secondary=searchFields.filter(f=>!carFixed(f)&&(!primaryFields.includes(f.id)||(f.kind==="number"&&f.direction!=="min"))&&(cat!=="car"||f.id!=="vehicle"));
 const replyControl=select("reply",cat==="car"&&mobility?mobility.triplet("language"):professional?["Supported language","지원 언어","Ngôn ngữ hỗ trợ"]:["Consultation language","상담 언어","Ngôn ngữ tư vấn"],localeOptions);
 const queryControl='<label class="fit-label fit-keyword'+(cat==="car"?' hp-mobility-keyword':'')+'">'+bi(cat==="car"&&mobility?mobility.triplet("keyword"):professional?(["en","ko","vi"].includes(localeDefault())?professional.keyword:["Search","검색","Tìm kiếm"]):["Name or keyword","상품명·업체명","Tên hoặc từ khóa"])+'<input type="search" maxlength="80" data-fit-query value="'+E(state.q)+'" placeholder="'+E(M("any")||L("Any","상관없음","Bất kỳ"))+'"></label>';
 const extraFilters='<details class="fit-market-more hp-simple-more" '+(state.marketExpanded?'open':'')+'><summary>'+E(L("More filters","상세 조건","Thêm bộ lọc"))+'</summary><div class="fit-market-quick">'+(cat==="car"||professional?"":replyControl+queryControl)+secondary.map(specFilter).join("")+'</div>'+homeQuick+'</details>';
 const saveTools='<div class="hp-simple-save"><button type="button" class="fit-btn fit-secondary" data-fit-action="save-condition">'+E(L("Save search","조건 저장","Lưu tìm kiếm"))+'</button>'+(savedProfile()?'<button type="button" class="fit-mini" data-fit-action="load-condition">'+E(L("Load saved","불러오기","Tải đã lưu"))+'</button><button type="button" class="fit-mini" data-fit-action="delete-condition">'+E(L("Delete saved","저장 삭제","Xóa bản lưu"))+'</button>':'')+'</div>';
 const internetCheck=cat==="internet"?'<div class="hp-simple-included">'+select("included",["Is internet already included at home?","집에 인터넷이 이미 포함되어 있나요?","Nhà đã có Internet bao gồm chưa?"],labelOptions(data.fields.find(f=>f.id==="included").values,state.fields.included))+'</div>':"";
 const simpleNote=cat==="car"?'<p class="hp-simple-hint">'+E(M("checkprice")||L("Compare prices with the same verified price unit.","검수된 동일 가격 단위끼리 비교하세요.","So sánh giá cùng đơn vị đã xác minh."))+'</p>':cat==="internet"?'<p class="hp-simple-hint">'+E(L("Usage is a speed search hint, not a performance guarantee. The period filters the maximum verified contract length.","사용 목적은 속도 검색 기준이며 성능을 보장하지 않습니다. 선택 기간 이하의 확인된 약정 상품만 찾습니다.","Mục đích là gợi ý tốc độ, không đảm bảo hiệu năng. Thời gian lọc theo thời hạn hợp đồng tối đa đã xác minh."))+'</p>':"";
 const priceSort=(cat==="home"?opt("deposit_low",L("Deposit · low to high","보증금 낮은 순","Tiền cọc tăng dần"),state.sort)+opt("cash_low",L("Initial cash · low to high","초기 자금 낮은 순","Tiền ban đầu tăng dần"),state.sort):"")+(mainField()?opt("price_low",T(mainField().label)+" · "+L("low to high","낮은 순","tăng dần"),state.sort)+opt("price_high",T(mainField().label)+" · "+L("high to low","높은 순","giảm dần"),state.sort):"");
 const info={
 home:["For a selected stay, both verified minimum and maximum days are required. Confirm the actual move-in date and total cost with the provider.","거주 기간 선택 시 검수된 최소·최대 계약 일수가 모두 필요합니다. 실제 입주 가능일과 총 비용은 업체에 확인하세요.","Khi chọn thời gian ở, cần giới hạn tối thiểu và tối đa đã duyệt. Xác nhận ngày vào ở và tổng chi phí với đơn vị."],
 jobs:["Confirm employment eligibility and job conditions with the official authority and employer. No hiring is guaranteed.","취업 가능 여부와 근무조건은 공식 기관 및 구인 기업에 확인하세요. 채용이 확정되지 않습니다.","Xác nhận điều kiện làm việc với cơ quan chính thức và doanh nghiệp. Không đảm bảo tuyển dụng."],
 visa:["Confirm qualifications and immigration requirements through official channels. No legal advice is provided.","전문가 자격과 체류 요건은 공식 경로에서 확인하세요. 법률 자문은 제공하지 않습니다.","Xác nhận tư cách chuyên gia và yêu cầu lưu trú qua kênh chính thức. Không tư vấn pháp lý."],
 health:["Facility information only. Confirm availability directly. No medical advice or appointment service.","기관 이용 정보입니다. 운영 여부는 해당 기관에 확인하세요. 의료 자문·예약은 제공하지 않습니다.","Chỉ cung cấp thông tin cơ sở. Xác nhận trực tiếp. Không tư vấn y tế hay đặt lịch."],
 banking:["Institution information only. Confirm fees and terms directly. No financial advice or transfers.","금융기관 이용 안내입니다. 수수료·이용 조건은 해당 기관에 확인하세요. 금융 자문·송금은 처리하지 않습니다.","Chỉ cung cấp thông tin tổ chức. Xác nhận phí và điều kiện trực tiếp. Không tư vấn tài chính hay chuyển tiền."]
 };const safeInfo=info[cat]?'<p class="fit-category-note">'+E(T(info[cat]))+'</p>':'';
 box.innerHTML='<div class="fit-head"><div class="fit-head-text"><h2 id="kw-fit-title">'+bi(cat==="car"?["Find a vehicle","중고차·오토바이 찾기","Tìm xe cũ"]:names[cat]||["Approved local services","검수된 입점 상품·서비스","Dịch vụ đã duyệt"])+'</h2><p>'+E(M("approved")||L("Choose your needs. Only approved listings appear below.","원하는 조건을 선택하세요. 승인된 상품만 아래에 표시됩니다.","Chọn nhu cầu của bạn. Chỉ tin đã duyệt xuất hiện bên dưới."))+'</p></div></div>'+(dailyGuide?'<a class="hp-v4-guide-link" href="#hp-v3-daily-guide"><span>'+E(L("Before you go","이용 전 안내","Trước khi đi"))+'</span><span aria-hidden="true">→</span></a>':cat==="travel"?'<a class="hp-v4-guide-link" href="#travel-content"><span>'+E(L("Explore your options","여행 정보 보기","Khám phá lựa chọn"))+'</span><span aria-hidden="true">→</span></a>':cat==="visa"?'<a class="hp-v4-guide-link" href="#faq"><span>'+E(L("FAQ","자주 묻는 질문","Câu hỏi thường gặp"))+'</span><span aria-hidden="true">→</span></a>':"")+safeInfo+(cat==='home'?'<nav class="fit-share-links" aria-label="'+E(L('Sharehouse services','쉐어하우스 서비스','Dịch vụ nhà ở chung'))+'"><button type="button" class="fit-share-link" data-fit-action="sharehouse"><strong>'+E(L('Find a sharehouse','쉐어하우스 매물','Tìm nhà ở chung'))+'</strong><small>'+E(L('Browse approved rooms','검수된 입점 매물 보기','Xem phòng đã duyệt'))+'</small></button><a class="fit-share-link" href="/club?interest=sharehouse"><strong>'+E(L('Find a roommate','룸메이트 찾기','Tìm bạn ở ghép'))+'</strong><small>'+E(L('Meet other housing seekers','함께 살 사람 찾기','Gặp người cũng tìm nhà'))+'</small></a></nav>':cat==='community'?'<nav class="fit-share-links"><a class="fit-share-link" href="/club?interest=gatherings"><strong>'+E(L('Local gatherings','지역 동아리·모임','Nhóm địa phương'))+'</strong><small>'+E(L('Choose up to two areas','희망 지역 최대 두 곳 설정','Chọn tối đa hai khu vực'))+'</small></a><a class="fit-share-link" href="/club?interest=sharehouse"><strong>'+E(L('Roommate matching','룸메이트 찾기','Tìm bạn ở ghép'))+'</strong><small>'+E(L('Meet other housing seekers','함께 살 사람 찾기','Gặp người cũng tìm nhà'))+'</small></a></nav>':'')+
 carNav+proNav+'<div class="fit-condition-panel hp-simple-panel"'+(cat==="car"?' id="hp-auto-search-panel"':professional?' id="hp-pro-filters"':'')+'><div class="fit-find-label"><h3>'+E((cat==="car"||professional)?L("Search filters","상세 검색","Bộ lọc tìm kiếm"):L("Find what fits you","내게 맞는 상품 찾기","Tìm dịch vụ phù hợp"))+'</h3><span class="fit-selection-count"></span><small>'+E(L("Choose what you know. Leave other conditions open.","아는 조건만 선택하고, 나머지는 선택하지 않아도 됩니다.","Chọn điều kiện bạn biết. Có thể bỏ qua mục còn lại."))+'</small></div>'+
 (professional?queryControl:"")+(categoryTabs?'<div class="hp-v4-types"><span class="hp-v4-field-name">'+E(T(typeField.label))+'</span>'+categoryTabs+'</div>':"")+
 '<div class="hp-simple-main">'+select("region",cat==="car"&&mobility?mobility.triplet("region"):cat==="moving"?["Pickup / cleaning region","출발·청소 지역","Khu vực đi / dọn dẹp"]:["Where in Korea?","어느 지역인가요?","Khu vực nào ở Hàn Quốc?"],labelOptions(regions,state.region,false))+primary+(cat==="car"||professional?replyControl:"")+'</div>'+(cat==="moving"&&window.HPMovingFlow?window.HPMovingFlow.render({T,regions,clean:false}):"")+(cat==="car"?queryControl+carBrandControl:"")+internetCheck+simpleNote+brandDiscovery+
 '<div class="hp-simple-toolbar">'+extraFilters+saveTools+'</div><p class="fit-saved-status" role="status">'+E(savedProfile()?L("Search saved on this device (no keyword)","이 기기에 조건 저장됨 · 검색어 제외","Đã lưu trên thiết bị (không từ khóa)"):"")+'</p><div class="fit-active" hidden></div><div class="hp-filter-submit"><button type="button" class="fit-btn fit-primary hp-simple-search" data-fit-action="apply-conditions">'+E(M("find")||L("Find matching listings","조건에 맞는 상품 찾기","Tìm dịch vụ phù hợp"))+'</button></div></div>'+
 (cat==="car"?'<div class="hp-auto-market-main">':professional?'<div class="hp-pro-main">':'')+'<div class="fit-market-section">'+proQuick+(unitField&&cat!=="car"?'<p class="fit-form-note hp-unit-note">'+E(L('Choose a price unit before filtering or sorting by price.','가격 조건·정렬은 가격 단위를 먼저 선택하세요.','Chọn đơn vị giá trước khi lọc hoặc sắp theo giá.'))+'</p>':'')+'<div class="fit-result-heading" tabindex="-1"><h3>'+E(cat==='car'?M('partners'):professional?proLabel("results"):ux?T(ux.heading):L('Listings & providers','상품·매물·업체 리스트','Tin & nhà cung cấp'))+'</h3><span class="fit-result-count fit-count" aria-live="polite"></span><div class="fit-view-group" aria-label="'+E(L('Listing view','목록 보기 방식','Kiểu hiển thị'))+'"><button type="button" data-fit-action="view-list" aria-pressed="'+(state.view==='list')+'">'+E(L('List','리스트','Danh sách'))+'</button><button type="button" data-fit-action="view-cards" aria-pressed="'+(state.view==='cards')+'">'+E(L('Cards','카드','Thẻ'))+'</button></div></div><div class="fit-region-nav" hidden></div><div class="fit-list-tools"><label class="fit-check"><input type="checkbox" data-fit-strict '+(state.strict?'checked':'')+'>'+bi(["Verified language support only","검증된 언어 지원만","Chỉ ngôn ngữ đã xác minh"])+'</label><label class="fit-check"><input type="checkbox" data-fit-saved '+(state.savedOnly?'checked':'')+'>'+bi(["Saved only","저장한 상품만","Chỉ tin đã lưu"])+'</label><label class="fit-sort">'+E(L("Sort","정렬","Sắp xếp"))+'<select data-fit-sort>'+opt("recommended",L("Best match for me","내 조건 추천","Phù hợp với tôi"),state.sort)+opt("recent",L("Recently reviewed","최근 검수순","Mới duyệt"),state.sort)+opt("name",L("Listing name","상품명순","Tên tin"),state.sort)+opt("provider",L("Company name","업체명순","Tên đơn vị"),state.sort)+priceSort+(cat==="car"?opt("mileage_low",L("Lowest mileage","주행거리 짧은 순","Số km thấp nhất"),state.sort):"")+'</select></label><label class="fit-sort fit-group-control">'+E(L('Group','목록 정리','Nhóm'))+'<select data-fit-grouping>'+opt('region',L('By region','지역별','Theo khu vực'),state.grouping)+opt('overall',L('Overall sort','전체 정렬','Sắp xếp tất cả'),state.grouping)+'</select></label></div>'+
 '<div class="fit-results"><p class="fit-local-status" role="status"></p><div class="fit-comparison" hidden></div><div class="fit-result-content" aria-live="polite"></div></div><p class="fit-form-note">'+E(ux?T(ux.tip):L("Filters use verified listing data only. Confirm actual availability.","검수 정보 기준입니다. 실제 이용 가능 여부는 확인하세요.","Dữ liệu đã duyệt. Xác nhận khả năng cung cấp."))+'</p></div>'+
 '<div class="fit-consult"><h3>'+bi(["Need help finding the right service?","원하는 상품이 없나요? 맞춤 상담","Cần giúp tìm dịch vụ?"])+'</h3><details class="hp-simple-consult-details"><summary>'+E(L('Add optional consultation details','상담 상세 조건 (선택)','Thêm thông tin tư vấn (tùy chọn)'))+'</summary><p class="fit-consult-note">'+E(L('Details for consultation, not search filters.','상담 요청에만 추가됩니다.','Chỉ dùng khi tư vấn.'))+'</p><div class="fit-fields">'+data.fields.filter(f=>!(cat==="car"&&["purpose","period"].includes(f.id))&&!((cat==="internet"&&f.id==="included")||(cat==="home"&&f.id==="stay_days")||(cat==="moving"&&["size","date"].includes(f.id)))).map(fieldHtml).join("")+'</div></details><div class="fit-actions"><a class="fit-btn fit-primary" href="/request?category='+cat+'" data-fit-action="consult">'+bi(cat==="car"?mobility.triplet("consult"):["Get personalized help","내 조건으로 상담하기","Tư vấn theo nhu cầu"])+'</a><button type="button" class="fit-btn fit-secondary" data-fit-action="reset">'+bi(["Reset conditions","조건 초기화","Đặt lại điều kiện"])+'</button></div><p class="fit-form-note">'+E(L("Nothing is submitted until you review and consent on the request page.","상담 화면에서 내용을 확인하고 동의하기 전에는 전송되지 않습니다.","Chỉ gửi sau khi xem và đồng ý trên trang tư vấn."))+'</p></div>'+
 '<details class="fit-phrase"'+(state.expanded?' open':'')+'><summary>'+bi(["Useful Korean question","바로 쓸 수 있는 한국어 문장","Câu tiếng Hàn hữu ích"])+'</summary>'+(lang()==="ko"?"":'<p>'+E(T(data.question))+'</p>')+'<div class="fit-phrase-inner"><strong lang="ko">'+E(data.question[1])+'</strong><button type="button" class="fit-btn fit-secondary" data-fit-action="copy">'+E(L("Copy","복사","Sao chép"))+'</button></div><p class="fit-copy-status" role="status"></p></details>'+(cat==="car"||professional?'</div>':"");
 if(professional){const chips=box.querySelector(".fit-active"),head=box.querySelector(".fit-result-heading");if(chips&&head)head.after(chips)}
 if(detail)draw(box);
}
function apply(){
 const currentTab=cat==="travel"?new URLSearchParams(location.search).get("tab")||"sights":null;
 const tabChanged=cat==="travel"&&currentTab!==travelTab;
 if(tabChanged){const previousTab=travelTab;travelTab=currentTab;if(currentTab==="stays")state.specs.trip="stay";else if(currentTab==="activities")state.specs.trip="activity";else if(previousTab&&currentTab==="sights")delete state.specs.trip;}
 const hero=dailyTopic?document.querySelector("#daily-content .daily-layout"):document.querySelector(".detail-hero,.kw-hub-hero,.community-hero,.travel-hero");if(!hero)return;
 let box=document.querySelector("#kw-fit");if(!box){box=document.createElement("section");box.id="kw-fit";box.className="kw-fit";box.dataset.noBilingual="";box.setAttribute("aria-labelledby","kw-fit-title");const tail=cat==="travel"?document.querySelector("#travel-content"):dailyTopic?hero:null;(tail||hero).insertAdjacentElement(dailyTopic?"beforebegin":"afterend",box)}
 if(cat==="travel"){const content=document.querySelector("#travel-content");const early=currentTab!=="plan";if(content){if(early&&content.previousElementSibling!==box)content.before(box);else if(!early&&content.nextElementSibling!==box)content.after(box)}}
 box.dataset.hpPartnerPlacement=cat==="travel"?(currentTab!=="plan"?"before-travel-guide":"after-travel-guide"):dailyTopic?"after-local-guide":cat==="car"?"after-mobility-guide":"after-service-hero";
 const oldNav=document.querySelector("#hp-category-jump");if((!oldNav||oldNav.dataset.locale!==localeDefault()||oldNav.dataset.tab!==String(currentTab))&&["used","community","education"].includes(cat)){
  oldNav?.remove();
  const nav=document.createElement("nav");nav.id="hp-category-jump";nav.className="hp-category-jump";nav.dataset.noBilingual="";nav.dataset.locale=localeDefault();nav.dataset.tab=String(currentTab);nav.setAttribute("aria-label",L("Explore this category","이 카테고리 탐색","Khám phá danh mục"));
  const links=cat==="education"?[]:[["#kw-fit",ux?T(ux.heading):L("Find services","서비스 비교","Tìm dịch vụ")]];
  if(cat==="used")links.push(["/market#hp-social-root",L("Member secondhand market","회원 중고마켓","Chợ đồ cũ thành viên")]);
  if(cat==="community")links.push(["/club",L("Member clubs","회원 모임","Nhóm thành viên")]);
  if(cat==="education")links.push(["/quest",L("Daily Korean study","하루 한국어 학습","Học tiếng Hàn mỗi ngày")]);
  for(const [href,label] of links){const a=document.createElement("a");a.href=href;a.textContent=label;nav.append(a)}box.before(nav)
 } 
 if(location.hash==="#kw-fit"&&!box.dataset.hashHandled){box.dataset.hashHandled="1";requestAnimationFrame(()=>box.scrollIntoView({block:"start"}))}box.hidden=cat==="travel"&&currentTab==="plan";if(cat==="travel"){const link=document.querySelector(".hp-guide-listings"),href=currentTab==="plan"?"/explore?tab=sights#kw-fit":"#kw-fit";if(link&&link.getAttribute("href")!==href)link.setAttribute("href",href)}if(box.dataset.lang!==lang()||box.dataset.locale!==localeDefault()||tabChanged)render(box);else syncChoiceControls(box);
}
document.addEventListener("change",ev=>{
 const a=ev.target,box=a.closest("#kw-fit");if(!box)return;
 if(cat==="moving"&&a.hasAttribute("data-hp-moving")){window.HPMovingFlow?.capture(box,false);syncChoiceControls(box);return}
 if(a.matches('[data-fit-result-region]')&&Object.hasOwn(regions,a.value)){state.region=a.value;shown=6;persist();box.querySelector('[data-fit-field=region]').value=state.region;draw(box);focusFit(box.querySelector('[data-fit-result-region]'));return}
 if(a.matches('[data-fit-grouping]')&&['region','overall'].includes(a.value)){state.grouping=a.value;shown=6;persist();draw(box);return}
 if(a.matches('[data-fit-months]')){const m=Number(a.value);if(Number.isInteger(m)&&m>=1&&m<=60){compareMonths=m;store(compareKey+'.months',m);comparison(box);syncChoiceControls(box);focusFit(box.querySelector('[data-fit-months]'))}return}
 const preset=searchFields.find(f=>f.id===a.dataset.simplePreset);
 if(preset&&preset.kind==="number"){const v=a.value;if(!v)delete state.specs[preset.id];else if(/^\d{1,10}$/.test(v)&&Number(v)<=preset.max)state.specs[preset.id]=v;else return;const input=box.querySelector('[data-market-filter="'+preset.id+'"]');if(input)input.value=v;shown=6;persist();draw(box);return}
 const sf=searchFields.find(f=>f.id===a.dataset.marketFilter);if(sf){const v=a.value;if(cat==="car"&&sf.id==="use"&&v!==state.specs.use){delete state.specs.price_unit;delete state.specs.price_krw;const unit=box.querySelector("[data-market-filter=price_unit]"),price=box.querySelector("[data-market-filter=price_krw]");if(unit)unit.value="";if(price)price.value=""}if(sf.id===unitField&&v!==state.specs[unitField]){delete state.specs.price_krw;for(const price of box.querySelectorAll('[data-market-filter=price_krw],[data-simple-preset=price_krw]'))price.value="";}if(cat==="jobs"&&sf.id==="pay_unit"&&v!==state.specs.pay_unit){delete state.specs.salary_krw;delete state.specs.hourly_krw;}if(!v)delete state.specs[sf.id];else if(sf.kind==='enum'&&Object.hasOwn(sf.options,v)||sf.kind==='number'&&/^\d{1,10}$/.test(v)&&Number(v)<=sf.max)state.specs[sf.id]=v;else {a.value=state.specs[sf.id]||"";return}persist();shown=6;draw(box);return}
 const k=a.dataset.fitField;if(k){if(k==="region"&&Object.hasOwn(regions,a.value))state.region=a.value;else if(k==="reply"&&(cat==="car"||professional)){if(a.value&&!localeList().some(l=>l.code===a.value))return;state.reply=a.value;state.strict=!!a.value;const strict=box.querySelector("[data-fit-strict]");if(strict)strict.checked=state.strict;}else if(k==="reply"&&localeList().some(l=>l.code===a.value))state.reply=a.value;else if(data.fields.some(f=>f.id===k&&(!a.value||Object.hasOwn(f.values,a.value))))state.fields[k]=a.value;persist();shown=6;draw(box)}
 if(a.matches("[data-fit-strict]")){state.strict=a.checked;if(cat==="car"||professional){const reply=box.querySelector("[data-fit-field=reply]");if(reply)reply.value=state.strict?selectedLang():""}persist();shown=6;draw(box)}
 if(a.matches("[data-fit-saved]")){state.savedOnly=a.checked;persist();shown=6;draw(box)}
 if(a.matches("[data-fit-sort]")&&["recent","name","provider","price_low","price_high","recommended",...(cat==="car"?["mileage_low"]:[]),...(cat==="home"?["deposit_low","cash_low"]:[])].includes(a.value)){state.sort=a.value;persist();draw(box)}
});
document.addEventListener("input",ev=>{if(ev.target.matches("#kw-fit [data-fit-query]")){state.q=ev.target.value.slice(0,80);shown=6;persist();draw(ev.target.closest("#kw-fit"))}});
document.addEventListener("toggle",ev=>{if(ev.target.matches?.("#kw-fit .fit-market-more")){state.marketExpanded=ev.target.open;persist()}if(ev.target.matches?.("#kw-fit .fit-phrase")){state.expanded=ev.target.open;persist()}},true);
document.addEventListener("click",async ev=>{
 const a=ev.target.closest("#kw-fit [data-fit-action],#kw-fit [data-fit-offer]");if(!a)return;const box=a.closest("#kw-fit"),act=a.dataset.fitAction;
 if(professional&&act==="pro-toggle"){const open=box.dataset.proFilterOpen!=="1";box.dataset.proFilterOpen=open?"1":"0";a.setAttribute("aria-expanded",String(open));return}
 if(professional&&(act==="pro-all"||act==="pro-saved")){if(cat==="moving")window.HPMovingFlow?.reset();clearConditionState();state.savedOnly=act==="pro-saved";shown=6;persist();render(box);box.querySelector('[data-fit-action="'+act+'"]')?.focus({preventScroll:true});return}
 if(professional&&act==="pro-quick"){const f=searchFields.find(x=>x.id===a.dataset.key&&x.kind==="enum"),v=a.dataset.value;if(!f||!Object.hasOwn(f.options,v))return;if(state.specs[f.id]===v)delete state.specs[f.id];else state.specs[f.id]=v;const control=box.querySelector('[data-market-filter="'+f.id+'"]');if(control)control.value=state.specs[f.id]||"";shown=6;persist();draw(box);return}
 if(cat==="car"&&act==="car-toggle"){const open=box.dataset.carFilterOpen!=="1";box.dataset.carFilterOpen=open?"1":"0";a.setAttribute("aria-expanded",String(open));return}
 if(cat==="car"&&(act==="car-all"||act==="car-saved")){clearConditionState();state.savedOnly=act==="car-saved";shown=6;persist();render(box);box.querySelector('[data-fit-action="'+act+'"]')?.focus({preventScroll:true});return}
 if(cat==="car"&&act==="car-brand"){const brand=carBrands.find(b=>b[0]===a.dataset.value);if(!brand)return;state.q=state.q===brand[0]?"":brand[0];activeProvider="";const input=box.querySelector("[data-fit-query]");if(input)input.value=state.q;shown=6;persist();draw(box);return}
 if(cat==="car"&&act==="car-sell"){const ok=store("kokoway.prefill",{category:"car",region:group(state.region),offer_id:null,intent:"sell",text:L("Vehicle selling consultation\nVehicle type / make / model:\nYear / mileage:\nAsking price (optional):\nThis is a consultation request, not a listing or dealer quote.","내 차량 판매 상담\n차량 유형·제조사·모델명:\n연식 및 주행거리:\n희망 판매가 (선택):\n상담 요청이며 거래 또는 딜러 견적 확정이 아닙니다.","Tư vấn bán xe\nLoại xe / hãng / mẫu:\nNăm sản xuất / số km:\nGiá mong muốn (tùy chọn):\nĐây là yêu cầu tư vấn, không phải báo giá hay giao dịch.")});if(!ok){ev.preventDefault();box.querySelector(".fit-local-status").textContent=L("Could not prepare the request. Please enable session storage.","상담 조건을 준비하지 못했습니다. 브라우저 저장을 허용해 주세요.","Không thể chuẩn bị yêu cầu.")}return}
 if(act==="home-report"&&cat==="home"){const o=offers.find(x=>x.id===a.dataset.id);if(!o||!store("kokoway.prefill",{category:"home",region:group(state.region),text:"의심 매물 운영 검토 요청 / Listing review request: "+String(o.title).slice(0,100)+" · "+String(o.id).slice(0,40)+"\n자세한 상황을 적어주세요. / Describe the issue. No automatic report sent.",offer_id:null})){ev.preventDefault()}return}
 if(act==="consult"||a.dataset.fitOffer){if(cat==="moving"&&window.HPMovingFlow&&!window.HPMovingFlow.capture(box)){ev.preventDefault();return}const o=a.dataset.fitOffer?offers.find(v=>v.id===a.dataset.fitOffer):null;if((a.dataset.fitOffer&&!o)||!prefill(o)){ev.preventDefault();box.querySelector(".fit-local-status").textContent=L("Could not prepare these conditions. Enable session storage and retry.","조건을 준비하지 못했습니다. 브라우저 저장을 허용하고 다시 시도하세요.","Không chuẩn bị được điều kiện. Bật lưu phiên và thử lại.")}return}
 if(act==="reset"){if(professional)box.dataset.proFilterOpen="1";if(cat==="car")box.dataset.carFilterOpen="1";if(cat==="moving")window.HPMovingFlow?.reset();clearConditionState();shown=6;persist();render(box);focusFit(box.querySelector("[data-fit-field=region]"))}
 else if(act==="directory-quick"){
 const k=a.dataset.key,v=a.dataset.value,f=searchFields.find(x=>x.id===k&&x.kind==="enum");if(!f)return;
 if(v&&!Object.hasOwn(f.options,v))return;if(cat==="car"&&k==="use"&&(state.specs[k]||"")!==v){delete state.specs.price_unit;delete state.specs.price_krw;for(const id of ["price_unit","price_krw"]){const field=box.querySelector("[data-market-filter="+id+"]");if(field)field.value="";}}if(!v)delete state.specs[k];else state.specs[k]=v;
 const control=[...box.querySelectorAll("[data-market-filter]")].find(x=>x.dataset.marketFilter===k);if(control){control.value=state.specs[k]||"";}shown=6;persist();draw(box);
 }
 else if(cat==="home"&&["home-deposit","home-rent","home-option"].includes(act)){
 const k=act==="home-deposit"?"deposit_krw":act==="home-rent"?"monthly_krw":a.dataset.key,v=a.dataset.value,f=searchFields.find(x=>x.id===k);
 if(!f)return;if(!v||(act==="home-option"&&state.specs[k]===v))delete state.specs[k];else if(f.kind==="enum"&&Object.hasOwn(f.options,v)||f.kind==="number"&&/^\d{1,10}$/.test(v)&&Number(v)<=f.max)state.specs[k]=v;
 const control=[...box.querySelectorAll("[data-market-filter]")].find(x=>x.dataset.marketFilter===k);if(control)control.value=state.specs[k]||"";shown=6;persist();draw(box);
 }
 else if(act==="sharehouse"&&cat==="home"){box.dataset.proFilterOpen="1";state.specs.housing="share";shown=6;persist();render(box);box.querySelector('[data-fit-action=directory-quick][data-value=share]')?.focus();box.querySelector(".fit-condition-panel").scrollIntoView({block:"start"})}
 else if(act==="region-jump"&&Object.hasOwn(regions,a.dataset.region)){state.region=a.dataset.region;shown=6;persist();box.querySelector('[data-fit-field=region]').value=state.region;draw(box);box.querySelector('[data-fit-action=region-jump][data-region="'+state.region+'"]')?.focus()}
 else if(act==="find"){if(professional){box.dataset.proFilterOpen="1";box.querySelector("[data-fit-action=pro-toggle]")?.setAttribute("aria-expanded","true")}focusFit(box.querySelector("[data-fit-field=region]"));box.querySelector(".fit-find-label").scrollIntoView({block:"start",behavior:"instant"})}
 else if(act==="apply-conditions"){if(professional)box.dataset.proFilterOpen="0";if(cat==="car")box.dataset.carFilterOpen="0";if(cat==="moving"&&window.HPMovingFlow&&!window.HPMovingFlow.capture(box))return;state.sort="recommended";shown=6;persist();render(box);box.querySelector(".fit-result-heading").focus();box.querySelector(".fit-result-heading").scrollIntoView({block:"start",behavior:"instant"})}
 else if(act==="save-condition"||act==="delete-condition"){const ok=updatePreference(act);render(box);box.querySelector(".fit-saved-status").textContent=ok?(act==="save-condition"?L("Conditions saved on this device.","조건을 이 기기에 저장했습니다.","Đã lưu điều kiện trên thiết bị."):L("Saved conditions deleted.","저장한 조건을 삭제했습니다.","Đã xóa điều kiện.")):L("Device storage unavailable.","기기 저장을 사용할 수 없습니다.","Không thể lưu trên thiết bị.");box.querySelector('[data-fit-action="save-condition"]').focus()}
 else if(act==="load-condition"){if(applyProfile(savedProfile()?.conditions)){shown=6;persist();render(box);box.querySelector(".fit-saved-status").textContent=L("Saved conditions applied.","저장한 조건을 적용했습니다.","Đã áp dụng điều kiện đã lưu.");box.querySelector('[data-fit-action="load-condition"]').focus()}}
 else if(act==="view-list"||act==="view-cards"){state.view=act==="view-list"?"list":"cards";persist();draw(box);box.querySelector('[data-fit-action="'+act+'"]').focus()}
 else if(act==="remove-chip"){const v=a.dataset.chip;if(v==="region")state.region="all";else if(v==="strict")state.strict=false;else if(v==="query")state.q="";else if(v==="saved")state.savedOnly=false;else if(v==="included")state.fields.included="";else if(v==="stay_days")state.fields.stay_days="";else if(v.startsWith("spec:"))delete state.specs[v.slice(5)];shown=6;persist();render(box);box.querySelector('[data-fit-action="apply-conditions"]').focus()}
 else if(act==="clear-search"||act==="clear-chips"){activeProvider="";state.region="all";state.strict=false;state.savedOnly=false;state.q="";state.specs={};if(cat==="internet")state.fields.included="";if(cat==="home")state.fields.stay_days="";state.marketExpanded=false;shown=6;persist();render(box);box.querySelector(".hp-simple-search").focus()}
 else if(act==="more"){shown+=6;draw(box)}
 else if(act==="clear-compare"){compared.clear();persistCompare();draw(box)}
 else if(act==="provider-directory"){const o=offers.find(x=>x.id===a.dataset.id);activeProvider=o?.provider||"";shown=6;draw(box);[...box.querySelectorAll('[data-fit-action="provider-directory"]')].find(x=>x.getAttribute("aria-pressed")==="true")?.focus({preventScroll:true})}
 else if(act==="provider"){const o=offers.find(x=>x.id===a.dataset.id);if(o){activeProvider="";state.q=o.provider.slice(0,80);state.marketExpanded=true;persist();render(box);box.querySelector("[data-fit-query]").focus()}}
 else if(["save","compare","detail"].includes(act)){
  const id=a.dataset.id;if(!offers.some(o=>o.id===id)||included())return;
  if(act==="save"){const had=saved.has(id);if(!had&&saved.size>=50){box.querySelector(".fit-local-status").textContent=L("You can save up to 50 listings per category.","카테고리별 최대 50개까지 저장할 수 있습니다.","Chỉ lưu tối đa 50 tin mỗi danh mục.");return}if(had)saved.delete(id);else saved.add(id);if(!saveLocal()){if(had)saved.add(id);else saved.delete(id);box.querySelector(".fit-local-status").textContent=L("Could not save on this device.","이 기기에 저장하지 못했습니다.","Không thể lưu trên thiết bị.");return}}
  if(act==="compare"){if(compared.has(id))compared.delete(id);else if(compared.size<3)compared.add(id);else{box.querySelector(".fit-local-status").textContent=L("Compare up to 3 listings.","최대 3개까지 비교할 수 있습니다.","So sánh tối đa 3 tin.");return}}
  if(act==="compare")persistCompare();
  if(act==="detail"){if(openCards.has(id))openCards.delete(id);else openCards.add(id)}
  if(act==="detail"){const row=a.closest(".fit-offer"),open=openCards.has(id);row.querySelector(".fit-card-detail").hidden=!open;a.setAttribute("aria-expanded",String(open));a.textContent=open?L("Hide details","상세 접기","Ẩn chi tiết"):L("View details","상세 보기","Xem chi tiết")}
  else {draw(box);const btn=[...box.querySelectorAll("[data-fit-action="+act+"]")].find(b=>b.dataset.id===id);btn?.focus()}
 }
 else if(act==="retry")load();
 else if(act==="copy"){try{await navigator.clipboard.writeText(data.question[1]);box.querySelector(".fit-copy-status").textContent=L("Copied Korean text.","한국어 문장을 복사했습니다.","Đã sao chép tiếng Hàn.")}catch{box.querySelector(".fit-copy-status").textContent=L("Copy unavailable. Select the text manually.","복사할 수 없습니다. 문장을 직접 선택하세요.","Không sao chép được. Chọn câu thủ công.")}}
});
new MutationObserver(apply).observe(document.body,{childList:true,subtree:true});
document.addEventListener("kw:locale",apply);window.addEventListener("popstate",apply);document.addEventListener("visibilitychange",()=>{if(!document.hidden&&status==="ready"&&Date.now()-lastLoaded>30000)load()});apply();if(detail)load();
})();


