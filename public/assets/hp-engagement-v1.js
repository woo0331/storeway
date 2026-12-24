'use strict';
(()=>{
 if(new URLSearchParams(location.search).get('demo')==='1')return;
 const key='hanport.engagement.v1', path=location.pathname.replace(/^\/(ko|vi)(?=\/|$)/,'').replace(/\/$/,'')||'/';
 const routeMap={'/':'home','/internet':'internet','/daily':'daily','/explore':'travel','/today':'today','/quest':'quest','/market':'used','/club':'club','/jobs':'jobs','/compare':'compare','/community':'community','/global':'global','/life-plan':'life-plan','/business':'business','/catalog':'catalog','/advisor':'advisor'};
 const categories=['internet','mobile','rental','moving','home','car','jobs','visa','shopping','used','community','benefits','health','transit','education','banking','food','neighborhood','travel'];
 for(const k of categories)routeMap['/services/'+k]=k==='home'?'housing':k;
 const topic=new URLSearchParams(location.search).get('topic');const route=path==='/daily'&&['health','transit','education','banking','food','neighborhood'].includes(topic)?topic:routeMap[path];if(!route&&path!=='/privacy')return;
 const langs=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'], lang=()=>{const k=window.KokoLocale?.current()?.code||document.documentElement.lang;return langs.includes(k)?k:'en'};
 const t=(a,b,c)=>({ko:b,vi:c})[lang()]||a;
 const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
 function read(){try{const s=JSON.parse(localStorage.getItem(key)||'{}');return s.enabled===true&&uuid.test(s.device)?{enabled:true,device:s.device}:uuid.test(s.pending)?{pending:s.pending}:{}}catch{return{}}}
 function save(s){try{localStorage.setItem(key,JSON.stringify(s));return true}catch{return false}}
 let state=read(), disabled=false, busy=false, notice='', lastAction=0,lastTick=Date.now(),activeSeconds=0,viewed='';
 let section=document.getElementById('hp-engagement-settings');if(!section){section=document.createElement('section');section.id='hp-engagement-settings';const footer=document.querySelector('footer');if(footer)footer.before(section);else document.body.append(section)}
 section.classList.add('hp-engagement-settings');section.setAttribute('aria-labelledby','hp-engagement-heading');
 function render(){
  const title=t('Optional usage analytics','선택형 이용 통계','Thống kê sử dụng tùy chọn');
  const copy=t('Help improve HANPORT by sharing a random browser identifier (stored as a protected hash), page category, selected language and approximate active time. Quest start/completion is recorded only after consent. No names, contact details, searches or precise location. A keyed network digest is used to prevent abuse. Records are retained up to 90 days. Declining does not restrict any service. You can withdraw and delete this browser’s records here or in Privacy.','한포트 개선을 위해 임의 브라우저 식별키(서버에는 보호된 해시), 페이지 분류, 선택 언어와 대략적인 활성 시간, 한국어 퀘스트 시작·완료 여부를 동의한 경우에만 기록합니다. 이름·연락처·검색어·정확한 위치는 수집하지 않으며, 부정 사용 방지에 보호된 네트워크 해시를 사용합니다. 기록은 최대 90일 보관합니다. 동의하지 않아도 서비스 이용에 제한이 없습니다. 여기 또는 개인정보처리방침에서 동의를 철회하고 이 브라우저의 기록을 삭제할 수 있습니다.','Giúp cải thiện HANPORT bằng mã trình duyệt ngẫu nhiên (lưu dưới dạng băm), nhóm trang, ngôn ngữ đã chọn, thời gian hoạt động ước tính và bắt đầu/hoàn thành nhiệm vụ tiếng Hàn. Không thu tên, liên hệ, truy vấn tìm kiếm hoặc vị trí chính xác. Mã mạng băm được dùng để chống lạm dụng. Lưu tối đa 90 ngày. Không đồng ý vẫn dùng mọi dịch vụ. Có thể rút lại và xóa dữ liệu của trình duyệt tại đây hoặc trang quyền riêng tư.');
  section.replaceChildren();const h=document.createElement('h2');h.id='hp-engagement-heading';h.textContent=title;const p=document.createElement('p');p.textContent=copy;section.append(h,p);
  const box=document.createElement('div');box.className='hp-engagement-actions';const b=document.createElement('button');b.type='button';b.id='hp-engagement-toggle';b.disabled=busy||disabled;
  b.textContent=state.pending?t('Retry record deletion','기록 삭제 다시 시도','Thử xóa lại dữ liệu'):state.enabled?t('Withdraw & delete','동의 철회 및 기록 삭제','Rút lại và xóa'):t('Allow optional analytics','선택 통계 동의','Đồng ý thống kê');
  b.onclick=toggle;const status=document.createElement('span');status.setAttribute('role','status');status.id='hp-engagement-status';status.textContent=notice||(state.pending?t('Off · deletion pending','수집 중지 · 서버 삭제 대기','Đã tắt · đang chờ xóa'):state.enabled?t('On · this browser only','동의함 · 이 브라우저만','Đã bật · chỉ trình duyệt này'):t('Off by default','기본 미동의','Mặc định tắt'));
  box.append(b,status);if(path!=='/privacy'){const a=document.createElement('a');a.href='/privacy#hp-engagement-settings';a.textContent=t('Privacy','개인정보처리방침','Quyền riêng tư');box.append(a)}section.append(box);
 }
 async function send(op,data){const r=await fetch('/api/kokoway',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',cache:'no-store',body:JSON.stringify({op,data}),keepalive:true});const v=await r.json();if(!r.ok||v?.data?.ok!==true)throw Error('unavailable');return v.data}
 function current(){const s=read();return !disabled&&state.enabled&&s.enabled&&s.device===state.device}
 async function record(event,seconds=0){if(!route||!current())return;const device=state.device;try{const v=await send('engagement_record',{device,route,lang:lang(),event,seconds,consent:true});if(v.revoked&&state.device===device){state={};save({});render()}}catch{/* No retries that could duplicate counts. */}}
 function view(){if(!route||!current()||viewed===state.device||document.visibilityState!=='visible')return;viewed=state.device;record('view')}
 async function revoke(){
  if(busy||!state.pending)return;busy=true;notice='';render();const device=state.pending;
  try{await send('engagement_revoke',{device});if(read().pending===device)save({});state=read();notice=t('Records deleted.','기록을 삭제했습니다.','Đã xóa dữ liệu.')}
  catch{state=read();notice=t('Analytics is off. Deletion will retry when you revisit.','통계 수집은 중지했습니다. 재방문 시 삭제를 다시 시도합니다.','Đã tắt thống kê. Sẽ thử xóa khi quay lại.')}finally{busy=false;render()}
 }
 async function toggle(){
  if(state.pending)return revoke();
  if(state.enabled){const device=state.device;state={pending:device};activeSeconds=0;if(!save(state)){disabled=true;notice=t('Storage unavailable. Analytics stopped on this page; try again after enabling browser storage.','저장소 오류로 이 페이지의 통계를 중지했습니다. 브라우저 저장소를 허용한 뒤 삭제를 다시 시도하세요.','Lỗi lưu trữ. Đã dừng thống kê trang này; hãy bật lưu trữ rồi thử lại.');render();return}return revoke()}
  if(!globalThis.crypto?.randomUUID)return;
  const next={enabled:true,device:crypto.randomUUID()};if(!save(next)){notice=t('Browser storage unavailable; no analytics collected.','브라우저 저장소를 사용할 수 없어 수집하지 않습니다.','Không thể lưu; không thu thống kê.');render();return}
  state=next;notice='';activeSeconds=0;lastAction=Date.now();view();render();
 }
 for(const event of ['pointerdown','keydown','scroll','touchstart'])document.addEventListener(event,()=>lastAction=Date.now(),{passive:true});
 if(route){setInterval(()=>{const now=Date.now(),delta=Math.min(1,Math.floor((now-lastTick)/1000));lastTick=now;if(!current()||document.visibilityState!=='visible'||now-lastAction>45000)return;activeSeconds+=Math.max(0,delta);if(activeSeconds>=30){activeSeconds=0;record('active',30)}},1000)}
 document.addEventListener('visibilitychange',()=>{lastTick=Date.now();view()});
 window.addEventListener('pagehide',()=>{if(activeSeconds>=5&&current()&&document.visibilityState==='visible')record('active',Math.min(30,activeSeconds));activeSeconds=0});
 window.addEventListener('storage',e=>{if(e.key!==key)return;state=read();activeSeconds=0;notice='';render();view()});
 document.addEventListener('kw:locale',render);
 window.addEventListener('hp:quest-start',()=>{if(route==='quest')record('quest_start')});window.addEventListener('hp:quest-done',()=>{if(route==='quest')record('quest_done')});
 render();view();if(state.pending)revoke();
})();
