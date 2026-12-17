window.StoreMarketing=(()=>{
  "use strict";
  let key="storeway.marketing.v1", $=id=>document.getElementById("mk-"+id);
  const h=x=>String(x??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
  const won=n=>Math.round(n).toLocaleString("ko-KR")+"원";
  const today=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
  const add=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10);
  const day=d=>d.slice(5).replace("-","/")+" ("+"일월화수목금토"[new Date(d).getUTCDay()]+")";
  const goals=["신규 고객","한산한 시간대","단골·재방문","예약·문의","신상품 홍보"];
  // 손으로 작성한 소규모 한국어 학습 문장. 문자 단위 multinomial Naive Bayes.
  const corpus=[
    ["처음 오는 신규 손님을 늘리고 싶어요","동네 사람들에게 오픈한 가게를 알리고 싶어","검색 노출과 방문자가 부족해요","신규 고객 유입이 필요하고 인지도가 낮아"],
    ["평일 저녁에 손님이 너무 없어요","오후에 한산하고 점심 매출이 부족해요","비는 시간에 손님을 늘리고 싶어요","주중 오전이 너무 한가해요"],
    ["한 번 온 고객이 다시 오게 하고 싶어","단골 고객 재방문을 늘리고 싶어요","기존 손님 재구매가 없어요","재방문율이 낮고 단골이 부족해요"],
    ["예약 문의가 들어오면 좋겠어요","상담 신청 전화가 없어요","방문 예약 전환을 높이고 싶어요","문의와 상담 건수를 늘려줘"],
    ["새로 나온 신메뉴를 홍보하고 싶어요","신상품 판매를 늘리고 싶어","신제품 출시 소식을 알려줘","시즌 한정 메뉴를 소개하고 싶어요"]
  ];
  const grams=t=>{const a=t.replace(/[^가-힣a-z0-9]/gi,"");return Array.from(a.slice(1),(_,i)=>a.slice(i,i+2))};
  const vocab=new Set();
  const model=corpus.map(rows=>{const counts=new Map(),tokens=rows.flatMap(grams);tokens.forEach(t=>{vocab.add(t);counts.set(t,(counts.get(t)||0)+1)});return {counts,n:tokens.length}});
  function infer(text){
    const tokens=grams(text).filter(t=>vocab.has(t));
    const scores=model.map(({counts,n},i)=>({i,s:tokens.reduce((s,t)=>s+Math.log(((counts.get(t)||0)+1)/(n+vocab.size)),0)})).sort((a,b)=>b.s-a.s);
    return scores[0].s-scores[1].s<0.7?-1:scores[0].i;
  }
  const channels=["네이버 플레이스","인스타그램","네이버 블로그","당근","카카오톡","배달앱","릴스·쇼츠","구글 비즈니스"];
  const scenes={restaurant:"한 접시에 담는 순간",cafe:"한 잔을 완성하는 손동작",bar:"잔과 테이블 세팅",hair:"도구를 정리하는 손길",beauty:"색상과 질감",gym:"운동 공간과 기구",academy:"수업 교재와 준비 과정",pet:"관리 도구와 동선",retail:"상품 진열대",unmanned:"혼자 이용하는 순서",stay:"객실 입구와 내부",office:"상담을 준비하는 책상",online:"포장과 발송 준비",etc:"준비하는 과정"};
  const checks=["지도나 판매 페이지의 정보가 최신이에요","대표 사진만 봐도 주력 상품이 보여요","가격과 이용 방법을 안내하고 있어요","최근 일주일 안에 소식을 올렸어요","어디서 보고 왔는지 기록하고 있어요"];
  const fixes=["위치·영업시간 또는 판매 링크 점검","대표 사진을 밝은 근접 사진으로 교체","가격과 이용 순서를 안내에 추가","이번 주 소식 한 건 올리기","문의 때 알게 된 경로 기록"];
  const tabs=["오늘 할 일","홍보 제작","30일 계획","성과 기록","김실장"];
  let data=null,tab=0,idx=0,channel=0,variant=0,photo="",editing=false,feedback="",lastDraft="";
  function draw(top=false){
    const root=$("root");if(!root)return;
    stopVoice();
    root.innerHTML=render();if(tab===1)refresh();
    if(top)root.scrollIntoView({block:"start"});
  }
  function options(arr,sel){return arr.map((x,i)=>'<option value="'+i+'" '+(i===sel?"selected":"")+'>'+h(x)+'</option>').join("")}
  const btn=(label,action,cls="")=>'<button type="button" class="'+cls+'" onclick="StoreMarketing.'+action+'">'+label+'</button>';
  function render(){
    const head='<div class="mk-studio-head"><a href="/my">‹ 내 기록</a><b>✦ 우리 가게 AI 김실장</b>'+(data?btn(editing?"돌아가기":"내 가게 수정","edit()"):"<span></span>")+'</div>';
    if(editing)return head+form();
    const d=data;
    return head+'<div class="mk-title"><div><small>'+h(d.area)+'　/　'+h(AM_INDUSTRIES.find(x=>x.key===d.ind).name)+'</small><h1>'+h(d.name)+'</h1></div><b>'+goals[d.goal]+'</b></div>'+
      '<nav aria-label="마케팅 도구">'+tabs.map((x,i)=>btn(x,'open('+i+')',i===tab?"active":"")).join("")+'</nav>'+
      '<div id="mk-panel">'+[tasks,studio,calendar,stats,desk][tab]()+'</div>'+
      '<div class="mk-foot"><span id="mk-msg" role="status">'+h(feedback||(!d.save?"저장 안 함 · 새로고침 시 초기화":"매장 정보는 "+(cloud?"계정에":"기기에")+" 저장 · 실적은 기기에만 저장"))+'</span>'+btn("내 가게 삭제","clear()")+'</div>';
  }
  function field(label,k,placeholder,value,max=50){return '<label>'+label+'<input required pattern=".*\\S.*" name="'+k+'" maxlength="'+max+'" placeholder="'+placeholder+'" value="'+h(value)+'"></label>'}
  const uid=()=>window.amAuthUid?.()||"";
  let scope=null,cloud=false,ready=false,result=null,notice="",pending=false,serial=0;
  const valid=x=>x&&AM_INDUSTRIES.some(i=>i.key===x.ind);
  function reset(){
    features={};dispose();
    data=null;photo="";result=null;ready=cloud=pending=false;notice=feedback="";tab=idx=variant=channel=0;serial++;
  }
  function load(){
    if(scope===uid()&&data){
      if(!data.save||today()<=add(data.start,29))return;
      data.start=today();data.done=[];data.drafts={};result=null;persist();return;
    }
    reset();scope=uid();key="storeway.marketing.v1"+(scope?"."+scope:"");
    try{
      const x=JSON.parse(localStorage.getItem(key));
      if(valid(x)&&goals[x.goal]&&Array.isArray(x.done)&&Array.isArray(x.records)&&Array.isArray(x.check)&&Number.isFinite(Date.parse(x.start))&&x.drafts){data=x;if(today()>add(data.start,29)){data.start=today();data.done=[];data.drafts={};persist()}}
    }catch{}
  }
  function persist(){
    if(!data.save||scope!==uid())return "이 화면에서만 유지됩니다.";
    try{localStorage.setItem(key,JSON.stringify(data));return "이 기기에 저장했어요."}catch{return "저장할 수 없어 이 화면에서만 유지됩니다."}
  }
  function fromShop(p){
    const label=AM_INDUSTRIES.find(x=>x.key===p.ind).name;
    const g=infer(p.request||"");
    const prev=data&&data.name===p.name&&data.ind===p.ind&&data.area===p.area?data:null;
    const same=prev&&prev.consent===p.consent&&prev.item===(p.item||label)&&prev.detail===p.detail&&prev.request===p.request;
    data={...p,item:p.item||label,product:p.item||"",audience:prev?.audience||"동네 고객",slot:(p.request||"").match(/(?:평일|주말)?\s*(?:아침|점심|오후|저녁|오전)/)?.[0].trim()||"영업시간 중",
      budget:prev?.budget||0,goal:g>=0?g:prev?.goal||0,check:prev?.check||checks.map(()=>false),save:true,ledger:prev?.ledger||[],published:prev?.published||{},done:prev?.done||[],records:prev?.records||[],start:prev?.start||today(),drafts:same?prev.drafts:{}};
    idx=Math.max(0,Math.min(29,(Date.parse(today())-Date.parse(data.start))/86400000));
    photo="";result=null;variant=channel=0;
  }
  async function request(body){
    const r=await fetch("/api/my-shop",{method:body?"POST":"GET",headers:{"Content-Type":"application/json",...window.amAuthHeaders()},body:body?JSON.stringify(body):undefined,cache:"no-store",signal:AbortSignal.timeout(body?.kind==="toss"?68000:32000)});
    if(!r.ok)throw Error(String(r.status));
    return r.json();
  }
  function my(){
    load();
    return '<div class="w"><div id="mk-account" class="sw-marketing">'+summary()+'</div><a class="home-daily-link" href="/operation?daily=1">장사노트 · 내 매출과 매장 할 일 →</a></div>';
  }
  function summary(){
    return '<a class="ai-entry" href="/operation?marketing=1"><span><b>내 가게　·　'+(data?h(data.name):"등록하기")+'</b><small>'+(data?h(data.area)+"　·　오늘의 홍보글 보기":"한 번 등록하면 매장에 맞는 홍보글을 준비해요.")+'</small></span>→</a>';
  }
  // 메인 요청은 주소에 넣지 않고 해당 계정의 다음 화면에서만 사용한다.
  let incoming=null;
  function start(e){
    e.preventDefault();
    incoming={owner:uid(),text:document.getElementById("partner-request").value.trim()};
    go("/operation?marketing=1");
    return false;
  }
  function questionEntry(){
    const t=incoming?.owner===uid()?incoming.text:"";
    return /리뷰|후기|답글|장사 고민|고민이|힘들|하소연|속상|지쳐|매출|손익|상권|경쟁|날씨|강수|어제 마감/.test(t)?t:"";
  }
  function entry(){return incoming?.owner===uid()&&!questionEntry()?incoming.text:""}
  function routeQuestion(){
    const t=questionEntry();
    if(!t||!$("question"))return;
    $("question").value=t;
    $("mode").selectedIndex=/리뷰|후기|답글/.test(t)?1:/매출|손익|어제 마감/.test(t)?2:0;
    if(/상권|경쟁|날씨|강수/.test(t)){
      $("district-panel").open=true;
      $("district-panel").scrollIntoView({block:"center"});
    }
    incoming=null;
  }
  function page(){
    load();tab=entry()?0:4;editing=!data;feedback="";
    idx=data?Math.max(0,Math.min(29,(Date.parse(today())-Date.parse(data.start))/86400000)):0;
    return '<section id="mk-root" class="sw-marketing">'+(scope?"매장 정보를 불러오고 있어요.":render())+'</section>';
  }
  async function mount(){
    stopVoice();
    const n=++serial;
    if(!$("root")||incoming?.owner!==uid())incoming=null;
    if(!$("account")&&!$("root"))return;
    if(!scope){routeQuestion();return}
    try{
      const res=await request();
      if(serial!==n||scope!==uid())return;
      features=res.features||{};cloud=true;ready=res.ready===true;
      if(valid(res.profile)){
        fromShop(res.profile);result=res.result;editing=false;persist();
      }else{data=null;editing=true;result=null;try{localStorage.removeItem(key)}catch{}}
    }catch{
      if(serial!==n||scope!==uid())return;
      features={};cloud=ready=false;result=null;notice="계정 연결을 확인하지 못해 이 기기의 기록만 사용해요.";
    }
    if(scope&&!cloud){
      const block='<div class="mk-box" role="status"><b>내 가게를 불러오지 못했어요.</b><p>기록을 보호하기 위해 저장과 삭제를 잠시 멈췄어요.</p>'+btn("다시 연결","mount()")+' <a href="/my">내 기록</a></div>';
      ($("account")||$("root")).innerHTML=block;
      return;
    }
    if($("account"))$("account").innerHTML=summary();
    if($("root")){draw();routeQuestion();if(!entry()&&tab===0)generate()}
  }
  async function generate(){
    if(!ready||!cloud||!data?.consent||result||scope!==uid())return;
    const n=serial;pending=true;draw();
    try{
      const res=await request({action:"generate"});
      if(serial!==n||scope!==uid())return;
      if(!res.result?.posts)throw Error();
      result=res.result;notice="";
    }catch(e){if(serial===n)notice=e.message==="429"?"오늘의 생성 한도에 도달했어요.":"AI 응답을 받지 못했어요."}
    finally{
      if(serial===n&&scope===uid()){pending=false;if(!editing&&tab===0)draw();else if($("state"))$("state").textContent=result?"AI 초안 준비 완료 · 채널을 다시 선택해 주세요.":notice}
    }
  }
  function starter(){
    let plan={},p={};
    try{plan=JSON.parse(localStorage.getItem("am.opening.v1"))||{};p=JSON.parse(localStorage.getItem("am.profile.v1"))||{}}catch{}
    if(scope)return {};
    return {ind:plan.ind||p.industry,area:window.amRegionName?.(plan.r||p.region,plan.gu||p.gu)||""};
  }
  function form(){
    const d=data||starter();
    const entryField=entry()?'<label>홍보 요청<input name="request" maxlength="180" value="'+h(entry())+'"></label>':"";
    return `<div class="mk-box mk-form"><div class="mk-intro"><small>내 기록　/　내 가게</small><h1>${data?"내 가게 수정":"내 가게 등록"}</h1><p>${cloud?"계정에 매장 정보를 저장해요.":"이 브라우저에 저장해요. 공용 기기에서는 주의하세요."}</p></div>
    <form id="mk-profile" onsubmit="StoreMarketing.submit(event);return false">
    ${entryField}
    ${field("매장명","name","예) 평촌 온기커피",d.name,32)}
    <div class="mk-grid"><label>업종<select name="ind" required><option value="">선택</option>${AM_INDUSTRIES.map(i=>'<option value="'+i.key+'" '+(i.key===d.ind?"selected":"")+'>'+h(i.name)+'</option>').join("")}</select></label>
    ${field("지역","area","예) 안양 평촌",d.area,24)}</div>
    <details><summary>대표 상품과 매장 특징 추가 (선택)</summary>
    <label>대표 상품<input name="item" maxlength="50" value="${h(d.product??d.item)}"></label>
    <label>특징<input name="detail" maxlength="110" value="${h(d.detail)}"></label></details>
    ${ready?'<label class="mk-row"><input type="checkbox" name="consent" '+(d.consent?"checked":"")+'>OpenAI에 매장 정보와 요청을 보내 오늘의 홍보글 자동 생성 (선택)</label>':'<p>생성형 AI 미연결 · 기본 홍보 문구를 제공해요.</p>'}
    <div class="mk-actions">${!data&&!scope?btn("예시로 보기","example()"):""}<button class="primary">${data?"변경 저장":"등록하고 홍보글 보기"}　→</button></div>
    <p role="status" id="mk-error">${h(notice)}</p></form></div>`;
  }
  function example(){
    fromShop({name:"평촌 온기커피",area:"안양 평촌",ind:"cafe",item:"수제 바닐라 라떼",detail:"매장에서 직접 끓인 바닐라 시럽을 넣어요.",request:entry()||"평일 오후에 손님이 없어요",consent:false});
    if(!questionEntry())incoming=null;data.save=false;editing=false;
    const demo=new Image();demo.onload=()=>{if(data&&!data.save&&!media.files.length){media.files=[demo];refresh()}};demo.src="/img/as-espresso-sm.webp";feedback="예시 매장 · 저장되지 않아요.";draw(true);routeQuestion();
  }
  async function saveProfile(p){
    const n=++serial;
    if(scope!==uid()||(scope&&!cloud))throw Error();
    const res=cloud?await request({action:"save",profile:p}):{};
    if(n!==serial||scope!==uid())return;
    if(data?.name!==p.name||data?.area!==p.area||data?.ind!==p.ind)dispose();
    const showDesk=!!questionEntry()||(!data&&!p.request);
    if(!questionEntry())incoming=null;
    fromShop(p);result=res.result;editing=false;pending=false;tab=showDesk?4:0;notice="";feedback=persist();if(cloud)feedback="매장 정보는 계정에 저장했어요. 실적과 초안은 이 기기에서만 관리해요.";draw(true);routeQuestion();if(!showDesk)generate();
  }
  async function submit(e){
    e.preventDefault();const f=new FormData(e.target),p={};
    for(const k of ["name","area","ind","item","detail"])p[k]=f.get(k).trim();
    p.consent=ready?f.has("consent"):!!data?.consent;p.request=f.get("request")?.trim()??data?.request??"";
    if(data?.ledger?.length&&(p.name!==data.name||p.area!==data.area||p.ind!==data.ind)&&!confirm("매장명, 지역 또는 업종을 바꾸면 이 기기의 기존 일별 기록이 초기화됩니다. 변경할까요?"))return;
    const button=e.target.querySelector(".primary");button.disabled=true;
    try{await saveProfile(p)}catch{if($("error"))$("error").textContent="저장하지 못했어요. 다시 시도해 주세요."}finally{button.disabled=false}
  }
  async function ask(e){
    e.preventDefault();
    const {name,area,ind,product,detail,consent}=data;
    const request=new FormData(e.target).get("request").trim();
    const example=!data.save;
    if(example){incoming=null;data.request=request;data.drafts={};data.goal=Math.max(0,infer(request));feedback="예시에서는 목표만 바뀝니다.";draw();return}
    const button=e.target.querySelector("button");button.disabled=true;
    try{await saveProfile({name,area,ind,item:product??data.item,detail,consent:!!consent,request})}
    catch{if($("state"))$("state").textContent="변경하지 못했어요."}finally{button.disabled=false}
  }
  async function clear(){
    if(!confirm("내 가게와 이 기기의 마케팅 기록을 삭제할까요?"))return;
    if(scope!==uid())return;
    if(scope&&!cloud)return alert("계정에 다시 연결한 뒤 삭제해 주세요.");
    const owner=scope,storageKey=key,n=++serial;
    try{
      if(cloud)await request({action:"delete"});
      localStorage.removeItem(storageKey);
      if(n!==serial||owner!==uid())return;
    }
    catch{alert("삭제를 완료하지 못했어요.");return}
    reset();editing=true;draw(true);mount();
  }
  function localClear(){load();localStorage.removeItem(key);reset()}
  function daily(){
    const d=data,copy=copyTextForPlace();
    const active=add(d.start,idx)===today()?result:null;
    const edited=d.drafts[idx*10]!==undefined;
    const prompt=`<form class="mk-prompt" onsubmit="StoreMarketing.ask(event);return false"><input name="request" aria-label="마케팅 요청" value="${h(entry()||d.request)}" maxlength="180" placeholder="예) 평일 저녁 손님을 늘리고 싶어"><button ${pending?"disabled":""}>적용</button></form>`;
    const review=entry()?'<div class="mk-box"><b>새 홍보 요청</b>'+prompt+'<p>적용하면 기존 초안이 교체됩니다. '+(cloud?'계정에 저장됩니다. ':'')+(ready&&d.consent?'AI 자동 생성이 켜져 있어 OpenAI에 전달됩니다. ':'')+'개인정보는 적지 마세요.</p></div>':"";
    return `${review}<div class="mk-box mk-daily"><small id="mk-state" role="status">${pending?"AI 작성 중 · 아래는 기본 문구입니다.":active?"✦ 생성형 AI · 오늘의 제안":h(notice||(!ready?"생성형 AI 미연결":"자동 생성 꺼짐"))+" · 기본 문구"}</small>
      <h2>${h(active?.idea||d.name+" 소식")}</h2>
      ${active?'<p>'+h(active.reason)+'</p><p>'+h(active.action)+'</p>':""}
      <div class="mk-note">${edited?"직접 수정한 글\n"+h(copy):h(copy)}</div>
      <div class="mk-actions">${btn("홍보물 만들기","channel(0)","primary")}${btn("숏폼 제작","video()")}</div>
      ${entry()?"":prompt}
      <p>${result||pending?"요청 변경 시 계정에 저장 · 개인정보 입력 금지":"기본 모드는 요청에 맞춰 목표를 추천해요. 개인정보는 적지 마세요."}</p></div>`;
  }
  function copyTextForPlace(){
    const before=channel;channel=0;const copy=data.drafts[idx*10]??copyText();channel=before;return copy;
  }
  function focus(){
    const d=data;
    return ["첫 방문 때 궁금할 이용 순서",d.slot+" 이용 안내","다시 찾을 때 즐길 포인트","문의 전에 필요한 정보","새 상품의 특징"][d.goal];
  }
  function platformFor(n){
    return (data.ind==="online"?[1,2,6,1,4]:[0,1,3,2,4])[Math.floor(n/7)];
  }
  function jobs(n){
    const d=data,scene=scenes[d.ind]||scenes.etc;
    const themes=[focus(),"오시는 길과 첫인상",d.item+"의 특징","가격과 이용 방법","자주 받는 질문","준비 과정","한 주 돌아보기"];
    const topic=themes[n%7];
    const platform=channels[platformFor(n)];
    const missing=fixes.filter((_,i)=>!d.check[i]);
    if(n%7===6||n===29)return [["이번 주 채널별 문의와 비용 기록",5,3],["방문으로 이어진 게시물 한 건 고르기",5,3],["다음 주에 바꿀 문장 한 줄 적기",5,1]];
    const first=missing[n]||[scene+" 촬영하기","고객이 자주 묻는 질문 한 가지 정리","다음 홍보에 쓸 상세 사진 찍기"][n%3];
    return [[first,5,1],[topic+" · "+platform+"용 글 준비",10,1],[[d.audience+" 관점에서 위치·가격 확인",d.slot+" 문의 수 기록","재방문 계기 한 가지 기록","상담 문의 경로 기록","상품에 대한 질문 기록"][d.goal],5,3]];
  }
  function guide(i){
    const platform=channels[platformFor(idx)];
    const title=jobs(idx)[i][0];
    const why=[
      "처음 온 사람이 입구나 구매 경로를 찾을 수 있는지 확인하세요.",
      "시간대와 대표 상품을 첫 줄에 넣으세요. 다른 요일과 비교할 때 시간대를 맞추세요.",
      "재방문 고객이 지난번과 달라진 점을 알 수 있게 한 줄 넣으세요.",
      "손님이 문의할 수 있는 실제 연락 경로를 마지막에 넣으세요.",
      "기존 상품과 달라진 점 한 가지를 사진과 본문에 함께 보여 주세요."
    ][data.goal];
    let steps=[
      ["고객 화면에서 현재 안내를 열어 보세요.","사진은 가장 잘 보이는 한 장을 고르고, 문구는 실제 가격과 운영 조건을 기준으로 쓰세요.",why],
      [platform+" 초안을 열어 제목과 첫 두 줄을 읽어 보세요.",why,"수정한 글을 복사해 "+platform+"에서 사진과 함께 검토하고 직접 게시하세요."],
      ["손님에게 어디서 보고 오셨는지 물어보세요.","이름이나 전화번호 없이 채널별 건수만 세세요.","성과 기록에서 날짜와 채널을 고르고 확인된 금액과 건수를 입력하세요."]
    ][i];
    if(/촬영|사진/.test(title))steps=["빛이 잘 드는 곳에서 카메라 렌즈를 닦고 세로로 촬영하세요.",(scenes[data.ind]||scenes.etc)+" 장면과 전체 모습, 근접 사진을 한 장씩 남기세요.","얼굴과 개인정보가 찍혔는지 확인하고 홍보글·영상에서 사진을 골라 카드를 저장하세요."];
    if(idx%7===6||idx===29)steps=["같은 기간의 실제 문의와 구매를 채널별로 나누세요.","매출에서 변동비와 광고비를 뺀 금액을 비교하세요.","다음 실험에서는 제목, 사진, 게시 시간 중 하나만 바꾸세요."];
    $("how").innerHTML='<b>'+h(title)+'</b><ol>'+steps.map(x=>'<li>'+h(x)+'</li>').join("")+'</ol>';
    $("how").hidden=false;$("how").scrollIntoView({block:"nearest"});
  }
  function tasks(){
    const d=data,list=jobs(idx),done=list.filter((_,i)=>d.done.includes(idx*3+i)).length,open=list.reduce((sum,t,i)=>sum+(d.done.includes(idx*3+i)?0:t[1]),0);
    const date=add(d.start,idx);
    const pending=fixes.filter((_,i)=>!d.check[i]);
    const cost=d.records.filter(x=>x.date>=d.start&&x.date<=add(d.start,29)).reduce((a,b)=>a+b.cost,0);
    const budget=d.budget-cost;
    const tip=[
      "처음 오는 손님이 궁금해할 위치와 이용 방법부터 보여주세요.",
      "한산해지기 1시간 전에 소식을 올리고 같은 요일의 문의 수를 비교하세요.",
      "기존 고객이 다시 찾을 이유 한 가지를 소개하고 재방문 경로를 물어보세요.",
      "문의할 때 필요한 정보와 예약 경로를 첫 두 줄에 적어 보세요.",
      "신상품과 기존 상품의 차이를 같은 각도의 사진 두 장으로 보여주세요."
    ][d.goal];
    return `<div class="mk-columns"><div>${daily()}<div class="mk-hero"><small>${day(date)}　 ·　 ${idx+1}일차</small><h2>${h([d.area+"에 첫인사하기",d.slot+" 알리기","다시 찾을 이유 만들기","문의하기 쉽게 만들기",d.item+" 소개하기"][d.goal])}</h2><p>${h(d.audience)} 대상　·　${h(d.item)}</p><div class="mk-meter"><i style="width:${done/3*100}%"></i></div><div class="mk-line"><span>${done} / 3 완료</span><span>${open?"약 "+open+"분 남음":"모두 마쳤어요"}</span></div></div>
    <div class="mk-box"><div class="mk-line"><h2>${date===today()?"오늘의":"선택한 날의"} 미션</h2>${btn("일정 보기 →","open(2)","link")}</div>
    ${list.map(([s,m,t],i)=>`<div class="mk-job"><label class="mk-row"><input type="checkbox" onchange="StoreMarketing.tick(${i})" ${d.done.includes(idx*3+i)?"checked":""}><span>${h(s)}</span><small>${m}분</small></label>${btn("방법","guide("+i+")","mk-how-btn")}</div>`).join("")}
    <div id="mk-how" hidden></div>${btn(list[0][2]===3?"성과 기록하기　→":"홍보글 만들기　→",list[0][2]===3?"open(3)":"channel("+platformFor(idx)+")","primary wide")}</div></div>
    <div><div class="mk-box"><small>홍보 팁</small><h2>${h(pending[idx%pending.length]||"대표 사진 점검")}</h2></div>
    <div class="mk-box"><small>30일 광고 예산</small><h2>${d.budget?won(d.budget):"무료 홍보 중심"}</h2><p>${budget<0?won(-budget)+" 초과":d.budget?"남은 한도 "+won(budget)+" · 소액 테스트 상한 "+won(Math.floor(budget/10)):"사진과 매장 소식부터 시작하세요."}</p><p>자동 게시나 결제는 하지 않아요.</p></div>
    <div class="mk-box"><small>이번 달 실험</small><p>${tip}</p></div>
    <div class="mk-box"><small>촬영 포인트</small><h2>${h(scenes[d.ind]||scenes.etc)}</h2>${btn("15초 대본 보기 →","video()","link")}</div></div></div>`;
  }
  function calendar(){
    return '<div class="mk-box"><div class="mk-line"><h2>30일 홍보 일정</h2><small>'+data.done.length+' / 90 완료</small></div><p>'+data.start+' ~ '+add(data.start,29)+'　·　날짜를 눌러 미션을 확인하세요.</p>'+
      Array.from({length:30},(_,i)=>(i%7===0?'<h3>'+["1주　첫인상 정리","2주　사진과 영상","3주　동네 고객","4주　검색 콘텐츠","마무리　다음 달 준비"][i/7]+'</h3>':"")+btn('<small>'+day(add(data.start,i))+'</small><span>'+h(jobs(i)[1][0])+'</span><b>'+data.done.filter(x=>Math.floor(x/3)===i).length+'/3</b>',"select("+i+")","mk-date")).join("")+'</div>';
  }
  function copyText(){
    if(result?.posts?.[channel]&&add(data.start,idx)===today())return result.posts[channel];
    const {area:a,name:n,item:x,goal:g,detail:b,slot:t,ind, audience:u}=data;
    const scene=scenes[ind]||scenes.etc;
    const ask=["처음 방문하신다면 궁금한 점을 남겨주세요.",t+"에 들러보실래요?","다음에 또 만나고 싶어요. 어떤 점이 기억에 남았나요?","희망 날짜와 인원을 알려주시면 예약 가능 여부를 안내해 드릴게요.","어떤 점이 가장 궁금하신가요?"][g];
    const title=[a+"에서 만나는 "+x,t+" · "+x,"다시 만나고 싶은 "+x,x+" 이용 문의 안내","새로 소개하는 "+x][g];
    const angles=[title,n+" 찾아오시는 길",x+" 한눈에 보기",x+" 이용 안내",x+"에 대해 궁금한 점이 있나요?",x+" 준비 이야기",title];
    const hook=/비가|비 오는|장마/.test(data.request)?"비 오는 날, "+x:/추위|추운|한파/.test(data.request)?"추운 날 떠오르는 "+x:/회식|연말/.test(data.request)?"연말에 만나는 "+x:"";
    const first=[hook||angles[idx%7],u+" 여러분, "+x+" 어떠세요?",n+"의 "+x+" 이야기"][variant];
    const intro=a+" "+n+"입니다.\n"+(b||"오늘은 ‘"+x+"’ 이야기를 들려드릴게요.");
    const tag=z=>"#"+z.replace(/[^가-힣a-zA-Z0-9]/g,"");
    return [
      first+"\n\n"+(b||n+"에서 만나요.")+"\n"+ask+"\n\n📍 "+n+" · "+a,
      first+" ☕".replace("☕",ind==="cafe"?"☕":"✦")+"\n\n"+intro+"\n\n"+ask+"\n📍 "+a+" · "+n+"\n\n"+[a,n,x].map(tag).join(" "),
      first+" | "+n+"\n\n안녕하세요. "+a+" "+n+"입니다.\n\n◆ "+x+" 소개\n"+(b||u+" 분들께 소개합니다.")+"\n\n◆ 이용 안내\n지역은 "+a+", 추천 시간은 "+t+"입니다.\n\n◆ 문의\n"+ask,
      a+" 이웃 여러분, 안녕하세요!\n"+first+"\n\n"+intro+"\n"+t+"에 "+x+" 찾으신다면 편하게 문의해 주세요.",
      "["+n+"] "+first+"\n"+b+"\n"+ask,
      first+"\n"+(b||x)+"\n구성이나 옵션이 궁금하면 주문 전에 문의해 주세요.",
      "0–2초　완성된 모습 먼저\n자막  “"+first+"”\n\n2–6초　"+scene+" 근접 촬영\n자막  “"+x+"”\n\n6–11초　가장 잘 보이는 각도에서 한 컷\n내레이션  “"+(b||n+"에서 준비했어요.")+"”\n\n11–15초　상호와 위치\n자막  “"+a+" · "+n+" / "+t+"”"
      ,n+" · "+a+"\n\n"+x+"\n"+b+"\n"+ask
    ][channel];
  }
  function studio(){
    lastDraft=data.drafts[idx*10+channel]??copyText();
    return `<div class="mk-columns"><div><div class="mk-box"><h2>홍보 콘텐츠 만들기</h2><p><span id="mk-state">${result&&add(data.start,idx)===today()?"AI 초안":"기본 문구"}</span> · ${channels[channel]}　/　${day(add(data.start,idx))}</p><div class="mk-chips">${channels.map((x,i)=>btn(x,"channel("+i+")",i===channel?"active":"")).join("")}</div>
    <label>${channel===6?"15초 촬영 대본":"게시글 초안"}<textarea id="mk-copy" rows="10" maxlength="2000" oninput="StoreMarketing.draft(this.value)">${h(lastDraft)}</textarea></label>
    <p>게시 전 상품 정보와 표현을 확인하세요. 직접 복사해서 게시해 주세요.</p>
    <div class="mk-actions">${result?btn("AI 원문","change()"):btn("다른 문구","change()")}${btn("복사하기","copy()","primary")}</div><div id="mk-copied" role="status"></div></div>
    ${distribution()}</div>${mediaPanel()}</div>`;
  }
  const outlets=[
    ["네이버 플레이스","https://smartplace.naver.com/","본인 업체에서 소식 작성 화면을 여세요.","제목과 본문을 넣고 사진을 첨부한 뒤 노출 기간을 확인하세요."],
    ["인스타그램","https://www.instagram.com/","새 게시물을 열고 4:5 카드 또는 정사각형 사진을 고르세요.","캡션에 복사한 글을 붙이고 위치와 사진 잘림을 확인하세요."],
    ["네이버 블로그","https://blog.naver.com/","글쓰기에서 첫 줄을 제목으로, 나머지를 본문에 붙이세요.","직접 촬영한 사진과 방문 방법을 덧붙여 주세요."],
    ["당근","https://business.daangn.com/","비즈프로필의 소식 쓰기를 열고 동네를 확인하세요.","상호와 이용 조건을 확인하고 홍보 카드를 첨부하세요."],
    ["카카오톡 채널","https://center-pf.kakao.com/","채널 관리자에서 홍보 대상과 수신 동의 범위를 확인하세요.","광고 표시, 수신 거부 안내와 발송 비용을 확인한 후 테스트하세요."],
    ["배달앱","https://ceo.baemin.com/","이용 중인 배달앱의 업주용 화면에서 내 가게 공지를 여세요.","메뉴 구성과 가격, 적용 매장을 확인하세요. 아래 링크는 배민 예시예요."],
    ["릴스·쇼츠","https://studio.youtube.com/","직접 찍은 세로 영상이나 아래에서 만든 짧은 영상을 선택하세요.","대본은 촬영용입니다. 공개 제목과 음악 사용 권한을 따로 확인하세요."],
    ["구글 비즈니스","https://business.google.com/","관리하는 비즈니스 프로필에서 업데이트를 작성하세요.","사진과 매장 위치, 연결할 주소가 맞는지 확인하세요."]
  ];
  const media={music:false,files:[],urls:[],ratio:1,style:0,text:"",sub:"",link:"",busy:false,job:0,out:"",seconds:15};
  const shapes=[[1080,1080,"정사각"],[1080,1350,"피드"],[1080,1920,"스토리"]];
  function dispose(){
    media.job++;media.busy=false;media.music=false;
    media.files.forEach(x=>x.pause?.());media.urls.forEach(u=>URL.revokeObjectURL(u));
    if(media.out)URL.revokeObjectURL(media.out);
    Object.assign(media,{files:[],urls:[],out:"",text:"",sub:"",link:"",style:0,ratio:1});
  }
  const track=()=>idx*10+channel;
  function distribution(){
    const [name,href,one,two]=outlets[channel];
    const posted=data.published?.[track()];
    return `<div class="mk-box"><small>직접 게시 안내</small><h2>${name}에 올리는 순서</h2><ol class="sendsteps"><li>홍보글을 복사하고 사용할 파일을 저장하세요.</li><li>${one}</li><li>${two}</li></ol>
      <a target="_blank" rel="noopener noreferrer" href="${href}" class="promo-link">${channel===6?"유튜브 스튜디오":name} 열기 ↗</a>
      ${channel===6?'<a target="_blank" rel="noopener noreferrer" class="promo-link" href="https://www.instagram.com/">인스타그램 열기 ↗</a>':""}
      <label class="mk-row"><input type="checkbox" onchange="StoreMarketing.posted(this.checked)" ${posted?"checked":""}>직접 게시했어요</label>
      <p>체크는 내 기록에만 남아요. 자동 발송이나 결제는 없어요.</p>${posted?btn("성과 기록하기 →","open(3)","link"):""}</div>`;
  }
  function posted(on){data.published??={};data.published[track()]=on;feedback=persist();draw()}
  function calculator(){
    return `<div class="mk-box"><small>광고 전 손익 점검</small><h2>손님이 몇 명 더 와야 할까요?</h2>
    <div class="mk-grid">${["광고비","1인당 매출","1인당 변동비"].map((v,i)=>'<label>'+v+' (원)<input type="number" min="0" max="100000000" id="mk-bep'+i+'" placeholder="예) '+[300000,35000,20000][i]+'" oninput="StoreMarketing.bep()"></label>').join("")}</div>
    <div class="mk-note" role="status" id="mk-bep">변동비에는 재료비, 할인액, 결제 수수료를 포함하세요. 이미 매출에서 뺀 할인액은 제외하세요.</div></div>`;
  }
  function bep(){
    const fields=[0,1,2].map(i=>$("bep"+i)),[a,b,c]=fields.map(x=>x.valueAsNumber);
    $("bep").textContent=fields.some(x=>!x.value||!x.validity.valid)?"세 칸에 0 이상의 정수를 넣어 주세요.":b<=c?"고객당 남는 금액이 없어 광고비를 회수하기 어려워요.":"한 명당 "+won(b-c)+"이 남아요. 광고비를 회수하려면 추가 고객 "+Math.ceil(a/(b-c)).toLocaleString("ko-KR")+"명이 필요해요.";
  }
  function mediaPanel(){
    return `<div class="mk-box compose"><div class="mk-line"><h2>홍보물 만들기</h2><small>기기에서 제작</small></div>
    <label class="mk-file">＋ 사진·영상 선택<input type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onchange="StoreMarketing.loadMedia(this)"></label>
    <p>선택 순서대로 최대 4개 · 파일당 50MB 이하<br>원본은 전송하거나 저장하지 않아요.</p>
    <div id="mk-media-msg" role="status"></div>
    <div class="mk-chips">${shapes.map((s,i)=>btn(s[2],"shape("+i+")",media.ratio===i?"active":"")).join("")}</div>
    <canvas id="mk-art" aria-label="홍보물 미리보기"></canvas>
    <div class="mk-line">${btn("색상 바꾸기","color()","link")}${media.files.length?btn("첨부 지우기","wipe()","link"):"<small>기본 디자인</small>"}</div>
    <details><summary>카드 문구 변경</summary>${["제목","한 줄 소개"].map((v,i)=>'<label>'+v+'<input maxlength="46" value="'+h(i?subtitle():headline())+'" oninput="StoreMarketing.phrase('+i+',this.value)"></label>').join("")}</details>
    ${btn("카드 PNG 저장","download()","primary wide")}
    <details class="film" ${channel===6?"open":""}><summary>세로 영상 만들기</summary><p>클립을 같은 길이로 나누고 세 장면에 자막을 넣어요. 짧은 영상은 반복돼요. 녹음과 원본 소리는 제외합니다.</p><label>영상 길이<select onchange="StoreMarketing.lengthOf(+this.value)"><option value="15">15초</option><option value="30" ${media.seconds===30?"selected":""}>30초</option></select></label>
    <label class="mk-row"><input type="checkbox" onchange="StoreMarketing.sound(this.checked)" ${media.music?"checked":""}>잔잔한 배경음악 넣기</label>
    <label>내 목소리 또는 음원 (선택)<input id="mk-track" type="file" accept="audio/*"></label><p>사용 권한이 있는 파일만 선택하세요. 영상 길이만큼 사용해요. 다른 탭으로 이동하면 파일을 다시 선택해야 해요.</p>
    ${btn("영상 제작 시작","movie()","wide")}<div id="mk-film" role="status"></div></details>
    <details><summary>매장 소개 페이지 · QR</summary><p>고객이 방문할 매장 주소를 넣으세요. 예약·지도 등 공개 HTTPS 링크만 이용하세요.</p>
    <label>공개 링크<input type="url" placeholder="https://…" value="${h(media.link)}" onchange="StoreMarketing.destination(this.value)"></label>
    <div class="mk-actions">${btn("QR 저장","qr()")}${btn("소개장 저장","landing()")}</div><p id="mk-qr-msg"></p></details></div>`;
  }
  const headline=()=>media.text||data.product||data.item||data.name;
  const subtitle=()=>media.sub||data.detail||data.area+"에서 만나요";
  function storeFile(blob,name){
    if(!blob)return;
    const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
  function publicUrl(){
    try{const u=new URL(media.link);if(u.protocol==="https:"&&!u.username&&!u.password&&u.href.length<550)return u.href}catch{}
    $("qr-msg").textContent="유효한 공개 HTTPS 링크를 입력하세요.";return "";
  }
  function qr(){
    const url=publicUrl();if(!url)return;
    const q=qrcode(0,"M");q.addData(url);q.make();
    const size=q.getModuleCount(),c=document.createElement("canvas");c.width=c.height=(size+8)*14;
    const ctx=c.getContext("2d");ctx.fillStyle="white";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="black";
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(q.isDark(y,x))ctx.fillRect((x+4)*14,(y+4)*14,14,14);
    c.toBlob(b=>storeFile(b,"storeway-qr.png"));$("qr-msg").textContent="출력 전에 카메라로 링크를 확인하세요.";
  }
  function landing(){
    const url=publicUrl();if(!url)return;
    const html='<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+h(data.name)+'</title><body style="max-width:420px;margin:32px auto;padding:14px;background:#faf6ef;font-family:system-ui;color:#422e21;text-align:center"><img alt="홍보 카드" style="width:100%;border-radius:18px" src="'+$("art").toDataURL('image/jpeg',.91)+'"><h1>'+h(data.name)+'</h1><p>'+h(data.area)+'</p><a style="background:#473123;color:white;padding:14px;display:block;text-decoration:none;border-radius:14px" href="'+h(url)+'" rel="noreferrer">매장 정보 보기 →</a></body></html>';
    storeFile(new Blob([html],{type:"text/html;charset=utf-8"}),"storeway-shop.html");$("qr-msg").textContent="소개장 파일만 저장해요. 인터넷에 공개되지 않아요.";
  }
  function drawArt(c,progress=null){
    if(!c)return;
    const movie=progress!==null,[w,v]=movie?[720,1280]:shapes[media.ratio];
    if(c.width!==w||c.height!==v){c.width=w;c.height=v}
    const ctx=c.getContext("2d"),k=w/1080,H=v/k;
    ctx.setTransform(k,0,0,k,0,0);
    const [bg,ac,fg]=[["#402a20","#fec287","#fff9ef"],["#133e35","#c6ee99","#fcfff2"],["#ffe9c8","#9b411f","#35221c"]][media.style];
    ctx.fillStyle=bg;ctx.fillRect(0,0,1080,H);
    const n=Math.min(media.files.length-1,Math.floor((progress||0)*media.files.length)),file=media.files[n];
    const top=H*(movie?.64:.58);
    if(file){
      const a=file.videoWidth||file.naturalWidth,b=file.videoHeight||file.naturalHeight;
      const scale=Math.max(1080/a,top/b);
      ctx.save();ctx.beginPath();ctx.rect(0,0,1080,top);ctx.clip();ctx.drawImage(file,(1080-a*scale)/2,(top-b*scale)/2,a*scale,b*scale);ctx.restore()
    }else{
      ctx.fillStyle=ac;ctx.beginPath();ctx.arc(850,130,440,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=bg;ctx.font="bold 230px sans-serif";ctx.fillText("✦",715,258);
      ctx.fillStyle=fg;ctx.font="bold 42px sans-serif";ctx.fillText("LOCAL",65,102);
      ctx.font="bold 100px sans-serif";ctx.fillText(data.area,66,top-72,920);
    }
    function lines(value,y,size,width,count,col){
      ctx.fillStyle=col;ctx.font="bold "+size+"px 'Noto Sans CJK KR',sans-serif";
      const out=[];let line="";
      for(const ch of value){if(ctx.measureText(line+ch).width>width&&line){out.push(line);line=""}line+=ch}
      if(line)out.push(line);
      for(let i=0;i<Math.min(count,out.length);i++)ctx.fillText(out[i]+(i===count-1&&out.length>count?"…":""),68,y+i*size*1.2,width);
    }
    const step=movie?Math.min(2,Math.floor(progress*3)):0;
    lines(data.area+"   /   "+data.name,top+82,41,937,1,ac);
    const titles=[headline(),subtitle(),data.name];
    lines(titles[step],top+202,movie?78:68,920,2,fg);
    lines(movie?[data.name,headline(),data.area+"에서 만나요"][step]:subtitle(),top+(movie?412:340),37,930,2,fg);
    if(movie){ctx.fillStyle=ac;ctx.fillRect(68,H-160,920*progress,10)}
  }
  function refresh(){requestAnimationFrame(()=>drawArt($("art")))}
  async function loadMedia(input){
    const files=Array.from(input.files);if(!files.length)return;
    const msg=$("media-msg");if(files.length>4||files.some(f=>f.size>52428800)){msg.textContent="50MB 이하의 파일을 4개까지 선택하세요.";return}
    const urls=files.map(f=>URL.createObjectURL(f)),token=++media.job;
    try{
      msg.textContent="파일 확인 중…";
      const items=await Promise.all(files.map((f,i)=>new Promise((ok,no)=>{
        const video=f.type.startsWith("video/"),el=video?document.createElement("video"):new Image();
        const limit=setTimeout(no,15000);
        el[video?"onloadeddata":"onload"]=()=>{clearTimeout(limit);ok(el)};el.onerror=()=>{clearTimeout(limit);no()};
        if(video){el.muted=true;el.playsInline=true;el.loop=true;el.preload="auto"}
        el.src=urls[i]
      })));
      if(!input.isConnected||token!==media.job)throw Error();
      media.files.forEach(x=>x.pause?.());media.urls.forEach(x=>URL.revokeObjectURL(x));
      media.urls=urls;media.files=items;draw();refresh();$("media-msg").textContent=items.length+"개 선택 · 카드에는 첫 장면을 사용해요."
    }catch{urls.forEach(x=>URL.revokeObjectURL(x));msg.textContent="지원되는 JPG, PNG, WebP 또는 재생 가능한 영상을 선택하세요."}
  }
  function music(ctx,target,seconds){
    const chords=[[48,55,59,64,67],[45,52,55,60,64],[41,48,52,57,60],[43,50,55,59,62]];
    const bus=ctx.createGain(),start=ctx.currentTime+.05;
    bus.gain.value=.72;bus.gain.setValueAtTime(.72,start+seconds-1);bus.gain.linearRampToValueAtTime(0,start+seconds-.1);bus.connect(target);
    for(let j=0;j<seconds*80/15;j++){
      const t=start+.375*j,notes=chords[Math.floor(j/8)%4];
      const pitches=j%8===0?[notes[0],notes[2],notes[3]]:[notes[[0,2,4,3,1,2,3,2][j%8]]];
      for(const note of pitches){
        const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';osc.frequency.value=440*2**((note-69)/12);
        gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(note<50?.19:.095,t+.02);
        gain.gain.exponentialRampToValueAtTime(.0001,t+1.3);osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+1.35);
      }
    }
  }
  async function movie(){
    if(media.busy)return;
    const el=$("film"),c=document.createElement("canvas");
    if(!window.MediaRecorder||!c.captureStream){el.textContent="이 브라우저는 영상 저장을 지원하지 않아요. PC Chrome에서 열어 주세요.";return}
    const token=++media.job,seconds=media.seconds,parts=[];let stream,rec,now=-1,ctx,voice,mix;
    media.busy=true;
    try{
      const track=$("track").files[0],audio=!!(track||media.music);
      if(track&&track.size>20*1024*1024){el.textContent="20MB 이하의 음원을 선택하세요.";return}
      if(audio){
        ctx=new AudioContext();await ctx.resume();mix=ctx.createMediaStreamDestination();
        if(track){voice=ctx.createBufferSource();voice.buffer=await ctx.decodeAudioData(await track.arrayBuffer());voice.connect(mix)}
      }
      const mime=(audio?["video/mp4;codecs=avc1.42E01F,mp4a.40.2","video/webm;codecs=vp8,opus","video/mp4"]:["video/mp4;codecs=avc1.42E01F","video/mp4","video/webm;codecs=vp8","video/webm"]).find(t=>MediaRecorder.isTypeSupported(t));
      if(!mime)throw Error();
      drawArt(c,0);stream=c.captureStream(24);if(mix)stream.addTrack(mix.stream.getAudioTracks()[0]);
      rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3600000});
      rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
      const finished=new Promise(resolve=>{rec.onstop=resolve;rec.onerror=resolve});
      rec.start();if(media.music)music(ctx,mix,seconds);voice?.start();const start=performance.now();
      while(el.isConnected&&token===media.job&&rec.state==="recording"){
        const t=(performance.now()-start)/1000;if(t>=seconds)break;
        const i=Math.floor(t/seconds*media.files.length);
        if(now!==i){media.files[now]?.pause?.();now=i;const v=media.files[i];if(v?.play){v.currentTime=0;await v.play()}}
        drawArt(c,t/seconds);el.textContent="제작 중 "+Math.round(100*t/seconds)+"% · 이 화면을 유지하세요.";
        await new Promise(resolve=>setTimeout(resolve,40))
      }
      if(rec.state==="recording")rec.stop();await finished;
      if(!el.isConnected||token!==media.job)return;
      const blob=new Blob(parts,{type:mime});if(!blob.size)throw Error();
      if(media.out)URL.revokeObjectURL(media.out);media.out=URL.createObjectURL(blob);
      el.innerHTML='<video controls playsinline src="'+media.out+'"></video><a class="promo-link" download="storeway-reel.'+(mime.includes("mp4")?"mp4":"webm")+'" href="'+media.out+'">완성 영상 저장 ↓</a>';
    }catch{el.textContent="영상 저장에 실패했어요. 사진만 넣거나 다른 브라우저에서 시도해 주세요."}
    finally{ctx?.close();if(rec?.state==="recording")rec.stop();stream?.getTracks().forEach(x=>x.stop());media.files.forEach(x=>x.pause?.());media.busy=false}
  }
  const metrics={views:"조회",calls:"문의",orders:"구매·예약",cost:"광고비 (원)",sales:"연결 매출 (원)",variable:"상품 원가·기타 변동비 (원)"};
  function stats(){
    const rows=data.records;
    const sum=(arr,k)=>arr.reduce((s,x)=>s+x[k],0);
    const net=a=>sum(a,"sales")-sum(a,"variable")-sum(a,"cost");
    const groups=channels.map((name,i)=>({name,arr:rows.filter(x=>x.channel===i)})).filter(g=>g.arr.length).sort((a,b)=>net(b.arr)-net(a.arr));
    return `<div class="mk-columns"><div class="mk-box"><h2>채널별 실적 입력</h2><p>직접 확인한 수치만 기록하세요. 같은 날짜와 채널은 덮어씁니다.</p>
    <form onsubmit="return StoreMarketing.record(event)"><div class="mk-grid"><label>날짜<input name="date" required type="date" max="${today()}" value="${today()}"></label><label>채널<select name="channel">${options(channels,channel)}</select></label>
    ${Object.entries(metrics).map(([k,l])=>'<label>'+l+'<input name="'+k+'" type="number" required inputmode="numeric" min="0" max="9999999999" value="0"></label>').join("")}</div>
    <button class="primary wide">성과 기록하기</button></form></div>
    <div><div class="mk-hero"><small>누적 공헌이익 · 광고비 차감 후</small><h2>${rows.length?won(net(rows)):"기록을 시작하세요"}</h2><p>연결 매출 − 변동비 − 광고비</p></div>
    ${calculator()}<div class="mk-box"><h2>채널 비교</h2>${groups.map(({name,arr})=>'<div class="mk-stat"><b>'+name+'　'+won(net(arr))+'</b><p>조회 '+sum(arr,"views")+' · 문의 '+sum(arr,"calls")+' · 구매·예약 '+sum(arr,"orders")+'</p><p>광고비 '+won(sum(arr,"cost"))+' · 매출 '+won(sum(arr,"sales"))+'</p></div>').join("")||"<p>기록이 쌓이면 채널별로 비교할 수 있어요.</p>"}
    ${groups.length?'<p>'+(net(groups[0].arr)>0?"기록상 공헌이익이 가장 큰 곳은 "+groups[0].name+"입니다. 같은 기간·예산으로 다시 확인하세요.":"비용을 늘리기 전에 문의 경로와 상품 원가를 점검하세요.")+'</p>':""}</div></div></div>
    ${rows.length?'<div class="mk-box"><h2>전체 기록</h2>'+rows.map((r,i)=>'<div class="mk-stat">'+h(r.date)+' · '+channels[r.channel]+btn("삭제","drop("+i+")","link")+'<p>'+Object.entries(metrics).map(([k,v])=>v+" "+r[k].toLocaleString("ko-KR")).join(" · ")+'</p></div>').join("")+'</div>':""}`;
  }
  function record(e){
    e.preventDefault();const f=new FormData(e.target),r={date:f.get("date"),channel:+f.get("channel")};
    Object.keys(metrics).forEach(k=>r[k]=+f.get(k));
    const i=data.records.findIndex(x=>x.date===r.date&&x.channel===r.channel);
    if(i>=0&&!confirm("이 날짜와 채널의 기존 기록을 바꿀까요?"))return false;
    if(i>=0)data.records[i]=r;else data.records.unshift(r);
    feedback="기록 완료 · "+persist();draw();$("panel").querySelector(".mk-hero").scrollIntoView({block:"center"});return false;
  }
  function open(i){tab=i;feedback="";draw(true);if(i===0&&!entry()&&!pending)generate()}
  function changeChannel(i){channel=i;variant=0;open(1)}
    // 김실장: 채널별 홍보 실적과 매장 전체 매출은 별도 관리한다.
  let features={},recognizer=null;
  const ledgerHeader="날짜,매출,주문수,재료비,인건비,수수료,광고비,기타비용";
  const sumCosts=r=>r.slice(3).reduce((a,b)=>a+b,0);
  function parseLedger(src){
    const lines=src.trim().split(/\r?\n/).filter(x=>x.trim());
    if(!lines.length||lines.length>3661)throw Error("한 번에 3,660일까지 불러올 수 있어요.");
    function fields(line){
      const parts=line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/);
      return parts.map(c=>c.trim().replace(/^"([^"]*)"$/,"$1"));
    }
    if(fields(lines.shift()).join(",")!==ledgerHeader||!lines.length)throw Error("양식의 제목과 일별 데이터가 필요해요.");
    const seen=new Set();
    return lines.map((line,i)=>{
      if(line.length>300)throw Error("긴 행은 불러올 수 없어요.");
      const [d,...v]=fields(line),bad=()=>{throw Error((i+2)+"행의 날짜, 중복 또는 금액을 확인해 주세요.")};
      if(!/^20\d\d-\d\d-\d\d$/.test(d)||!Number.isFinite(Date.parse(d))||add(d,0)!==d||d>today()||seen.has(d)||v.length!==7)bad();
      seen.add(d);
      return [d,...v.map(c=>{
        if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(c))bad();
        const n=Number(c.replaceAll(",",""));if(n>1e11)bad();return n;
      })];
    });
  }
  // 장사노트 uses the existing per-account device ledger; it creates no second ledger.
  function noteSnapshot(month){
    load();
    if(!data)return {shop:null,rows:[]};
    const rows=(Array.isArray(data.ledger)?data.ledger:[]).filter(r=>Array.isArray(r)&&r.length===8&&typeof r[0]==="string"&&/^20\d\d-\d\d-\d\d$/.test(r[0])&&Number.isFinite(Date.parse(r[0]))&&add(r[0],0)===r[0]&&r[0]<=today()&&r.slice(1).every(v=>Number.isSafeInteger(v)&&v>=0&&v<=1e11)&&r[0].startsWith(month+"-")).sort((a,b)=>b[0].localeCompare(a[0]));
    const unique=[...new Map(rows.map(r=>[r[0],r])).values()];
    return {shop:{name:data.name,area:data.area,industry:AM_INDUSTRIES.find(x=>x.key===data.ind)?.name||""},rows:unique.map(r=>r.slice())};
  }
  async function noteSave(form){
    load();
    if(!data||!data.save)throw Error("먼저 내 가게 정보를 등록해 주세요.");
    const who=uid(), ownKey=key, original=data, raw=localStorage.getItem(ownKey);
    if(!raw)throw Error("기기 저장을 먼저 확인해 주세요.");
    const values=["date","sales","orders","materials","labor","fees","ads","other"].map(n=>form.elements[n].value);
    const [row]=parseLedger(ledgerHeader+"\n"+values.join(","));
    if(who){
      let res;try{res=await request();}catch{throw Error("계정 연결을 확인하지 못했습니다. 기존 기록은 유지됩니다.");}
      if(!valid(res.profile)||res.profile.name!==original.name||res.profile.ind!==original.ind||res.profile.area!==original.area)throw Error("등록한 매장 정보를 다시 확인해 주세요.");
    }
    if(!form.isConnected||who!==uid()||scope!==who||data!==original||localStorage.getItem(ownKey)!==raw)throw Error("기록이나 계정이 변경되었습니다. 새로고침 후 다시 시도해 주세요.");
    const all=new Map((original.ledger||[]).map(r=>[r[0],r]));
    if(all.has(row[0])&&!confirm(row[0]+" 기록을 수정할까요?"))return false;
    if(!all.has(row[0])&&all.size>=3660)throw Error("최대 3,660일 기록할 수 있습니다.");
    all.set(row[0],row);
    const replacement={...original,ledger:[...all.values()].sort((a,b)=>b[0].localeCompare(a[0]))};
    try{localStorage.setItem(ownKey,JSON.stringify(replacement));}catch{throw Error("기기 저장에 실패했습니다. 기존 기록은 그대로입니다.");}
    data=replacement;return true;
  }
  function noteExport(month){
    const {rows}=noteSnapshot(month);
    if(!rows.length)return;
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob(["\uFEFF"+ledgerHeader+"\r\n"+rows.map(r=>r.join(",")).join("\r\n")+"\r\n"],{type:"text/csv;charset=utf-8"}));
    a.download="jangsanote-"+month+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  function report(){
    const rows=data.ledger||[],d=add(today(),-1);
    const cur=rows.find(r=>r[0]===d),old=rows.find(r=>r[0]===add(d,-7));
    if(!cur)return day(d)+" 마감 기록이 없어요. 아래에서 하루 매출을 입력하거나 CSV를 불러오세요.";
    const delta=old?"지난주 같은 요일보다 "+won(Math.abs(cur[1]-old[1]))+(cur[1]===old[1]?" 차이":" "+(cur[1]>old[1]?"증가":"감소")):"지난주 같은 요일 기록 없음";
    const net=cur[1]-sumCosts(cur);
    let tip=net<0?"가장 큰 비용부터 확인하세요.":old&&cur[2]<old[2]?"주문 수가 줄었어요. 한산한 시간대 홍보를 시도해 보세요.":old&&cur[2]&&old[2]&&cur[1]/cur[2]<old[1]/old[2]?"객단가가 낮아졌어요. 함께 팔 수 있는 구성을 찾아보세요.":"오늘의 홍보를 기록해 다음 주와 비교하세요.";
    return day(d)+" 매출 "+won(cur[1])+" · "+cur[2]+"건\n"+delta+"\n입력 비용 "+won(sumCosts(cur))+" · 차액 "+won(net)+"\n"+tip;
  }
  function desk(){
    const rows=data.ledger||[],y=add(today(),-1);
    const rows7=rows.filter(r=>r[0]>=add(y,-6)&&r[0]<=y);
    const costs=ledgerHeader.split(",").slice(3).map((name,i)=>[name,rows7.reduce((a,r)=>a+r[i+3],0)]).sort((a,b)=>b[1]-a[1]);
    const live=cloud&&features.chat;
    return `<div class="mk-columns kim"><div>
    <div class="kim-report"><small>✦ 김실장　/　어제 마감</small><h2>오늘의 매장 보고</h2><p>${h(report())}</p>
    ${rows7.length?'<small>최근 7일 중 '+rows7.length+'일 입력 · 매출 '+won(rows7.reduce((a,r)=>a+r[1],0))+(costs[0][1]?' · 최대 비용 '+costs[0][0]+' '+won(costs[0][1]):'')+'</small>':""}
    ${btn("오늘 홍보 준비하기 →","open(0)","link")}</div>
    <div class="mk-box"><h2>김실장에게 물어보기</h2><small>${live?"동의하면 AI 대화 가능":"기본 도우미 · 생성형 AI 미연결"}</small>
    <div id="mk-history" aria-live="polite"></div>
    <form onsubmit="StoreMarketing.talk(event);return false">
    <label>도움받을 일<select id="mk-mode"><option>장사 고민</option><option>리뷰 답글</option><option>매출 점검</option><option>홍보 아이디어</option></select></label>
    <label>내용<textarea id="mk-question" maxlength="600" rows="3" placeholder="평일 저녁에 손님이 줄었어요."></textarea></label>
    <small>고객 이름·연락처를 제외하세요. 대화는 이 화면을 벗어나면 사라져요.</small>
    ${live?'<label><input type="checkbox" id="mk-ai"> OpenAI에 업종·지역·상품·특징·최근 대화와 입력 내용 전송에 동의</label><label><input type="checkbox" id="mk-include"> 어제 마감 요약도 포함</label>':""}
    <div class="mk-actions">${btn("음성 입력","listen()")}<button class="primary" id="mk-send">답변 보기</button></div><small id="mk-speech" role="status"></small></form></div>
    <div class="mk-box"><h2>매장 일별 기록</h2><p>기기에만 저장 · 채널 실적과 합산하지 않아요. 차액은 입력한 비용만 뺀 금액입니다.</p>
    <details id="mk-ledger"><summary>직접 입력 · CSV 가져오기</summary>
    <form onsubmit="StoreMarketing.addDay(event);return false"><div class="mk-grid">
    ${ledgerHeader.split(",").map((k,i)=>'<label>'+k+'<input required type="'+(i?'number" min="0" max="100000000000" step="1':'date" min="2000-01-01" max="'+today()+'" value="'+y)+'"></label>').join("")}</div>
    <button class="primary wide">하루 저장</button></form>
    <p>하루 한 줄 · 원 단위 · 환불 차감 후 매출과 비용을 중복 없이 적어 주세요. 없는 비용은 0으로 입력하세요.</p>
    ${btn("CSV 양식 받기","sample()")}
    <label>UTF-8 CSV 불러오기<input type="file" accept=".csv" onchange="StoreMarketing.importDays(this)"></label></details>
    <p id="mk-ledger-status" role="status">${h(feedback)}</p>
    ${rows.length?'<details><summary>저장한 기록 '+rows.length+'일</summary>'+rows.map(r=>'<p>'+h(r[0])+' · '+won(r[1])+' · '+r[2]+'건 · 비용 '+won(sumCosts(r))+'</p>').join("")+btn("매장 일별 기록 지우기","eraseDays()")+'</details>':""}</div></div>
    <div>${regional()}<div class="mk-box"><h2>사장님 업무 바로가기</h2><p>외부 사이트에서 직접 확인하고 게시하세요.</p>
    ${portals.map(([k,v])=>'<a target="_blank" rel="noopener noreferrer" href="'+v+'">'+k+' ↗</a>').join(" ")}</div></div></div>`;
  }
  function mergeDays(rows){
    const all=new Map((data.ledger||[]).map(r=>[r[0],r]));
    const n=rows.filter(r=>all.has(r[0])).length;
    if(!confirm(rows.length+"일을 반영할까요? 기존 "+n+"일의 기록이 교체됩니다."))return;
    rows.forEach(r=>all.set(r[0],r));
    data.ledger=[...all.values()].sort((a,b)=>b[0].localeCompare(a[0]));
    feedback=rows.length+"일 반영 · "+persist();draw(true);
  }
  function addDay(e){
    e.preventDefault();
    try{mergeDays(parseLedger(ledgerHeader+"\n"+Array.from(e.target.querySelectorAll("input"),el=>el.value).join(",")))}catch(err){$("ledger-status").textContent=err.message}
  }
  async function importDays(input){
    const file=input.files[0];if(!file)return;
    input.value="";
    if(file.size>524288)return $("ledger-status").textContent="512KB 이하 CSV를 선택하세요.";
    try{
      const src=await file.text();
      if(input.isConnected&&scope===uid())mergeDays(parseLedger(src));
    }catch(err){if(input.isConnected)$("ledger-status").textContent=err.message}
  }
  function sample(){
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob(["\uFEFF"+ledgerHeader+"\r\n"],{type:"text/csv;charset=utf-8"}));a.download="storeway-daily.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  }
  function eraseDays(){
    if(confirm("이 기기의 매장 일별 기록을 모두 지울까요?")){data.ledger=[];feedback=persist();draw()}
  }
  function stopVoice(){
    const rec=recognizer;recognizer=null;
    if(rec)try{rec.abort()}catch{}
  }
  window.addEventListener("pagehide",stopVoice);
  function listen(){
    const box=$("question"),msg=$("speech"),R=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(!R)return msg.textContent="키보드의 마이크로 입력해 주세요.";
    if(box.readOnly)return;
    if(recognizer){try{recognizer.stop()}catch{stopVoice();msg.textContent="음성 입력 종료"}return}
    if(!confirm("브라우저 음성 인식 서비스에 음성이 전송될 수 있어요. 한국어 음성 입력을 시작할까요?"))return;
    try{
      const rec=recognizer=new R();rec.lang="ko-KR";rec.continuous=false;
      msg.textContent="듣고 있어요. 입력 후 확인하고 보내세요.";
      rec.onresult=e=>{if(recognizer===rec&&box.isConnected&&scope===uid()&&!box.readOnly){
        const t=e.results?.[0]?.[0]?.transcript?.trim();
        if(!t){msg.textContent="다시 말씀해 주세요.";return}
        box.value=(box.value+(box.value?" ":"")+t).slice(0,600);msg.textContent="입력 내용을 확인하세요."}};
      rec.onerror=e=>{if(recognizer===rec){recognizer=null;msg.textContent=e.error==="not-allowed"?"마이크 권한을 확인하거나 키보드로 입력하세요.":"음성 입력이 어려워요. 키보드로 입력하세요."}};
      rec.onend=()=>{if(recognizer===rec)recognizer=null;if(msg.textContent.startsWith("듣고"))msg.textContent="음성 입력 종료"};
      rec.start();
    }catch{recognizer=null;msg.textContent="이 기기에서는 키보드로 입력하세요."}
  }
  function basic(mode,q){
    if(mode===2)return report();
    if(mode===1){
      const issue=/불친절|늦|불편|아쉽|실망|별로|오래|차갑|식었|누락|최악|짜요|느려/.test(q);
      return "답글 초안 · 직접 확인 후 사용하세요.\n안녕하세요. "+data.name+"입니다. "+(issue?"이용에 불편을 드려 죄송합니다. 남겨주신 내용을 바탕으로 부족했던 점을 살피겠습니다.":"시간을 내어 의견 남겨주셔서 감사합니다. 다음 방문에도 정성껏 맞이하겠습니다.");
    }
    if(mode===0&&/힘들|지쳐|막막|속상|우울/.test(q))return "매장을 혼자 챙기다 보면 버거울 때가 있죠. 오늘 가장 마음에 걸린 일 한 가지만 적어 보세요. 당장 해결할 일과 내일로 미룰 일을 나눠 보셔도 좋아요.";
    const g=infer(q);
    if(g<0&&mode===0)return "기본 모드에서는 매출 점검, 리뷰 답글, 홍보 아이디어를 도울 수 있어요. 자유 상담은 AI 연결이 필요합니다.";
    return [data.area+"에서 찾아오는 길과 간판 사진을 올려 보세요.","한산한 시간 1시간 전에 "+data.item+" 사진을 올리고 같은 요일 주문 수를 비교하세요.","재방문 고객에게 추천할 조합을 소개하세요.","예약 방법과 가능한 시간을 확인해 첫 줄에 적어보세요.",data.item+"의 준비 과정을 세 장면으로 찍어 숏폼으로 만들어 보세요."][g<0?data.goal:g];
  }
  async function talk(e){
    e.preventDefault();
    const el=$("history"),field=$("question"),q=field.value.trim(),mode=$("mode"),send=$("send");
    if(!q&&mode.selectedIndex!==2){field.focus();return}
    stopVoice();$("speech").textContent="";
    const ai=$("ai")?.checked;
    const question=mode.value+" · "+q;
    const history=Array.from(el.querySelectorAll("[data-role][data-shared]"),a=>({role:a.dataset.role,content:a.textContent}));
    const append=(role,t)=>{const p=document.createElement("p");p.dataset.role=role;if(ai)p.dataset.shared="1";p.textContent=t;el.append(p)};
    send.disabled=true;field.readOnly=true;send.textContent="확인 중";
    try{
      const answer=ai?(await request({action:"kim",kind:"chat",agree:true,history:history.slice(-6),question,report:$("include").checked?report():""})).answer:basic(mode.selectedIndex,q);
      if(!el.isConnected||uid()!==scope)return;
      append("user",question);append("assistant",answer);field.value="";
      el.scrollTop=el.scrollHeight;
    }catch(err){$("speech")&&el.isConnected&&($("speech").textContent=apiError(err))}
    finally{field.readOnly=false;send.disabled=false;send.textContent="답변 보기"}
  }
  const portals=[
    ["네이버 스마트플레이스","https://new.smartplace.naver.com/"],["네이버 데이터랩","https://datalab.naver.com/"],["카카오맵","https://map.kakao.com/"],
    ["당근비즈니스","https://business.daangn.com/"],["배민셀프서비스","https://self.baemin.com/"],["요기요 사장님","https://owner.yogiyo.co.kr/"],["쿠팡이츠","https://store.coupangeats.com/"],
    ["토스페이먼츠","https://dashboard.tosspayments.com/"],["스마트스토어","https://sell.smartstore.naver.com/"],["카페24","https://eclogin.cafe24.com/"],
    ["서울 상권분석","https://golmok.seoul.go.kr/"],["소상공인24","https://www.sbiz24.kr/"],["기업마당","https://www.bizinfo.go.kr/"],["KOSIS","https://kosis.kr/"],["기상청","https://www.weather.go.kr/"]
  ];
  // Official SEMAS CSV, local streaming aggregation. Retain no shop names or addresses.
  async function district(input){
    const file=input.files[0],out=$("distribution"),area=$("district").value.trim().split(/\s+/).filter(Boolean),word=$("sector").value.trim();
    input.value="";
    if(!file)return;
    if(!area.length||area.join("").length<2)return out.textContent="시군구 또는 동 이름을 먼저 입력하세요.";
    if(!/\.csv$/i.test(file.name)||file.size>524288000)return out.textContent="압축을 풀고 시도별 CSV 한 개를 선택해 주세요. 최대 500MB입니다.";
    const totals=new Map(),counts=new Map();
    let cols=null,points=0,matches=0,skipped=0,quoted=false,field="",row=[],lines=0;
    const norm=x=>x.replaceAll(" ","").replaceAll("(","").replaceAll(")","");
    function accept(r){
      if(r.length===1&&!r[0])return;
      if(!cols){
        cols=r.map(norm);
        if(!cols.includes("시군구명")||!cols.includes("상권업종소분류명"))throw Error();
        return;
      }
      if(r.length!==cols.length){skipped++;return}
      const pick=k=>r[cols.indexOf(k)]||"";
      const addr=[pick("시도명"),pick("시군구명"),pick("행정동명"),pick("법정동명")].join(" ");
      if(!area.every(v=>addr.includes(v)))return;
      const small=pick("상권업종소분류명"),district=[pick("시도명"),pick("시군구명")].join(" ");
      points++;
      if(word&&![small,pick("상권업종중분류명"),pick("상권업종대분류명"),pick("표준산업분류명")].some(v=>norm(v).includes(norm(word))))return;
      matches++;
      for(const [map,k] of [[totals,district],[counts,small]]){
        if(map.size>1000)throw Error();
        map.set(k,(map.get(k)||0)+1);
      }
    }
    let reader;
    try{
      const first=await file.slice(0,1024).text();
      reader=file.stream().pipeThrough(new TextDecoderStream(first.includes("시군구명")?"utf-8":"euc-kr")).getReader();
      input.disabled=true;out.textContent="기기에서 상가 정보 분류 중…";
      let escaped=false;
      for(;;){
        if(!out.isConnected){await reader.cancel();return}
        const {value,done}=await reader.read();
        if(done)break;
        for(const c of value){
          if(c==='"'){
            if(escaped){field+='"';escaped=false;quoted=true}
            else{escaped=quoted;quoted=!quoted}
            continue;
          }
          escaped=false;
          if(!quoted&&(c===","||c==="\n")){
            row.push(field.trim());field="";
            if(c==="\n"){accept(row);row=[];lines++}
          }else if(c!=="\r")field+=c;
          if(field.length>8192||row.length>180)throw Error();
        }
        out.textContent=lines.toLocaleString("ko-KR")+"행 확인 중…";
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(quoted)throw Error();
      if(row.length||field)accept([...row,field.trim()]);
      if(!cols)throw Error();
      const ranking=map=>[...map].sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,n])=>(k||"미분류")+" "+n+"곳").join(" · ");
      out.textContent=area.join(" ")+" · 파일 내 "+points+"곳"+(word?" 중 "+word+" 관련 "+matches+"곳":"")+"\n"+ranking(totals)+"\n"+ranking(counts)+(skipped?"\n열 개수 오류 "+skipped+"행 제외":"")+"\n파일 기준 집계입니다. 같은 이름의 지역과 실제 영업 여부를 확인하세요.";
    }catch{if(reader)await reader.cancel().catch(()=>{});out.textContent="소진공 상가정보 원본 CSV의 열 이름과 인코딩을 확인하세요."}
    finally{input.disabled=false}
  }
  function regional(){
    const labels={toss:"토스페이먼츠 거래",google:"Google 리뷰",local:"카카오 주변 검색",weather:"기상청 강수 예보",shops:"소진공 업종 구성",trends:"네이버 검색 추세"};
    const button=(k,name)=>features[k]?btn(name,"lookup(this)","link").replace('type="button"','type="button" data-kind="'+k+'"'):"";
    const term=AM_INDUSTRIES.find(x=>x.key===data.ind).name;
    return `<div class="mk-box"><h2>매장 연동과 상권</h2>
      <details id="mk-district-panel"><summary>전국 상가 파일로 상권 분석</summary>
      <a href="https://www.data.go.kr/data/15083033/fileData.do" target="_blank" rel="noopener noreferrer">소상공인시장진흥공단 원본 받기 ↗</a>
      <p>분기별 자료의 압축을 풀고 지역과 업종을 정한 다음 시도별 CSV를 선택하세요. 파일은 서버로 전송하지 않아요.</p>
      <label>지역<input id="mk-district" maxlength="40" value="${h(data.area)}" placeholder="안양시 동안구"></label>
      <label>업종 (선택)<input id="mk-sector" maxlength="30" placeholder="예) 카페"></label>
      <label>상가정보 CSV 선택<input type="file" accept=".csv" onchange="StoreMarketing.district(this)"></label><div id="mk-distribution" role="status"></div></details>
      <p>${!scope?"로그인 후 연동 상태를 확인할 수 있어요.":!cloud?"계정 연결을 확인하세요.":"직접 연결된 매장만 조회해요. 상권 조회 시 해당 서비스에 검색어나 좌표를 전송해요."}</p>
      ${Object.entries(labels).map(([k,v])=>'<div class="mk-line"><span>'+v+'</span><small>'+(!cloud?'미확인':features[k]?'설정됨 · 조회 전':'미설정')+'</small></div>').join("")}
      ${cloud&&features.toss?button("toss","어제 거래 확인")+'<div id="mk-toss" role="status"></div>':""}
      ${cloud&&features.google?button("google","미답변 리뷰 확인")+'<div id="mk-google" role="status"></div>':""}
      ${cloud&&["local","weather","trends","shops"].some(k=>features[k])?`
      <label>업종 또는 검색어<input id="mk-word" value="${h(term)}" maxlength="40"></label>
      ${button("trends","전국 검색 추세 확인")}
      <div id="mk-trends" role="status"></div>
      ${features.local?`<label>매장명 또는 기준 장소<input id="mk-place" maxlength="80" value="${h(data.area+" "+data.name)}"></label>
      ${button("local","카카오에서 기준점 찾기")}<div id="mk-local" role="status"></div>`:""}
      ${features.weather||features.shops||features.local?`<details id="mk-point"><summary>기준 좌표로 조회</summary>
      <div class="mk-grid"><label>경도<input type="number" step="any" id="mk-x"></label><label>위도<input type="number" step="any" id="mk-y"></label></div>
      ${button("local","카카오 반경 500m 검색")}${button("shops","소진공 반경 500m 조회")}${button("weather","기상청 예보 보기")}
      <div id="mk-near" role="status"></div><div id="mk-shops" role="status"></div><div id="mk-weather" role="status"></div></details>`:""}`:""}
      </div>`;
  }
  function apiError(e){
    return ({"429":"오늘의 조회 한도에 도달했어요.","401":"다시 로그인해 주세요.","403":"내 가게 등록과 연동 설정을 확인하세요.","409":"서비스 연결을 확인해 주세요.","400":"검색어나 좌표를 확인해 주세요."})[e.message]||"응답을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.";
  }
  function point(x,y){
    $("x").value=x;$("y").value=y;$("point").open=true;
    for(const k of ["near","weather","shops"])$(k).textContent="";
  }
  async function lookup(el){
    const kind=el.dataset.kind,keyword=$("word")?.value.trim(),location=el.closest("details");
    const out=$(kind==="local"&&location?"near":kind);
    const b={action:"kim",kind,agree:true};
    if(location){
      b.x=$("x").valueAsNumber;b.y=$("y").valueAsNumber;
      if(!Number.isFinite(b.x)||!Number.isFinite(b.y))return out.textContent="먼저 기준 장소를 고르거나 좌표를 입력하세요.";
    }else if(kind==="local")b.place=$("place").value.trim();
    if(kind==="trends"||(location&&kind==="local"))b.keyword=keyword;
    out.textContent="조회 중…";el.disabled=true;
    try{
      const r=await request(b);
      if(!out.isConnected||scope!==uid()||(location&&(b.x!==$("x").valueAsNumber||b.y!==$("y").valueAsNumber)))return;
      if(kind==="toss")out.textContent=r.day+" 토스페이먼츠 · 승인 "+r.count+"건 "+won(r.approved)+" · 취소/부분취소 "+r.cancels+"건 · 기타 "+r.other+"건. 취소 차감 전이며 매장 전체 매출에는 합산하지 않아요.";
      if(kind==="google")out.textContent="Google 비즈니스 프로필 · 최근 업데이트 리뷰 "+r.count+"개 중 미답변 "+r.unanswered+"개";
      if(r.places)out.innerHTML=r.places.map(a=>btn(h(a.name)+" · "+h(a.address),"point("+Number(a.x)+","+Number(a.y)+")")).join("")||"장소를 찾지 못했어요.";
      if(r.near)out.innerHTML="<p>카카오맵 · "+h(keyword)+" 검색 결과 중 가까운 순 최대 10곳</p>"+(r.near.map(a=>'<a href="https://place.map.kakao.com/'+encodeURIComponent(a.id)+'" target="_blank" rel="noopener noreferrer">'+h(a.name)+" · "+h(a.meters)+"m ↗</a>").join("")||"검색 결과 없음");
      if(r.top)out.textContent="소상공인시장진흥공단 상가정보 · 반경 500m 첫 "+r.count+"건의 업종 분포 (전체 집계 아님)\n"+r.top.map(a=>a.join(" ")).join(" · ");
      if(r.points)out.textContent="네이버 데이터랩 · "+keyword+" 전국 상대지수 (검색 건수 아님)\n"+(r.points.map(a=>a.day+"　"+a.index.toFixed(1)).join("\n")||"자료 부족");
      if(r.from)out.textContent="기상청 · "+r.from+" ~ "+r.to+" (한국시간)\n시간대별 강수확률 중 최고 "+r.peak+"%"+(r.peak>=60?" · 비 오는 날 방문 안내를 준비하세요.":"");
    }catch(e){out.textContent=apiError(e)}
    finally{el.disabled=false}
  }
  return {noteSnapshot,noteSave,noteExport,dailySnapshot:()=>{load();const r=data?.ledger?.find(row=>row[0]===add(today(),-1));return r?{sales:r[1],cost:sumCosts(r)}:null;},district,listen,talk,lookup,point,importDays,eraseDays,addDay,sample,my,mount,start,ask,localClear,guide,page,open,submit,example,record,loadMedia,bep,posted,movie,landing,qr,sound:on=>media.music=on,
    shape:n=>{media.ratio=n;draw()},color:()=>{media.style=(media.style+1)%3;refresh()},
    phrase:(i,s)=>{media[i?"sub":"text"]=s;refresh()},destination:v=>media.link=v.trim(),lengthOf:v=>media.seconds=v,
    download:()=>{drawArt($("art"));$("art").toBlob(b=>storeFile(b,"storeway-"+shapes[media.ratio][1]+".png"))},
    wipe:()=>{dispose();draw()},channel:changeChannel,video:()=>changeChannel(6),
    edit:()=>{editing=!editing;draw(true)},
    select:i=>{idx=i;open(0)},
    tick:i=>{const k=idx*3+i;data.done=data.done.includes(k)?data.done.filter(v=>v!==k):data.done.concat(k);feedback=persist();draw()},
    draft:s=>{data.drafts[idx*10+channel]=s;$("msg").textContent=persist()},
    change:()=>{if(data.drafts[idx*10+channel]!==undefined&&!confirm("현재 문구를 새 초안으로 바꿀까요?"))return;variant=(variant+1)%3;delete data.drafts[idx*10+channel];data.drafts[idx*10+channel]=copyText();feedback=persist();draw()},
    copy:async()=>{const el=$("copy"),msg=$("copied");try{await navigator.clipboard.writeText(el.value);msg.textContent="복사했어요."}catch{el.focus();el.select();msg.textContent="선택한 내용을 길게 눌러 복사해 주세요."}},
    discard:()=>{photo="";draw()},
    drop:i=>{if(confirm("선택한 기록을 삭제할까요?")){data.records.splice(i,1);feedback=persist();draw()}},
    clear
  };
})();

