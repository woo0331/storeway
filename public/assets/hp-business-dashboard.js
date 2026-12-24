'use strict';
(()=>{
const root=document.getElementById('bd-app');if(!root)return;
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),n=v=>v!==null&&v!==undefined&&typeof v!=='boolean'&&v!==''&&Number.isSafeInteger(Number(v))?Number(v):null,fmt=v=>n(v)===null?'데이터 없음':n(v).toLocaleString('ko-KR'),money=v=>n(v)===null?'데이터 없음':fmt(v)+'원';
const names={partners:'승인 입점 신청',channels:'확보 홍보 채널',promoters:'활동 홍보 파트너',members:'누적 가입 회원',mau:'월간 활성 이용자',consultations:'월간 유효 상담'};
const notes={partners:'유효기간 내 승인된 입점 신청 건수. 동일 업체 중복 신청은 별도 건으로 포함될 수 있습니다.',channels:'외부 홍보 채널의 확보 여부를 검증하는 기록은 아직 연결되지 않았습니다.',promoters:'활동 홍보 파트너의 검증된 명부·활동 기록은 아직 연결되지 않았습니다.',members:'탈퇴까지 포함한 누적 가입 이력이 없어 현재 등록 계정은 별도 표시합니다.',mau:'플랫폼 전체 회원 활성 집계가 연결되기 전까지 기기·일일활동만 별도 표시합니다.',consultations:'이번 달 접수된 보관 중 고객 요청 중 업체 수락 이상 상태의 연결이 있는 고유 접수 건수.'};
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
let data=null,working=false,notice='';
async function api(op,data={}){const r=await fetch('/api/kokoway',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({op,data})});const v=await r.json().catch(()=>null);if(!r.ok||!v||!v.data){const err=Error(v?.error||'unavailable');err.status=r.status;throw err}return v.data}
function locked(){data=null;root.innerHTML='<section class="bd-locked"><h1>사업 운영 대시보드</h1><p>기존 관리자 인증이 필요합니다. 개인 계정이나 공개 방문자에게 운영 지표를 표시하지 않습니다.</p><a href="/admin">기존 관리자 화면</a></section>'}
function unavailable(){data=null;root.innerHTML='<section class="bd-locked"><h1>사업 운영 대시보드</h1><p class="bd-error">운영 데이터를 조회할 수 없습니다. 실제 수치를 확인할 수 없어 표시하지 않습니다.</p><button id="bd-refresh">다시 조회</button></section>'}
const percent=(a,b)=>n(a)!==null&&n(b)>0?Math.round(n(a)/n(b)*1000)/10+'%':'데이터 없음';
function metric(label,value,hint){return '<article class="bd-metric"><h3>'+E(label)+'</h3><div class="bd-value '+(value==='데이터 없음'?'bd-unknown':'')+'">'+E(value)+'</div><p class="bd-sub">'+E(hint)+'</p></article>'}
function table(title,note,headers,rows){return '<section class="bd-table"><h3>'+E(title)+'</h3><p class="bd-sub">'+E(note)+'</p>'+(rows.length?'<div class="bd-rows"><div class="bd-row">'+headers.map(x=>'<span>'+E(x)+'</span>').join('')+'</div>'+rows.map(r=>'<div class="bd-row">'+r.map(x=>'<span>'+E(x)+'</span>').join('')+'</div>').join('')+'</div>':'<p class="bd-note">기록 없음</p>')+'</section>'}
function render(){
 const m=data.metrics,g=data.goals,by=Object.fromEntries(g.map(x=>[x.key,x]));
 root.innerHTML='<div class="bd-hero"><div><h1>사업 운영 대시보드</h1><p class="bd-sub">기준 '+E(data.as_of)+' KST · 집계 월 '+E(data.month)+' · 목표 2027년 3월 말</p></div><button id="bd-refresh" '+(working?'disabled':'')+'>새로고침</button></div><div id="bd-status" class="bd-status" role="status">'+E(notice)+'</div><section class="bd-section"><h2>초기 사업 검증 목표</h2><div class="bd-grid">'+Object.keys(names).map(k=>{
 const goal=by[k];if(!goal)return metric(names[k],'데이터 없음','목표 조회 실패');
 const val=n(m[k]);return '<article class="bd-card"><h3>'+names[k]+'</h3><div class="bd-value '+(val===null?'bd-unknown':'')+'">'+fmt(val)+' <span class="bd-sub">/ '+fmt(goal.target)+'</span></div>'+(val===null?'<p class="bd-sub">진행률 미집계</p>':'<progress value="'+Math.max(0,Math.min(val,n(goal.target)))+'" max="'+n(goal.target)+'" aria-label="'+E(names[k])+' 진행률"></progress><p class="bd-sub">'+E(percent(val,goal.target))+'</p>')+'<p class="bd-note">'+E(notes[k])+'</p><form data-goal="'+k+'"><label>목표 수정<input name="target" type="number" min="1" max="1000000" step="1" required value="'+E(goal.target)+'"></label><button type="submit" '+(working?'disabled':'')+'>저장</button></form></article>'
 }).join('')+'</div></section><section class="bd-section"><h2>실제 운영 기록</h2><div class="bd-metrics">'+metrics.map(([k,label,hint,formatter])=>metric(label,(formatter||fmt)(m[k]),hint)).join('')+metric('7일 기기 재활동률',percent(m.repeat7,m.device7),'동의 기기만 집계, 전체 사용자 재방문율 아님')+metric('30일 기기 재활동률',percent(m.repeat30,m.device30),'동의 기기만 집계, 전체 사용자 재방문율 아님')+metric('유효 상담 → 검증 계약',percent(m.verified_contracts,m.consultations),'이번 달 보관 중 접수 동일 코호트 기준')+'</div><p class="bd-note">전체 방문자·순방문·국가별 방문·체류시간·전체 DAU/WAU/MAU·30분 학습 완료율·CAC·리워드 지급 비용은 아직 검증된 집계 연결이 없어 데이터 없음입니다. 미집계 값을 0으로 표시하지 않습니다.</p></section><section class="bd-section"><h2>월간 상담 및 캠페인</h2><div class="bd-grid">'+table('접수 분류','보관 중 이번 달 접수. 열람률이 아닌 고객 요청 기록입니다.',['분류','접수','유효','검증'],data.categories.map(x=>[cats[x.category]||x.category,fmt(x.total),fmt(x.valid),fmt(x.verified)]))+table('상담 언어','고객이 선택한 상담 언어이며 국적이 아닙니다.',['언어','접수','',''],data.languages.map(x=>[x.lang,fmt(x.total),'','']))+table('홍보 채널별 연결','캠페인에 연결된 접수만 집계합니다. 방문자·가입자와 다릅니다.',['채널','캠페인','접수','유효'],data.campaigns.map(x=>[x.channel,fmt(x.campaigns),fmt(x.consultations),fmt(x.valid)]))+'</div></section><section class="bd-section"><h2>운영 업무</h2><div class="bd-links"><a href="/admin">상담·업체 관리자</a><a href="/life-ops">생활 게시물·신고·소식 검수</a><a href="/growth-ops">상품 조건·추천 관리</a><a href="/launch-ready">영업 준비 점검</a></div></section>'
}
async function refresh(msg=''){if(working)return;working=true;notice='';try{const v=await api('admin_business_overview');if(!v.metrics||!Array.isArray(v.goals)||!Array.isArray(v.categories)||!Array.isArray(v.languages)||!Array.isArray(v.campaigns))throw Error('invalid_data');data=v;notice=msg;working=false;render()}catch(e){working=false;if(e.status===401||e.status===403)locked();else unavailable()}}
root.addEventListener('click',e=>{if(e.target.closest('#bd-refresh'))refresh()});
root.addEventListener('submit',async e=>{
 const form=e.target.closest('form[data-goal]');if(!form)return;e.preventDefault();if(working||!data)return;
 const goal=data.goals.find(x=>x.key===form.dataset.goal),target=Number(new FormData(form).get('target'));if(!goal||!Number.isSafeInteger(target)||target<1||target>1000000)return;
 working=true;form.querySelector('button').disabled=true;try{await api('admin_business_goals_update',{key:goal.key,target,revision:goal.revision});working=false;await refresh('목표가 서버에 저장되었습니다.')}catch(e){working=false;if(e.status===401||e.status===403)return locked();await refresh(e.status===409?'다른 관리자가 먼저 수정했습니다. 새 목표를 확인해 주세요.':'목표 저장을 확인하지 못했습니다. 다시 시도해 주세요.')}
});
refresh();
})();
