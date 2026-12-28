// Deterministic public release output. Source pages and private routes remain unchanged.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
if(process.env.VERCEL_ENV==='production'||process.env.VERCEL_TARGET_ENV==='production')throw Error('DEMO BRANCH: production deployment is prohibited');
const src='public', out='dist', origin='https://storeway.co.kr', languages=['en','ko','vi'];
const read=p=>fs.readFileSync(path.join(src,p),'utf8');
const write=(p,body)=>{const f=path.join(out,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,body)};
const escape=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const fileFor=route=>route==='/'?'index.html':route.slice(1)+'.html';
const localePath=(route,lang)=>lang==='en'?route:'/'+lang+(route==='/'?'':route);
const url=(route,lang)=>origin+localePath(route,lang);
const fromConst=(file,name)=>{
  const text=read('assets/'+file), m=text.match(new RegExp('const '+name+'\\s*=\\s*(\\{[\\s\\S]*?\\n\\s*\\});'));
  assert(m,'missing translation data: '+file+' '+name);
  return vm.runInNewContext('('+m[1]+')');
};
const cat=fromConst('category-data-v1.js','CAT'), home=fromConst('kokoway-v2.js','T'), homeCopy=fromConst('hanport.js','copy'), internet=fromConst('internet-v1.js','L');
const ctx={window:{}};vm.runInNewContext(read('assets/hp-directory-data.js'),ctx);const dir=ctx.window.HPDirectory.data, dirGroups=ctx.window.HPDirectory.groups;
vm.runInNewContext(read("assets/car-mobility-data-v1.js"),ctx);const mobility=ctx.window.HPMobilityData;
const routes=[...read('sitemap.xml').matchAll(/<loc>https:\/\/storeway\.co\.kr([^<]+)<\/loc>/g)].map(x=>x[1]);
assert.equal(routes.length,19);
assert.equal(new Set(routes).size,19);
const fallback={
"/quest":[["매일 30분, 한국어 퀘스트","직장·병원·쇼핑과 한국 생활에 필요한 한국어를 연습하세요. 단어, 듣기, 말하기, 퀴즈를 무료로 연습하고 이 브라우저에 학습 진도와 연습 포인트를 저장할 수 있습니다."],["Tiếng Hàn 30 phút mỗi ngày","Luyện tiếng Hàn thực tế cho công việc, bệnh viện, mua sắm và đời sống. Học từ vựng, nghe, nói và làm câu đố miễn phí; tiến độ và điểm luyện tập lưu trên trình duyệt."]],
"/today":[["오늘의 한국 생활","검수된 지역 소식과 공식 정보, 한국어 연습 및 매일의 생활 활동을 살펴보세요. 출처·날짜·지역을 확인하고 승인되어 유효한 소식을 찾아보세요."],["Hôm nay ở Hàn Quốc","Xem tin địa phương đã duyệt, nguồn chính thức, luyện tiếng Hàn và hoạt động hằng ngày. Kiểm tra nguồn, ngày và khu vực; chỉ hiển thị tin đã duyệt còn hiệu lực."]],
 '/daily':[
 ['한국 생활 필수 정보','병원·교통·한국어·은행·음식·동네 생활 정보를 살펴보고 유용한 한국어 표현과 생활비 계획을 확인하세요.'],
 ['Tiện ích thiết yếu ở Hàn Quốc','Xem hướng dẫn về y tế, giao thông, tiếng Hàn, ngân hàng, thực phẩm và dịch vụ gần nhà; tra cứu câu tiếng Hàn và lập kế hoạch chi phí.']],
 '/explore':[
 ['한국 여행과 체험','한국의 여행지와 체험, 숙소 정보를 살펴보고 나만의 여행 계획을 저장하세요.'],
 ['Khám phá Hàn Quốc','Tìm điểm tham quan, trải nghiệm và hướng dẫn về chỗ ở. Lưu kế hoạch du lịch của riêng bạn.']],
 '/life-plan':[
 ['나의 한국 생활 계획','내 속도에 맞춰 한국 생활을 준비하세요. 선택한 계획은 이 브라우저에 저장됩니다. 휴대폰·인터넷·주거·일자리·생활 서비스를 확인하세요.'],
 ['Kế hoạch sống tại Hàn Quốc','Chuẩn bị cuộc sống tại Hàn Quốc theo tiến độ của bạn. Lựa chọn được lưu trong trình duyệt này. Tìm hiểu dịch vụ điện thoại, internet, nhà ở, việc làm và sinh hoạt.']],
 '/global':[
 ['언어 지원','한포트 서비스 안내와 한국어 표현을 확인하세요. 언어 및 환율 도구에는 자바스크립트가 필요하며 상세 번역 지원 범위는 언어와 기기에 따라 다릅니다.'],
 ['Hỗ trợ ngôn ngữ','Tìm hướng dẫn dịch vụ HANPORT và các câu tiếng Hàn hữu ích. Công cụ ngôn ngữ và tỷ giá cần JavaScript; mức hỗ trợ bản dịch chi tiết tùy ngôn ngữ và thiết bị.']],
 '/':[
 ['한국 생활을 더 쉽게','한국에 거주하거나 입국을 준비하는 외국인을 위한 생활 서비스 안내. 휴대폰부터 주거·일자리까지 내 언어로 필요한 정보를 찾아보세요.'],
 ['Sống ở Hàn Quốc dễ dàng hơn','Hướng dẫn dịch vụ đời sống cho người nước ngoài đang sống hoặc chuẩn bị đến Hàn Quốc. Tìm thông tin cần thiết về điện thoại, nhà ở và việc làm bằng ngôn ngữ của bạn.']],
 '/services/internet':[
 ['인터넷·TV','한국에서 우리 집에 맞는 인터넷을 찾아보세요. 속도 옵션을 비교하고 설치를 준비하세요.'],
 ['Internet & TV','Tìm gói internet phù hợp với nhà bạn tại Hàn Quốc. So sánh tốc độ và chuẩn bị lắp đặt.']]
};
const common=[
 {home:'한포트 홈',options:'서비스 선택',consult:'상담 신청',help:'언어 지원',browse:'서비스 둘러보기',start:'먼저 살펴보세요',all:'전체 19개 서비스',places:'여행지',activities:'체험·즐길 거리',stays:'숙소 안내',partner:'제휴 안내',market:'중고거래',community:'커뮤니티',jobs:'일자리'},
 {home:'Trang chủ HANPORT',options:'Lựa chọn dịch vụ',consult:'Yêu cầu tư vấn',help:'Hỗ trợ ngôn ngữ',browse:'Xem dịch vụ',start:'Bắt đầu tại đây',all:'Tất cả 19 dịch vụ',places:'Địa điểm tham quan',activities:'Hoạt động và trải nghiệm',stays:'Hướng dẫn chỗ ở',partner:'Đối tác',market:'Đồ cũ',community:'Cộng đồng',jobs:'Việc làm'}
];
const meta=(html,key,value)=>html.replace(new RegExp('(<meta\\s+(?:name|property)="'+key.replace(/[-]/g,'\\-')+'"\\s+content=")[^"]*(")','g'),(_,a,b)=>a+escape(value)+b);
const textLeaf=(html,attr,lookup)=>{
  const rx=new RegExp('(<([a-z][a-z0-9]*)\\b[^>]*\\b'+attr+'="([^"]+)"[^>]*>)([^<]*)(<\\/\\2>)','gi');
  return html.replace(rx,(all,start,tag,key,text,end)=>{const v=lookup(key);return typeof v==='string'&&v.trim()?start+escape(v)+end:all});
};
const listLink=(href,label)=>'<li><a href="'+escape(href)+'">'+escape(label)+'</a></li>';
function localized(html,route,lang){
  const i=languages.indexOf(lang), dict=common[i-1], id=route.split('/').pop();
  const [title,desc]=route==='/services/car'?[mobility.t('title',lang),mobility.t('subtitle',lang)]:fallback[route]?.[i-1]||[cat[id].name[i],cat[id].intro[i]];
  html=html.replace(/<html\b[^>]*>/i,'<html lang="'+lang+'" data-hp-locale="'+lang+'" data-hp-route="'+route+'">');
  html=html.replace(/<title>[^<]*<\/title>/i,'<title>'+escape(title+' | HANPORT')+'</title>');
  for(const k of ['description','og:description','twitter:description'])html=meta(html,k,desc);
  for(const k of ['og:title','og:image:alt','twitter:title'])html=meta(html,k,title+' | HANPORT');
  html=meta(html,'og:locale',lang==='ko'?'ko_KR':'vi_VN');
  html=html.replace(/(<link rel="canonical" href=")[^"]*(")/,(_,a,b)=>a+url(route,lang)+b);
  html=meta(html,'og:url',url(route,lang));
  const link=(r,label)=>'<a href="'+escape(localePath(r,lang))+'">'+escape(label)+'</a>';
  const mainBody='<h1>'+escape(title)+'</h1><p>'+escape(desc)+'</p>';
  if(route==='/'){
    html=textLeaf(html,'data-t',k=>home[lang]?.[k]);html=textLeaf(html,'data-hp',k=>homeCopy[k]?.[i]);
    html=textLeaf(html,'data-kw-locale',k=>dict[k]||dir[k]?.title[i]);
    html=textLeaf(html,'data-hp-home-category',k=>dir[k]?.title[i]);html=textLeaf(html,'data-hp-home-group-label',k=>dirGroups.find(g=>g.id===k)?.label[i]);
    html=html.replace(/(<h1[^>]*data-t="headline"[^>]*>)[\s\S]*?<\/h1>/,(_,a)=>{const parts=homeCopy.title[i].split('|');return a+escape(parts[0])+' <span>'+escape(parts[1])+'</span></h1>'});
    html=html.replace(/(<[^>]*data-hp-home-title[^>]*>)[^<]*(<\/[^>]+>)/,(_,a,b)=>a+escape(dict.start)+b).replace(/(<[^>]*data-hp-home-all[^>]*>)[^<]*(<\/[^>]+>)/,(_,a,b)=>a+escape(dict.all)+b);
    // Include all 19 categories as accessible static content where dynamic cards need JS.
    // Daily topics and travel use their real canonical public pages.
    const nav=Object.entries(dir).map(([k,d])=>{
      const daily=['health','transit','education','banking','food','neighborhood'].includes(k);
      const r=daily?localePath('/daily',lang)+'?tab=life&topic='+k:k==='travel'?localePath('/explore',lang):localePath('/services/'+k,lang);
      return listLink(r,d.title[i]);
    }).join('');
    html=html.replace('</main>','<noscript><section class="wrap"><h2>'+escape(dict.browse)+'</h2><ul>'+nav+'</ul></section></noscript></main>');
  }else if(route==='/services/internet'){
    html=textLeaf(html,'data-t',k=>internet[k]?.[i]);
    html=html.replace(/(<h1[^>]*data-t="headline"[^>]*>)[\s\S]*?<\/h1>/,(_,a)=>a+escape(internet.headline[i]).replace(/\n/g,'<br>')+'</h1>');
  }else if(route==='/services/car'){
    const t=k=>escape(mobility.t(k,lang));
    const body=mainBody+'<h2>'+t('services')+'</h2><ul>'+mobility.types.map(k=>'<li>'+t(k)+'</li>').join('')+'</ul><h2>'+t('official')+'</h2><p>'+t('external')+'</p><ul>'+mobility.official.map(([n,u])=>listLink(u,n)).join('')+'</ul><p><a href="/request?category=car">'+t('consult')+'</a> · <a href="/request?kind=partner&amp;category=car">'+t('join')+'</a> · '+link('/global',dict.help)+'</p>';
    html=html.replace(/(<main class="wrap">)[\s\S]*?<\/main>/,(_,a)=>a+body+'</main>');
  }else if(route.startsWith('/services/')){
    const opts=cat[id].options.map(opt=>'<li>'+escape(opt[0][i])+'</li>').join('');
    const body=mainBody+'<h2>'+escape(dict.options)+'</h2><ul>'+opts+'</ul><p><a href="/request?category='+id+'">'+escape(dict.consult)+'</a> · '+link('/global',dict.help)+' · '+link('/',dict.home)+'</p>';
    html=html.replace(/(<main class="wrap">)[\s\S]*?<\/main>/,(_,a)=>a+body+'</main>');
  }else if(route==='/daily'||route==='/explore'||route==='/life-plan'){
    let items;
    if(route==='/daily')items=['health','transit','education','banking','food','neighborhood'].map(k=>listLink(localePath(route,lang)+'?tab=life&topic='+k,dir[k].title[i]));
    else if(route==='/explore')items=['sights','activities','stays'].map((k,j)=>listLink(localePath(route,lang)+'?tab='+k,[dict.places,dict.activities,dict.stays][j]));
    else items=['mobile','home','internet'].map(k=>listLink(localePath('/services/'+k,lang),dir[k].title[i]));
    html=html.replace(/(<main\b[^>]*>)[\s\S]*?<\/main>/,(_,a)=>a+mainBody+'<ul>'+items.join('')+'</ul>'+link('/',dict.home)+'</main>');
  }else if(route==='/quest'||route==='/today'){
    const id=route==='/quest'?'cq-root':'hp-daily-cycle';
    const rx=new RegExp('(<(?:main|section)[^>]*id="'+id+'"[^>]*>)[\\s\\S]*?(</(?:main|section)>)');
    html=html.replace(rx,(_,a,b)=>a+mainBody+b);
  }else if(route==='/global'){
    html=html.replace(/<noscript>[\s\S]*?<\/noscript>/,()=>'<noscript>'+mainBody+'<p>'+link('/',dict.browse)+'</p></noscript>');
  }
  // Rewrite only local links to known indexable public pages, never account, application or API paths.
  html=html.replace(/href="(\/[^"#?]*)([?#][^"]*)?"/g,(all,p,q='')=>routes.includes(p)?'href="'+localePath(p,lang)+q+'"':all);
  return html;
}
function cssBundle(html,route){
  const regex=/<link\s+rel="stylesheet"\s+href="(\/assets\/[^"]+\.css)"\s*\/?>/g;
  const links=[...html.matchAll(regex)];if(links.length<2)return html;
  const between=html.slice(links[0].index,links.at(-1).index);
  assert(!/<style\b/i.test(between),'interleaved style in '+route);
  const combined=links.map(l=>{
    const p=l[1], css=read(p.slice(1));assert(!/@(?:import|charset)\b/i.test(css),'unsafe CSS import '+p);
    return '/* '+p+' */\n'+css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi,(all,q,raw)=>{
      const val=raw.trim();if(/^(?:[a-z][a-z\d+.-]*:|\/|#)/i.test(val))return all;
      const resolved=path.posix.resolve(path.posix.dirname(p),val);
      return 'url("'+resolved+'")';
    });
  }).join('\n');
  const hash=createHash('sha256').update(combined).digest('hex').slice(0,24), p='assets/bundles/'+hash+'.css';
  write(p,combined);
  let first=true;
  return html.replace(regex,()=>{if(!first)return '';first=false;return '<link rel="stylesheet" href="/'+p+'">'});
}
function alternates(route){
 return [...languages.map(lang=>'<link rel="alternate" hreflang="'+lang+'" href="'+url(route,lang)+'">'),'<link rel="alternate" hreflang="x-default" href="'+url(route,'en')+'">'].join('\n');
}
fs.rmSync(out,{recursive:true,force:true});fs.cpSync(src,out,{recursive:true});
const engagementFiles=new Set([...routes.map(fileFor),'daily.html','today.html','quest.html','market.html','club.html','jobs.html','community.html','compare.html','global.html','life-plan.html','advisor.html','business.html','catalog.html','privacy.html',...['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel'].map(k=>'services/'+k+'.html')]);
const withUseGuide=(html,lang='en')=>{
 if(!/<footer\b/i.test(html)||/href="\/terms(?:#|")/.test(html))return html;
 const label={en:'Service use · terms pending',ko:'이용 안내 · 정식 약관 준비 중',vi:'Hướng dẫn · điều khoản đang chuẩn bị'}[lang]||'Service use · terms pending';
 return html.replace(/<\/footer>/i,'<div class="hp-use-guide"><a style="color:inherit;text-decoration:underline" href="/terms#'+lang+'">'+escape(label)+'</a></div></footer>').replace('</head>','<style>.hp-use-guide{padding:8px 12px;text-align:center;overflow-wrap:anywhere}@media(max-width:768px){.hp-use-guide{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}}</style></head>');
};
const qualityFiles=new Set([...engagementFiles,'request.html','my-plans.html','welcome.html']);
// Bundle only the existing public catalog scripts, preserving order and separating optional analytics/intro.
// Each source is already separately syntax-checked; the generated groups are validated too.
const checkedBundles=new Set();
const bundleTargets=new Set(['restaurants.html','index.html','daily.html','explore.html','jobs.html','market.html','community.html','club.html',...Object.keys(dir).map(id=>'services/'+id+'.html')]);
function jsBundles(html,file){
 if(!bundleTargets.has(file))return html;
 const re=/<script defer src="(\/assets\/[^"]+\.js)"><\/script>/g, matches=[...html.matchAll(re)];
 const edits=[];let pending=[];
 const flush=()=>{if(!pending.length)return;const group=pending;pending=[];if(group.length<2)return;
  const names=group.map(m=>m[1].split('/').pop()),body=group.map(m=>read(m[1].slice(1))).join('\n;\n');
  const hash=createHash('sha256').update(body).digest('hex').slice(0,24),target='assets/bundles/page-'+hash+'.js';write(target,body);if(!checkedBundles.has(target)){const check=spawnSync(process.execPath,['--check',path.join(out,target)],{stdio:'inherit'});assert.equal(check.status,0,target);checkedBundles.add(target)}
  edits.push([group[0].index,group[0].index+group[0][0].length,'<script defer src="/'+target+'" data-hp-sources="'+names.join(' ')+'"></script>']);
  for(const m of group.slice(1))edits.push([m.index,m.index+m[0].length,'']);
 };
 for(const m of matches){const p=m[1];if(p.includes('/bundles/')||p.endsWith('/hp-engagement-v1.js')||p.endsWith('/hp-intro.js')){flush();continue}pending.push(m);if(pending.length>=9)flush()}
 flush();for(const [a,b,r] of edits.sort((a,b)=>b[0]-a[0]))html=html.slice(0,a)+r+html.slice(b);return html;
}