/* Daily shop workspace: deliberately device-local. Never send ledger or preferences
   to public feeds; existing account/market/community gates remain in charge. */
var DailyHub = (function(){
  "use strict";
  const tabs={today:"홈",ledger:"매출·비용",prices:"원가",feed:"맞춤 광장",magazine:"매거진",saved:"일정·저장"};
  const tasks=["어제 매출·비용 기록하기","오늘 홍보 한 가지 실행하기","재고·발주 확인하기","고객 후기 확인하기"];
  const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10);
  const idOk=v=>typeof v==="string"&&/^[0-9a-f-]{36}$/i.test(v);
  const slugOk=v=>typeof v==="string"&&/^[a-z0-9-]{1,120}$/.test(v);
  const safeDay=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
  const owner=()=>window.amAuthUid?.()||"guest";
  const key=()=> "storeway.daily.v1."+owner();
  const blank=()=>({days:{},topics:[],region:"",industry:"",saved:[],reminders:[],prices:[],seen:"",readSupport:[]});
  let currentKey="", state=blank(), msg="", request=0;
  function load(){
    const k=key();
    if(currentKey===k)return state;
    currentKey=k;state=blank();msg="";noteMonth="";
    try{
      const raw=JSON.parse(localStorage.getItem(k));
      if(raw&&typeof raw==="object"){
        state.days=Object.fromEntries(Object.entries(raw.days||{}).filter(([d,a])=>safeDay(d)&&Array.isArray(a)).slice(-90).map(([d,a])=>[d,tasks.map((_,i)=>a[i]===true)]));
        state.topics=Array.isArray(raw.topics)?raw.topics.filter(t=>Object.hasOwn(SQUARE_TABS,t)):[];
        state.region=typeof raw.region==="string"?raw.region.slice(0,30):"";
        state.industry=SQUARE_INDUSTRIES.includes(raw.industry)?raw.industry:"";
        state.saved=Array.isArray(raw.saved)?raw.saved.filter(validSaved).slice(0,200):[];
        state.reminders=Array.isArray(raw.reminders)?raw.reminders.filter(r=>r&&typeof r.id==="string"&&typeof r.text==="string"&&safeDay(r.date)).slice(0,90):[];
        state.prices=Array.isArray(raw.prices)?raw.prices.filter(validPrice).slice(0,200):[];
        state.seen=typeof raw.seen==="string"?raw.seen:"";
        state.readSupport=Array.isArray(raw.readSupport)?raw.readSupport.filter(v=>typeof v==="string").slice(0,200):[];
      }
    }catch{}
    return state;
  }
  function validSaved(x){return x&&typeof x.title==="string"&&(x.kind==="post"&&idOk(x.id)||x.kind==="guide"&&slugOk(x.id));}
  function validPrice(x){return x&&safeDay(x.date)&&typeof x.name==="string"&&["kg","g","L","개","박스"].includes(x.unit)&&Number.isFinite(x.qty)&&x.qty>0&&Number.isFinite(x.total)&&x.total>=0;}
  function persist(){
    if(currentKey!==key()){load();return false;}
    try{localStorage.setItem(currentKey,JSON.stringify(state));msg="이 기기에 저장했습니다.";return true;}
    catch{msg="기기 저장에 실패했습니다. 새로고침하면 변경 사항이 사라질 수 있습니다.";return false;}
  }
  const e=esc;
  const link=(url,label)=>'<a class="daily-link" href="'+e(url)+'">'+e(label)+' <span aria-hidden="true">→</span></a>';
  const money=v=>Math.round(v).toLocaleString("ko-KR")+"원";
  const due=()=>state.reminders.filter(r=>!r.done&&r.date<=day()).length;
  function bookmarkButton(kind,id,title){
    const s=load(), saved=s.saved.some(x=>x.kind===kind&&x.id===id);
    if(!validSaved({kind,id,title}))return "";
    return '<button type="button" class="daily-btn" data-daily-bookmark="'+e(kind)+'" data-id="'+e(id)+'" data-title="'+e(title)+'" aria-pressed="'+saved+'">'+(saved?"저장 취소":"저장하기")+'</button>';
  }
  function saveBookmark(button){
    load();
    const item={kind:button.dataset.dailyBookmark,id:button.dataset.id,title:button.dataset.title};
    if(!validSaved(item))return;
    const exists=state.saved.some(x=>x.kind===item.kind&&x.id===item.id);
    if(exists)state.saved=state.saved.filter(x=>!(x.kind===item.kind&&x.id===item.id));
    else if(state.saved.length<200)state.saved.unshift(item);
    else {msg="저장은 200개까지 가능합니다.";status();return;}
    persist();
    document.querySelectorAll("[data-daily-bookmark]").forEach(b=>{
      if(b.dataset.id===item.id&&b.dataset.dailyBookmark===item.kind){b.setAttribute("aria-pressed",String(!exists));b.textContent=exists?"저장하기":"저장 취소";}
    });
    if(active()==="saved"&&document.getElementById("daily-hub"))paint();else status(button);
  }
  function status(button){
    let target=document.getElementById("daily-status");
    if(!target&&button){
      target=document.createElement("span");target.id="daily-status";target.className="daily-status";target.setAttribute("role","status");button.after(target);
    }
    if(target)target.textContent=msg;
  }
  const active=()=>Object.hasOwn(tabs,nowQS("tab"))?nowQS("tab"):"today";
  function page(){
    load();
    const t=active();
    return '<section class="daily-shell w" id="daily-hub"><header class="daily-head"><div><p class="daily-date">'+e(day())+'</p><h1>장사노트</h1><p>인수인계 · 매출, 비용, 매장 할 일을 한곳에서</p></div>'+link("/operation?marketing=1","AI 김실장")+'</header>'+
      '<nav class="daily-nav" aria-label="장사노트 메뉴">'+Object.entries(tabs).map(([k,v])=>'<a href="/operation?daily=1&amp;tab='+k+'"'+(k===t?' aria-current="page"':'')+'>'+e(v)+(k==="saved"&&due()?' <span class="daily-count">'+due()+'</span>':'')+'</a>').join("")+'</nav><div id="daily-body">'+body(t)+'</div>'+
      '<footer class="daily-foot"><p>체크리스트, 관심 설정, 저장, 알림, 원가 기록은 이 기기에만 저장됩니다. 자동 동기화와 푸시 알림은 제공하지 않습니다.</p><button class="daily-btn" type="button" data-daily-clear>이 기기의 내 가게 설정·기록 지우기</button><p id="daily-status" class="daily-status" role="status">'+e(msg)+'</p></footer></section>';
  }
  function setCard(title,description,url,label){return '<article class="daily-card"><h2>'+e(title)+'</h2><p>'+e(description)+'</p>'+link(url,label)+'</article>';}
  const monthNow=()=>day().slice(0,7);
  const noteMonths=()=>{const now=monthNow();const d=Date.parse(now+"-01");return Array.from({length:12},(_,i)=>{const x=new Date(d);x.setUTCMonth(x.getUTCMonth()-i);return x.toISOString().slice(0,7);});};
  let noteMonth="";
  const selectedMonth=()=>noteMonths().includes(noteMonth)?noteMonth:monthNow();
  function noteTotals(rows){return rows.reduce((v,r)=>({sales:v.sales+r[1],orders:v.orders+r[2],cost:v.cost+r.slice(3).reduce((a,b)=>a+b,0)}),{sales:0,orders:0,cost:0});}
  function noteMetrics(rows){
    if(!rows.length)return '<div class="note-empty"><strong>아직 이 달의 기록이 없습니다.</strong><p>매출과 비용을 직접 기록하면 월간 합계가 표시됩니다.</p></div>';
    const t=noteTotals(rows);
    return '<div class="note-metrics"><div><small>입력 매출</small><strong>'+money(t.sales)+'</strong></div><div><small>입력 비용</small><strong>'+money(t.cost)+'</strong></div><div><small>입력 차액</small><strong>'+money(t.sales-t.cost)+'</strong></div></div><p class="note-meta">'+rows.length+'일 기록 · 주문 '+t.orders.toLocaleString("ko-KR")+'건 · 실제 회계 손익과 다를 수 있습니다.</p>';
  }
  function monthCard(){
    const month=monthNow(), {shop,rows}=StoreMarketing.noteSnapshot(month);
    return '<article class="daily-card note-overview daily-wide"><div class="daily-row"><div><p class="note-kicker">'+e(month.replace("-","년 ")+"월")+'</p><h2>'+e(shop?.name||"나의 매장")+'</h2>'+(shop?'<p>'+e(shop.area)+" · "+e(shop.industry)+'</p>':'')+'</div>'+link("/operation?daily=1&tab=ledger","장부 보기")+'</div>'+noteMetrics(rows)+link(shop?"/operation?daily=1&tab=ledger":"/operation?marketing=1",shop?"오늘 매출·비용 기록":"내 가게 등록")+'</article>';
  }
  function ledgerBody(){
    const m=selectedMonth(), snap=StoreMarketing.noteSnapshot(m), rows=snap.rows;
    const last=rows.slice(0,7), max=Math.max(1,...last.map(r=>r[1]));
    const t=noteTotals(rows), costNames=["재료비","인건비","수수료","광고비","기타비용"];
    const date=m===monthNow()?day():m+"-"+new Date(Date.UTC(Number(m.slice(0,4)),Number(m.slice(5)),0)).getUTCDate();
    const fields=[["sales","매출"],["orders","주문 수"],["materials","재료비"],["labor","인건비"],["fees","수수료"],["ads","광고비"],["other","기타비용"]];
    return '<div class="daily-grid"><article class="daily-card daily-wide note-overview"><div class="daily-row"><h2>월간 매출·비용</h2><label class="note-month">조회 월<select id="note-month">'+noteMonths().map(v=>'<option value="'+v+'" '+(v===m?"selected":"")+'>'+v+'</option>').join("")+'</select></label></div>'+noteMetrics(rows)+(rows.length?'<button type="button" class="daily-btn" data-note-export>CSV 내려받기</button>':"")+'</article>'+
      '<article class="daily-card"><h2>하루 기록</h2>'+(snap.shop?'<p>매출·비용은 이 브라우저에만 저장됩니다. 환불 차감 매출과 비용을 중복 없이 입력하세요. 입력하지 않은 비용은 합계에 포함되지 않습니다.</p><form id="note-entry"><div class="daily-fields"><label>날짜<input type="date" name="date" required min="'+noteMonths().at(-1)+"-01"+'" max="'+day()+'" value="'+date+'"></label>'+fields.map(([key,label])=>'<label>'+label+(key==="orders"?" (건)":" (원)")+'<input type="number" inputmode="numeric" name="'+key+'" required min="0" max="100000000000" step="1" '+(key==="sales"?"":'value="0"')+' placeholder="'+(key==="sales"?"매출 입력":"0")+'"></label>').join("")+'</div><button class="daily-btn daily-primary">하루 기록 저장</button></form><p id="note-status" role="status" aria-live="polite"></p>':'<p>먼저 기존 내 가게 정보를 등록하면 같은 장부에 기록할 수 있습니다.</p>'+link("/operation?marketing=1","내 가게 등록"))+'</article>'+
      '<article class="daily-card"><h2>최근 입력한 매출</h2>'+(last.length?'<div class="note-bars">'+last.slice().reverse().map(r=>'<div><span>'+r[0].slice(5)+'</span><div class="note-bar"><i style="width:'+Math.round(r[1]/max*100)+'%"></i></div><b>'+money(r[1])+'</b></div>').join("")+'</div>':'<p>기록을 입력하면 최근 매출이 표시됩니다. 미입력일은 집계하지 않습니다.</p>')+'<h2>비용 구성</h2>'+(rows.length?'<div class="note-cost">'+costNames.map((n,i)=>'<div><span>'+n+'</span><b>'+money(rows.reduce((v,r)=>v+r[i+3],0))+'</b></div>').join("")+'</div>':'<p>입력한 비용 내역이 없습니다.</p>')+'</article>'+
      '<article class="daily-card daily-wide"><h2>일별 장부</h2>'+(rows.length?'<div class="note-history">'+rows.map(r=>'<div><strong>'+r[0]+'</strong><span>매출 '+money(r[1])+' · 비용 '+money(r.slice(3).reduce((a,b)=>a+b,0))+'</span><button type="button" class="daily-btn" data-note-edit="'+r[0]+'">수정</button></div>').join("")+'</div>':'<p>저장한 일별 기록이 없습니다.</p>')+link("/operation?marketing=1","김실장 · 기존 CSV 가져오기")+'</article></div>';
  }
  function noteFill(date){
    const form=document.getElementById("note-entry");if(!form)return;
    const row=StoreMarketing.noteSnapshot(date.slice(0,7)).rows.find(r=>r[0]===date);
    form.elements.date.value=date;
    ["sales","orders","materials","labor","fees","ads","other"].forEach((key,i)=>form.elements[key].value=row?row[i+1]:i?0:"");
  }
  function todayBody(){
    const checked=state.days[day()]||[], total=checked.filter(Boolean).length;
    const ledger=StoreMarketing.dailySnapshot();
    const days=Array.from({length:7},(_,i)=>new Date(Date.parse(day())-(6-i)*864e5).toISOString().slice(0,10));
    const reminderRows=state.reminders.filter(r=>!r.done&&r.date<=day()).sort((a,b)=>a.date.localeCompare(b.date));
    return '<div class="daily-grid daily-today">'+monthCard()+'<article class="daily-card daily-ledger"><h2>어제 마감</h2>'+
      (ledger?'<div class="daily-metrics"><div><small>매출</small><strong>'+money(ledger.sales)+'</strong></div><div><small>입력 비용</small><strong>'+money(ledger.cost)+'</strong></div><div><small>입력 차액</small><strong>'+money(ledger.sales-ledger.cost)+'</strong></div></div><p>입력한 항목 기준 · 실제 회계 손익과 다를 수 있습니다.</p>':'<p>이 기기에 어제의 마감 기록이 없습니다.</p>')+
      link("/operation?marketing=1","매출·비용 기록 / 김실장")+'</article><article class="daily-card daily-task"><h2>오늘 할 일 <span>'+total+' / '+tasks.length+'</span></h2><progress max="'+tasks.length+'" value="'+total+'"></progress>'+
      '<div class="daily-checks">'+tasks.map((t,i)=>'<label><input type="checkbox" data-daily-task="'+i+'" '+(checked[i]?"checked":"")+'>'+e(t)+'</label>').join("")+'</div>'+
      '<div class="daily-week" aria-label="최근 7일 완료 현황">'+days.map(d=>'<span'+((state.days[d]||[]).every(Boolean)&&(state.days[d]||[]).length===tasks.length?' class="done"':'')+'>'+d.slice(5).replace("-",".")+' <small>'+((state.days[d]||[]).filter(Boolean).length)+'/'+tasks.length+'</small></span>').join("")+'</div></article>'+
      '<article class="daily-card daily-due"><h2>놓치지 말아야 할 일</h2>'+(reminderRows.length?'<ul>'+reminderRows.slice(0,4).map(r=>'<li>'+e(r.date)+" · "+e(r.text)+'</li>').join("")+'</ul>':'<p>오늘까지 예정된 알림이 없습니다.</p>')+link("/operation?daily=1&tab=saved","일정 추가·관리")+'</article>'+

      '<article class="daily-card daily-support-card"><h2>최근 지원사업 공고</h2><div id="daily-support" role="status">공고를 불러오는 중입니다.</div>'+link("/support","공고 전체·검색")+"</article>"+
      dailyGuideCard()+'<article class="daily-card daily-shortcut"><h2>자주 쓰는 서비스</h2><div class="daily-quick">'+
      [["/operation?marketing=1","오늘 홍보"],["/operation?daily=1&tab=feed","맞춤 광장"],["/tools","사업 계산도구"],["/operation?daily=1&tab=prices","원가 기록"],["/stores","매장 매물"],["/assets","시설·집기"]].map(([url,label])=>link(url,label)).join("")+'</div></article></div>';
  }
  function dailyGuideCard(){
    const all=(window.AM_CONTENTS||[]).filter(c=>slugOk(c.slug)&&!c.industry);
    const library=state.topics.includes("closure")?all.filter(c=>c.side==="close"):all.filter(c=>c.side!=="close"&&["admin","marketing","labor","staff","tax","repair","stock","equip","supply","it","support","fund"].includes(c.cat));
    if(!library.length)return "";
    const c=library[Math.floor(Date.parse(day())/864e5)%library.length];
    return '<article class="daily-card daily-guide-card"><h2>오늘 읽을 가이드</h2><a href="/content/'+e(c.slug)+'"><strong>'+e(c.title)+'</strong></a><p>'+e(c.lead||"")+'</p>'+bookmarkButton("guide",c.slug,c.title)+' '+link("/operation?daily=1&tab=magazine","매거진")+'</article>';
  }
  function options(values,selected){
    return ['<option value="">전체</option>'].concat(values.map(v=>'<option'+(v===selected?' selected':'')+' value="'+e(v)+'">'+e(v)+'</option>')).join("");
  }
  function feedBody(){
    return '<div class="daily-grid"><article class="daily-card daily-wide"><div class="daily-row"><h2>관심 주제 설정</h2>'+link("/square","전체 광장")+'</div><form id="daily-interests"><div class="daily-chips">'+Object.entries(SQUARE_TABS).map(([k,v])=>'<label><input type="checkbox" name="topic" value="'+k+'" '+(state.topics.includes(k)?"checked":"")+'>'+e(v)+'</label>').join("")+'</div><div class="daily-fields"><label>지역<select name="region">'+options(["전국"].concat((window.AM_REGIONS||[]).map(r=>r.name)),state.region)+'</select></label><label>업종<select name="industry">'+options(SQUARE_INDUSTRIES,state.industry)+'</select></label></div><button class="daily-btn daily-primary">관심 설정 저장</button></form></article>'+
      '<article class="daily-card daily-wide"><div class="daily-row"><h2>최근 맞춤 글</h2>'+link("/square?tab=diary&write=1&diary=1","장사 일기 쓰기")+'</div><p>선택한 게시판과 지역·업종 태그가 맞는 최근 공개 글을 보여줍니다. 전체 검색은 광장에서 이용하세요.</p><div id="daily-feed" role="status">게시글을 불러오는 중입니다.</div></article>'+
      setCard("오늘의 투표","운영자가 등록한 투표가 있으면 광장에서 참여할 수 있습니다.","/square?tab=today","투표·자유 이야기")+setCard("질문과 고민","다른 사장님에게 물어보세요.","/square?tab=question&write=1","질문 남기기")+'</div>';
  }
  function magazineBody(){
    return '<article class="daily-card"><div class="daily-row"><h2>사장님 매거진</h2>'+link("/content","모든 가이드")+'</div><p>실제 작성된 가이드를 읽고 필요한 글을 저장하세요. 뉴스가 아닌 운영·창업에 관한 실용 자료입니다.</p><label class="daily-search">가이드 검색<input id="daily-guide-search" type="search" placeholder="원가, 매출, 창업, 철거 등"></label><div id="daily-guides">'+guides("")+'</div></article>';
  }
  function guides(q){
    q=q.trim().toLowerCase();
    const rows=(window.AM_CONTENTS||[]).filter(c=>slugOk(c.slug)&&(!q||[c.title,c.lead,c.cat].join(" ").toLowerCase().includes(q)));
    if(!rows.length)return '<p>검색 결과가 없습니다.</p>';
    return '<ul class="daily-list">'+rows.slice(0,24).map(c=>'<li><div><a href="/content/'+e(c.slug)+'"><strong>'+e(c.title)+'</strong></a><p>'+e(c.lead||"")+'</p></div>'+bookmarkButton("guide",c.slug,c.title)+'</li>').join("")+'</ul>'+(rows.length>24?'<p>처음 24개 글을 표시합니다. 검색하거나 '+link("/content","가이드 전체")+'</p>':"");
  }
  function pricesBody(){
    const latest=state.prices.slice().sort((a,b)=>b.date.localeCompare(a.date));
    return '<div class="daily-grid"><article class="daily-card daily-wide"><h2>매입 원가 기록</h2><p>직접 입력한 거래 단가를 같은 품목·같은 단위로 비교합니다. 공개 시장이나 실제 공급업체 시세가 아닙니다.</p><form id="daily-price-form"><div class="daily-fields"><label>품목<input required name="name" maxlength="50" placeholder="예: 원두"></label><label>매입일<input required type="date" name="date" value="'+day()+'" max="'+day()+'"></label><label>수량<input required type="number" min="0.001" max="1000000" step="0.001" name="qty"></label><label>단위<select name="unit">'+["kg","g","L","개","박스"].map(u=>'<option>'+u+'</option>').join("")+'</select></label><label>총 매입액(원)<input required name="total" type="number" min="0" max="100000000000" step="1"></label></div><button class="daily-btn daily-primary">원가 기록 추가</button></form><div class="daily-list">'+(latest.length?latest.map((r,i)=>{const previous=latest.slice(i+1).find(p=>p.name===r.name&&p.unit===r.unit);return '<div class="daily-price-row"><div><strong>'+e(r.name)+" · "+money(r.total/r.qty)+"/"+e(r.unit)+'</strong><p>'+e(r.date)+" · "+r.qty.toLocaleString("ko-KR")+e(r.unit)+" · "+money(r.total)+(previous?" · 이전 대비 "+((r.total/r.qty-previous.total/previous.qty)>=0?"+":"")+money(r.total/r.qty-previous.total/previous.qty):"")+'</p></div><button class="daily-btn" type="button" data-daily-remove-price="'+e(r.id)+'">삭제</button></div>';}).join(""):"<p>아직 매입 원가 기록이 없습니다.</p>")+'</div></article>'+
      '<article class="daily-card"><h2>공개 농산물 시세</h2><p>한국농수산식품유통공사 KAMIS 조사 가격입니다. 실제 납품 견적과 다를 수 있습니다.</p><div class="daily-fields"><label>품목 검색<input type="search" id="daily-kamis-search" placeholder="예: 배추"></label><label>구분<select id="daily-kamis-kind"><option value="">전체</option><option value="02">도매</option><option value="01">소매</option></select></label></div><div id="daily-kamis" role="status">공개 시세를 불러오는 중입니다.</div><a class="daily-link" href="https://www.kamis.or.kr/" target="_blank" rel="noopener noreferrer">KAMIS 원문 보기 →</a></article>'+setCard("원가율 계산","매입한 가격을 기준으로 판매 원가와 마진을 계산하세요.","/tools/cost","원가 계산")+'</div>';
  }
  function savedBody(){
    return '<div class="daily-grid"><article class="daily-card"><h2>내 알림 · 일정</h2><p>지원사업 마감이나 계약·발주 일정을 직접 추가하면 이 화면이 예정일에 알려드립니다.</p><form id="daily-reminder-form"><label>할 일<input required name="text" maxlength="100"></label><label>예정일<input required type="date" name="date" value="'+day()+'"></label><button class="daily-btn daily-primary">일정 추가</button></form><div class="daily-list">'+(state.reminders.length?state.reminders.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(r=>'<div class="daily-reminder"><label><input type="checkbox" data-daily-done="'+e(r.id)+'" '+(r.done?"checked":"")+'><span>'+e(r.text)+'<small>'+e(r.date)+(r.done?" · 완료":r.date<=day()?" · 확인 필요":"")+'</small></span></label><button class="daily-btn" type="button" data-daily-remove-reminder="'+e(r.id)+'">삭제</button></div>').join(""):"<p>등록한 일정이 없습니다.</p>")+'</div></article>'+
      '<article class="daily-card"><h2>저장한 글</h2><p>삭제되거나 비공개된 글은 원문에서 접근할 수 없습니다.</p>'+(state.saved.length?'<ul class="daily-list">'+state.saved.map(x=>'<li><a href="'+(x.kind==="post"?"/square/post/":"/content/")+encodeURIComponent(x.id)+'"><strong>'+e(x.title)+'</strong></a>'+bookmarkButton(x.kind,x.id,x.title)+'</li>').join("")+'</ul>':"<p>광장 게시글이나 매거진을 저장해 보세요.</p>")+'</article></div>';
  }

  function supportReminderButton(item){
    if(!item||typeof item.title!=="string")return "";
    const match=String(item.period||"").match(/^\s*(\d{4})[-.]?(\d{2})[-.]?(\d{2})\s*[~～–]\s*(\d{4})[-.]?(\d{2})[-.]?(\d{2})\s*$/);
    if(!match)return "";
    const date=[match[4],match[5],match[6]].join("-");
    if(!safeDay(date)||date<day())return "";
    return '<button type="button" class="daily-btn" data-daily-support-date="'+e(date)+'" data-daily-support-title="'+e(item.title.slice(0,100))+'">마감 일정에 추가</button>';
  }
  async function fetchSupport(){
    const target=document.getElementById("daily-support");if(!target)return;
    const k=key();try{
      const r=await fetch("/api/support-feed",{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();
      const data=await r.json();if(!Array.isArray(data.items)||!Number.isFinite(Date.parse(data.refreshed_at)))throw Error();
      if(!target.isConnected||k!==key())return;
      const all=data.items.filter(x=>typeof x?.title==="string"&&/^PBLN_\d+$/.test(x.id));
      const region=state.region&&state.region!=="전국"?state.region:"";
      const selected=region?all.filter(x=>[x.title,x.tags,x.org].join(" ").includes(region)):all;
      const stale=Date.now()-Date.parse(data.refreshed_at)>1728e5;
      target.innerHTML='<p>기업마당 · '+e(new Date(data.refreshed_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}))+(stale?" · 갱신 지연":"")+(region?" · "+e(region)+" 키워드 일치":"")+'<br>접수 여부와 실제 신청 대상은 원문 확인</p>'+
       (selected.length?'<ul>'+selected.slice(0,3).map(x=>'<li>'+e(x.title)+' '+supportReminderButton(x)+'</li>').join("")+'</ul>':'<p>최근 공고 중 관심 지역 조건에 맞는 공고가 없습니다.</p>');
    }catch{if(target.isConnected)target.textContent="자동 공고를 불러오지 못했습니다. 지원사업 페이지의 공식 기관 안내에서 확인하세요.";}
  }
  async function fetchKamis(){
    const target=document.getElementById("daily-kamis");if(!target)return;
    let data;
    try{
      const r=await fetch("/api/kamis-feed",{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();
      data=await r.json();if(!Array.isArray(data.items)||!Number.isFinite(Date.parse(data.refreshed_at)))throw Error();
      if(!target.isConnected)return;
    }catch{if(target.isConnected)target.textContent="자동 시세를 불러오지 못했습니다. KAMIS 원문에서 확인하세요.";return;}
    const search=document.getElementById("daily-kamis-search"),kind=document.getElementById("daily-kamis-kind");
    const draw=()=>{
      const q=search.value.trim().toLowerCase(),rows=data.items.filter(x=>x&&typeof x.name==="string"&&typeof x.unit==="string"&&safeDay(x.date)&&["01","02"].includes(x.kind)&&Number.isFinite(x.price)&&x.price>=0&&(!q||[x.name,x.category].join(" ").toLowerCase().includes(q))&&(!kind.value||x.kind===kind.value));
      const stale=Date.now()-Date.parse(data.refreshed_at)>1728e5;
      target.innerHTML='<p>마지막 수집 '+e(new Date(data.refreshed_at).toLocaleString("ko-KR",{timeZone:"Asia/Seoul"}))+(stale?" · 수집 지연":"")+'</p>'+
       (rows.length?'<ul class="daily-list">'+rows.slice(0,20).map(x=>'<li><div><strong>'+e(x.name)+'</strong><small>'+e(x.kind==="02"?"도매":"소매")+' · 조사일 '+e(x.date)+'</small></div><strong>'+money(x.price)+' / '+e(x.unit)+'</strong></li>').join("")+'</ul>'+(rows.length>20?'<p>처음 20개 결과입니다. 품목 검색으로 좁혀 보세요.</p>':""):'<p>조건에 맞는 시세가 없습니다.</p>');
    };
    search.addEventListener("input",draw);kind.addEventListener("change",draw);draw();
  }
  function body(t){return t==="ledger"?ledgerBody():t==="feed"?feedBody():t==="magazine"?magazineBody():t==="prices"?pricesBody():t==="saved"?savedBody():todayBody();}
  function paint(){
    const root=document.getElementById("daily-hub");if(!root)return;
    const focus=document.activeElement, attrs=["data-daily-task","data-daily-done","data-daily-remove-price","data-daily-remove-reminder"];
    const attr=focus&&attrs.find(a=>focus.hasAttribute(a)), value=attr&&focus.getAttribute(attr);
    const tmp=document.createElement("div");tmp.innerHTML=page();root.replaceWith(tmp.firstElementChild);mount();
    if(attr){const same=[...document.querySelectorAll("["+attr+"]")].find(x=>x.getAttribute(attr)===value);if(same)same.focus({preventScroll:true});}
  }
  async function fetchFeed(){
    const target=document.getElementById("daily-feed");if(!target)return;
    load();const n=++request,k=currentKey;const topics=state.topics.length?state.topics.slice():[""];
    const result=await Promise.allSettled(topics.map(category=>squareApi("list",{offset:0,...(category?{category}:{}),...(state.region?{region:state.region}:{}),...(state.industry?{industry:state.industry}:{})})));
    if(n!==request||!target.isConnected||k!==key())return;
    const ok=result.filter(r=>r.status==="fulfilled"&&Array.isArray(r.value?.posts));
    if(!ok.length){target.innerHTML='<p>광장을 불러오지 못했습니다.</p><button class="daily-btn" type="button" data-daily-retry>다시 시도</button>';return;}
    const found=new Map();
    ok.flatMap(r=>r.value.posts).forEach(p=>{if(p&&idOk(p.id)&&typeof p.title==="string"&&(!state.region||p.region===state.region||p.region==="전국")&&(!state.industry||p.industry===state.industry))found.set(p.id,p);});
    const seen=state.seen;
    const posts=[...found.values()].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,30);
    const recent=seen?posts.filter(p=>String(p.createdAt)>seen).length:0;
    target.innerHTML=(seen&&recent?'<p>지난 확인 이후 새 글 '+recent+'개</p>':"")+(ok.length<result.length?'<p>일부 게시판을 불러오지 못했습니다. 표시된 글만 확인할 수 있습니다.</p>':"")+(posts.length?'<ul class="daily-list">'+posts.map(p=>'<li><div><small>'+e(SQUARE_TABS[p.category]||"광장")+' · '+e(p.region||"지역 미지정")+' · '+e(p.industry||"업종 미지정")+'</small><a href="/square/post/'+encodeURIComponent(p.id)+'"><strong>'+e(p.title)+'</strong></a></div>'+bookmarkButton("post",p.id,p.title)+'</li>').join("")+'</ul>':'<p>조건에 맞는 최근 글이 없습니다. 관심 설정을 넓히거나 전체 광장을 확인하세요.</p>');
    if(ok.length===result.length){state.seen=new Date().toISOString();try{localStorage.setItem(currentKey,JSON.stringify(state));}catch{}}
  }
  function mount(){const root=document.getElementById("daily-hub");if(!root)return;root.dailyOwner=key();if(active()==="ledger"&&document.getElementById("note-entry"))noteFill(document.getElementById("note-entry").elements.date.value);if(active()==="feed")fetchFeed();if(active()==="today")fetchSupport();if(active()==="prices")fetchKamis();}
  function commit(){persist();paint();}
  function makeId(){return globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);}
  document.addEventListener("click",event=>{
    const b=event.target.closest("[data-daily-bookmark], [data-daily-clear], [data-daily-remove-price], [data-daily-remove-reminder], [data-daily-retry], [data-daily-support-date]");
    if(!b)return;
    if(b.hasAttribute("data-daily-bookmark")){saveBookmark(b);return;}
    if(b.dataset.dailySupportDate){
      load();const date=b.dataset.dailySupportDate,text=b.dataset.dailySupportTitle;
      if(!safeDay(date)||!text||state.reminders.length>=90){msg="일정은 최대 90개까지 등록할 수 있습니다.";status(b);return;}
      if(state.reminders.some(r=>r.date===date&&r.text===text)){msg="이미 등록한 일정입니다.";status(b);return;}
      state.reminders.unshift({id:makeId(),date,text,done:false});persist();if(b.closest("#daily-hub"))paint();else status(b);return;
    }
    const root=b.closest("#daily-hub");if(!root)return;
    if(root.dailyOwner!==key()){paint();return;}
    load();
    if(b.hasAttribute("data-daily-retry")){fetchFeed();return;}
    if(b.hasAttribute("data-daily-clear")){
      if(!confirm("이 기기에 저장한 체크리스트, 관심 설정, 저장 글, 알림, 원가 기록을 모두 삭제할까요? 김실장 매출 기록은 삭제하지 않습니다."))return;
      try{localStorage.removeItem(currentKey);state=blank();msg="내 가게 설정·기록을 지웠습니다.";paint();}catch{msg="저장 공간을 지우지 못했습니다.";status();}
      return;
    }
    if(b.dataset.dailyRemovePrice)state.prices=state.prices.filter(r=>r.id!==b.dataset.dailyRemovePrice);
    if(b.dataset.dailyRemoveReminder)state.reminders=state.reminders.filter(r=>r.id!==b.dataset.dailyRemoveReminder);
    commit();
  });
  document.addEventListener("change",event=>{
    const x=event.target,root=x.closest("#daily-hub");if(!root)return;if(root.dailyOwner!==key()){paint();return;}load();
    if(x.hasAttribute("data-daily-task")){
      const values=state.days[day()]||tasks.map(()=>false);values[Number(x.dataset.dailyTask)]=x.checked;state.days[day()]=values;
      state.days=Object.fromEntries(Object.entries(state.days).sort(([a],[b])=>a.localeCompare(b)).slice(-90));commit();
    }
    if(x.dataset.dailyDone){const r=state.reminders.find(r=>r.id===x.dataset.dailyDone);if(r){r.done=x.checked;commit();}}
  });
  document.addEventListener("input",event=>{
    if(event.target.id==="daily-guide-search")document.getElementById("daily-guides").innerHTML=guides(event.target.value);
  });
  document.addEventListener("change",event=>{
    if(!event.target.closest("#daily-hub")||event.target.closest("#daily-hub").dailyOwner!==key())return;
    if(event.target.id==="note-month"){noteMonth=event.target.value;paint();}
    if(event.target.name==="date"&&event.target.form?.id==="note-entry"&&safeDay(event.target.value))noteFill(event.target.value);
  });
  document.addEventListener("click",event=>{
    const b=event.target.closest("[data-note-edit],[data-note-export]");
    if(!b||b.closest("#daily-hub")?.dailyOwner!==key())return;
    if(b.hasAttribute("data-note-export"))StoreMarketing.noteExport(selectedMonth());
    else {noteFill(b.dataset.noteEdit);const form=document.getElementById("note-entry");form?.scrollIntoView({block:"center"});form?.elements.sales.focus();}
  });
  document.addEventListener("submit",async event=>{
    const form=event.target;if(form.id!=="note-entry")return;event.preventDefault();
    const root=form.closest("#daily-hub"), out=root?.querySelector("#note-status"), b=form.querySelector("button[type=submit],button");
    if(!out||root.dailyOwner!==key())return;
    const who=key();b.disabled=true;out.textContent="저장 확인 중…";
    try{if(await StoreMarketing.noteSave(form)){noteMonth=form.elements.date.value.slice(0,7);if(who===key()&&root.isConnected){msg="일별 장부를 이 기기에 저장했습니다.";paint();}}else if(out.isConnected)out.textContent="수정을 취소했습니다.";}
    catch(err){if(out.isConnected&&who===key())out.textContent=err.message||"저장하지 못했습니다.";}
    finally{b.disabled=false;}
  });
  document.addEventListener("submit",event=>{
    const f=event.target;if(!["daily-interests","daily-price-form","daily-reminder-form"].includes(f.id))return;event.preventDefault();if(f.closest("#daily-hub")?.dailyOwner!==key()){paint();return;}load();
    const data=new FormData(f);
    if(f.id==="daily-interests"){
      state.topics=data.getAll("topic").filter(k=>Object.hasOwn(SQUARE_TABS,k));state.region=String(data.get("region")||"");state.industry=String(data.get("industry")||"");
    }else if(f.id==="daily-price-form"){
      const r={id:makeId(),name:String(data.get("name")||"").trim(),date:String(data.get("date")),qty:Number(data.get("qty")),unit:String(data.get("unit")),total:Number(data.get("total"))};
      if(!r.name||!validPrice(r)||r.date>day()||r.qty>1000000||r.total>1e11||state.prices.length>=200){msg="입력값을 확인하세요. 기록은 최대 200개입니다.";status();return;}
      state.prices.unshift(r);
    }else{
      const r={id:makeId(),text:String(data.get("text")||"").trim(),date:String(data.get("date")),done:false};
      if(!r.text||!safeDay(r.date)||state.reminders.length>=90){msg="일정 내용을 확인하세요. 최대 90개입니다.";status();return;}
      state.reminders.unshift(r);
    }
    commit();
  });
  return {page,mount,bookmarkButton,supportReminderButton};
})();
