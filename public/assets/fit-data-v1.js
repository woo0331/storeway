"use strict";
(()=>{
const f=(id,label,values)=>({id,label,values:Object.fromEntries(values.map(([k,...v])=>[k,v]))});
const c=(name,fields,question)=>({name,fields,question});
window.KWFitData={
 categories:{
 internet:c(["Internet & TV","인터넷·TV","Internet & TV"],[
 f("included",["Internet at home","집 인터넷 포함 여부","Internet tại nhà"],[["included","Already included","이미 포함","Đã bao gồm"],["excluded","Not included","미포함","Chưa bao gồm"],["unknown","Not sure","모름","Chưa rõ"]]),
 f("stay",["Expected stay","예상 거주 기간","Thời gian ở dự kiến"],[["short","Under 6 months","6개월 미만","Dưới 6 tháng"],["year","6–12 months","6~12개월","6–12 tháng"],["long","Over 12 months","12개월 초과","Trên 12 tháng"]]),
 f("purpose",["What do you need?","필요한 서비스","Bạn cần gì?"],[["internet","Internet only","인터넷만","Chỉ Internet"],["tv","Internet & TV","인터넷과 TV","Internet và TV"],["repair","Existing connection help","기존 인터넷 문제 해결","Hỗ trợ kết nối hiện tại"]])
 ],["Ask your landlord whether internet is included before signing a new contract.","월세나 관리비에 인터넷 요금이 포함돼 있나요?","Hỏi chủ nhà Internet đã bao gồm trong tiền thuê hoặc phí quản lý chưa."]),
 mobile:c(["Mobile & SIM","휴대폰·유심","Điện thoại & SIM"],[
 f("type",["Service type","이용 유형","Loại dịch vụ"],[["esim","eSIM","이심(eSIM)","eSIM"],["sim","Physical SIM","유심(SIM)","SIM vật lý"],["device","Phone & plan","휴대폰과 요금제","Điện thoại và gói cước"],["number","Keep existing number","기존 번호 유지","Giữ số hiện tại"]]),
 f("stay",["Expected stay","예상 체류 기간","Thời gian lưu trú"],[["week","Up to 30 days","30일 이내","Tối đa 30 ngày"],["short","1–6 months","1~6개월","1–6 tháng"],["long","6 months or more","6개월 이상","Từ 6 tháng"]]),
 f("activation",["Activation situation","개통 상황","Tình trạng kích hoạt"],[["arrival","Before arrival","입국 전","Trước khi đến"],["local","Already in Korea","한국 체류 중","Đang ở Hàn Quốc"],["help","Need identity verification help","본인인증 방법 문의","Cần hỏi cách xác minh"]])
 ],["Confirm the accepted ID, activation and identity verification method with the provider.","개통할 때 어떤 신분확인 서류와 인증 방식이 필요한가요?","Hỏi nhà mạng cần giấy tờ và phương thức xác minh nào."]),
 rental:c(["Appliance rental","가전 렌탈","Thuê thiết bị"],[
 f("item",["What to rent","렌탈 품목","Thiết bị cần thuê"],[["washer","Washer / dryer","세탁기·건조기","Máy giặt / sấy"],["water","Water purifier","정수기","Máy lọc nước"],["air","Air conditioner / purifier","에어컨·공기청정기","Điều hòa / lọc không khí"],["bundle","Several appliances","여러 가전","Nhiều thiết bị"]]),
 f("period",["Rental period","희망 렌탈 기간","Thời gian thuê"],[["short","Under 6 months","6개월 미만","Dưới 6 tháng"],["year","6–12 months","6~12개월","6–12 tháng"],["long","Over 12 months","12개월 초과","Trên 12 tháng"]]),
 f("need",["Installation & return","설치·반납","Lắp đặt & trả lại"],[["install","Installation needed","설치 필요","Cần lắp đặt"],["move","Possible relocation","중간 이사 예정","Có thể chuyển nhà"],["return","Check return conditions","반납 조건 확인","Kiểm tra điều kiện trả"]])
 ],["Check installation, relocation and early cancellation charges.","설치비, 이전 설치비와 중도 해지 비용은 얼마인가요?","Hỏi phí lắp đặt, chuyển địa điểm và hủy sớm."]),
 moving:c(["Moving & cleaning","이사·청소","Chuyển nhà & dọn dẹp"],[
 f("size",["Move size","이사 규모","Quy mô chuyển nhà"],[["single","Single room / few boxes","원룸·소량 짐","Phòng đơn / ít đồ"],["family","Family / large furniture","가정이사·대형 가구","Gia đình / đồ lớn"],["clean","Cleaning only","입주·퇴실 청소만","Chỉ dọn dẹp"]]),
 f("packing",["Service type","이사 유형","Loại dịch vụ"],[["carry","Transport only","운반만","Chỉ vận chuyển"],["pack","Packing & transport","포장·운반","Đóng gói và vận chuyển"],["all","Moving & cleaning","이사와 청소","Chuyển nhà và dọn dẹp"]]),
 f("date",["Preferred timing","이용 예정 시기","Thời gian dự kiến"],[["week","Within a week","1주일 이내","Trong một tuần"],["month","Within a month","1개월 이내","Trong một tháng"],["later","Later / flexible","이후·조율 가능","Sau đó / linh hoạt"]])
 ],["Check the total quote, including packing, stairs and additional fees.","포장·운반·계단 작업 등 추가 비용까지 포함한 총 견적은 얼마인가요?","Hỏi tổng báo giá gồm đóng gói, vận chuyển, cầu thang và phụ phí."]),
 home:c(["Housing","주거·부동산","Nhà ở"],[
 f("type",["Home type","희망 주거 유형","Loại nhà"],[["studio","Studio / one-room","원룸","Phòng studio"],["share","Share house / dormitory","쉐어하우스·기숙사","Nhà ở chung / ký túc xá"],["apartment","Apartment / officetel","아파트·오피스텔","Căn hộ / officetel"],["two","Two-room / house","투룸·독립 주택","Hai phòng / nhà riêng"],["short","Short-term stay","단기 임대","Thuê ngắn hạn"]]),
 f("rent",["Rental arrangement","임대 방식","Hình thức thuê"],[["monthly","Monthly rent","월세","Thuê tháng"],["deposit","Jeonse / deposit lease","전세","Jeonse / thuê đặt cọc"],["short","Short-term / furnished","단기·풀옵션","Ngắn hạn / có nội thất"]]),
 f("budget",["Monthly rent budget (KRW)","월세 예산(원)","Ngân sách thuê tháng (KRW)"],[["under500","Up to ₩500,000","50만원 이하","Tối đa ₩500.000"],["under1000","₩500,000–1,000,000","50만~100만원","₩500.000–1.000.000"],["over1000","Over ₩1,000,000","100만원 초과","Trên ₩1.000.000"]]),
 f("stay_days",["Expected stay (approx.)","희망 거주 기간(약)","Thời gian ở (ước tính)"],[["7","1 week","1주","1 tuần"],["14","2 weeks","2주","2 tuần"],["30","30 days","30일","30 ngày"],["90","90 days","90일","90 ngày"],["180","180 days","180일","180 ngày"],["365","1 year","1년","1 năm"],["730","2 years","2년","2 năm"]])
 ],["Check total housing costs and whether internet is included.","보증금, 월세, 관리비는 각각 얼마이고 인터넷은 포함돼 있나요?","Hỏi tiền cọc, tiền thuê, phí quản lý và Internet có bao gồm không."]),
 car:c(["Car & mobility","자동차·이동","Xe & di chuyển"],[
 f("purpose",["Mobility option","이용 방식","Hình thức di chuyển"],[["rent","Rent a car","렌터카","Thuê xe"],["buy","Buy used car","중고차 구매","Mua xe cũ"],["long","Long-term rental","장기 렌트","Thuê dài hạn"],["transfer","Transport help","이동 지원","Hỗ trợ di chuyển"]]),
 f("period",["Expected period","예상 이용 기간","Thời gian dự kiến"],[["day","Days","며칠","Vài ngày"],["month","Weeks / months","수주·수개월","Vài tuần / tháng"],["long","Long-term","장기","Dài hạn"]]),
 f("license",["Driving licence situation","운전면허 상황","Tình trạng bằng lái"],[["korean","Korean licence","한국 면허","Bằng Hàn Quốc"],["foreign","Foreign / international licence","외국·국제 면허","Bằng nước ngoài / quốc tế"],["none","Need help checking requirements","면허 요건 확인 필요","Cần kiểm tra điều kiện"]])
 ],["Confirm accepted driving licences, insurance, deposit and return terms.","사용 가능한 면허, 보험 범위, 보증금과 반납 조건을 알려주시겠어요?","Hỏi loại bằng lái được chấp nhận, bảo hiểm, tiền cọc và điều kiện trả xe."]),
 jobs:c(["Jobs","일자리","Việc làm"],[
 f("job",["Preferred job","희망 직종","Công việc mong muốn"],[["manufacture","Manufacturing / logistics","제조·물류","Sản xuất / kho vận"],["food","Food / service","음식·서비스","Ăn uống / dịch vụ"],["office","Office / IT / professional","사무·IT·전문직","Văn phòng / IT / chuyên môn"],["other","Other","기타 직종","Khác"]]),
 f("schedule",["Work schedule","근무 형태","Lịch làm việc"],[["full","Full-time","정규·전일제","Toàn thời gian"],["part","Part-time","시간제·아르바이트","Bán thời gian"],["shift","Shift work","교대 근무","Làm theo ca"]]),
 f("korean",["Korean communication","한국어 소통 수준","Khả năng tiếng Hàn"],[["basic","Beginner","초급","Sơ cấp"],["daily","Daily conversation","일상 회화","Giao tiếp hằng ngày"],["work","Work communication","업무 소통","Giao tiếp công việc"]]),
 f("housing",["Accommodation","숙소 지원","Chỗ ở"],[["yes","Prefer employer accommodation","숙소 제공 희망","Muốn chỗ ở do công ty cung cấp"],["no","Not needed","불필요","Không cần"]])
 ],["Confirm the job, pay, hours and work eligibility using official guidance.","업무 내용, 급여, 근무시간과 제 체류자격으로 지원 가능한지 확인할 수 있을까요?","Hỏi công việc, lương, giờ làm và xác nhận điều kiện làm việc qua nguồn chính thức."]),
 visa:c(["Visa & administration","비자·행정","Visa & hành chính"],[
 f("topic",["Help topic","도움이 필요한 업무","Chủ đề hỗ trợ"],[["arrival","Residence registration","외국인등록","Đăng ký cư trú"],["change","Stay / visa change","체류·비자 변경","Thay đổi cư trú / visa"],["address","Change of address","체류지 변경","Đổi địa chỉ"],["documents","Document / translation guidance","서류·번역 안내","Hướng dẫn giấy tờ / dịch thuật"]]),
 f("stage",["Current situation","현재 상황","Tình trạng hiện tại"],[["abroad","Preparing arrival","입국 준비","Chuẩn bị nhập cảnh"],["korea","Already in Korea","한국 체류 중","Đang ở Hàn Quốc"],["urgent","Time-sensitive inquiry","기한 확인 필요","Cần kiểm tra thời hạn"]]),
 f("help",["Preferred support","희망 지원","Hỗ trợ mong muốn"],[["official","Official information","공식 정보 안내","Thông tin chính thức"],["language","Language help","언어 지원","Hỗ trợ ngôn ngữ"],["expert","Qualified professional inquiry","자격 전문가 문의","Hỏi chuyên gia đủ điều kiện"]])
 ],["Ask the relevant authority about requirements; do not share identity documents here.","제가 필요한 업무의 공식 확인 경로와 준비 서류를 알려주시겠어요?","Hỏi cơ quan có thẩm quyền về yêu cầu; không gửi giấy tờ cá nhân tại đây."]),
 shopping:c(["Shopping & food","쇼핑·식품","Mua sắm & thực phẩm"],[
 f("item",["Product type","품목","Loại sản phẩm"],[["food","Groceries / ingredients","식료품·식재료","Thực phẩm / nguyên liệu"],["household","Daily essentials","생활용품","Đồ dùng hằng ngày"],["beauty","Beauty / clothing","뷰티·의류","Làm đẹp / quần áo"],["culture","Home-country ingredients","고향 식재료","Nguyên liệu quê nhà"]]),
 f("diet",["Food preferences (optional)","식품 선호(선택)","Sở thích thực phẩm (tùy chọn)"],[["halal","Halal-labelled","할랄 표시","Có nhãn halal"],["vegetarian","Vegetarian","채식 식품","Ăn chay"],["ingredients","Check ingredients","원재료 확인","Kiểm tra thành phần"]]),
 f("delivery",["Fulfilment","수령 방식","Cách nhận hàng"],[["ship","Delivery","배송","Giao hàng"],["pickup","Store pickup","매장 수령","Nhận tại cửa hàng"],["browse","Compare first","먼저 비교","So sánh trước"]])
 ],["Check ingredient labelling, delivery costs and return policy with the seller.","원재료 표시, 배송비, 교환·반품 조건을 알려주세요.","Hỏi thông tin thành phần, phí giao và điều kiện đổi trả."]),
 used:c(["Secondhand","중고거래","Đồ cũ"],[
 f("item",["Item type","상품 유형","Loại đồ"],[["furniture","Furniture","가구","Nội thất"],["electronic","Electronics / appliances","전자제품·가전","Điện tử / gia dụng"],["living","Clothes / daily goods","의류·생활용품","Quần áo / đồ dùng"],["free","Free sharing","무료 나눔","Cho tặng miễn phí"]]),
 f("condition",["Condition","상품 상태","Tình trạng"],[["new","New or unused","새상품·미사용","Mới / chưa dùng"],["good","Good used condition","상태 좋은 중고","Đồ cũ còn tốt"],["any","Any condition","상태 무관","Bất kỳ"]]),
 f("meet",["Preferred handover","거래 방식","Cách nhận"],[["pickup","Local pickup","직거래","Nhận trực tiếp"],["delivery","Delivery","택배","Giao hàng"],["any","Either","무관","Cả hai"]])
 ],["Check condition and handover terms before paying.","상품 상태와 하자 여부, 거래 방법을 알려주세요.","Hỏi tình trạng, lỗi và cách giao nhận trước khi trả tiền."]),
 community:c(["Community","커뮤니티","Cộng đồng"],[
 f("topic",["What are you looking for?","관심 주제","Bạn tìm gì?"],[["friends","Friends / language exchange","친구·언어 교환","Bạn bè / giao lưu ngôn ngữ"],["support","Local support","지역 생활 도움","Hỗ trợ địa phương"],["meet","Events / hobbies","모임·취미","Sự kiện / sở thích"],["questions","Everyday questions","생활 질문","Câu hỏi đời sống"]]),
 f("format",["Meeting format","참여 방식","Hình thức tham gia"],[["online","Online","온라인","Trực tuyến"],["offline","In person","오프라인","Trực tiếp"],["both","Either","무관","Cả hai"]]),
 f("time",["Preferred time","희망 시간대","Thời gian mong muốn"],[["weekday","Weekdays","평일","Ngày thường"],["weekend","Weekends","주말","Cuối tuần"],["any","Flexible","무관","Linh hoạt"]])
 ],["Ask the organiser about language, accessibility, schedule and fees.","모임에서 사용하는 언어, 일정, 참가비를 알려주시겠어요?","Hỏi ngôn ngữ, lịch và phí tham gia."]),
 benefits:c(["Benefits & experiences","혜택·이벤트·체험","Ưu đãi & trải nghiệm"],[
 f("interest",["Interest","관심 서비스","Sở thích"],[["travel","Travel / attractions","여행·관광","Du lịch / tham quan"],["activity","Activities / culture","액티비티·문화 체험","Hoạt động / văn hóa"],["stay","Accommodation","숙박","Lưu trú"],["event","Local events / benefits","지역 행사·혜택","Sự kiện / ưu đãi"]]),
 f("group",["Travel or event group","이용 인원","Nhóm tham gia"],[["alone","Solo","혼자","Một mình"],["couple","Two people","2명","Hai người"],["family","Family / group","가족·단체","Gia đình / nhóm"]]),
 f("time",["Preferred time","희망 시기","Thời gian mong muốn"],[["soon","Within a week","1주일 이내","Trong một tuần"],["month","Within a month","1개월 이내","Trong một tháng"],["later","Flexible","조율 가능","Linh hoạt"]])
 ],["Confirm availability, language, inclusions and cancellation conditions.","이용 가능 일정, 안내 언어, 포함 사항과 취소 조건은 어떻게 되나요?","Hỏi lịch còn chỗ, ngôn ngữ, nội dung bao gồm và điều kiện hủy."])
 }
};

Object.assign(window.KWFitData.categories,{
health:c(["Hospitals & pharmacies","병원·약국","Bệnh viện & nhà thuốc"],[f("type",["Facility type","시설 유형","Loại cơ sở"],[["hospital","Hospital","병원","Bệnh viện"],["pharmacy","Pharmacy","약국","Nhà thuốc"]])],["Ask the facility about opening hours and interpretation.","운영시간과 통역 지원 여부를 알려주시겠어요?","Hỏi giờ mở cửa và hỗ trợ phiên dịch."]),
transit:c(["Transport services","교통·이동 서비스","Dịch vụ giao thông"],[f("type",["Service type","교통 서비스 유형","Loại dịch vụ"],[["transfer","Transfer","픽업·이동","Đưa đón"],["pass","Transport information","교통 이용 안내","Thông tin giao thông"]])],["Ask about the route, fare and operating hours.","이용 경로, 요금, 운영시간을 알려주시겠어요?","Hỏi tuyến đường, giá và giờ hoạt động."]),
education:c(["Korean & education","한국어·교육","Tiếng Hàn & giáo dục"],[f("type",["Learning type","교육 유형","Loại học"],[["korean","Korean language","한국어","Tiếng Hàn"],["skills","Skills / classes","직업·생활 교육","Kỹ năng / lớp học"]])],["Ask about course schedule, fees and eligibility.","교육 일정, 수강료와 신청 조건을 알려주시겠어요?","Hỏi lịch học, học phí và điều kiện."]),
banking:c(["Banking & remittance information","은행·송금 안내","Thông tin ngân hàng & chuyển tiền"],[f("type",["Information type","안내 유형","Loại thông tin"],[["bank","Branch information","은행 지점 안내","Thông tin chi nhánh"],["transfer","Remittance information","송금 이용 안내","Thông tin chuyển tiền"]])],["Confirm fees and conditions directly with the institution.","수수료와 이용 조건을 해당 금융기관에서 확인하고 싶어요.","Xác nhận phí và điều kiện trực tiếp với tổ chức."]),
food:c(["International food","외국 식품·식당","Thực phẩm quốc tế"],[f("type",["Shop type","식품점 유형","Loại cửa hàng"],[["grocery","Groceries","식료품점","Cửa hàng thực phẩm"],["restaurant","Restaurant","식당","Nhà hàng"]])],["Ask about ingredients and opening hours.","재료와 영업시간을 알려주시겠어요?","Hỏi nguyên liệu và giờ mở cửa."]),
neighborhood:c(["Neighborhood services","지역 생활서비스","Dịch vụ khu phố"],[f("type",["Service type","생활서비스 유형","Loại dịch vụ"],[["home","Household services","생활 편의","Dịch vụ gia đình"],["support","Community support","지역 지원","Hỗ trợ địa phương"]])],["Ask about service coverage and hours.","이용 가능 지역과 운영시간을 알려주시겠어요?","Hỏi khu vực phục vụ và giờ hoạt động."]),
travel:{...window.KWFitData.categories.benefits,name:["Travel, stays & experiences","여행·숙소·체험","Du lịch, lưu trú & trải nghiệm"]}
});
})();

