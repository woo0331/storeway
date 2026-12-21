/* Curated translations for the essential consultation and inbox paths, not the entire guide library. */
(()=>{'use strict';
const codes=['en','ko','vi','zh-CN','zh-TW','ne','km','uz','fil','lo','id','jv','my','th','mn','si','ja','bn','ru','kk','ur','hi','ky','fr','ms','es','tr','de','zu','pt','ar'];
const names=['English','한국어','Tiếng Việt','简体中文','繁體中文','नेपाली','ខ្មែរ','O‘zbekcha','Filipino','ລາວ','Bahasa Indonesia','Basa Jawa','မြန်မာ','ไทย','Монгол','සිංහල','日本語','বাংলা','Русский','Қазақша','اردو','हिन्दी','Кыргыз тили','Français','Bahasa Melayu','Español','Türkçe','Deutsch','Zulu','Português','العربية'];
const packs=['zh-CN','zh-TW','id','th'];
const rows=`Request consultation|申请咨询|申請諮詢|Ajukan konsultasi|ขอคำปรึกษา
My request inbox|我的咨询信箱|我的諮詢信箱|Kotak konsultasi saya|กล่องคำปรึกษาของฉัน
Privacy & service notice|隐私及服务说明|隱私及服務說明|Pemberitahuan privasi dan layanan|ประกาศความเป็นส่วนตัวและบริการ
Services|服务|服務|Layanan|บริการ
My dashboard|我的管理中心|我的管理中心|Dasbor saya|หน้าจัดการของฉัน
Tell us what you need|告诉我们您的需求|告訴我們您的需求|Ceritakan kebutuhan Anda|บอกเราว่าคุณต้องการอะไร
Send a real request to the HANPORT operations inbox. No account or payment required.|向 HANPORT 运营团队发送咨询。无需注册或付款。|向 HANPORT 營運團隊發送諮詢。無需註冊或付款。|Kirim permintaan ke tim HANPORT. Tidak perlu akun atau pembayaran.|ส่งคำขอถึงทีม HANPORT โดยไม่ต้องสมัครบัญชีหรือชำระเงิน
Category|服务类别|服務類別|Kategori|หมวดหมู่
Region|地区|地區|Wilayah|พื้นที่
Subject|主题|主題|Judul|หัวข้อ
Request details (optional)|需求详情（选填）|需求詳情（選填）|Rincian permintaan (opsional)|รายละเอียดคำขอ (ไม่บังคับ)
We store your selected service, region, language, request and messages, plus a hashed access key and a hashed network identifier for abuse prevention. Cases expire after 30 days. No phone number, email, full address, passport, ID, payment or health information. Use the private inbox to communicate. Do not include personal information. You may refuse and use the guides instead. Read the notice for details.|我们保存所选服务、地区、语言、咨询和消息，以及经过哈希处理的访问密钥和网络标识符，以防止滥用。咨询30天后过期。不收集电话号码、电子邮件、完整地址、护照、身份证、支付或健康信息。请使用私人信箱沟通，不要填写个人信息。您可拒绝并改用指南。详情见说明。|我們保存所選服務、地區、語言、諮詢和訊息，以及經過雜湊處理的存取金鑰和網路識別碼，以防止濫用。諮詢30天後到期。不收集電話號碼、電子郵件、完整地址、護照、身分證、付款或健康資訊。請使用私人信箱溝通，不要填寫個人資訊。您可拒絕並改用指南。詳情見說明。|Kami menyimpan layanan, wilayah, bahasa, permintaan dan pesan yang Anda pilih, beserta kunci akses dan pengenal jaringan yang di-hash untuk mencegah penyalahgunaan. Permintaan kedaluwarsa setelah 30 hari. Jangan masukkan nomor telepon, email, alamat lengkap, paspor, identitas, informasi pembayaran atau kesehatan. Gunakan kotak pribadi. Anda dapat menolak dan membaca panduan. Lihat pemberitahuan untuk detail.|เราจัดเก็บบริการ พื้นที่ ภาษา คำขอและข้อความที่คุณเลือก รวมถึงคีย์และตัวระบุเครือข่ายแบบแฮชเพื่อป้องกันการใช้งานผิดวัตถุประสงค์ คำขอหมดอายุหลัง 30 วัน ห้ามกรอกเบอร์โทร อีเมล ที่อยู่เต็ม หนังสือเดินทาง บัตรประชาชน ข้อมูลการชำระเงินหรือสุขภาพ ใช้กล่องข้อความส่วนตัว คุณปฏิเสธและอ่านคู่มือได้ โปรดอ่านประกาศสำหรับรายละเอียด
I consent to this limited processing and understand this is a consultation, not a contract, order or booking.|我同意上述有限的数据处理，并理解这是咨询，不是合同、订单或预约。|我同意上述有限的資料處理，並理解這是諮詢，不是合約、訂單或預約。|Saya menyetujui pemrosesan terbatas ini dan memahami bahwa ini konsultasi, bukan kontrak, pesanan, atau reservasi.|ฉันยินยอมให้ประมวลผลข้อมูลตามขอบเขตนี้ และเข้าใจว่านี่คือการปรึกษา ไม่ใช่สัญญา คำสั่งซื้อ หรือการจอง
Send request|发送咨询|發送諮詢|Kirim permintaan|ส่งคำขอ
How it works|使用步骤|使用步驟|Cara kerja|วิธีใช้งาน
Submit your request.|提交咨询。|提交諮詢。|Kirim permintaan Anda.|ส่งคำขอของคุณ
Save your private access key.|保存私人访问密钥。|保存私人存取金鑰。|Simpan kunci akses pribadi.|บันทึกคีย์ส่วนตัว
Return to your inbox to check replies.|返回信箱查看回复。|返回信箱查看回覆。|Kembali ke kotak pesan untuk membaca balasan.|กลับไปที่กล่องข้อความเพื่อตรวจสอบคำตอบ
No charge at this step|此步骤免费|此步驟免費|Gratis pada tahap ini|ขั้นตอนนี้ไม่มีค่าใช้จ่าย
We do not guarantee availability or eligibility. Provider pricing, approval and contracts require separate confirmation.|不保证服务可用或符合资格。供应商价格、批准及合同须另行确认。|不保證服務可用或符合資格。供應商價格、核准及合約須另行確認。|Ketersediaan dan kelayakan tidak dijamin. Harga, persetujuan dan kontrak perlu dikonfirmasi terpisah.|ไม่รับประกันว่ามีบริการหรือมีคุณสมบัติตามเกณฑ์ ราคา การอนุมัติและสัญญาต้องยืนยันแยกต่างหาก
Check your pending request|确认待处理咨询|確認待處理諮詢|Periksa permintaan tertunda|ตรวจสอบคำขอที่ค้างอยู่
A previous submission may have reached us. Retry the same request using the same private key to prevent duplicate submissions. No new request is sent until you choose Retry.|之前的咨询可能已经收到。请使用同一私人密钥重试，避免重复提交。选择重试前不会发送。|之前的諮詢可能已經收到。請使用同一私人金鑰重試，避免重複提交。選擇重試前不會發送。|Permintaan sebelumnya mungkin sudah diterima. Coba lagi dengan kunci yang sama agar tidak duplikat. Tidak dikirim sebelum Anda memilih Coba lagi.|คำขอก่อนหน้าอาจถึงเราแล้ว ลองใหม่ด้วยคีย์เดิมเพื่อไม่ให้ซ้ำ ระบบจะไม่ส่งจนกว่าคุณกดลองใหม่
Retry same request|重试同一咨询|重試同一諮詢|Coba lagi permintaan yang sama|ลองส่งคำขอเดิมอีกครั้ง
Check inbox|查看信箱|查看信箱|Periksa kotak pesan|ตรวจสอบกล่องข้อความ
Start a different request|开始其他咨询|開始其他諮詢|Mulai permintaan lain|เริ่มคำขออื่น
Request received|已收到咨询|已收到諮詢|Permintaan diterima|ได้รับคำขอแล้ว
Keep this private key. Anyone with it can read or manage this request. We cannot recover it if lost.|请妥善保管私人密钥。持有者可查看或管理咨询，丢失后无法恢复。|請妥善保管私人金鑰。持有者可查看或管理諮詢，遺失後無法恢復。|Jaga kunci pribadi ini. Siapa pun yang memilikinya dapat melihat atau mengelola permintaan. Kunci yang hilang tidak dapat dipulihkan.|เก็บคีย์ส่วนตัวให้ปลอดภัย ผู้ที่มีคีย์สามารถดูหรือจัดการคำขอได้ หากหายจะกู้คืนไม่ได้
Available until|可查看至|可查看至|Dapat diakses hingga|เข้าถึงได้ถึง
Save key|保存密钥|保存金鑰|Simpan kunci|บันทึกคีย์
Copy key|复制密钥|複製金鑰|Salin kunci|คัดลอกคีย์
Find matching partners|查找匹配供应商|尋找配對供應商|Cari mitra yang cocok|ค้นหาผู้ให้บริการที่ตรงกัน
Add to my dashboard|添加到我的管理中心|加入我的管理中心|Tambahkan ke dasbor saya|เพิ่มในหน้าจัดการ
Received|已收到|已收到|Diterima|ได้รับแล้ว
In review|审核中|審核中|Sedang ditinjau|กำลังตรวจสอบ
Response available|已有回复|已有回覆|Balasan tersedia|มีคำตอบแล้ว
Closed|已结束|已結束|Ditutup|เสร็จสิ้น
Cancelled|已取消|已取消|Dibatalkan|ยกเลิกแล้ว
Service|服务|服務|Layanan|บริการ
Conversation|咨询记录|諮詢紀錄|Percakapan|บทสนทนา
HANPORT operator|HANPORT 工作人员|HANPORT 工作人員|Petugas HANPORT|เจ้าหน้าที่ HANPORT
You|您|您|Anda|คุณ
No replies yet. Please check back later.|暂无回复，请稍后查看。|暫無回覆，請稍後查看。|Belum ada balasan. Silakan periksa nanti.|ยังไม่มีคำตอบ โปรดกลับมาตรวจสอบภายหลัง
Use the private key you received to check your request and reply securely.|用您收到的私人密钥查看咨询并安全回复。|用您收到的私人金鑰查看諮詢並安全回覆。|Gunakan kunci pribadi untuk melihat dan membalas permintaan dengan aman.|ใช้คีย์ส่วนตัวที่ได้รับเพื่อตรวจสอบคำขอและตอบกลับอย่างปลอดภัย
Open a request|打开咨询|開啟諮詢|Buka permintaan|เปิดคำขอ
Private access key|私人访问密钥|私人存取金鑰|Kunci akses pribadi|คีย์การเข้าถึงส่วนตัว
View request|查看咨询|查看諮詢|Lihat permintaan|ดูคำขอ
Open saved key file|打开已保存的密钥文件|開啟已保存的金鑰檔案|Buka file kunci tersimpan|เปิดไฟล์คีย์ที่บันทึกไว้
The file is read on this device only; it is never uploaded.|文件仅在本设备读取，不会上传。|檔案僅在本裝置讀取，不會上傳。|File dibaca di perangkat ini saja, tidak diunggah.|ไฟล์ถูกอ่านบนอุปกรณ์นี้เท่านั้น ไม่อัปโหลด
Keep your key safe|安全保管密钥|安全保管金鑰|Jaga keamanan kunci Anda|เก็บคีย์ให้ปลอดภัย
There is no password recovery. Do not share your key. Requests expire 30 days after submission.|无法找回密钥，请勿分享。咨询在提交30天后到期。|無法找回金鑰，請勿分享。諮詢在提交30天後到期。|Kunci tidak bisa dipulihkan. Jangan bagikan. Permintaan kedaluwarsa 30 hari setelah dikirim.|ไม่สามารถกู้คืนคีย์ได้ อย่าแชร์คีย์ คำขอหมดอายุ 30 วันหลังส่ง
Additional message (no personal information)|补充消息（请勿填写个人信息）|補充訊息（請勿填寫個人資訊）|Pesan tambahan (tanpa informasi pribadi)|ข้อความเพิ่มเติม (ไม่ใส่ข้อมูลส่วนตัว)
Send message|发送消息|發送訊息|Kirim pesan|ส่งข้อความ
Refresh|刷新|重新整理|Segarkan|รีเฟรช
Cancel request|取消咨询|取消諮詢|Batalkan permintaan|ยกเลิกคำขอ
Delete request|删除咨询|刪除諮詢|Hapus permintaan|ลบคำขอ
Cancel this request?|取消此咨询？|取消此諮詢？|Batalkan permintaan ini?|ยกเลิกคำขอนี้หรือไม่
Permanently delete this request and messages?|永久删除咨询和消息？|永久刪除諮詢和訊息？|Hapus permintaan dan pesan secara permanen?|ลบคำขอและข้อความถาวรหรือไม่
Exit / clear key|退出／清除密钥|退出／清除金鑰|Keluar / hapus kunci|ออก / ล้างคีย์
Check all required fields.|请检查必填项。|請檢查必填項。|Periksa semua kolom wajib.|ตรวจสอบข้อมูลที่ต้องกรอกทั้งหมด
Remove phone numbers, email or ID information.|请删除电话号码、邮箱或证件信息。|請刪除電話號碼、電子郵件或證件資訊。|Hapus nomor telepon, email atau informasi identitas.|ลบหมายเลขโทรศัพท์ อีเมล หรือข้อมูลบัตร
Too many requests. Please try again later.|请求过多，请稍后重试。|請求過多，請稍後重試。|Terlalu banyak permintaan. Coba lagi nanti.|มีคำขอมากเกินไป โปรดลองใหม่ภายหลัง
No request found. Check your private key or expiry.|未找到咨询，请检查密钥或有效期。|未找到諮詢，請檢查金鑰或有效期。|Permintaan tidak ditemukan. Periksa kunci atau masa berlaku.|ไม่พบคำขอ ตรวจสอบคีย์หรือวันหมดอายุ
The service is temporarily unavailable. Retry with the same key.|服务暂不可用，请使用同一密钥重试。|服務暫不可用，請使用同一金鑰重試。|Layanan sementara tidak tersedia. Coba lagi dengan kunci yang sama.|บริการไม่พร้อมชั่วคราว โปรดลองอีกครั้งด้วยคีย์เดิม
Sending…|正在发送…|正在發送…|Mengirim…|กำลังส่ง…
Working…|处理中…|處理中…|Memproses…|กำลังดำเนินการ…
Deleted.|已删除。|已刪除。|Dihapus.|ลบแล้ว
Internet & TV|网络及电视|網路及電視|Internet & TV|อินเทอร์เน็ตและทีวี
Mobile & SIM|手机及SIM卡|手機及SIM卡|Ponsel & SIM|โทรศัพท์และซิม
Appliance rental|家电租赁|家電租賃|Sewa peralatan|เช่าเครื่องใช้ไฟฟ้า
Moving|搬家|搬家|Pindahan|ขนย้ายบ้าน
Housing|住房|住房|Hunian|ที่พัก
Car|汽车|汽車|Mobil|รถยนต์
Employment|就业|就業|Pekerjaan|งาน
Visa & administration|签证及行政|簽證及行政|Visa & administrasi|วีซ่าและธุรการ
Shopping|购物|購物|Belanja|ช้อปปิ้ง
Secondhand|二手交易|二手交易|Barang bekas|ของมือสอง
Community|社区|社群|Komunitas|ชุมชน
Benefits|优惠|優惠|Manfaat|สิทธิประโยชน์
General|其他|其他|Umum|ทั่วไป
Seoul|首尔|首爾|Seoul|โซล
Gyeonggi / Incheon|京畿／仁川|京畿／仁川|Gyeonggi / Incheon|คย็องกี / อินชอน
Other|其他地区|其他地區|Wilayah lain|พื้นที่อื่น
Not sure|不确定|不確定|Belum tahu|ยังไม่แน่ใจ
Preferred reply language|希望回复的语言|希望回覆的語言|Bahasa balasan pilihan|ภาษาที่ต้องการรับคำตอบ
We record your preference. A reply in this language is not guaranteed.|我们记录您的语言偏好，但不保证能用该语言回复。|我們記錄您的語言偏好，但不保證能用該語言回覆。|Kami mencatat preferensi Anda. Balasan dalam bahasa ini tidak dijamin.|เราบันทึกภาษาที่คุณต้องการ แต่ไม่รับประกันว่าจะตอบด้วยภาษานี้ได้
What brings you to Korea?|您来韩国的目的？|您來韓國的目的？|Apa tujuan Anda di Korea?|คุณมาเกาหลีเพื่ออะไร
All needs|全部需求|全部需求|Semua kebutuhan|ทุกความต้องการ
Travel|旅游|旅遊|Wisata|ท่องเที่ยว
Study|留学|留學|Belajar|เรียน
Work|工作|工作|Bekerja|ทำงาน
Long-term life|长期生活|長期生活|Tinggal jangka panjang|อยู่อาศัยระยะยาว
Family life|家庭生活|家庭生活|Kehidupan keluarga|ชีวิตครอบครัว
Start life in Korea|开始韩国生活|開始韓國生活|Mulai hidup di Korea|เริ่มใช้ชีวิตในเกาหลี
Find a job|找工作|找工作|Cari pekerjaan|หางาน
Home & moving|住房及搬家|住房及搬家|Hunian & pindahan|ที่พักและย้ายบ้าน
Mobile & internet|手机及网络|手機及網路|Ponsel & internet|โทรศัพท์และอินเทอร์เน็ต
Local community|本地社区|本地社群|Komunitas lokal|ชุมชนท้องถิ่น
Daily essentials|日常生活|日常生活|Kebutuhan sehari-hari|สิ่งจำเป็นในชีวิตประจำวัน
Korean & education|韩语及教育|韓語及教育|Bahasa Korea & pendidikan|ภาษาเกาหลีและการศึกษา
Compare verified offers|比较已验证的商品|比較已驗證的商品|Bandingkan penawaran terverifikasi|เปรียบเทียบข้อเสนอที่ตรวจสอบแล้ว
Prepare a request|准备咨询|準備諮詢|Siapkan permintaan|เตรียมคำขอ
Expected stay|预计居住时间|預計居住時間|Perkiraan lama tinggal|ระยะเวลาที่คาดว่าจะอยู่
Under 6 months|少于6个月|少於6個月|Kurang dari 6 bulan|ต่ำกว่า 6 เดือน
6–12 months|6至12个月|6至12個月|6–12 bulan|6–12 เดือน
Over 12 months|超过12个月|超過12個月|Lebih dari 12 bulan|มากกว่า 12 เดือน
Is internet included in rent?|房租是否包含网络？|房租是否包含網路？|Apakah internet termasuk dalam sewa?|ค่าเช่ารวมอินเทอร์เน็ตหรือไม่
Included|已包含|已包含|Termasuk|รวมแล้ว
Not included|未包含|未包含|Tidak termasuk|ไม่รวม
Ask about total costs and contract terms|询问总费用和合同条款|詢問總費用和合約條款|Tanyakan total biaya dan syarat kontrak|สอบถามค่าใช้จ่ายรวมและเงื่อนไขสัญญา
Add details to request|添加到咨询内容|加入諮詢內容|Tambahkan rincian ke permintaan|เพิ่มรายละเอียดในคำขอ
Review the details before sending. Nothing is sent automatically.|发送前请检查内容，不会自动发送。|發送前請檢查內容，不會自動發送。|Tinjau rincian sebelum mengirim. Tidak ada pengiriman otomatis.|ตรวจสอบรายละเอียดก่อนส่ง ระบบไม่ส่งอัตโนมัติ
If internet is included, ask your landlord about the existing service first.|如果房租包含网络，请先向房东确认现有服务。|如果房租包含網路，請先向房東確認現有服務。|Jika internet termasuk sewa, tanyakan layanan yang sudah ada kepada pemilik rumah terlebih dahulu.|หากค่าเช่ารวมอินเทอร์เน็ต ให้สอบถามเจ้าของบ้านเกี่ยวกับบริการเดิมก่อน
Copied|已复制|已複製|Disalin|คัดลอกแล้ว
Explore Korea|探索韩国|探索韓國|Jelajahi Korea|สำรวจเกาหลี
Where to stay|住宿|住宿|Tempat menginap|ที่พัก
Attractions · stays · activities · my trip|景点 · 住宿 · 体验 · 我的旅行|景點 · 住宿 · 體驗 · 我的旅行|Wisata · penginapan · aktivitas · perjalanan saya|สถานที่ท่องเที่ยว · ที่พัก · กิจกรรม · ทริปของฉัน
Explore|探索|探索|Jelajahi|สำรวจ`;
const table=Object.fromEntries(rows.split('\n').map(r=>{const [k,...v]=r.split('|');return [k,v]}));
const preferred=()=>{try{const x=JSON.parse(localStorage.getItem('kokoway.locale.v2')||localStorage.getItem('kokoway.lang.v1')||'"en"');return codes.includes(x)?x:'en'}catch{return 'en'}};
const translate=(code,en,fallback=en)=>{const ix=packs.indexOf(code);return (ix>=0?table[en]?.[ix]:undefined)||window.KWSupportLanguage?.packs[code]?.labels[en]||fallback};
window.KWCustomerLang={codes,names,packs,preferred,translate};
})();
