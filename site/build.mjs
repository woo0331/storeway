import {guide} from './guide.mjs'
import sharp from 'sharp'
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {transformSync} from 'esbuild'
import {load} from 'cheerio'
import {imageSize} from 'image-size'
import {render,paths,route,languages,sitemap} from './seo.mjs'
import {policy,footer} from './legal.mjs'

const read=f=>fs.readFileSync(f,'utf8')
if(fs.lstatSync('public').isSymbolicLink())throw Error('Build requires a real public directory')
fs.rmSync('dist',{recursive:true,force:true})
fs.cpSync('public','dist',{recursive:true})
fs.mkdirSync('dist/assets/built',{recursive:true})
const files=new Map(), sizes=new Map(), outputs=new Map()
function emit(name,ext,data){
 const hash=createHash('sha256').update(data).digest('hex').slice(0,16)
 const url='/assets/built/'+name+'.'+hash+'.'+ext
 if(!fs.existsSync('dist'+url))fs.writeFileSync('dist'+url,data)
 return url
}
for(const file of fs.readdirSync('public/assets',{recursive:true})){
 if(!/\.(webp|svg|png|jpe?g|woff2)$/i.test(file))continue
 const src='/assets/'+file, data=fs.readFileSync('public'+src)
 files.set(src,emit(path.parse(file).name,path.extname(file).slice(1),data))
 if(!file.endsWith('woff2'))sizes.set(src,imageSize(data))
}
// Smaller derivatives are only used for thumbnails and mobile. Keep full-size editorial art.
const thumbs=new Map()
for(const src of files.keys()){
 if(!/^\/assets\/(editorial-|hanport-seoul|journey-).*\.webp$/.test(src))continue
 const name=path.parse(src).name
 const thumb=await sharp('public'+src).resize({width:name.startsWith('journey-')?520:320,withoutEnlargement:true}).webp({quality:85}).toBuffer()
 thumbs.set(src,emit(name+'-small','webp',thumb))
}
// Preserve the original artwork at native density without downloading all 25 tiles above the fold.
const quickIcons={sim:'/assets/hanport-sim.svg'}
for(const [name,x,y] of [['home',4,0],['briefcase',1,1],['document',2,1]]){
 const tile=await sharp('public/assets/kw-3d-icons-v1.webp').extract({left:x*168,top:y*168,width:168,height:168}).webp({quality:92}).toBuffer()
 quickIcons[name]=emit('quick-'+name,'webp',tile)
}
const directoryIcons={}
for(const [,file] of read('public/assets/hp-directory-data.js').matchAll(/icon:"([a-z0-9-]+\.webp)"/g)){
 const data=await sharp('public/assets/'+file).resize(144,144,{fit:'cover',withoutEnlargement:true}).webp({quality:84}).toBuffer()
 directoryIcons[file]=emit('dir-'+path.parse(file).name,'webp',data)
}
if(Object.keys(directoryIcons).length!==19)throw Error("Incomplete directory art")
const mobileHero=emit('seoul-mobile','webp',await sharp('public/assets/hanport-seoul.webp').resize(1120).webp({quality:86}).toBuffer())
// Only the small landing-page tiles use this sprite. Keep the full source for detail pages.
const tileSheet=emit('tiles','webp',await sharp('public/assets/kw-3d-icons-v1.webp').resize(720).webp({quality:86,effort:5}).toBuffer())
const travelThumb=emit('travel-strip','webp',await sharp('public/assets/seoul-hero.webp').resize(960).webp({quality:79}).toBuffer())
const media=s=>s.replace(/\/assets\/[a-zA-Z0-9_./-]+\.(webp|svg|png|jpe?g|woff2)\b/g,m=>files.get(m)||m)
const routing=read('site/route.js').replace('ROUTES',JSON.stringify(paths.map(p=>route(p,0))))
const routeJS=emit('language','js',routing)
function bundle($,home){
 for(const ext of ['css','js']){
  const css=ext==='css', els=$(css?'link[rel="stylesheet"]':'script[src]')
  const sources=els.map((_,el)=>$(el).attr(css?'href':'src')).get()
  const key=JSON.stringify([ext,...sources])
  if(!outputs.has(key)){
   let parts=sources.map(src=>{
    let raw=read('public'+src)
    if(css)raw=raw.replace(/url\(['"]?([^'")]+)['"]?\)/g,(match,url)=>url.startsWith('data:')||url.includes(':')?match:'url("'+path.posix.resolve(path.dirname(src),url)+'")')
    if(home)raw=raw.replaceAll('/assets/kw-3d-icons-v1.webp',tileSheet).replaceAll('/assets/seoul-hero.webp',travelThumb)
    if(home&&css&&src.endsWith('/hanport.css')){
     const split=raw.indexOf('@media(max-width:760px)')
     if(split<0)throw Error('Missing mobile hero breakpoint')
     raw=raw.slice(0,split)+raw.slice(split).replaceAll('/assets/hanport-seoul.webp',mobileHero)
    }
    if(home&&!css&&src.endsWith('/quest-home-v1.js')){
     for(const [original,small] of thumbs)raw=raw.replaceAll(original,small)
    }
    if(home&&!css&&['daily-v1','hp-life-home','quest-home-v1'].includes(path.parse(src).name)){
     const target={'daily-v1':'daily-home','hp-life-home':'hp-life-home','quest-home-v1':'cq-home'}[path.parse(src).name]
     raw=`(()=>{
      const node=document.getElementById('${target}')
      const start=()=>{
${raw}
}
      if(!node||!window.IntersectionObserver){start();return}
      const observer=new IntersectionObserver(entries=>{
       if(entries.some(e=>e.isIntersecting)){observer.disconnect();start()}
      },{rootMargin:'480px'})
      observer.observe(node)
     })()`
    }
    return raw
   })
   if(css)parts.push(read('site/base.css'))
   if(home&&!css){
    const small=Object.fromEntries([...thumbs].map(([k,v])=>[k.slice(8),v]))
    const full=Object.fromEntries([...files].filter(([k])=>k.includes('/journey-')).map(([k,v])=>[k.slice(8),v]))
    parts.unshift('window.hpMedia='+JSON.stringify(small)+';if(!matchMedia("(max-width:830px)").matches)Object.assign(window.hpMedia,'+JSON.stringify(full)+')')
   }
   if(home&&!css)parts.unshift(routing,'window.hpDirectoryIcons='+JSON.stringify(directoryIcons))
   const raw=parts.join(css?'\n':'\n;\n')
   // Preserve cross-script globals and independent page scripts outside the home entry.
   if(!css&&!home){
    els.each((_,el)=>{
     const src=$(el).attr('src')
     $(el).attr('src',emit(path.parse(src).name,'js',media(read('public'+src))))
    })
    if($('html').attr('data-hp-route'))$('head').prepend('<script defer src="'+routeJS+'"></script>')
    continue
   }
   const code=transformSync(media(raw),{loader:ext,minifyWhitespace:true,minifySyntax:true,minifyIdentifiers:!css,charset:'utf8',legalComments:'inline'}).code
   outputs.set(key,emit(home?'home':'page',ext,code))
  }
  els.remove()
  const url=outputs.get(key)
  $('head').append(css?`<link rel="stylesheet" href="${url}">`:`<script defer src="${url}"></script>`)
 }
}
function images($){
 $('img').each((_,el)=>{
  const img=$(el),size=sizes.get(img.attr('src'))
  if(size&&!img.attr('width'))img.attr({width:String(size.width),height:String(size.height)})
  if(img.attr('alt')==null)img.attr('alt','')
  if(!img.closest('header,#home,.detail-hero').length)img.attr('loading','lazy')
 })
}
for(const file of fs.readdirSync('public',{recursive:true}).filter(f=>f.endsWith('.html'))){
 const page=file.replace(/\.html$/,'')
 for(const [i,lang] of (paths.includes(page)?languages:['en']).entries()){
  const $=load(read('public/'+file))
  const base=i?'/'+lang:''
  if(page==='terms'||page==='privacy'){
   if(page==='privacy'){
    $('body').wrapInner('<details class="hp-notices"></details>')
    $('.hp-notices').prepend('<summary>'+['Additional service notices','서비스별 상세 안내','Thông báo bổ sung'][i]+'</summary>')
   }
   $('body').prepend(policy(page,i,base))
  }
  if(paths.includes(page))render($,page,i)
  if(paths.includes(page)||['request','inbox','conversation'].includes(page)){
   $('[src$="/bilingual-v1.js"],[src$="/bilingual-data-v1.js"],[href$="/bilingual-v1.css"]').remove()
   const singles={
    'Existing guest gatherings · 기존 비회원 모임':['Guest gatherings','비회원 모임','Buổi gặp mặt dành cho khách'],
    'Reviewed partner listings · 기존 입점업체 검수 상품':['Reviewed partner listings','검수한 제휴 상품','Sản phẩm đối tác đã kiểm duyệt'],
    'Neighbourhood discussion · 우리 동네 게시판 · Thảo luận khu phố':['Neighborhood discussion','우리 동네 게시판','Thảo luận khu phố'],
    'MY KOREA LIFE · 개인 생활 관리':['My Korea life','개인 생활 관리','Cuộc sống của tôi tại Hàn Quốc'],
    'Privacy · 개인정보':['Privacy policy','개인정보처리방침','Chính sách quyền riêng tư']
   }
   $('summary,a').each((_,el)=>{
    const key=$(el).text().trim()
    if(Object.hasOwn(singles,key))$(el).text(singles[key][i])
   })
   const labels={club:['Club','모임','Câu lạc bộ'],quest:['Korean Quest','한국어 학습','Học tiếng Hàn'],today:['Today','오늘의 한국 생활','Hôm nay']}
   for(const [slug,copy] of Object.entries(labels)){
    $('a[href="/'+slug+'"]').each((_,a)=>{if(!$(a).children().length&&/[가-힣]/.test($(a).text()))$(a).text(copy[i])})
   }
  }
  if(page==='index'&&!i){
   for(const [name,value] of [['google-site-verification',process.env.GOOGLE_SITE_VERIFICATION],['naver-site-verification',process.env.NAVER_SITE_VERIFICATION]]){
    if(value&&/^[a-zA-Z0-9_-]+$/.test(value))$('<meta>').attr({name,content:value}).appendTo('head')
   }
  }
  guide($,page,i,base)
  $('body').append(footer(i,base))
  if(['request','inbox','conversation'].includes(page)){
   $('head').append('<script defer src="/assets/hp-notices.js"></script>')
  }
  images($)
  if(page==='index'){
   $('#categories img').attr('fetchpriority','low').each((_,img)=>$(img).attr('src',directoryIcons[path.basename(img.attribs.src)]))
   $('.hp-home-priority i[data-icon]').each((_,icon)=>{
    const src=quickIcons[icon.attribs['data-icon']]
    if(!src)throw Error('Missing shortcut art')
    $(icon).append($('<img class="hp-quick-icon" width="54" height="54" alt="">').attr('src',src))
   })
   $('head').append('<link rel="preload" href="/assets/fonts/inter-latin-wght-normal.woff2" as="font" media="(min-width:761px)" type="font/woff2" crossorigin>')
   const ui=(selector,copy)=>$(selector).text(copy[i])
   ui('.skip',['Skip to content','본문으로 건너뛰기','Chuyển đến nội dung'])
   ui('#cq-bottom-quest',['Korean','한국어','Tiếng Hàn'])
   ui('#cq-bottom-club',['Club','모임','Nhóm'])
   $('#hp-menu summary').attr('aria-label',['Menu','메뉴','Trình đơn'][i])
   $('.hp-logo').attr('aria-label',['HANPORT home','한포트 홈','Trang chủ HANPORT'][i])
   $('#language').attr('aria-label',['Language','언어','Ngôn ngữ'][i])
   $('#search-form').attr({action:i?'/'+lang:'/',method:'get'})
   const preload=$('link[rel=preload][as=image]').attr('fetchpriority','high')
   preload.attr('media','(min-width:761px)').after(preload.clone().attr({media:'(max-width:760px)',href:mobileHero}))
   $('.hp-feed img').each((_,img)=>$(img).attr('src',thumbs.get(img.attribs.src)))
  }
  bundle($,page==='index')
  if(page==='index'){
   const css=$('link[rel=stylesheet]')
   const script=$('script[src]')
   css.before('<link rel="preload" as="style" href="'+css.attr('href')+'">')
   script.attr('fetchpriority','high')
  }
  const dest='dist/'+(i?lang+(page==='index'?'.html':'/'+file):file)
  fs.mkdirSync(path.dirname(dest),{recursive:true})
  fs.writeFileSync(dest,media($.html()))
 }
}
fs.writeFileSync('dist/sitemap.xml',sitemap(new Date().toISOString().slice(0,10)))
fs.cpSync('gateway','dist/gateway',{recursive:true})
