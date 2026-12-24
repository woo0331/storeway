export function guide($,page,i,base){
 const t=(...a)=>a[i]
 const telecom=['services/mobile','services/internet'].includes(page)
 const jobs=['jobs','services/jobs'].includes(page)
 const local=['club','community','services/community','services/visa'].includes(page)
 if(!(telecom||jobs||local||page==='compare'))return
 const panel=$('<section class="hp-guide" data-no-bilingual id="cost-guide"></section>').appendTo('body')
 if(jobs||local){
  panel.append('<h2>'+t('Official resources','공식 기관 안내','Thông tin chính thức')+'</h2><p>'+
   (jobs?t('Check the employer and your work permission before accepting an offer.','채용에 응하기 전 고용주 정보와 체류 자격별 취업 가능 여부를 확인하세요.','Kiểm tra nhà tuyển dụng và quyền làm việc theo thị thực trước khi nhận việc.'):t('Find a family center near you or check immigration requirements.','가까운 가족센터를 찾거나 체류 자격별 절차를 확인하세요.','Tìm trung tâm hỗ trợ gia đình gần bạn hoặc xem thủ tục cư trú.'))+'</p>'+
   (jobs?'<a href="https://www.work24.go.kr/">Work24 · '+t('Employment','고용24','Việc làm')+'</a>':'<a href="https://www.liveinkorea.kr/">Danuri · '+t('Local centers','지역별 가족센터','Trung tâm địa phương')+'</a>')+
   '<a href="https://www.hikorea.go.kr/">Hi Korea · '+t('Immigration','출입국 안내','Xuất nhập cảnh')+'</a>')
  return
 }
 panel.append('<h2>'+t('Compare the full cost','통신비 총액 비교','So sánh tổng chi phí viễn thông')+'</h2>')
 if(telecom){
  panel.append('<p>'+t('Check installation, device payments and early cancellation fees before signing.','가입 전에 설치비, 기기 할부금, 중도 해지 위약금을 확인하세요.','Kiểm tra phí lắp đặt, tiền trả góp thiết bị và phí hủy sớm trước khi ký.')+'</p><a href="'+base+'/compare#cost-guide">'+t('Compare two quotes','견적 두 개 비교하기','So sánh hai báo giá')+'</a><a href="/request?category='+page.split('/')[1]+'">'+t('Request a quote','견적 문의하기','Yêu cầu báo giá')+'</a>')
  return
 }
 $('head').append('<script defer src="/assets/hp-cost.js"></script>')
 const field=(id,label,min=0,max=100000000)=>'<label>'+label+'<input type="number" inputmode="numeric" min="'+min+'" max="'+max+'" required name="'+id+'"></label>'
 const quote=id=>'<fieldset><legend>'+t('Quote','견적','Báo giá')+' '+id+'</legend>'+
  field('monthly'+id,t('Monthly incl. device (₩)','기기 포함 월 납부액 (원)','Hàng tháng gồm thiết bị (₩)'))+
  field('extra'+id,t('All one-time fees (₩)','일회성 비용 합계 (원)','Tổng phí một lần (₩)'))+'</fieldset>'
 panel.append('<p>'+t('Use the same period. Include tax, setup and any cancellation fees. Enter 0 if none. Figures stay on this page.','같은 이용 기간으로 비교하세요. 부가세, 설치비, 해지 비용을 포함하고 없는 비용은 0을 입력하세요. 입력값은 전송되지 않습니다.','So sánh cùng thời hạn. Tính cả thuế, phí lắp đặt và phí hủy. Nhập 0 nếu không có phí. Dữ liệu không được gửi đi.')+'</p><form id="hp-cost">'+field('months',t('Months','이용 개월 수','Số tháng'),1,120)+quote('A')+quote('B')+'<output aria-live="polite"></output></form>')
}
