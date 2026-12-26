"use strict";
(()=>{
 const d={date:"",time:"",destination:"",home:"",access:"",arrival:""};
 const draftKey="hp.moving.draft.v1";
 try{const saved=JSON.parse(sessionStorage.getItem(draftKey)||"{}");for(const k of Object.keys(d))if(typeof saved[k]==="string")d[k]=saved[k]}catch{}
 const persist=()=>{try{sessionStorage.setItem(draftKey,JSON.stringify(d))}catch{}};
 const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const fields={
  time:{label:["Preferred time (KST)","희망 시간 (한국 시간)","Giờ mong muốn (giờ Hàn Quốc)"],options:{morning:["Morning","오전","Buổi sáng"],afternoon:["Afternoon","오후","Buổi chiều"],evening:["Evening","저녁","Buổi tối"]}},
  home:{label:["Home size","주거·짐 규모","Quy mô nhà và đồ đạc"],options:{studio:["Studio / one room","원룸","Phòng studio"],two:["Two rooms","투룸","Hai phòng"],family:["Three or more rooms","쓰리룸 이상","Từ ba phòng"],few:["A few boxes / items","소량 짐","Ít thùng hoặc đồ"],office:["Office / shop","사무실·상가","Văn phòng / cửa hàng"]}},
  access:{label:["Pickup access","출발지 운반 환경","Điều kiện vận chuyển nơi đi"],options:{elevator:["Elevator","엘리베이터 있음","Có thang máy"],stairs:["Stairs","계단 이용","Cầu thang bộ"],lift:["Furniture lift needed","사다리차 필요","Cần xe nâng"]}},
  arrival:{label:["Destination access","도착지 운반 환경","Điều kiện vận chuyển nơi đến"],options:{elevator:["Elevator","엘리베이터 있음","Có thang máy"],stairs:["Stairs","계단 이용","Cầu thang bộ"],lift:["Furniture lift needed","사다리차 필요","Cần xe nâng"]}}
 };
 const tod=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Seoul",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
 const validDate=s=>s===""||(/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>=tod()&&s<="2099-12-31"&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s);
 let regionMap={},translate=null;
 const t=(trip,T)=>{const lang=window.KokoLocale?.current()?.code||document.documentElement.lang;const out=window.HPMovingLocales?.get(trip[0],lang)||T(trip);return out===trip[0]&&window.KokoLocale?.current()?.code==="ko"?trip[1]:out};
 const labels={date:["Preferred moving / cleaning date","이사·청소 희망일","Ngày chuyển nhà / dọn dẹp mong muốn"],destination:["Destination region","도착 지역","Khu vực đến"],optional:["Not sure / flexible","미정·조율 가능","Chưa rõ / linh hoạt"],hint:["Choose a date or leave it open. Availability and final quote are confirmed later through HANPORT.","희망 날짜를 선택하거나 비워두세요. 실제 가능 일정과 최종 견적은 한포트를 통해 확인합니다.","Chọn ngày hoặc để trống. Lịch trống và báo giá cuối sẽ được HANPORT xác nhận sau."],more:["Home and access details (optional)","짐·운반 조건 (선택)","Đồ đạc và điều kiện vận chuyển (không bắt buộc)"],how:["HANPORT consultation → provider checks schedule and quote → customer agrees → HANPORT confirms","한포트 상담 → 업체 일정·견적 확인 → 고객 동의 → 한포트 예약확정","Tư vấn HANPORT → đơn vị kiểm tra lịch và báo giá → khách đồng ý → HANPORT xác nhận"]};
 const choose=(k,lab,opts,T)=>'<label class="hp-moving-field"><span>'+E(t(lab,T))+'</span><select data-hp-moving="'+k+'"><option value="">'+E(t(labels.optional,T))+'</option>'+Object.entries(opts).map(([id,n])=>'<option value="'+E(id)+'"'+(d[k]===id?" selected":"")+'>'+E(t(n,T))+'</option>').join("")+'</select></label>';
 function render({T,regions,clean=false}){
  regionMap=regions;translate=T;try{if(!validDate(d.date))d.date=""}catch{d.date=""}if(d.destination&&!Object.hasOwn(regions,d.destination))d.destination="";for(const [k,f] of Object.entries(fields))if(d[k]&&!Object.hasOwn(f.options,d[k]))d[k]="";
  const destinations=Object.fromEntries(Object.entries(regions).filter(([k])=>k!=="all"));
  const locale=window.KokoLocale?.current()?.code||document.documentElement.lang;
  return '<div class="hp-moving-flow" lang="'+E(locale)+'" dir="'+(["ar","ur"].includes(locale)?"rtl":"ltr")+'" data-no-bilingual><div class="hp-moving-grid"><label class="hp-moving-field"><span>'+E(t(labels.date,T))+'</span><input aria-describedby="hp-moving-date-note" data-hp-moving="date" type="date" min="'+tod()+'" max="2099-12-31" value="'+E(d.date)+'"></label>'+choose("time",fields.time.label,fields.time.options,T)+choose("destination",labels.destination,destinations,T)+'</div><p id="hp-moving-date-note" class="hp-moving-note">'+E(t(labels.hint,T))+'</p><details class="hp-moving-more"'+(d.home||d.access||(!clean&&d.arrival)?" open":"")+'><summary>'+E(t(labels.more,T))+'</summary><div class="hp-moving-grid">'+choose("home",fields.home.label,fields.home.options,T)+choose("access",fields.access.label,fields.access.options,T)+choose("arrival",fields.arrival.label,fields.arrival.options,T)+'</div></details><p class="hp-moving-process">'+E(t(labels.how,T))+'</p></div>';
 }
 function capture(box,report=true){for(const el of box.querySelectorAll("[data-hp-moving]")){const k=el.dataset.hpMoving;if(!Object.hasOwn(d,k))continue;if(k==="date"){try{if(!validDate(el.value)||!el.checkValidity()){if(report)el.reportValidity();return false}}catch{if(report)el.reportValidity();return false}d.date=el.value}else if(k==="destination"){if(el.value&&!Object.hasOwn(regionMap,el.value))return false;d[k]=el.value}else{if(el.value&&!Object.hasOwn(fields[k].options,el.value))return false;d[k]=el.value}}persist();return true}
 function lines(clean=false){
  const bi=a=>{const local=translate?t(a,translate):a[0];return a[1]===local?a[1]:a[1]+" / "+local};
  return [bi(labels.date)+": "+(d.date||bi(labels.optional)), ...Object.entries(fields).filter(([k])=>d[k]&&(!clean||k!=="arrival")).map(([k,f])=>bi(f.label)+": "+bi(f.options[d[k]])),...(!clean&&d.destination&&regionMap[d.destination]?[bi(labels.destination)+": "+bi(regionMap[d.destination])]:[])];
 }
 document.addEventListener("input",e=>{const el=e.target;if(el.matches?.("[data-hp-moving]")){const box=el.closest("#kw-fit");if(box)capture(box,false)}});
 function setClean(box,clean){for(const k of ["destination","arrival"]){const el=box.querySelector('[data-hp-moving="'+k+'"]');if(el){el.disabled=clean;const label=el.closest("label"),wrap=label?.closest(".hp-choice-field");if(wrap){wrap.hidden=clean;label.hidden=false}else if(label)label.hidden=clean}}}
 window.HPMovingFlow={render,capture,lines,setClean,reset(){for(const k of Object.keys(d))d[k]="";try{sessionStorage.removeItem(draftKey)}catch{}}};
})();
