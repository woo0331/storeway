(()=>{
 const update=()=>{
  const lang=document.documentElement.lang
  const copy={ko:['이용약관','개인정보처리방침'],vi:['Điều khoản sử dụng','Chính sách quyền riêng tư']}[lang]
  document.querySelectorAll('.hp-legal a').forEach((a,i)=>{
   a.href=(copy?'/'+lang:'')+(i?'/privacy':'/terms')
   const label=copy||['Terms of use','Privacy policy']
   if(a.textContent!==label[i])(a.firstElementChild||a).textContent=label[i]
  })
 }
 document.addEventListener('kw:locale',update)
 window.addEventListener('pageshow',update)
 update()
})()
