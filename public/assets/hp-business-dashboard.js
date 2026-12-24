'use strict';
(()=>{
const root=document.getElementById('bd-app');if(!root)return;
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),n=v=>v!==null&&v!==undefined&&typeof v!=='boolean'&&v!==''&&Number.isSafeInteger(Number(v))?Number(v):null,fmt=v=>n(v)===null?'데이터 없음':n(v).toLocaleString('ko-KR'),money=v=>n(v)===null?'데이터 없음':fmt(v)+'원';
const names={partners:'승인 입점 신청',channels:'확보 홍보 채널',promoters:'활동 홍보 파트너',members:'누적 가입 회원',mau:'월간 활성 이용자',consultations:'월간 유효 상담'};
const notes={partners:'유효기간 내 승인된 입점 신청 건수. 동일 업체 중복 신청은 별도 건으로 포함될 수 있습니다.',channels:'운영자가 실제 확보를 검증하고 상태를 승인한 채널만 집계합니다.',promoters:'검증 상태이며 최근 30일 내 활동을 확인한 홍보 파트너만 집계합니다.',members:'탈퇴까지 포함한 누적 가입 이력이 없어 현재 등록 계정은 별도 표시합니다.',mau:'플랫폼 전체 회원 활성 집계가 연결되기 전까지 기기·일일활동만 별도 표시합니다.',consultations:'이번 달 접수된 보관 중 고객 요청 중 업체 수락 이상 상태의 연결이 있는 고유 접수 건수.'};
const metrics=[
 ['registered_accounts','현재 등록 계정','삭제·탈퇴 후 현재 보유 계정, 누적 가입과 다름'],
 ['member_daily_activity30','30일 회원 일일활동','출석 또는 일일 퀴즈를 한 고유 회원'],
 ['registered_active_campaigns','활성 등록 캠페인','등록된 활성 캠페인 수, 외부 확보 채널과 다름'],
 ['device1','오늘 동의 기기','동의한 Daily 기기 활동, 전체 방문자 아님'],
 ['device7','7일 동의 기기','동의한 Daily 기기 활동'],
 ['device30','30일 동의 기기','동의한 Daily 기기 활동'],
 ['repeat7','7일 재활동 기기','서로 다른 2일 이상 활동한 동의 기기'],
 ['repeat30','30일 재활동 기기','서로 다른 2일 이상 활동한 동의 기기'],
 ['consultations_total','월간 접수','이번 달 접수된 보관 중 고객 요청'],
 ['verified_contracts','월간 검증 계약','이번 달 접수 중 검증·정산 상태의 고유 접수'],
 ['approved_offers','공개 승인 상품','검증 30일 이내 유효 승인 상품'],
 ['used_approved','공개 중고 게시글','승인 상태'],
 ['used_completed','완료 중고 게시글','완료 상태'],
 ['club_approved','공개 모임 게시글','승인 상태'],
 ['reports_open','미처리 회원 신고','회원 게시글 신고 중 열림 상태'],
 ['daily_quiz_completed','월간 일일 퀴즈 완료','서버에 기록된 회원 일일 퀴즈 (30분 Quest와 별도)'],
 ['daily_checkins','월간 회원 출석','서버에 기록된 출석 건수'],
 ['offer_views','월간 상품 조회','상품 조회 기록의 합계 (고유 사용자 아님)'],
 ['collected_commission','월간 수금 수수료','면제액 차감, 환불 차감 전',money],
 ['refunds','월간 수수료 환불','이번 달 기록된 환불 금액',money],
 ['marketing_cost','월간 광고·홍보비','관리자가 기록한 운영비 중 마케팅 금액',money]
];
const cats={internet:'인터넷',mobile:'휴대폰',rental:'렌탈',moving:'이사·청소',home:'주거·부동산',car:'자동차·이동',jobs:'일자리',visa:'비자·행정',shopping:'쇼핑',used:'중고마켓',community:'커뮤니티',benefits:'혜택',health:'건강',transit:'교통',education:'교육',banking:'금융',food:'음식',neighborhood:'주변 생활',travel:'여행',general:'일반',unclassified:'미분류'};
let data=null,working=false,notice='',outreach=null,editPartner=null,editChannel=null;
async function api(op,data={}){const r=await fetch('/api/kokoway',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({op,data})});const v=await r.json().catch(()=>null);if(!r.ok||!v||!v.data){const err=Error(v?.error||'unavailable');err.status=r.status;throw err}return v.data}
function locked(){data=null;root.innerHTML='<section class="bd-locked"><h1>사업 운영 대시보드</h1><p>기존 관리자 인증이 필요합니다. 개인 계정이나 공개 방문자에게 운영 지표를 표시하지 않습니다.</p><a href="/admin">기존 관리자 화면</a></section>'}
function unavailable(){data=null;root.innerHTML='<section class="bd-locked"><h1>사업 운영 대시보드</h1><p class="bd-error">운영 데이터를 조회할 수 없습니다. 실제 수치를 확인할 수 없어 표시하지 않습니다.</p><button id="bd-refresh">다시 조회</button></section>'}
const percent=(a,b)=>n(a)!==null&&n(b)>0?Math.round(n(a)/n(b)*1000)/10+'%':'데이터 없음';
function metric(label,value,hint){return '<article class="bd-metric"><h3>'+E(label)+'</h3><div class="bd-value '+(value==='데이터 없음'?'bd-unknown':'')+'">'+E(value)+'</div><p class="bd-sub">'+E(hint)+'</p></article>'}
function table(title,note,headers,rows){return '<section class="bd-table"><h3>'+E(title)+'</h3><p class="bd-sub">'+E(note)+'</p>'+(rows.length?'<div class="bd-rows"><div class="bd-row">'+headers.map(x=>'<span>'+E(x)+'</span>').join('')+'</div>'+rows.map(r=>'<div class="bd-row">'+r.map(x=>'<span>'+E(x)+'</span>').join('')+'</div>').join('')+'</div>':'<p class="bd-note">기록 없음</p>')+'</section>'}
function render(){
 const m={...data.metrics,channels:data.outreach?.channels??null,promoters:data.outreach?.promoters??null},g=data.goals,by=Object.fromEntries(g.map(x=>[x.key,x]));
 root.innerHTML='<div class="bd-hero"><div><h1>사업 운영 대시보드</h1><p class="bd-sub">기준 '+E(data.as_of)+' KST · 집계 월 '+E(data.month)+' · 목표 2027년 3월 말</p></div><button id="bd-refresh" '+(working?'disabled':'')+'>새로고침</button></div><div id="bd-status" class="bd-status" role="status">'+E(notice)+'</div><section class="bd-section"><h2>초기 사업 검증 목표</h2><div class="bd-grid">'+Object.keys(names).map(k=>{
 const goal=by[k];if(!goal)return metric(names[k],'데이터 없음','목표 조회 실패');
 const val=n(m[k]);return '<article class="bd-card"><h3>'+names[k]+'</h3><div class="bd-value '+(val===null?'bd-unknown':'')+'">'+fmt(val)+' <span class="bd-sub">/ '+fmt(goal.target)+'</span></div>'+(val===null?'<p class="bd-sub">진행률 미집계</p>':'<progress value="'+Math.max(0,Math.min(val,n(goal.target)))+'" max="'+n(goal.target)+'" aria-label="'+E(names[k])+' 진행률"></progress><p class="bd-sub">'+E(percent(val,goal.target))+'</p>')+'<p class="bd-note">'+E(notes[k])+'</p><form data-goal="'+k+'"><label>목표 수정<input name="target" type="number" min="1" max="1000000" step="1" required value="'+E(goal.target)+'"></label><button type="submit" '+(working?'disabled':'')+'>저장</button></form></article>'
 }).join('')+'</div></section><section class="bd-section"><h2>실제 운영 기록</h2><div class="bd-metrics">'+metrics.map(([k,label,hint,formatter])=>metric(label,(formatter||fmt)(m[k]),hint)).join('')+metric('7일 기기 재활동률',percent(m.repeat7,m.device7),'동의 기기만 집계, 전체 사용자 재방문율 아님')+metric('30일 기기 재활동률',percent(m.repeat30,m.device30),'동의 기기만 집계, 전체 사용자 재방문율 아님')+metric('유효 상담 → 검증 계약',percent(m.verified_contracts,m.consultations),'이번 달 보관 중 접수 동일 코호트 기준')+'</div><p class="bd-note">전체 방문자·국적별 방문·전체 회원 DAU/WAU/MAU·CAC·실제 리워드 비용은 아직 검증된 집계가 없습니다. 선택 동의 브라우저 통계는 아래에서 별도 표시합니다. 미집계 값을 0으로 표시하지 않습니다.</p></section>'+engagementSection()+'<section class="bd-section"><h2>월간 상담 및 캠페인</h2><div class="bd-grid">'+table('접수 분류','보관 중 이번 달 접수. 열람률이 아닌 고객 요청 기록입니다.',['분류','접수','유효','검증'],data.categories.map(x=>[cats[x.category]||x.category,fmt(x.total),fmt(x.valid),fmt(x.verified)]))+table('상담 언어','고객이 선택한 상담 언어이며 국적이 아닙니다.',['언어','접수','',''],data.languages.map(x=>[x.lang,fmt(x.total),'','']))+table('홍보 채널별 연결','캠페인에 연결된 접수만 집계합니다. 방문자·가입자와 다릅니다.',['채널','캠페인','접수','유효'],data.campaigns.map(x=>[x.channel,fmt(x.campaigns),fmt(x.consultations),fmt(x.valid)]))+'</div></section>'+outreachSection()+'<section class="bd-section"><h2>운영 업무</h2><div class="bd-links"><a href="/admin">상담·업체 관리자</a><a href="/life-ops">생활 게시물·신고·소식 검수</a><a href="/growth-ops">상품 조건·추천 관리</a><a href="/launch-ready">영업 준비 점검</a></div></section>'
}

