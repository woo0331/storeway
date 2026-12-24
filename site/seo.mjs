import fs from 'node:fs'
import vm from 'node:vm'
import {names} from './legal.mjs'
export const languages=['en','ko','vi']
const locales=['en_US','ko_KR','vi_VN']
const origin='https://storeway.co.kr'
const read=name=>fs.readFileSync('public/assets/'+name+'.js','utf8')
function literal(file,from,to){
 const src=read(file).split('const '+from+'=')[1].split(to)[0].trim().replace(/;$/,'')
 return vm.runInNewContext('('+src+')',{}, {timeout:1000})
}
const T=literal('kokoway-v2','T','// Each list'), categories=literal('kokoway-v2','C','const keys=')
const hp=literal('hanport','copy','const menu='),internet=literal('internet-v1','L','const iconPaths=')
const nav=read('locale-v2').split('const rows=`')[1].split('`')[0].split('\n').slice(0,3).map(row=>row.split('|'))
const directory=vm.runInNewContext(read('hp-directory-data')+';window.HPDirectory',{window:{}},{timeout:1000})
const pages={
 index:[['Life in Korea, made easier','한국 생활을 더 쉽게','Sống ở Hàn Quốc dễ dàng hơn'],hp.desc],
 jobs:[hp.work,['Find job listings by region and check visa eligibility, pay and hours with the employer.','지역별 채용 정보를 찾고 고용주에게 체류 자격과 급여, 근무 시간을 확인하세요.','Tìm việc theo khu vực và xác nhận visa, lương và giờ làm với nhà tuyển dụng.']],
 club:[['Local clubs in Korea','지역 모임 찾기','Câu lạc bộ tại Hàn Quốc'],['Explore language exchanges, sports and local gatherings. Check the meeting place and time before joining.','언어 교환과 운동, 취미 모임을 찾아 참여 전에 장소와 시간을 확인하세요.','Tìm nhóm trao đổi ngôn ngữ, thể thao và sở thích. Xem địa điểm và giờ trước khi tham gia.']],
 quest:[['Korean Quest','한국어 퀘스트','Nhiệm vụ tiếng Hàn'],['Practice everyday Korean in short lessons and track your progress on this device.','짧은 학습으로 생활 한국어를 연습하고 이 기기에서 학습 진도를 확인하세요.','Luyện tiếng Hàn hằng ngày qua bài học ngắn và xem tiến độ trên thiết bị này.']],
 market:[['Secondhand market in Korea','한국 중고장터','Chợ đồ cũ tại Hàn Quốc'],['Browse local secondhand items. Inspect the condition and arrange a safe public meeting place.','근처 중고 물건을 찾고 상태를 확인한 후 공개된 장소에서 안전하게 거래하세요.','Tìm đồ cũ gần bạn. Kiểm tra tình trạng và chọn nơi công cộng an toàn để gặp mặt.']],
 today:[['Today in Korea','오늘의 한국 생활','Hôm nay ở Hàn Quốc'],['Browse daily tips, local offers and new posts for life in Korea. Check dates before visiting.','생활 팁, 지역 혜택과 새 소식을 확인하세요. 방문 전 이용 기간을 확인하세요.','Xem mẹo sinh hoạt, ưu đãi địa phương và tin mới. Kiểm tra thời hạn trước khi đến.']],
 community:[['Local community in Korea','한국 지역 커뮤니티','Cộng đồng tại Hàn Quốc'],['Ask residents about local services and exchange practical tips without disclosing private information.','개인정보를 공개하지 않고 주변 생활 서비스에 대해 질문하고 경험을 나누세요.','Hỏi cư dân về dịch vụ địa phương và chia sẻ kinh nghiệm mà không tiết lộ thông tin riêng.']],
 business:[['Partner with HANPORT','기업 제휴 안내','Hợp tác với HANPORT'],['Introduce your services to international residents. Prepare your service areas and supported languages.','외국인 고객에게 서비스를 소개하세요. 제공 지역과 상담 가능 언어를 준비하세요.','Giới thiệu dịch vụ đến cư dân nước ngoài. Chuẩn bị khu vực phục vụ và ngôn ngữ hỗ trợ.']],
 explore:[['Explore Korea', '한국 여행과 체험','Khám phá Hàn Quốc'],['Plan attractions, accommodation and activities. Confirm opening times and prices with the venue.','볼거리와 숙소, 체험을 찾고 방문 전 운영 시간과 요금을 확인하세요.','Lên kế hoạch tham quan, lưu trú và trải nghiệm. Xác nhận giờ mở cửa và giá với địa điểm.']],
 'life-plan':[['My Korea life plan','나의 정착 준비','Kế hoạch định cư'],['Organize registration, identity verification, mobile service and housing in a personal checklist.','외국인 등록, 본인 인증, 휴대폰과 주거 준비를 체크리스트로 관리하세요.','Theo dõi đăng ký cư trú, xác minh danh tính, điện thoại và nhà ở trong danh sách cá nhân.']],
 welcome:[['Welcome Pack','정착 패키지','Gói định cư'],['Group the services you need when arriving in Korea and prepare a consultation request.','한국 도착 후 필요한 생활 서비스를 묶어 상담 신청을 준비하세요.','Chọn các dịch vụ cần khi đến Hàn Quốc và chuẩn bị yêu cầu tư vấn.']],
 compare:[['Compare offers','제휴 상품 비교','So sánh dịch vụ'],['Compare service terms, coverage and fees. Ask each provider for a final quote.','제공 조건과 서비스 지역, 요금을 비교한 뒤 업체에 최종 견적을 확인하세요.','So sánh điều kiện, khu vực và chi phí. Hỏi từng nhà cung cấp về báo giá cuối cùng.']],
 daily:[['Everyday essentials','생활 편의 서비스','Tiện ích hằng ngày'],['Find hospitals, pharmacies, public transport, banking, language education and food in Korea.','병원·약국, 대중교통, 은행, 한국어 교육과 식품 정보를 찾아보세요.','Tìm bệnh viện, nhà thuốc, giao thông, ngân hàng, lớp tiếng Hàn và thực phẩm.']],
 terms:[names.terms,['Review member responsibilities, posting rules, provider transactions and dispute procedures.','회원의 책임과 게시물 운영 기준, 제휴업체 거래 및 분쟁 처리 절차를 확인하세요.','Xem trách nhiệm thành viên, quy tắc đăng bài, giao dịch và giải quyết tranh chấp.']],
 privacy:[names.privacy,['Read how HANPORT handles consultation data and how to request access or deletion.','상담 자료 처리와 보유 기간, 열람 및 삭제 요청 방법을 안내합니다.','Tìm hiểu việc xử lý dữ liệu tư vấn, thời hạn lưu và cách yêu cầu truy cập hoặc xóa.']]
}
for(const c of categories)pages['services/'+c.id]=[c.n,c.d,c.checks]
pages['services/internet'][0]=['Home internet and TV in Korea','한국 인터넷·TV 설치 안내','Lắp internet và truyền hình tại Hàn Quốc']
export const paths=Object.keys(pages)
export const route=(page,i)=> (i?'/'+languages[i]:'')+(page==='index'?'':'/'+page)||'/'
function alternates(page){
 return [...languages,'x-default'].map((lang,i)=>[lang,origin+route(page,i%3)])
}
export function sitemap(date){
 const urls=paths.flatMap(page=>languages.map((_,i)=>`<url><loc>${origin+route(page,i)}</loc><lastmod>${date}</lastmod>${alternates(page).map(([l,url])=>`<xhtml:link rel="alternate" hreflang="${l}" href="${url}"/>`).join('')}</url>`))
 return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+urls.join('\n')+'\n</urlset>'
}
export function render($,page,i){
 const lang=languages[i],url=origin+route(page,i),[titles,descs,checks]=pages[page],title=titles[i]+' | HANPORT',desc=descs[i]
 $('html').attr({lang,'data-hp-route':route(page,0)})
 $('title').text(title)
 $('meta[name=description],meta[name=robots],link[rel=canonical],noscript,meta[property^="og:"],meta[name^="twitter:"],script[type="application/ld+json"]').remove()
 const head=$('head')
 for(const [key,content] of Object.entries({description:desc,robots:'index,follow','og:title':title,'og:type':'website','og:site_name':'HANPORT','og:description':desc,'og:url':url,'og:image':origin+'/assets/hanport-share.png','og:image:width':1200,'og:image:height':630,'og:image:alt':'HANPORT','og:locale':locales[i],'twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':origin+'/assets/hanport-share.png'}))head.append($('<meta>').attr({[key.startsWith('og:')?'property':'name']:key,content:String(content)}))
 for(const loc of locales.filter(l=>l!==locales[i]))head.append(`<meta property="og:locale:alternate" content="${loc}">`)
 head.append(`<link rel="canonical" href="${url}">`)
 for(const [l,href] of alternates(page))head.append(`<link rel="alternate" hreflang="${l}" href="${href}">`)
 const graph=[{'@type':'Organization',name:'HANPORT',url:origin+'/',logo:origin+'/assets/hanport.svg'},{'@type':'WebSite',name:'HANPORT',url:origin+'/',inLanguage:languages,potentialAction:{'@type':'SearchAction',target:origin+route('index',i)+'?q={search_term_string}','query-input':'required name=search_term_string'}}]
 head.append('<script type="application/ld+json">'+JSON.stringify({'@context':'https://schema.org','@graph':graph})+'</script>')
 if(page==='index'||page==='services/internet'){
  $('[data-t]').each((_,e)=>{
   const k=e.attribs['data-t'],v=page==='index'?T[lang][k]:internet[k]?.[i]
   if(v)$(e).text(v)
  })
  $('[data-hp]').each((_,e)=>$(e).text(hp[e.attribs['data-hp']][i]))
  $('[data-kw-locale]').each((_,e)=>$(e).text(nav[i][({market:6,jobs:17,community:21})[e.attribs['data-kw-locale']]]))
  $('#search').attr({placeholder:hp.search[i],'aria-label':hp.search[i],name:'q'})
  $('#home h1').text(hp.title[i].split('|')[0]).append($('<span>').text(hp.title[i].split('|')[1]))
  if(page==='index'){
   for(const [id,target] of [['recent','welcome'],['settle','services/home'],['work','jobs']]){
    $('#journeys').append($('<a class="journey">').attr('href',route(target,i)).append($('<strong>').text(T[lang][id]),$('<small>').text(T[lang][id+'Sub'])))
   }
   for(const n of [1,2,3])$('#steps').append($('<div class="step">').append($('<strong>').text(T[lang]['step'+n]),$('<p>').text(T[lang]['step'+n+'d'])))
   $('#cq-home,#today-home,#daily-home,#life-home').each((_,e)=>{
    const keys={'cq-home':['quest','club'],'today-home':['today'],'daily-home':['daily'],'life-home':['life-plan']}[e.attribs.id]
    for(const key of keys)$(e).append($('<a>').attr('href',route(key,i)).text(pages[key][0][i]))
   })
  }
  if(page==='index'){
   $('[data-hp-home-title]').text(['Start here','여기서 시작하세요','Bắt đầu tại đây'][i])
   $('[data-hp-home-all]').text(['All 19 services','전체 서비스 19개','Tất cả 19 dịch vụ'][i])
   $('[data-hp-home-category]').each((_,e)=>$(e).text(directory.data[$(e).attr('data-hp-home-category')].title[i]))
   $('#hp-privacy-link').text(names.privacy[i]).attr('href',route('privacy',i))
   const bar=$('<nav class="hp-directory-bar" data-no-bilingual><div class="hp-directory-inner"><a href="#services" class="hp-dir-open"><span aria-hidden="true" class="hp-dir-grid-icon">☷</span><span></span><span aria-hidden="true" class="hp-dir-chevron">⌄</span></a><div class="hp-dir-mainlinks"></div></div></nav>')
   const title=['All services','전체 서비스','Tất cả dịch vụ'][i]
   bar.attr({'aria-label':title,lang}).find('.hp-dir-open span').eq(1).text(title)
   for(const id of ['internet','mobile','rental','moving','home','jobs','shopping','community','travel']){
    bar.find('.hp-dir-mainlinks').append($('<a class="hp-dir-mainlink">').attr('href',directory.path(id)).text(directory.data[id].title[i]))
   }
   $('header').first().after(bar)
   const grid=$('#categories').empty().attr('data-hp-home-locale',lang)
   for(const [id,d] of Object.entries(directory.data)){
    const href=directory.path(id)
    grid.append($('<a class="category hp-home-category">').attr('href',href)
      .append($('<img class="hp-home-category-image" alt="" width="48" height="48" loading="lazy" decoding="async">').attr('src','/assets/'+d.icon),$('<strong>').text(d.title[i])))
   }
  }else for(const c of categories)$('#categories').append($('<a class="category">').attr('href',route('services/'+c.id,i)).text(c.n[i]))
 }else if(!names[page]){
  const intro=$('<article class="hp-policy hp-pre">')
  intro.append($('<h1>').text(titles[i]),$('<p>').text(desc))
  if(checks)intro.append($('<ul>').append(checks.map(row=>$('<li>').text(row[i]))))
  intro.append($('<a>').attr('href',route('index',i)).text('HANPORT'),$('<a>').attr('href',route('daily',i)).text(pages.daily[0][i]),$('<a>').attr('href',route('life-plan',i)).text(pages['life-plan'][0][i]))
  if(page==='club'){
   $('#hp-social-root').before($('<h1 class="hp-wrap">').text(titles[i])).empty().append($('<p>').text(desc))
   $('#cq-root').empty()
   return
  }
  $('#hp-daily-cycle,#hp-notice-root,#hp-social-root').empty()
  const root=$('#app,#kw-hub-content,#community-app,#growth-app,#travel-app,#daily-app,#life-app,#cq-root,#today-root').first()
  if(!root.length)throw Error(page)
  root.empty().append(intro)
 }
}
