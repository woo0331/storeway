"use strict";
(()=>{
  const page=document.querySelector("#preview-page"),size=document.querySelector("#preview-size"),frame=document.querySelector("#preview-frame"),open=document.querySelector("#preview-open");
  if(!page||!size||!frame||!open)return;
  function route(){const value=page.value;if([...page.options].some(o=>o.value===value)){frame.src=value;open.href=value}}
  function resize(){const width=Number(size.value);if([320,390,430,768,1440].includes(width)){frame.style.width=width+"px";frame.style.height=(width>=768?900:844)+"px";frame.style.borderRadius=width>=768?"14px":"24px"}}
  page.addEventListener("change",route);size.addEventListener("change",resize);resize();
})();
