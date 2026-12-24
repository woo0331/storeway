// Validate the actual deployable files, independent of live APIs and private data.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {load} from 'cheerio'
import {createHash} from 'node:crypto'
import {paths,languages,route} from './seo.mjs'

const origin='https://storeway.co.kr'
const read=f=>fs.readFileSync('dist/'+f,'utf8')
const map=load(read('sitemap.xml'),{xml:true})
const urls=map('loc').map((_,el)=>map(el).text()).get()
assert.equal(new Set(urls).size,paths.length*languages.length)
assert.equal(map('lastmod').length,urls.length)
assert.equal(map('xhtml\\:link').length,urls.length*4)
assert(read('robots.txt').includes(origin+'/sitemap.xml'))
const titles=new Set(), descriptions=new Set()
for(const page of paths)for(const [i,lang] of languages.entries()){
 const pathname=route(page,i),url=origin+pathname
 assert(urls.includes(url),url)
 const $=load(read((pathname==='/'?'index':pathname.slice(1))+'.html'))
 assert.equal($('html').attr('lang'),lang)
 assert.equal($('link[rel=canonical]').attr('href'),url)
 assert.equal($('link[hreflang]').length,4)
 assert.equal($('meta[name=robots]').attr('content'),'index,follow')
 assert.equal($('meta[property="og:url"]').attr('content'),url)
 assert.equal($('meta[name="twitter:card"]').attr('content'),'summary_large_image')
 assert.equal($('h1').length,1,url)
 assert($('h1').text().trim(),url)
 assert.equal(JSON.parse($('script[type="application/ld+json"]').text())['@graph'].length,2)
 titles.add($('title').text())
 descriptions.add($('meta[name=description]').attr('content'))
 if(page==='index'){
  assert.equal($('script[src]').length,1)
  assert.equal($('link[rel=stylesheet]').length,1)
  assert.equal($('.hp-pop nav a').length,4)
  assert.equal($('#categories a').length,19)
 }
}
assert.equal(titles.size,urls.length)
assert.equal(descriptions.size,urls.length)
const html=fs.readdirSync('dist',{recursive:true}).filter(k=>k.endsWith('.html'))
for(const f of html){
 const $=load(read(f))
 for(const el of $('a[href],script[src],link[rel=stylesheet],img[src],link[rel=preload]').toArray()){
  const ref=el.attribs.src||el.attribs.href||''
  if(!ref.startsWith('/')||ref.startsWith('//'))continue
  const target='dist'+new URL(ref,origin).pathname
  assert(target==='dist/'||fs.existsSync(target+'.html')||(fs.existsSync(target)&&fs.statSync(target).isFile()),f+' broken internal link '+ref)
 }
 assert.equal($('.hp-legal a').length,2,f)
 assert.equal($('.hp-legal a strong').length,1,f)
 assert(!/kokoway/i.test($('body').text()),f)
 for(const ref of read(f).match(/\/assets\/built\/[\w.-]+/g)||[])assert(fs.existsSync('dist'+ref),ref)
}
for(const f of fs.readdirSync('dist/assets/built')){
 const hash=createHash('sha256').update(fs.readFileSync('dist/assets/built/'+f)).digest('hex').slice(0,16)
 assert(f.includes('.'+hash+'.'),f)
}
for(const f of ['pass','talk','account']){
 assert(!urls.includes(origin+'/'+f))
 assert.match(read(f+'.html'),/noindex/)
}
console.log('PASS:',urls.length,'localized URLs,',html.length,'footers, metadata, sitemap and asset hashes')
