const fs=require('fs'),vm=require('vm');
const w={},ctx={window:w,document:{documentElement:{lang:'en'},addEventListener(){}},localStorage:{getItem:()=>null},location:{pathname:'/'}};
for(const f of ['hp-global-data.js','hp-directory-data.js','customer-lang-v1.js','hp-detail-category-names.js','hp-detail-options.js','hp-detail-actions.js','hp-detail-headlines.js','hp-detail-terms.js','hp-moving-locales.js','car-mobility-data-v1.js','market-schema-v1.js','fit-data-v1.js'])vm.runInNewContext(fs.readFileSync('public/assets/'+f,'utf8'),ctx);
const terms=new Map();
const put=a=>{if(Array.isArray(a)&&a.length===3&&a.every(x=>typeof x==='string')&&/[가-힣]/.test(a[1])&&/[A-Za-z]/.test(a[0]))terms.set(w.HPDetailText.normalize(a[0]),a)};
for(const fields of Object.values(w.KWMarketSchema))for(const f of fields){put(f.label);for(const a of Object.values(f.options||{}))put(a)}
for(const f of ['fit-v1.js','fit-data-v1.js']){
 let s=fs.readFileSync('public/assets/'+f,'utf8');if(f==='fit-v1.js')s=s.slice(s.indexOf('const simpleConfig='),s.indexOf('function syncSimple('));
 for(const m of s.matchAll(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')\s*,\s*("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')/g)){
  try{put(m.slice(1).map(v=>vm.runInNewContext(v,Object.create(null),{timeout:50})))}catch{}
 }
}
for(const a of [["Monthly fee","월 비용","Chi phí tháng"],["Contract months","약정 개월","Tháng hợp đồng"],["Approved providers","승인 입점업체","Nhà cung cấp đã duyệt"],["Listings from this provider","이 업체의 상품 보기","Xem sản phẩm của nhà cung cấp"],["Store","업체관","Gian hàng"],["results","건","kết quả"]])put(a);
// Names, carrier/device identifiers, standardized units and brand names are not translated.
const literal=new Set(['KT','SK Broadband','LG U+','KT Skylife','LG HelloVision','SKB cable','D’LIVE','HCN','SK Telecom','eSIM','SIM','TV','LG','Samsung','Coway','Cuckoo','SK Magic','Wells','Chungho Nice','100 Mbps','500 Mbps','1 Gbps','SMS','SUV','GB']);
const langs=Object.keys(w.HPDetailText.packs).filter(l=>!['en','ko','vi'].includes(l));
const requests=Object.fromEntries(langs.map(l=>[l,[...terms].filter(([k,a])=>!literal.has(k)&&w.HPDetailText.get(k,l)===k).map(([k,a])=>({key:k,ko:a[1],vi:a[2]}))]));
if(require.main===module)console.log(JSON.stringify({langs,literal:[...literal],all:[...terms.keys()],requests}));
module.exports={terms,langs,literal,requests,w};