function engagementSection(){
 const a=data.engagement;if(!a)return '<section class="bd-section"><h2>선택 동의 브라우저 통계</h2><p class="bd-note">데이터 없음 · 조회 실패 또는 통계 연결 대기</p></section>';
 return '<section class="bd-section"><h2>선택 동의 브라우저 통계</h2><p class="bd-note">최근 30일. 동의한 브라우저 식별키만 집계하며 사람·가입 계정·국적 또는 전체 방문자 수와 다릅니다. 활성 시간은 화면을 보며 활동한 시간의 추정값입니다.</p><div class="bd-metrics">'+[
 ['오늘 동의 기기',fmt(a.device1),'오늘 활동 기록'],['7일 동의 기기',fmt(a.device7),'최근 7일 활동'],['30일 동의 기기',fmt(a.device30),'최근 30일 활동'],['7일 재활동률',percent(a.repeat7,a.device7),'서로 다른 2일 이상 기록'],['30일 재활동률',percent(a.repeat30,a.device30),'서로 다른 2일 이상 기록'],['30일 페이지 조회',fmt(a.views30),'동의 브라우저만'],['30일 기기당 평균 활성 시간',n(a.seconds_per_device30)===null?'데이터 없음':fmt(Math.round(n(a.seconds_per_device30)/60))+'분','세션당 체류시간이 아님'],['30일 학습 시작',fmt(a.quest_started30),'학습 시작 브라우저·일'],['30일 학습 완료',fmt(a.quest_done30),'기기 내 학습 완료 브라우저·일'],['30일 학습 완료율',percent(a.quest_done30,a.quest_started30),'시작 브라우저·일 대비 완료 브라우저·일']
 ].map(x=>metric(...x)).join('')+'</div><div class="bd-grid">'+table('페이지별 활동','동의 브라우저 기준. 페이지별 중복 가능.',['페이지','기기','조회',''],(Array.isArray(a.routes)?a.routes:[]).map(x=>[cats[x.route]||x.route,fmt(x.devices),fmt(x.views),'']))+table('선택 언어별 활동','선택 언어이며 국적이 아닙니다.',['언어','기기','조회',''],(Array.isArray(a.languages)?a.languages:[]).map(x=>[x.lang,fmt(x.devices),fmt(x.views),'']))+'</div></section>'
}
const outreachLangs=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
const statuses={planned:'예정',verified:'검증 완료',paused:'중지'},platforms={social:'SNS',messaging:'메신저',community:'커뮤니티',offline:'오프라인',other:'기타'};
const option=(value,label,current)=>'<option value="'+E(value)+'" '+(String(current??'')===String(value)?'selected':'')+'>'+E(label)+'</option>';
const options=(obj,current)=>Object.entries(obj).map(([k,v])=>option(k,v,current)).join('');
function outreachForm(kind,row){
 const x=row||{},isPartner=kind==='partner';
 const date=(label,name,v)=>'<label>'+label+'<input type="date" name="'+name+'" value="'+E(v??'')+'"></label>';
 const base='<label>'+(isPartner?'홍보 파트너 업무용 별칭':'채널 이름')+'<input name="label" maxlength="80" required value="'+E(x.label??'')+'" placeholder="'+(isPartner?'업무용 별칭 (개인정보 제외)':'실제로 확보한 채널 이름')+'"></label><label>대상 언어<select name="lang">'+outreachLangs.map(k=>option(k,k,x.lang||'en')).join('')+'</select></label><label>검수 상태<select name="status">'+options(statuses,x.status||'planned')+'</select></label>'+date('확보·검증 날짜','verified_on',x.verified_on);
 const extra=isPartner?date('최근 실제 활동 확인일','last_activity',x.last_activity):'<label>유형<select name="platform">'+options(platforms,x.platform||'community')+'</select></label><label>연결 홍보 파트너<select name="partner_id">'+option('','연결 안 함',x.partner_id)+outreach.partners.map(v=>option(v.id,v.label,x.partner_id)).join('')+'</select></label><label>기존 캠페인 연결<select name="campaign_id">'+option('','연결 안 함',x.campaign_id)+outreach.campaigns.map(v=>option(v.id,v.name+(v.active?'':' (중지)'),x.campaign_id)).join('')+'</select></label>';
 return '<form class="bd-out-form" data-out-form="'+kind+'"><h3>'+(row?'기존 기록 수정':isPartner?'홍보 파트너 등록':'홍보 채널 등록')+'</h3>'+base+extra+'<div class="bd-out-actions"><button type="submit" '+(working?'disabled':'')+'>저장</button>'+(row?'<button type="button" data-out-cancel="'+kind+'">수정 취소</button>':'')+'</div></form>'
}
function outreachCampaignLink(x){const c=outreach.campaigns.find(v=>v.id===x.campaign_id&&v.active);if(!c)return '';const href='/welcome?'+new URLSearchParams({campaign:c.id,region:c.region,service:c.category,lang_hint:c.lang}).toString();return '<p><a href="'+E(new URL(href,'https://storeway.co.kr').href)+'" target="_blank" rel="noopener">공유용 정착 안내 링크</a> <button type="button" data-out-copy="'+E(href)+'">복사</button> <button type="button" data-out-qr="'+E(href)+'">QR 코드</button></p>'}
function renderQR(button){
 const parent=button.parentElement;if(parent.nextElementSibling?.classList.contains('bd-qr-panel')){parent.nextElementSibling.remove();return}
 const panel=document.createElement('div');panel.className='bd-qr-panel';const message=document.createElement('p');message.setAttribute('role','status');
 try{const url=new URL(button.dataset.outQr,'https://storeway.co.kr').href,qr=window.qrcode(0,'M');qr.addData(url,'Byte');qr.make();const n=qr.getModuleCount(),size=8,canvas=document.createElement('canvas');canvas.width=canvas.height=(n+8)*size;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','캠페인 공유 링크 QR 코드');const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.fillStyle='#000';for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(qr.isDark(y,x))ctx.fillRect((x+4)*size,(y+4)*size,size,size);
 const download=document.createElement('button');download.type='button';download.textContent='PNG 저장';download.onclick=()=>canvas.toBlob(blob=>{if(!blob){message.textContent='PNG를 만들 수 없습니다.';return}const a=document.createElement('a'),object=URL.createObjectURL(blob);a.href=object;a.download='HANPORT-campaign-QR.png';a.click();setTimeout(()=>URL.revokeObjectURL(object),1000)},'image/png');
 const link=document.createElement('a');link.href=url;link.textContent='QR 연결 주소';link.target='_blank';link.rel='noopener';panel.append(canvas,download,link);message.textContent='실제 활성 캠페인의 공유 링크입니다. 배포 전 다른 기기로 스캔해 확인하세요.';
 }catch{message.textContent='QR 코드를 생성할 수 없습니다. 공유 링크를 사용하세요.'}
 panel.append(message);parent.after(panel)
}
function outreachSection(){
 if(!outreach)return '<section class="bd-section" id="bd-outreach"><h2>홍보 채널 및 파트너 운영</h2><p class="bd-note">실제 검증 기록만 등록합니다. 가입비·하위 모집 수당·자동 보상은 없습니다. <a href="/sales">기존 캠페인 관리</a></p><button id="bd-outreach-load">홍보 명부 관리 열기</button><p id="bd-outreach-status" role="status"></p></section>';
 return '<section class="bd-section" id="bd-outreach"><h2>홍보 채널 및 파트너 운영</h2><p class="bd-note">실제 확보·활동을 확인한 뒤 검증 날짜를 기록하세요. 업무용 별칭만 사용하고 연락처·개인정보는 입력하지 마세요. 연결한 등록 캠페인의 이번 달 보관 중 실제 접수 및 유효 상담만 표시합니다.</p><div id="bd-outreach-status" role="status"></div><div class="bd-grid">'+outreachForm('partner',editPartner)+outreachForm('channel',editChannel)+'</div><div class="bd-grid"><section class="bd-table"><h3>홍보 파트너</h3>'+(outreach.partners.length?outreach.partners.map(x=>'<div class="bd-out-row"><div><strong>'+E(x.label)+'</strong><p>'+E(statuses[x.status])+' · '+E(x.lang)+' · 최근 활동 '+E(x.last_activity||'없음')+'</p></div><button data-out-edit="partner" data-id="'+E(x.id)+'">수정</button></div>').join(''):'<p>등록 기록 없음</p>')+'</section><section class="bd-table"><h3>확보 채널</h3>'+(outreach.channel_rows.length?outreach.channel_rows.map(x=>'<div class="bd-out-row"><div><strong>'+E(x.label)+'</strong><p>'+E(statuses[x.status])+' · '+E(platforms[x.platform])+' · '+E(x.lang)+' · '+E(x.verified_on||'미검증')+'</p><p>'+(x.campaign_id?'월 접수 '+fmt(x.consultations)+' · 유효 '+fmt(x.valid):'캠페인 연결 없음')+'</p>'+outreachCampaignLink(x)+'</div><button data-out-edit="channel" data-id="'+E(x.id)+'">수정</button></div>').join(''):'<p>등록 기록 없음</p>')+'</section></div></section>'
}
function updateOutreach(msg=''){const old=root.querySelector('#bd-outreach');if(old)old.outerHTML=outreachSection();const el=root.querySelector('#bd-outreach-status');if(el)el.textContent=msg}
async function loadOutreach(msg=''){
 if(working)return;working=true;try{const v=await api('admin_outreach_list');if(!Array.isArray(v.partners)||!Array.isArray(v.channel_rows)||!Array.isArray(v.campaigns))throw Error();outreach=v;data.outreach={channels:v.channels,promoters:v.promoters};editPartner=editChannel=null;working=false;render();const el=root.querySelector('#bd-outreach-status');if(el)el.textContent=msg}catch(e){working=false;if(e.status===401||e.status===403)return locked();updateOutreach('홍보 명부를 조회하지 못했습니다. 다시 시도하세요.')}
}
root.addEventListener('click',e=>{
 if(e.target.closest('#bd-outreach-load'))return loadOutreach();
 const qrButton=e.target.closest('[data-out-qr]');if(qrButton){renderQR(qrButton);return}
 const copy=e.target.closest('[data-out-copy]');if(copy){const el=root.querySelector('#bd-outreach-status');if(!navigator.clipboard){el.textContent='브라우저에서 직접 링크 주소를 복사하세요.';return}navigator.clipboard.writeText(new URL(copy.dataset.outCopy,'https://storeway.co.kr').href).then(()=>el.textContent='공유 링크를 복사했습니다.').catch(()=>el.textContent='브라우저가 복사를 차단했습니다. 링크 주소를 직접 복사하세요.');return}
 const edit=e.target.closest('[data-out-edit]'),cancel=e.target.closest('[data-out-cancel]');
 if(edit&&outreach&&!working){if(edit.dataset.outEdit==='partner')editPartner=outreach.partners.find(x=>x.id===edit.dataset.id)||null;else editChannel=outreach.channel_rows.find(x=>x.id===edit.dataset.id)||null;updateOutreach();root.querySelector('form[data-out-form="'+edit.dataset.outEdit+'"] input[name="label"]')?.focus()}
 if(cancel&&!working){if(cancel.dataset.outCancel==='partner')editPartner=null;else editChannel=null;updateOutreach()}
});
root.addEventListener('submit',async e=>{
 const f=e.target.closest('form[data-out-form]');if(!f)return;e.preventDefault();if(working||!outreach)return;
 const k=f.dataset.outForm,x=k==='partner'?editPartner:editChannel,values=Object.fromEntries(new FormData(f)),payload={id:x?.id??null,revision:x?.revision??0,label:String(values.label).trim(),lang:values.lang,status:values.status,verified_on:values.verified_on||null};
 if(k==='partner')payload.last_activity=values.last_activity||null;else Object.assign(payload,{platform:values.platform,partner_id:values.partner_id||null,campaign_id:values.campaign_id||null});
 if(!payload.label||payload.status==='verified'&&!payload.verified_on){root.querySelector('#bd-outreach-status').textContent='이름과 실제 검증 날짜를 입력하세요.';return}
 working=true;f.querySelector('button').disabled=true;
 try{await api('admin_outreach_save_'+k,payload);working=false;await loadOutreach('실제 검증 기록을 서버에 저장했습니다.')}catch(err){working=false;f.querySelector('button').disabled=false;if(err.status===401||err.status===403)return locked();if(err.status===409)return loadOutreach('다른 관리자가 수정했습니다. 최신 정보를 확인하세요.');root.querySelector('#bd-outreach-status').textContent='저장을 확인하지 못했습니다. 날짜·이름 중복·캠페인 연결을 확인하세요.'}
});

