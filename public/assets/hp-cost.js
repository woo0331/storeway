(()=>{
 const f=document.querySelector('#hp-cost')
 if(!f)return
 const lang=document.documentElement.lang
 const money=new Intl.NumberFormat(lang,{style:'currency',currency:'KRW',maximumFractionDigits:0})
 const update=()=>{
  const total=id=>f.elements.months.valueAsNumber*f.elements['monthly'+id].valueAsNumber+f.elements['extra'+id].valueAsNumber
  const a=total('A'),b=total('B')
  const diff=({ko:'차액',vi:'Chênh lệch'})[lang]||'Difference'
  f.querySelector('output').value=f.matches(':valid')?'A '+money.format(a)+' · B '+money.format(b)+' · '+diff+' '+money.format(Math.abs(a-b)):''
 }
 f.addEventListener('submit',e=>e.preventDefault())
 f.addEventListener('input',update)
 window.addEventListener('pageshow',update)
})()