const withQuality=(html,file)=>{
 if(!qualityFiles.has(file))return html;
 const fonts=/href="\/assets\/fonts\/home\.css"/.test(html)?'':'<link rel="stylesheet" href="/assets/fonts/home.css">';
 const categoryV3=file.startsWith('services/')||['daily.html','explore.html','jobs.html','market.html','community.html'].includes(file)?'<link rel="stylesheet" href="/assets/hp-category-v3.css"><script defer src="/assets/hp-category-v3.js"></script>':'';
 return jsBundles(html.replace('</head>',fonts+'<link rel="stylesheet" href="/assets/hp-ux-quality-v2.css">'+(file==='index.html'?'<link rel="stylesheet" href="/assets/hp-signature-home-v1.css">':'')+categoryV3+'</head>').replace(/<body(?=[\s>])/,'<body data-hp-quality="v2"'),file);
};
// One cached static locale bundle reduces added requests and guarantees dictionary order.
const detailPackFiles=['car-mobility-data-v1.js','hp-restaurants-data.js','hp-detail-category-names.js','hp-detail-options.js','hp-detail-actions.js','hp-detail-headlines.js','hp-detail-terms.js','hp-detail-guides.js','hp-detail-guide-ui.js'];
const detailPackBody=detailPackFiles.map(f=>read('assets/'+f)).join('\n;\n');
const detailPackPath='assets/bundles/detail-locale-'+createHash('sha256').update(detailPackBody).digest('hex').slice(0,24)+'.js';
write(detailPackPath,detailPackBody);
const withRestaurantData=html=>html.includes('/assets/hp-directory.js')||html.includes('/assets/travel-v1.js')?html.replace(/<script defer src="\/assets\/car-mobility-data-v1\.js"><\/script>/g,'').replace(/(<meta charset="utf-8">)/,'$1<script defer src="/'+detailPackPath+'"></script>').replace('</head>','<link rel="stylesheet" href="/assets/hp-detail-guide.css"></head>'):html;
// The new dining guide is public content and remains noindex until final content QA. Bundle its static scripts and fonts/style assets as well.
write('restaurants.html',cssBundle(jsBundles(read('restaurants.html'),'restaurants.html'),'/restaurants'));
const withEngagement=(html,file)=>engagementFiles.has(file)?withRestaurantData(html).replace('</head>','<link rel="stylesheet" href="/assets/hp-engagement-v1.css"><script defer src="/assets/hp-engagement-v1.js"></script></head>'):html;
for(const f of qualityFiles)if(fs.existsSync(path.join(src,f))&&!routes.map(fileFor).includes(f))write(f,withUseGuide(withQuality(withEngagement(read(f),f),f)));
let sourceCss=0,releaseCss=0;
for(const route of routes){
 const file=fileFor(route), original=withQuality(withEngagement(read(file),file),file);
 assert(!/name="robots"[^>]*noindex/i.test(original),'noindex public route '+route);
 sourceCss+=(original.match(/rel="stylesheet"/g)||[]).length;
 for(const lang of languages){
   let html=lang==='en'?original:localized(original,route,lang);
   html=html.replace('</head>',alternates(route)+'\n</head>');
   html=cssBundle(withUseGuide(html,lang),route);
   assert(html.includes('rel="canonical" href="'+url(route,lang)+'"'),'canonical '+route+' '+lang);
   assert.equal((html.match(/hreflang=/g)||[]).length,4);
   assert(/<h1\b[^>]*>[^<\s]/i.test(html),'missing headline '+route+' '+lang);
   if(lang==='en')releaseCss+=(html.match(/rel="stylesheet"/g)||[]).length;
   write(fileFor(localePath(route,lang)),html);
 }
}
// Language-specific hub URLs: keep authentication and noindex status of original hubs.
const localizedHubs={
 '/jobs':['채용 정보','Việc làm'],
 '/market':['회원 중고마켓','Chợ đồ cũ thành viên'],
 '/club':['회원 모임','Nhóm thành viên']
};
for(const [route,titles] of Object.entries(localizedHubs)){
 const file=fileFor(route),base=withQuality(withEngagement(read(file),file),file);
 assert(/name="robots"[^>]*noindex/i.test(base),'hub must remain noindex: '+route);
 for(const lang of ['ko','vi']){
   let html=base.replace(/<html\b[^>]*>/i,'<html lang="'+lang+'" data-hp-locale="'+lang+'" data-hp-route="'+route+'">');
   html=html.replace(/<title>[^<]*<\/title>/i,'<title>'+escape(titles[languages.indexOf(lang)-1]+' | HANPORT')+'</title>');
   html=withUseGuide(html,lang);
   assert(/name="robots"[^>]*noindex/i.test(html),'hub must remain noindex');
   write(fileFor(localePath(route,lang)),html);
 }
}
const sitemap='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+routes.flatMap(route=>languages.map(lang=>'  <url><loc>'+url(route,lang)+'</loc>'+[...languages,'x-default'].map(l=>'<xhtml:link rel="alternate" hreflang="'+l+'" href="'+url(route,l==='x-default'?'en':l)+'"/>').join('')+'</url>')).join('\n')+'\n</urlset>\n';
write('sitemap.xml',sitemap);
assert.equal((sitemap.match(/<loc>/g)||[]).length,57);
console.log('Release verified: 19 public pages x 3 languages = 57 canonical pages; CSS links '+sourceCss+' -> '+releaseCss+' across 19 English pages. Private/noindex pages preserved.');

// Demo branch: inject before all page scripts. Never index the preview or promote it.
function demoPreview(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory()){demoPreview(f);continue}if(!e.name.endsWith('.html'))continue;let html=fs.readFileSync(f,'utf8');html=html.replace(/<meta\s+name=["']robots["'][^>]*>/gi,'');html=html.replace(/<head>/i,'<head><meta name="robots" content="noindex,nofollow"><script defer src="/assets/hp-provider-demo.js"></script>');fs.writeFileSync(f,html)}}demoPreview(out);
write('robots.txt','User-agent: *\nDisallow: /\n');write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>');
