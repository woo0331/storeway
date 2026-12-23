/* Original everyday Korean practice. No eligibility/legal/medical determinations. */
(()=>{'use strict';
const rows=[
 ['How much is it?','가격이 얼마인지 물어보세요.','Bao nhiêu tiền?','多少钱？','いくらですか？',['어디예요?','얼마예요?','몇 시예요?'],1],
 ['Please speak slowly.','말을 조금 천천히 해 달라고 부탁하세요.','Xin nói chậm.','请说慢一点。','ゆっくり話してください。',['천천히 말씀해 주세요.','빨리 가 주세요.','메뉴판 주세요.'],0],
 ['Please give me a receipt.','결제한 뒤 영수증을 요청하세요.','Cho tôi xin hóa đơn.','请给我收据。','領収書をください。',['물 주세요.','카드 주세요.','영수증 주세요.'],2],
 ['Where is the subway station?','가까운 지하철역 위치를 물어보세요.','Ga tàu điện ngầm ở đâu?','地铁站在哪里？','地下鉄の駅はどこですか？',['버스가 와요?','지하철역이 어디예요?','다시 설명해 주세요.'],1],
 ['Is internet included in the rent?','월세에 인터넷이 들어 있는지 물어보세요.','Tiền thuê có bao gồm internet không?','房租包含网络费吗？','家賃にネット料金は含まれますか？',['집이 어디예요?','계약서 주세요.','월세에 인터넷이 포함돼 있나요?'],2],
 ['Please make it less spicy.','음식을 덜 맵게 해 달라고 요청하세요.','Xin làm ít cay hơn.','请少放辣。','辛さを控えめにしてください。',['덜 맵게 해 주세요.','더 크게 해 주세요.','포장해 주세요.'],0],
 ['When is the meeting?','만날 날짜나 시간을 확인하세요.','Khi nào gặp nhau?','什么时候见面？','いつ会いましょうか？',['얼마예요?','언제 만나요?','어디서 신청해요?'],1],
 ['I would like to top up my transport card.','교통카드에 잔액을 추가하고 싶다고 말하세요.','Tôi muốn nạp thẻ giao thông.','我想给交通卡充值。','交通カードにチャージしたいです。',['카드를 잃어버렸어요.','카드로 결제할게요.','교통카드를 충전하고 싶어요.'],2],
 ['Can I exchange this?','상품 교환이 가능한지 확인하세요.','Tôi có thể đổi món này không?','可以换货吗？','交換できますか？',['교환할 수 있나요?','여기서 내려요?','인터넷이 느려요.'],0],
 ['Please explain it again.','설명을 한 번 더 해 달라고 요청하세요.','Xin giải thích lại.','请再解释一次。','もう一度説明してください。',['잠시 기다려 주세요.','감사합니다.','다시 설명해 주세요.'],2],
 ['What is the monthly fee?','매달 내는 요금을 물어보세요.','Phí hàng tháng bao nhiêu?','月费是多少？','月額料金はいくらですか？',['어디서 만나요?','월 요금이 얼마예요?','할인 상품인가요?'],1],
 ['I would like to apply.','지원 의사를 전달하세요.','Tôi muốn ứng tuyển.','我想申请。','応募したいです。',['지원하고 싶습니다.','쉬고 싶습니다.','집에 가고 싶습니다.'],0],
 ['What documents do I need?','필요한 서류를 물어보세요.','Tôi cần giấy tờ nào?','需要什么文件？','どの書類が必要ですか？',['몇 명이에요?','카드는 어디예요?','어떤 서류가 필요해요?'],2],
 ['I would like to make an appointment.','방문 전에 예약을 요청하세요.','Tôi muốn đặt lịch hẹn.','我想预约。','予約したいです。',['여기서 먹을게요.','예약하고 싶어요.','배달해 주세요.'],1],
 ['Please pack it to go.','음식을 가져갈 수 있게 요청하세요.','Xin gói mang về.','请打包。','持ち帰りにしてください。',['포장해 주세요.','새로 설명해 주세요.','사진 찍어 주세요.'],0],
 ['Is an interpreter available?','통역 지원 여부를 물어보세요.','Có phiên dịch không?','可以提供口译吗？','通訳は利用できますか？',['영수증 주세요.','택배가 왔어요.','통역이 가능한가요?'],2],
 ['Is there an installation fee?','설치할 때 따로 비용이 드는지 물어보세요.','Có phí lắp đặt không?','有安装费吗？','設置費はかかりますか？',['설치비가 있나요?','언제 쉬어요?','카드가 있나요?'],0],
 ['Are you free this weekend?','이번 주말에 시간이 되는지 물어보세요.','Cuối tuần này bạn rảnh không?','这周末有空吗？','今週末は空いていますか？',['잘 지냈어요?','이번 주말에 시간 있어요?','얼마나 걸려요?'],1],
 ['Can I check the total price?','전체 비용을 확인해도 되는지 물어보세요.','Tôi có thể kiểm tra tổng giá không?','可以确认总价吗？','総額を確認できますか？',['다음 역인가요?','몇 층이에요?','총 금액을 확인할 수 있나요?'],2],
 ['Where do I apply?','신청 장소나 경로를 물어보세요.','Tôi đăng ký ở đâu?','在哪里申请？','どこで申し込みますか？',['무엇을 드릴까요?','어디에서 신청하나요?','날씨가 어때요?'],1]
];
const id=d=>{const n=Math.round((Date.parse(d+'T00:00:00Z')-Date.parse('2025-01-01T00:00:00Z'))/86400000);return ((n%rows.length)+rows.length)%rows.length};
const question=(d,l)=>{const row=rows[id(d)];return {id:id(d),prompt:row[({en:0,ko:1,vi:2,'zh-CN':3,ja:4})[l]??0],options:row[5],correct:row[6]}};
window.HPDailyQuiz={rows,id,question};
})();