async function refresh(msg=''){if(working)return;working=true;notice='';try{const v=await api('admin_business_overview');if(!v.metrics||!Array.isArray(v.goals)||!Array.isArray(v.categories)||!Array.isArray(v.languages)||!Array.isArray(v.campaigns))throw Error('invalid_data');const results=await Promise.allSettled([api('admin_engagement_summary'),api('admin_outreach_summary')]);v.engagement=results[0].status==='fulfilled'&&n(results[0].value?.device30)!==null?results[0].value:null;v.outreach=results[1].status==='fulfilled'&&n(results[1].value?.channels)!==null?results[1].value:null;data=v;outreach=null;editPartner=editChannel=null;notice=msg;working=false;render()}catch(e){working=false;if(e.status===401||e.status===403)locked();else unavailable()}}
root.addEventListener('click',e=>{if(e.target.closest('#bd-refresh'))refresh()});
root.addEventListener('submit',async e=>{
 const form=e.target.closest('form[data-goal]');if(!form)return;e.preventDefault();if(working||!data)return;
 const goal=data.goals.find(x=>x.key===form.dataset.goal),target=Number(new FormData(form).get('target'));if(!goal||!Number.isSafeInteger(target)||target<1||target>1000000)return;
 working=true;form.querySelector('button').disabled=true;try{await api('admin_business_goals_update',{key:goal.key,target,revision:goal.revision});working=false;await refresh('목표가 서버에 저장되었습니다.')}catch(e){working=false;if(e.status===401||e.status===403)return locked();await refresh(e.status===409?'다른 관리자가 먼저 수정했습니다. 새 목표를 확인해 주세요.':'목표 저장을 확인하지 못했습니다. 다시 시도해 주세요.')}
});
refresh();
})();
