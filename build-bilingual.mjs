import fs from "node:fs";
import vm from "node:vm";
const directory="public/assets/";
const files=["kokoway-v2.js","category-data-v1.js","category-checks-v1.js","category-ui-v1.js","internet-v1.js","my-plans-v1.js","partner-v1.js","launch-v1.js","automation-v1.js","live-links-v1.js","growth-v1.js"];
const normalize=s=>s.replace(/<br\s*\/?\s*>/gi," ").replace(/\s+/g," ").trim();
const maps={};
const pair=/\[\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")|\bL\(\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")\s*,\s*("(?:\\.|[^"\\])*")/g;
for(const f of files){
 const s=fs.readFileSync(directory+f,"utf8"), map={};
 const add=(en,ko)=>{const k=normalize(en);if(k&&normalize(ko)!==k&&/[가-힣]/.test(ko)&&/[A-Za-z]/.test(k)&&!/[가-힣]/.test(k))map[k]=normalize(ko)};
 for(const m of s.matchAll(pair))try{add(JSON.parse(m[1]||m[4]),JSON.parse(m[2]||m[5]))}catch{}
 if(f==="kokoway-v2.js"){
  const part=s.slice(s.indexOf("const T="),s.indexOf("// Each list is localized"));
  const T=vm.runInNewContext(part+";T");
  for(const k of Object.keys(T.en))if(T.ko[k])add(T.en[k],T.ko[k]);
 }
 maps[f]=map;
}
const common={"Skip to content":"본문으로 이동","Seoul, Korea":"대한민국 서울","English":"영어","Language":"언어","All services":"전체 서비스","Home":"홈","FAQ":"자주 묻는 질문","My dashboard":"내 상담 관리","Partner center":"제휴업체 센터","Smart guide":"생활 가이드","Operations":"운영센터","Request consultation":"상담 신청","Privacy & service notice":"개인정보·이용 안내","JavaScript is required":"자바스크립트를 활성화해 주세요.","JavaScript required.":"자바스크립트를 활성화해 주세요.","Please enable JavaScript to explore KokoWay services.":"코코웨이 서비스를 이용하려면 자바스크립트를 활성화해 주세요.","Mobile preview (390px)":"모바일 미리보기 (390px)","KokoWay · Mobile preview (390px)":"코코웨이 모바일 미리보기 (390px)","Interact with the same responsive site in a mobile-width viewport.":"모바일 화면 크기에서 실제 사이트를 이용해 보세요.","Open the full website":"전체 홈페이지 열기","Page not found":"페이지를 찾을 수 없습니다.","This page is not available in the KokoWay preview.":"이 페이지는 현재 이용할 수 없습니다.","Return to KokoWay":"코코웨이로 돌아가기"};
const output="// Generated from the existing English/Korean locale data. Regenerate with node build-bilingual.mjs.\nwindow.KokoWayBilingualData="+JSON.stringify({common,maps},null,0)+";\n";
fs.writeFileSync(directory+"bilingual-data-v1.js",output);
console.log(Object.entries(maps).map(([k,v])=>k+": "+Object.keys(v).length).join("\n"));
