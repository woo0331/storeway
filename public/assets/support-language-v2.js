/* Local, fixed support language aids. No free-text translation, network call or automatic sending. */
(()=>{'use strict';
const keys=['Request consultation','My request inbox','Subject','Send request','Refresh','Received','In review','Response available','Send message'];
const rows=`en|Request consultation|My request inbox|Subject|Send request|Refresh|Received|In review|Response available|Send message|We received your request. Please check this inbox for replies.|Which service, broad region and preferred date do you need? Please do not send ID or payment details.|Do you still need help? Please reply here.
ko|상담 요청|나의 상담함|제목|상담 보내기|새로고침|접수 완료|검토 중|답변 도착|메시지 보내기|상담을 접수했습니다. 답변은 이 상담함에서 확인해 주세요.|필요한 서비스와 광역 지역, 희망 날짜를 알려주세요. 신분증이나 결제정보는 보내지 마세요.|아직 도움이 필요하신가요? 이곳에 답변해 주세요.
vi|Gửi yêu cầu tư vấn|Hộp thư yêu cầu|Tiêu đề|Gửi yêu cầu|Làm mới|Đã tiếp nhận|Đang xem xét|Có phản hồi|Gửi tin nhắn|Xin chào! Chúng tôi đã nhận yêu cầu. Vui lòng xem phản hồi trong hộp thư này.|Bạn cần dịch vụ nào, ở khu vực nào và ngày nào? Vui lòng không gửi giấy tờ tùy thân hay thông tin thanh toán.|Bạn còn cần hỗ trợ không? Vui lòng trả lời tại đây.
zh-CN|申请咨询|我的咨询信箱|主题|发送咨询|刷新|已收到|审核中|已有回复|发送消息|我们已收到您的咨询，请在此信箱查看回复。|请告知所需服务、大致地区及希望的日期。请勿发送证件或支付信息。|您还需要帮助吗？请在此回复。
zh-TW|申請諮詢|我的諮詢信箱|主題|發送諮詢|重新整理|已收到|審核中|已有回覆|發送訊息|我們已收到您的諮詢，請在此信箱查看回覆。|請告知所需服務、大致地區及希望的日期。請勿傳送證件或付款資訊。|您還需要協助嗎？請在此回覆。
ne|परामर्श अनुरोध|मेरो परामर्श सन्देश|विषय|अनुरोध पठाउनुहोस्|ताजा गर्नुहोस्|प्राप्त भयो|समीक्षा हुँदैछ|जवाफ उपलब्ध छ|सन्देश पठाउनुहोस्|तपाईंको अनुरोध प्राप्त भयो। जवाफ यसै सन्देश बाकसमा हेर्नुहोस्।|कुन सेवा, कुन क्षेत्र र कुन मिति चाहिन्छ? परिचयपत्र वा भुक्तानी विवरण नपठाउनुहोस्।|के तपाईंलाई अझै सहयोग चाहिन्छ? यहाँ जवाफ दिनुहोस्।
km|ស្នើសុំការប្រឹក្សា|ប្រអប់សាររបស់ខ្ញុំ|ប្រធានបទ|ផ្ញើសំណើ|ផ្ទុកឡើងវិញ|បានទទួល|កំពុងពិនិត្យ|មានចម្លើយ|ផ្ញើសារ|យើងបានទទួលសំណើរបស់អ្នក។ សូមពិនិត្យចម្លើយក្នុងប្រអប់សារនេះ។|តើអ្នកត្រូវការសេវាអ្វី តំបន់ណា និងថ្ងៃណា? សូមកុំផ្ញើឯកសារអត្តសញ្ញាណ ឬព័ត៌មានទូទាត់។|តើអ្នកនៅត្រូវការជំនួយទៀតទេ? សូមឆ្លើយនៅទីនេះ។
uz|Maslahat so‘rash|Mening murojaatlarim|Mavzu|So‘rov yuborish|Yangilash|Qabul qilindi|Ko‘rib chiqilmoqda|Javob bor|Xabar yuborish|So‘rovingiz qabul qilindi. Javoblarni shu xabarlar qutisidan tekshiring.|Qaysi xizmat, hudud va sana kerak? Shaxsni tasdiqlovchi hujjat yoki to‘lov ma’lumotlarini yubormang.|Hali ham yordam kerakmi? Shu yerda javob bering.
fil|Humingi ng konsultasyon|Aking inbox ng kahilingan|Paksa|Ipadala ang kahilingan|I-refresh|Natanggap|Sinusuri|May sagot|Ipadala ang mensahe|Natanggap namin ang iyong kahilingan. Tingnan ang mga sagot sa inbox na ito.|Anong serbisyo, pangkalahatang lugar at petsa ang kailangan mo? Huwag magpadala ng ID o detalye ng pagbabayad.|Kailangan mo pa ba ng tulong? Sumagot dito.
lo|ຂໍຄຳປຶກສາ|ກ່ອງຂໍ້ຄວາມຂອງຂ້ອຍ|ຫົວຂໍ້|ສົ່ງຄຳຂໍ|ໂຫຼດໃໝ່|ໄດ້ຮັບແລ້ວ|ກຳລັງກວດສອບ|ມີຄຳຕອບ|ສົ່ງຂໍ້ຄວາມ|ໄດ້ຮັບຄຳຂໍຂອງທ່ານແລ້ວ. ກະລຸນາກວດຄຳຕອບໃນກ່ອງຂໍ້ຄວາມນີ້.|ທ່ານຕ້ອງການບໍລິການໃດ ເຂດໃດ ແລະວັນໃດ? ຢ່າສົ່ງເອກະສານປະຈຳຕົວ ຫຼືຂໍ້ມູນການຈ່າຍເງິນ.|ຍັງຕ້ອງການຄວາມຊ່ວຍເຫຼືອບໍ? ກະລຸນາຕອບທີ່ນີ້.
id|Ajukan konsultasi|Kotak konsultasi saya|Judul|Kirim permintaan|Muat ulang|Diterima|Sedang ditinjau|Balasan tersedia|Kirim pesan|Permintaan Anda telah diterima. Periksa balasan di kotak masuk ini.|Layanan, wilayah umum, dan tanggal apa yang Anda perlukan? Jangan kirim identitas atau informasi pembayaran.|Apakah Anda masih memerlukan bantuan? Silakan balas di sini.
jv|Nyuwun konsultasi|Pesen panjalukku|Bab|Kirim panjaluk|Anyari|Wis ditampa|Lagi ditinjau|Ana wangsulan|Kirim pesen|Panjaluk sampeyan wis ditampa. Mangga priksa wangsulan ing kothak pesen iki.|Layanan apa, wilayah ngendi lan tanggal pira sing dibutuhake? Aja ngirim KTP utawa informasi pambayaran.|Apa sampeyan isih butuh pitulungan? Mangga wangsulana ing kene.
my|အကြံဉာဏ်တောင်းရန်|ကျွန်ုပ်၏စာပုံး|အကြောင်းအရာ|တောင်းဆိုချက်ပို့ရန်|ပြန်လည်ဖွင့်ရန်|လက်ခံရရှိပြီ|စစ်ဆေးနေပါသည်|အဖြေရှိပါသည်|စာပို့ရန်|သင့်တောင်းဆိုချက်ကို လက်ခံရရှိပါပြီ။ ဤစာပုံးတွင် အဖြေကို စစ်ဆေးပါ။|မည်သည့်ဝန်ဆောင်မှု၊ ဒေသနှင့် ရက်စွဲ လိုအပ်ပါသလဲ။ မှတ်ပုံတင်နှင့် ငွေပေးချေမှုအချက်အလက် မပို့ပါနှင့်။|အကူအညီ လိုအပ်သေးပါသလား။ ဤနေရာတွင် ပြန်ဖြေပါ။
th|ขอคำปรึกษา|กล่องคำปรึกษาของฉัน|หัวข้อ|ส่งคำขอ|รีเฟรช|ได้รับแล้ว|กำลังตรวจสอบ|มีคำตอบแล้ว|ส่งข้อความ|เราได้รับคำขอของคุณแล้ว โปรดตรวจสอบคำตอบในกล่องข้อความนี้|คุณต้องการบริการใด ในพื้นที่ใด และวันใด โปรดอย่าส่งเอกสารประจำตัวหรือข้อมูลการชำระเงิน|ยังต้องการความช่วยเหลือหรือไม่ โปรดตอบกลับที่นี่
mn|Зөвлөгөө хүсэх|Миний хүсэлтийн хайрцаг|Сэдэв|Хүсэлт илгээх|Шинэчлэх|Хүлээн авсан|Хянаж байна|Хариу ирсэн|Зурвас илгээх|Таны хүсэлтийг хүлээн авлаа. Хариуг энэ хайрцгаас шалгана уу.|Ямар үйлчилгээ, аль бүс, ямар өдөр хэрэгтэй вэ? Иргэний үнэмлэх, төлбөрийн мэдээлэл бүү илгээнэ үү.|Танд тусламж хэрэгтэй хэвээр байна уу? Энд хариулна уу.
si|උපදෙස් ඉල්ලන්න|මගේ ඉල්ලීම් පණිවිඩ|මාතෘකාව|ඉල්ලීම යවන්න|යාවත්කාලීන කරන්න|ලැබුණි|සමාලෝචනය වෙමින්|පිළිතුර ලැබී ඇත|පණිවිඩය යවන්න|ඔබේ ඉල්ලීම ලැබී ඇත. පිළිතුරු මෙම පණිවිඩ පෙට්ටියෙන් බලන්න.|ඔබට අවශ්‍ය සේවාව, ප්‍රදේශය සහ දිනය කුමක්ද? හැඳුනුම්පත් හෝ ගෙවීම් තොරතුරු නොයවන්න.|තවමත් උදව් අවශ්‍යද? මෙහි පිළිතුරු දෙන්න.
ja|相談する|相談受信箱|件名|相談を送信|更新|受付済み|確認中|回答あり|メッセージ送信|ご相談を受け付けました。この受信箱で回答をご確認ください。|希望するサービス、おおよその地域と希望日を教えてください。本人確認書類や決済情報は送らないでください。|まだサポートが必要ですか？こちらからご返信ください。
bn|পরামর্শের অনুরোধ|আমার অনুরোধের ইনবক্স|বিষয়|অনুরোধ পাঠান|রিফ্রেশ করুন|গ্রহণ করা হয়েছে|পর্যালোচনা চলছে|উত্তর এসেছে|বার্তা পাঠান|আপনার অনুরোধ পেয়েছি। উত্তর এই ইনবক্সে দেখুন।|কোন সেবা, কোন এলাকা এবং কোন তারিখ দরকার? পরিচয়পত্র বা পেমেন্টের তথ্য পাঠাবেন না।|আপনার কি এখনও সাহায্য দরকার? এখানে উত্তর দিন।
ru|Запросить консультацию|Мои обращения|Тема|Отправить запрос|Обновить|Получено|На рассмотрении|Есть ответ|Отправить сообщение|Мы получили ваш запрос. Проверяйте ответы в этом разделе.|Какая услуга, примерный регион и дата вам нужны? Не отправляйте документы или платёжные данные.|Вам ещё нужна помощь? Ответьте здесь.
kk|Кеңес сұрау|Менің өтініштерім|Тақырып|Өтініш жіберу|Жаңарту|Қабылданды|Қаралуда|Жауап бар|Хабарлама жіберу|Өтінішіңіз қабылданды. Жауаптарды осы жәшіктен тексеріңіз.|Қандай қызмет, қай өңір және қай күн қажет? Жеке куәлік немесе төлем деректерін жібермеңіз.|Әлі көмек қажет пе? Осында жауап беріңіз.
ur|مشاورت کی درخواست|میری درخواستوں کا ان باکس|موضوع|درخواست بھیجیں|تازہ کریں|موصول ہو گئی|زیرِ جائزہ|جواب موجود ہے|پیغام بھیجیں|آپ کی درخواست موصول ہو گئی ہے۔ جواب اس ان باکس میں دیکھیں۔|آپ کو کون سی خدمت، کون سا علاقہ اور کون سی تاریخ درکار ہے؟ شناختی دستاویز یا ادائیگی کی معلومات نہ بھیجیں۔|کیا ابھی بھی مدد چاہیے؟ یہاں جواب دیں۔
hi|परामर्श का अनुरोध|मेरे अनुरोधों का इनबॉक्स|विषय|अनुरोध भेजें|रीफ़्रेश करें|प्राप्त हुआ|समीक्षा जारी है|उत्तर उपलब्ध है|संदेश भेजें|आपका अनुरोध प्राप्त हुआ है। उत्तर इसी इनबॉक्स में देखें।|आपको कौन सी सेवा, किस क्षेत्र और किस तारीख को चाहिए? पहचान पत्र या भुगतान की जानकारी न भेजें।|क्या आपको अभी भी मदद चाहिए? यहाँ जवाब दें।
ky|Кеңеш суроо|Менин кайрылууларым|Тема|Кайрылуу жөнөтүү|Жаңыртуу|Кабыл алынды|Каралууда|Жооп бар|Билдирүү жөнөтүү|Кайрылууңуз кабыл алынды. Жоопторду ушул кутудан текшериңиз.|Кайсы кызмат, аймак жана күн керек? Өздүк документтерди же төлөм маалыматын жөнөтпөңүз.|Дагы жардам керекпи? Бул жерден жооп бериңиз.
fr|Demander une consultation|Ma boîte de demandes|Objet|Envoyer la demande|Actualiser|Reçu|En cours d’examen|Réponse disponible|Envoyer le message|Nous avons reçu votre demande. Consultez les réponses dans cette boîte.|Quel service, quelle région générale et quelle date souhaitez-vous ? N’envoyez ni pièce d’identité ni données de paiement.|Avez-vous encore besoin d’aide ? Répondez ici.
ms|Mohon konsultasi|Peti masuk permohonan saya|Tajuk|Hantar permohonan|Muat semula|Diterima|Dalam semakan|Jawapan tersedia|Hantar mesej|Permohonan anda telah diterima. Sila semak jawapan dalam peti masuk ini.|Perkhidmatan, kawasan umum dan tarikh apakah yang anda perlukan? Jangan hantar dokumen pengenalan atau maklumat pembayaran.|Masih perlukan bantuan? Sila balas di sini.
es|Solicitar asesoramiento|Mis solicitudes|Asunto|Enviar solicitud|Actualizar|Recibida|En revisión|Respuesta disponible|Enviar mensaje|Hemos recibido tu solicitud. Consulta las respuestas en este buzón.|¿Qué servicio, región aproximada y fecha necesitas? No envíes documentos de identidad ni datos de pago.|¿Todavía necesitas ayuda? Responde aquí.
tr|Danışmanlık iste|Başvuru kutum|Konu|Talep gönder|Yenile|Alındı|İnceleniyor|Yanıt var|Mesaj gönder|Talebinizi aldık. Yanıtları bu gelen kutusundan kontrol edin.|Hangi hizmet, genel bölge ve tarih gerekiyor? Kimlik belgesi veya ödeme bilgisi göndermeyin.|Hâlâ yardıma ihtiyacınız var mı? Buradan yanıtlayın.
de|Beratung anfragen|Mein Anfragepostfach|Betreff|Anfrage senden|Aktualisieren|Erhalten|In Prüfung|Antwort verfügbar|Nachricht senden|Wir haben Ihre Anfrage erhalten. Antworten finden Sie in diesem Postfach.|Welche Dienstleistung, ungefähre Region und welches Datum benötigen Sie? Senden Sie keine Ausweis- oder Zahlungsdaten.|Benötigen Sie noch Hilfe? Antworten Sie hier.
zu|Cela ukubonisana|Ibhokisi lezicelo zami|Isihloko|Thumela isicelo|Vuselela|Kutholiwe|Kuyabuyekezwa|Impendulo ikhona|Thumela umlayezo|Sisitholile isicelo sakho. Bheka izimpendulo kuleli bhokisi lemiyalezo.|Udinga yiphi insiza, indawo ejwayelekile nosuku? Ungathumeli umazisi noma imininingwane yokukhokha.|Usaludinga usizo? Sicela uphendule lapha.
pt|Pedir orientação|A minha caixa de pedidos|Assunto|Enviar pedido|Atualizar|Recebido|Em análise|Resposta disponível|Enviar mensagem|Recebemos o seu pedido. Consulte as respostas nesta caixa.|Que serviço, região aproximada e data precisa? Não envie documentos de identificação nem dados de pagamento.|Ainda precisa de ajuda? Responda aqui.
ar|طلب استشارة|صندوق طلباتي|الموضوع|إرسال الطلب|تحديث|تم الاستلام|قيد المراجعة|الرد متاح|إرسال رسالة|استلمنا طلبك. يرجى متابعة الردود في هذا الصندوق.|ما الخدمة والمنطقة العامة والتاريخ المطلوب؟ لا ترسل وثائق الهوية أو بيانات الدفع.|هل ما زلت تحتاج إلى المساعدة؟ يرجى الرد هنا.`;
const packs={};for(const r of rows.split('\n')){const [code,...v]=r.split('|');if(v.length!==12)throw Error('language pack '+code);packs[code]={labels:Object.fromEntries(keys.map((k,i)=>[k,v[i]])),received:v[9],condition:v[10],followup:v[11]}}
const client={};
const clientRows=`ne|अतिरिक्त शुल्कसहित कुल मूल्य कति हो?|मलाई मैले रोजेको भाषामा सहयोग चाहिन्छ।
km|តើតម្លៃសរុបរួមទាំងថ្លៃបន្ថែមប៉ុន្មាន?|ខ្ញុំត្រូវការជំនួយជាភាសាដែលខ្ញុំបានជ្រើសរើស។
uz|Qo‘shimcha to‘lovlar bilan jami narx qancha?|Men tanlagan tilda yordam kerak.
fil|Magkano ang kabuuang presyo kasama ang mga bayarin?|Kailangan ko ng tulong sa wikang pinili ko.
lo|ລາຄາລວມຄ່າທຳນຽມເທົ່າໃດ?|ຂ້ອຍຕ້ອງການຄວາມຊ່ວຍເຫຼືອໃນພາສາທີ່ເລືອກ.
jv|Pira rega total kalebu biaya tambahan?|Aku butuh bantuan nganggo basa sing tak pilih.
my|အပိုကြေးများအပါအဝင် စုစုပေါင်းဈေးနှုန်း ဘယ်လောက်လဲ။|ရွေးချယ်ထားတဲ့ ဘာသာစကားနဲ့ အကူအညီလိုပါတယ်။
mn|Нэмэлт хураамж багтсан нийт үнэ хэд вэ?|Сонгосон хэлээрээ тусламж авах хэрэгтэй байна.
si|අමතර ගාස්තු ඇතුළුව මුළු මිල කීයද?|මට මා තෝරාගත් භාෂාවෙන් සහාය අවශ්‍යයි.
ja|追加料金を含む合計金額はいくらですか？|選択した言語でのサポートが必要です。
bn|অতিরিক্ত ফিসহ মোট দাম কত?|আমার নির্বাচিত ভাষায় সহায়তা প্রয়োজন।
ru|Какова общая цена с учётом всех сборов?|Мне нужна помощь на выбранном мной языке.
kk|Қосымша төлемдерді қоса алғанда жалпы баға қанша?|Маған таңдаған тілімде көмек қажет.
ur|اضافی فیس سمیت کل قیمت کتنی ہے؟|مجھے اپنی منتخب کردہ زبان میں مدد چاہیے۔
hi|अतिरिक्त शुल्क सहित कुल कीमत क्या है?|मुझे अपनी चुनी हुई भाषा में सहायता चाहिए।
ky|Кошумча төлөмдөрдү кошкондо жалпы баа канча?|Мен тандаган тилде жардам керек.
fr|Quel est le prix total, frais supplémentaires compris ?|J’ai besoin d’aide dans la langue que j’ai choisie.
ms|Berapakah jumlah harga termasuk caj tambahan?|Saya memerlukan bantuan dalam bahasa pilihan saya.
es|¿Cuál es el precio total incluidos los cargos adicionales?|Necesito ayuda en el idioma que he elegido.
tr|Ek ücretler dahil toplam fiyat nedir?|Seçtiğim dilde yardıma ihtiyacım var.
de|Wie hoch ist der Gesamtpreis einschließlich zusätzlicher Gebühren?|Ich benötige Hilfe in der von mir gewählten Sprache.
zu|Ingakanani intengo ephelele kuhlanganise nezindleko ezengeziwe?|Ngidinga usizo ngolimi engilukhethile.
pt|Qual é o preço total incluindo taxas adicionais?|Preciso de ajuda no idioma que escolhi.
ar|ما السعر الإجمالي بما في ذلك الرسوم الإضافية؟|أحتاج إلى المساعدة باللغة التي اخترتها.`;
for(const row of clientRows.split('\n')){const [code,price,help]=row.split('|');client[code]={price,help}}
window.KWSupportLanguage={packs,keys,client};
})();
