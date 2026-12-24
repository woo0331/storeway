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
  const preferred=old||JSON.parse(localStorage.getItem('kokoway.lang.v1'))||navigator.language.split('-')[0]
  const hint=new URLSearchParams(location.search).get('lang_hint')
  const campaign=path==='/welcome'&&languages.includes(hint)
  const choice=campaign?hint:preferred
  if(lang==='en'&&['ko','vi'].includes(choice)){
   location.replace(local(choice,path)+location.search+location.hash)
   return
  }
  if(lang!=='en'||languages.includes(preferred)||campaign){
   localStorage.setItem('kokoway.lang.v1',JSON.stringify(lang))
   localStorage.setItem('kokoway.locale.v2',JSON.stringify(lang))
  }
 }catch{}
 window.hpChangeLanguage=code=>{
  const dest=local(languages.includes(code)?code:'en',path)
  if(dest===location.pathname)return false
  const params=new URLSearchParams(location.search)
  if(path==='/welcome'&&params.has('lang_hint'))params.set('lang_hint',code)
  location.assign(dest+(params.size?'?'+params:'')+location.hash)
  return true
 }
 document.addEventListener('click',event=>{
  const a=event.target.closest('a[href]')
  if(a?.hreflang&&languages.includes(a.hreflang)&&a.origin===location.origin){
   try{for(const key of ['kokoway.lang.v1','kokoway.locale.v2'])localStorage.setItem(key,JSON.stringify(a.hreflang))}catch{}
   return
  }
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
   document.querySelector('#search').value=q.slice(0,80)
   document.querySelector('#search-form').requestSubmit()
  }
 })
})();
