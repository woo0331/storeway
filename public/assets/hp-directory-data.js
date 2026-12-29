"use strict";
(()=>{
const groups=[
 {id:"connect",label:["Connect & equip","통신·가전","Kết nối & thiết bị"],cats:["internet","mobile","rental"]},
 {id:"settle",label:["Find a home & work","주거·일자리","Nhà ở & việc làm"],cats:["home","moving","jobs","visa"]},
 {id:"daily",label:["Everyday living","생활 편의","Tiện ích hằng ngày"],cats:["car","education","banking"]},
 {id:"shop",label:["Dining & secondhand","맛집·중고거래","Ẩm thực & đồ cũ"],cats:["food","used"]},
 {id:"enjoy",label:["Meet & explore","모임·여행","Gặp gỡ & khám phá"],cats:["community","travel"]}
];
const data={
 internet:{title:["Internet & TV","인터넷·TV","Internet & TV"],fields:["carrier","speed","service"],icon:"category-thumb-internet.webp"},
 mobile:{title:["Mobile & SIM","휴대폰·유심","Điện thoại & SIM"],fields:["sim","carrier","activation"],icon:"category-thumb-mobile.webp"},
 rental:{title:["Furniture & appliances","가구·가전","Nội thất & thiết bị"],fields:["appliance","brand","install"],icon:"category-thumb-rental.webp"},
 moving:{title:["Moving & cleaning","이사·청소","Chuyển nhà & vệ sinh"],fields:["move","packing"],icon:"category-thumb-moving.webp"},
 home:{title:["Housing","주거·부동산","Nhà ở & bất động sản"],fields:["housing","lease","furniture"],icon:"category-thumb-home.webp"},
 car:{title:["Cars & mobility","자동차·이동","Xe & di chuyển"],fields:["vehicle","use"],icon:"category-thumb-car.webp"},
 jobs:{title:["Jobs","일자리","Việc làm"],fields:["job","work"],icon:"category-thumb-jobs.webp",path:"/jobs"},
 visa:{title:["Visa & admin","비자·행정","Visa & hành chính"],fields:["task"],icon:"category-thumb-visa.webp"},
 shopping:{title:["Shopping","쇼핑","Mua sắm"],fields:["product","delivery","payment"],icon:"category-thumb-shopping.webp"},
 used:{title:["Secondhand","중고거래","Đồ cũ"],fields:["item","condition"],icon:"category-thumb-used.webp",path:"/market"},
 community:{title:["Community & meetups","모임·친구","Cộng đồng & gặp gỡ"],fields:["activity","format"],icon:"category-thumb-community.webp",extra:[["Local meetups","지역 모임","Nhóm địa phương","/club?interest=gatherings"],["Roommates","룸메이트","Bạn ở ghép","/club?interest=sharehouse"]]},
 benefits:{title:["Benefits & events","혜택·이벤트","Ưu đãi & sự kiện"],fields:["benefit"],icon:"category-thumb-benefits.webp"},
 health:{title:["Health & pharmacies","병원·약국","Bệnh viện & nhà thuốc"],fields:["facility","interpretation"],icon:"category-thumb-health.webp"},
 transit:{title:["Public transport","대중교통","Giao thông"],fields:["transport"],icon:"category-thumb-transit.webp"},
 education:{title:["Korean & education","한국어·교육","Tiếng Hàn & giáo dục"],fields:["course","level"],icon:"category-thumb-education.webp",extra:[["Daily Korean Quest","매일 한국어 학습","Học tiếng Hàn mỗi ngày","/quest"]]},
 banking:{title:["Banking & remittance","금융·송금","Ngân hàng & chuyển tiền"],fields:["institution","information"],icon:"category-thumb-banking.webp"},
 food:{title:["Korean restaurants","한국 맛집","Nhà hàng Hàn Quốc"],fields:["shop","service"],icon:"editorial-food.webp",path:"/restaurants"},
 neighborhood:{title:["Neighborhood services","동네 생활","Tiện ích địa phương"],fields:["local","service"],icon:"category-thumb-neighborhood.webp"},
 travel:{title:["Stay & travel","숙소·여행","Lưu trú & du lịch"],fields:["trip"],icon:"category-thumb-travel.webp",path:"/explore"}
};
const activeIds=["mobile","jobs","home","banking","internet","rental","moving","visa","car","education","food","used","community","travel"];
const daily=new Set(["health","transit","education","banking","food","neighborhood"]);
const path=id=>data[id].path||(daily.has(id)?"/daily?tab=life&topic="+id:"/services/"+id);
function href(id,field,value){const u=path(id);if(id==="food")return u;return u+(u.includes("?")?"&":"?")+(field?"fit="+encodeURIComponent(field+":"+value):"browse=1")+"#kw-fit"}
window.HPDirectory={groups,data,path,href,activeIds};
})();
