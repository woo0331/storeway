// Loaded before the original language packs. An explicit localized path wins.
(()=>{
 const html=document.documentElement, path=html.dataset.hpRoute, lang=html.lang
 const routes=new Set(ROUTES)
 const pageTitle=document.title
 const languages=['en','ko','vi']
 const prefix=code=>code==='en'?'':'/'+code
 const local=(code,p)=>prefix(code)+(p==='/'?'':p)||'/'
 if(!path)return
 try{
  const old=JSON.parse(localStorage.getItem('kokoway.locale.v2'))
  if(lang!=='en'||!old||languages.includes(old)){
   localStorage.setItem('kokoway.lang.v1',JSON.stringify(lang))
   localStorage.setItem('kokoway.locale.v2',JSON.stringify(lang))
  }
 }catch{}
 window.hpChangeLanguage=code=>{
  const dest=local(languages.includes(code)?code:'en',path)
  if(dest===location.pathname)return false
  location.assign(dest+location.search+location.hash)
  return true
 }
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]')
  if(!a||a.target||event.defaultPrevented||event.ctrlKey||event.metaKey||event.shiftKey||a.hreflang||lang==='en'||!a.getAttribute('href').startsWith('/'))return
  const u=new URL(a.href)
  if(u.origin!==location.origin||!routes.has(u.pathname))return
  event.preventDefault()
  location.assign(local(lang,u.pathname)+u.search+u.hash)
 })
 window.addEventListener('pageshow',e=>{
  if(e.persisted&&document.documentElement.lang!==lang)location.reload()
 })
 document.addEventListener('DOMContentLoaded',()=>{
  document.title=pageTitle
  const q=new URLSearchParams(location.search).get('q')
  if(path==='/'&&q&&document.querySelector('#search')){
   document.querySelector('#search').value=q.slice(0,150)
   document.querySelector('#search-form').requestSubmit()
  }
 })
})();
