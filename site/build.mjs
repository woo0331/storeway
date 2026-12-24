import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {transformSync} from 'esbuild'
import {load} from 'cheerio'
import {imageSize} from 'image-size'
import {policy,footer} from './legal.mjs'

const read=f=>fs.readFileSync(f,'utf8')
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
const media=s=>s.replace(/\/assets\/[a-zA-Z0-9_./-]+\.(webp|svg|png|jpe?g|woff2)\b/g,m=>files.get(m)||m)
function bundle($,home){
 for(const ext of ['css','js']){
  const css=ext==='css', els=$(css?'link[rel="stylesheet"]':'script[src]')
  const sources=els.map((_,el)=>$(el).attr(css?'href':'src')).get()
  const key=JSON.stringify([ext,...sources])
  if(!outputs.has(key)){
   let parts=sources.map(src=>{
    let raw=read('public'+src)
    if(css)raw=raw.replace(/url\(['"]?([^'")]+)['"]?\)/g,(match,url)=>url.startsWith('data:')||url.includes(':')?match:'url("'+path.posix.resolve(path.dirname(src),url)+'")')
    return raw
   })
   if(css)parts.push(read('site/base.css'))
   if(home&&!css)parts.unshift('window.hpMedia='+JSON.stringify(Object.fromEntries([...files].filter(([k])=>/^\/assets\/(editorial|journey)-/.test(k)).map(([k,v])=>[k.slice(8),v]))))
   const raw=parts.join(css?'\n':'\n;\n')
   // Preserve cross-script globals and independent page scripts outside the home entry.
   if(!css&&!home)continue
   const code=transformSync(media(raw),{loader:ext,minifyWhitespace:true,minifySyntax:css,charset:'utf8',legalComments:'inline'}).code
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
 const $=load(read('public/'+file))
 if(page==='terms')$('body').append(policy(page,0,''))
 if(page==='privacy')$('body').prepend(policy(page,0,''))
 $('body').append(footer(0,''))
 images($)
 bundle($,page==='index')
 fs.writeFileSync('dist/'+file,media($.html()))
}
