const $=s=>document.querySelector(s),lang=$('#language'),modal=$('dialog')
const cards=[...document.querySelectorAll('.card')]
const L=(en,ko,vi)=>({en,ko,vi}[lang.value])
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const base=()=>lang.value==='en'?'':'/'+lang.value
function link(path,text,glyph){
 const a=document.createElement('a')
 a.href=location.protocol==='file:'?'https://storeway.co.kr'+(path||'/'): (['/advisor','/partner-join','/request'].includes(path.split('?')[0])?'':base())+path
 a.innerHTML=glyph?icon(glyph)+text:text+icon('arrow')
 return a
}
function update(){
 document.documentElement.lang=lang.value
 $('h1').innerHTML=L('Welcome to <em>Korea</em>','한국에 오신 걸 환영해요','Chào mừng đến <em>Hàn Quốc</em>')+'<b>.</b>'
 $('#subtitle').textContent=L('Where are you on your journey?','지금 어떤 단계에 계신가요?','Bạn đang ở giai đoạn nào?')
 $('#city').textContent=L('Seoul','서울','Seoul')
 $('#close').ariaLabel=L('Close','닫기','Đóng')
 lang.ariaLabel=L('Language','언어','Ngôn ngữ')
 const terms=$('footer a'), privacy=$('footer a:last-child')
 const prefix=location.protocol==='file:'?'https://storeway.co.kr':base()
 terms.href=prefix+'/terms'
 privacy.href=prefix+'/privacy'
 terms.textContent=L('Terms of use','이용약관','Điều khoản sử dụng')
 privacy.querySelector('strong').textContent=L('Privacy policy','개인정보처리방침','Chính sách riêng tư')
 const all=[
  [L('I’m coming to Korea','한국에 갈 예정이에요','Tôi sắp đến Hàn Quốc'),L('Visa   ·   Travel   ·   Arrival checklist','비자   ·   여행   ·   입국 준비','Thị thực   ·   Du lịch   ·   Chuẩn bị nhập cảnh')],
  [L('I live in Korea','한국에 살고 있어요','Tôi đang sống ở Hàn Quốc'),L('Housing   ·   Jobs   ·   Daily life','주거   ·   일자리   ·   생활 편의','Nhà ở   ·   Việc làm   ·   Đời sống')]]
 cards.forEach((c,i)=>{c.querySelector('strong').textContent=all[i][0];c.querySelector('.copy span').textContent=all[i][1]})
 $('nav').replaceChildren(link('/advisor',L('Smart guide','생활 가이드','Hướng dẫn'),'chat'),link('/community',L('Community','커뮤니티','Cộng đồng'),'people'),link('/business',L('For business','기업 서비스','Doanh nghiệp'),'case'),link('/partner-join',L('Partner with us','제휴 문의','Hợp tác'),'help'))
}
function enter(i){
 const list=i?[
  ['/',L('All living services','전체 생활 서비스','Tất cả dịch vụ')],
  ['/services/home',L('Find a home','집 구하기','Tìm nhà')],
  ['/jobs',L('Browse jobs','일자리 찾기','Tìm việc')],
  ['/services/internet',L('Internet & TV','인터넷과 TV','Internet và TV')]]:[
  ['/life-plan',L('Make my arrival checklist','입국 준비 목록 만들기','Lập danh sách chuẩn bị')],
  ['/services/visa',L('Visa & documents','비자와 서류 준비','Thị thực và giấy tờ')],
  ['/services/mobile',L('SIM & eSIM','유심과 eSIM','SIM và eSIM')],
  ['/explore',L('Travel & places to stay','여행과 숙소','Du lịch và chỗ ở')]]
 modal.className=i?'living':'prepare'
 $('h2').textContent=cards[i].querySelector('strong').textContent
 modal.setAttribute('aria-label',$('h2').textContent)
 $('#choices').replaceChildren(...list.map(([path,text],j)=>{const a=link(path==='/'&&base()?'':path,text);a.style.animationDelay=(.09+j*.05)+'s';return a}))
 if(!modal.open)modal.showModal()
}
function sync(){
 const i=['#prepare','#living'].indexOf(location.hash)
 if(i>=0)enter(i);else modal.close()
}
function clock(){
 $('time').textContent=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Seoul',hour:'2-digit',minute:'2-digit'}).format(new Date())
}
lang.value=['en','vi','ko'].includes(location.search.slice(1))?location.search.slice(1):'en'
lang.onchange=()=>{update();history.replaceState(null,'',location.pathname+'?'+lang.value);sync()}
cards.forEach(c=>c.onclick=()=>location.hash=c.dataset.view)
$('#close').onclick=()=>modal.close()
modal.onclick=e=>{if(e.target===modal)modal.close()}
modal.onclose=()=>{if(['#prepare','#living'].includes(location.hash))history.replaceState(null,'',location.pathname+location.search)}
addEventListener('hashchange',sync)
update();sync();clock();setInterval(clock,10000)
