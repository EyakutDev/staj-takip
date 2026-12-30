# Tasarım kararları ve açık sorular

Prototipi kurarken karşılaşılan sorular ve verilen kararlar. “Kurum” etiketli olanlar
hocaya veya fakülteye sorulmalı; diğerleri teknik kararlar ve değiştirilebilir.

## Verilen kararlar

1. **Kural önce, yapay zekâ sonra.** Tarih, süre, T.C. kimlik ve telefon biçimi, form sürümü ve
   belge eksikliği yazılımda kesin kurallarla kontrol edilir (`lib/domain/kurallar.ts`, testli).
   Yapay zekâ yalnızca imza, kaşe, el yazısı ve okunabilirlik gibi görsel ve belirsiz alanlara bakar.
   Böylece maliyet düşer ve sonuçlar açıklanabilir olur.

2. **İki tür bulgu var: ENGEL ve UYARI.** Dosyanın hiç yüklenmemesi ya da bitişin başlangıçtan
   önce olması gönderimi durdurur. Diğer her şey uyarıdır: öğrenci açıklama yazarak
   “yine de gönder” diyebilir ve başvuru manuel incelemeye düşer. Hocanın isteği buydu.

3. **“Okunamadı”, “Eksik”ten ayrı bir durumdur.** Silik kaşe ile eksik imza aynı şey değildir.
   Komisyon ekranında farklı renk ve ikonla gösterilir.

4. **Her kontrol maddesinin kaynağı görünür: Kural / Yapay zekâ / İnsan.** Komisyon, hangi
   sonuca ne kadar güveneceğini görür.

5. **Durum makinesi tek yerde.** Hangi rolün hangi geçişi yapabileceği `durum.ts` içinde
   tanımlı. Butonlar bu tablodan üretilir; ileride API de aynı tabloyu kullanacak.
   Öğrencinin göreceği bildirim metinleri de orada (ör. “Danışmanınızın not girişi beklenmektedir.”).

6. **Belgeler üzerine yazılmaz, sürümlenir.** Savcılık örneğindeki gibi yıllar sonra erişim için
   her yükleme yeni bir sürümdür ve işlem geçmişi silinmez (`prisma/schema.prisma`).

7. **Bölüm bazlı ayarlar.** Süre, form sürümü, büro e-postası ve tatiller koda gömülü değil,
   ayar olarak tutulur. Sistem fakülteye ve üniversiteye yayılırken kod değişmez.

8. **Tarih hesabını asistan değil fonksiyon yapar.** Model tarih hesabında hata yapabilir.
   Asistan, tatil takvimini kullanan `isGunuSay` fonksiyonunu çağıracak.

9. **Asistan arayüzü sabit, motoru değiştirilebilir.** `Yanitlayici` arayüzünü şimdilik
   anahtar kelimeyle çalışan sahte bir sınıf uyguluyor. API bağlanınca yalnızca bu sınıf değişir.

10. **Yanıt bulunamazsa asistan tahmin yürütmez, soruyu komisyona aktarır.** Hoca mevcut
    sistemin dayanaksız cevap verdiğinden şikâyetçiydi.

11. **Sigorta Excel’i ile danışman listesi ayrı.** Görüşmede iki ayrı liste olduğu söylendi.

12. **Next.js + TypeScript.** Arayüz ve sunucu tek projede; tek kişilik ve 3 haftalık bir proje
    için en hızlı yol. Tasarım Tailwind ile yazıldı; bileşenler `components/ui` içinde.

13. **Denetim kuralları `docs/denetim_kurallari.html` belgesine göre yazılır** (EK-1, 25 madde).

14. **Ücret seçimi Ek 2'yi belirler.** Öğrenci başvururken stajın ücretli olup olmadığını seçer.
    Ücretliyse Ek 2 zorunlu belge olur ve o da denetlenir; ücretsizse istenmez.

15. **Yapay zekâ için OpenAI API kullanılır; yerel model şimdilik yok.** Denetçi yine tek bir
    arayüzün arkasında durur (sahte / OpenAI), ileride yerel model gerekirse yalnızca yeni bir
    uygulama eklenir. API'ye yalnızca sentetik belgeler gönderilir; gerçek öğrenci belgeleri için
    kural belgesindeki "kurum dışına çıkmaz" şartı ayrıca değerlendirilmeli.

16. **Islaklık kontrolü öncelikli değil.** Öğrenci belgeyi taratarak da gönderebilir. Kaşe ve
    imza maddelerinde (19, 20, 22) önce varlığına bakılır; ıslaklık şimdilik denetlenmez.

17. **Yeniden yüklenen belgede sürgülü karşılaştırma yok.** Yerine değişen alanların listesi
    (eski → yeni değer, ilgili madde) ve belge üzerinde madde işaretleri gösterilir.

18. **Komisyon tarafında firma filtresi ve firma sayfası var.** İnceleme kuyruğu firmaya göre
    gruplanabilir. Firma sayfası o firmadaki öğrencileri (bu dönem ve önceki yıllar), staj
    tarihlerini ve firma alanlarının (md. 5–10, 15–19) formlar arası karşılaştırmasını gösterir.
    Formlar arasında farklı çıkan alan işaretlenir. Komisyon firma bilgilerini bir kez onaylayabilir;
    sonraki formlarda aynı çıkan alanlar tekrar sorulmaz. Firma kaydı, firma adı ve telefon/e-posta
    eşleşmesiyle birleştirilir (yazım farkları için benzerlik eşleşmesi).

19. **Staj asistanı yalnızca fakülte kaynaklarından yanıt verir.** Soru dört yola ayrılır: hesap
    (tarih fonksiyonları), kişisel durum (öğrencinin kendi kaydı), kural/süreç (yönerge ve onaylı
    yanıtlar, madde ve birebir alıntıyla) ve bulunamayan (komisyona aktarılır). Alıntı kaynakta
    geçmiyorsa yanıt gösterilmez. Komisyon aktarılan soruları grup hâlinde yanıtlar; onaylanan yanıt
    arşive girer ve asistan sonraki sorularda onu “Komisyon onaylı” etiketiyle kullanır.

20. **Tarih ayarlayıcı hafta içine denk gelen resmî tatilleri düşer.** Md. 26: “Resmî ve dinî
    bayramlar iş günü sayılmaz.” 2027 yazında 15 Temmuz (Perşembe) ve 30 Ağustos (Pazartesi)
    düşülür. Cumartesi “E” ise cumartesiye denk gelen tatil de düşülür. Hafta sonuna denk gelen
    tatil, cumartesi sayılmıyorsa sonucu değiştirmez. Güz başlangıcı yayımlanmadıysa asistan bunu söyler.

21. **Arife ve 28 Ekim bütün gün tatil sayılır (varsayım; karar 45 ile değişti, artık iş günü).** Kural belgesinin bayram tablosu arifeyi
    bayram aralığına katıyor ve yarım gün hükmü yok. Hocaya sorulacak; değişirse yalnızca
    `staj-kurallari.ts` güncellenir.

22. **Pazartesi başlangıcı denetim maddesi değil, ön kontrol uyarısıdır.** El kitabı "özel bir durum
    yoksa" diyor ve denetim kurallarında yok. Başvuru formunda uyarı verir, EK-1 denetimini etkilemez.

23. **Md. 25'te değerleri model okur, karşılaştırmayı kod yapar.** Model başlık kutusunun beş alanını
    okur; iki geçerli sürümle karşılaştırma `formSurumuBul` ile yapılır. Karar türü belgedeki gibi
    "Modelle karar" olarak kaydedilir.
24. **Öğrenciye giden bildirimler e-postayla da gönderilir** (kullanıcı kararı, 20.12.2026).
    Komisyon kararı, sigorta gönderimi ve soru yanıtı uygulama içi bildirimle birlikte öğrencinin
    kayıtlı adresine e-posta olarak gider. Geliştirmede yalnızca yerel Mailpit; gerçek gönderim
    kurumun SMTP sunucusu ve onayıyla açılacak. Telegram/WhatsApp sorusu kurumda açık kalıyor.

25. **Komisyon bildirimleri** (20.12.2026). Yeni başvuru, staj defteri teslimi ve asistandan
    komisyona aktarılan sorular ilgili bölümün komisyon üyelerine uygulama içinde bildirilir.
    Her üyenin okundu bilgisi ayrıdır. Düzeltme sonrası teslimler de bildirilir.

26. **Mobil uyumluluk ve PWA** (20.12.2026). Küçük ekranlarda sigorta listesi kartlarla
    gösterilir. Ana ekrana eklenen uygulama kendi penceresinde açılır. Bu adım manifest ve
    ikonları kapsar. Uygulama bağlantı gerektirir, öğrenci belgeleri çevrimdışı saklanmaz.

27. **Öğrenciye özel sohbet** (21.12.2026). Örnek konuşma gösterilmez. Öğrencinin sorusu
    ve aldığı yanıt PostgreSQL’de hesabına bağlı saklanır. Öneri düğmeleri geçmişe eklenmez.
    Komisyonun değerlendirdiği sorular ayrı tutulur. Geçmişi görüntülemek model çağrısı yapmaz.

28. **İstatistik ve sayaçlar** (21.12.2026). Sigorta istatistikleri gönderilmiş başvurulardan
    ve onlara bağlı kararlardan hesaplanır. Son yedi günlük soru sayısı bugün dahil Türkiye
    takvimine göre yanıtlanan veya aktarılan staj sorularıdır. Komisyon sekmeleri grup sayar.
    Staj tamamlandığında öğrenci süreyi iş günü olarak görür.

29. **EK-1 iletişim alanı** (21.12.2026). E-posta ve telefon ayrı okunur. İki satır da
    doğrulanırsa iletişim alanı eşleşir. Okunamayan satır profil verisiyle tamamlanmaz.
    Sonuç komisyon incelemesine yardımcıdır, otomatik onay verilmez.
30. **Öğrenci ana sayfasında sayaç yerine "sıradaki tarih"** (kullanıcı kararı, 21.12.2026).
    Taslak ve düzeltmede son yükleme günü, onaya ve sigortaya kadar staj başlangıcı, stajda
    bitiş gösterilir. Asistan ana sayfada tüm genişlikte, başlıkta "Sorularım" düğmesiyle.
    Durum kutusu kompakt.
31. **Başvuru belgelerini sistem doldurur** (kullanıcı kararı, 21.12.2026). Öğrenci bilgileri
    form sayfasında bir kez girer; EK-1, EK-3 (Excel) ve ücretliyse Ek 2 bu bilgilerle
    doldurulur. Sistemde olmayan alanlar (T.C. kimlik, doğum tarihi, firma vergi/SGK no, adres,
    banka, IBAN, ücret) boş kalır; Ek 2'nin alanları düzenlenebilir. Bu bilgiler için yeni
    alan ve saklama yok (KVKK); eklenmesi ayrıca kullanıcıya sorulur.
32. **Belgeler dosya olarak paylaşılır** (kullanıcı kararı, 21.12.2026). Telefonda paylaşma
    menüsü (Web Share API) açılır; desteklemeyen tarayıcıda dosya indirilir.
33. **Ana sayfa yerleşimi ve aşama çizgisi** (kullanıcı kararı, 21.12.2026; 30'u günceller).
    Asistan sağ sütunda boydan boya, süreç solda. Sıradaki tarih kartı kaldırıldı; staj
    başlangıcı kenar menüsünün altında. Öğrencinin aşama çizgisinde Sigorta gösterilmez (büro
    yapar); Not aşaması not girilince yeşile döner.
34. **Mevcut tasarım kalıyor, mor kullanılmıyor** (kullanıcı kararı, 22.12.2026). Yeni tema
    denenmez; işlev eklenir ve yerleşim ayarlanır. Ana sayfa öğrenciyi doğrudan işe götürür:
    düzeltme düğmesi, tıklanan belge satırları ve belgeler için son gün (md. 21).
35. **Son gün hatırlatması** (kullanıcı kararı, 22.12.2026). Md. 21'in son gününe 14, 7 ve 1 gün
    kala, belgesi beklenen öğrenciye (taslak ya da düzeltme) uygulama içi bildirim ve e-posta gider.
36. **Öğrenci başvuru geçmişini görür** (kullanıcı kararı, 22.12.2026). Kararı verenin adı yerine
    "Komisyon" yazar; sistem kontrolleri ve iç ayrıntılar gösterilmez. Düzeltme notunun tamamı
    geçmişte saklanır, sonraki karar onu değiştirmez.

37. **Staj günlüğünü yalnızca öğrenci görür** (kullanıcı kararı, 22.12.2026). Öğrenci stajdayken
    her iş günü için not yazar; staj bitince notlar tek metin dosyası olarak iner ve defter bunlara
    bakarak hazırlanır. Notlar komisyona, danışmana ve asistana gitmez; gelecek güne yazılmaz,
    staj onaylanınca yalnızca okunur. Düzen Notion'dan uyarlandı, renkler mevcut tasarımın.

38. **Giriş e-posta ya da öğrenci numarası ve şifreyle** (kullanıcı kararı, 29.12.2026). Hesapları
    komisyon açar (tek tek ya da Excel'den); kişi şifresini kendisi belirler, komisyon hiçbir şifreyi
    görmez. "İlk kez giriyorum" ve "Şifremi unuttum" bağlantısı 30 dakika, komisyonun daveti 7 gün
    geçerli ve bir kez kullanılır. Hesap silinmez, kapatılır; kapanınca açık oturumu da düşer.
    Yanlış şifrede hesabın var olup olmadığı söylenmez. Deneme hesapları sunum için kalır, `DEMO_GIRIS`
    ayarıyla kapanır. Okul LDAP ya da e-Devlet isterse yalnızca giriş adımı değişir.
39. **Giriş ekranı** (kullanıcı onayı, 29.12.2026): masadaki evraklar, imza ve kaşe. Soldaki "İmzala, gir."
    başlığı aynı gün kaldırıldı, bkz. karar 41.
    İmza yazılan addan çizilen bir görüntüdür, imza yerine geçmez ve saklanmaz.
40. **Posta sunucusu yokken de süreç yürür** (29.12.2026). Komisyon sigorta listesini büroya kendi
    iletip işaretleyebilir; geçmişte "Komisyon kendisi iletti" yazar. Asistan ücretli model olmadan
    sık soruları kaynaktaki birebir cümleyle yanıtlar, emin olmadığını komisyona aktarır (karar 10, 19).
41. **Girişin solunda başvuru panosu** (kullanıcı seçimi, 29.12.2026): "İmzala, gir." yazısı yerine takvim
    yaprağı, başvuru tarihleri ve istenen belgeler. Tarihler `YAZ_BASVURU_DONEMI` ayarından gelir ve
    kalan gün her açılışta hesaplanır; son gün geçince pano gelecek yaza döner. Düğme "Giriş yap" oldu.
42. **Logo: belgesini göğsünde tutan kepli öğrenci** (kullanıcı seçimi, 29.12.2026). Düz marka mavisi
    zemin, belgede kırmızı onay işareti. Tarayıcı sekmesinde yalnızca kep, yüz ve belge kalır.
43. **Dönem stajın başladığı yılın yazıdır** (29.12.2026). Taslak kaydı ve gönderim dönemi başlangıç
    tarihinden yazar. Komisyonun "bu dönem"i, gönderilmiş başvuruların en ileri tarihlisinin dönemidir;
    bir yıldan uzak tarihler yazım hatası sayılıp atlanır (VARSAYIM).
44. **Yayında kapı şifresi yok, şifresiz deneme girişi kapalı** (kullanıcı kararı, 30.12.2026): herkes kendi
    hesabıyla girer. Örnek öğrenci ve başvurular sunum için veritabanında durur.
45. **Bölümün staj bilgi sayfası esas alınır** (kullanıcı onayı, 30.12.2026). Hüseyin Hoca'nın ilettiği
    staj.civa.gen.tr/bilgi, eski belgelerle çeliştiğinde geçerlidir. Değişen dört kural: başvuru stajdan
    en az **10 gün** önce (önceden 20; `denetim_kurallari.html` md. 21 de güncellendi), 2027 yaz başvurusunun
    son günü **16 Temmuz** ve her yıl ayrıca girilir, **arife ve 28 Ekim tam iş günü** sayılır (karar 21
    değişti), defter ve sicil fişi **30 gün** içinde teslim edilir. EK-2 kuralı değişmedi: bilgi sayfası onu
    yalnızca devlet katkısı istenince şart koşuyor, uygulama ücretli her stajda istiyor; hocaya sorulacak.
46. **Asistan emin olmadığında önce sorar** (kullanıcı onayı, 30.12.2026). Soruyu tam tanımıyorsa en yakın
    en fazla üç soruyu "Bunlardan birini mi soruyorsun?" diye gösterir. "Hiçbiri, komisyona sor" düğmesi
    sorunun kendisini komisyona iletir; yakın soru yoksa soru eskisi gibi doğrudan aktarılır (karar 10).
    En erken başlama günü takvim tablosundan hesaplanır, metne sabit tarih yazılmaz.

## Varsayımlar (doğrulanacak)

- Md. 21'deki 10 gün takvim günü olarak sayılır.
- Ramazan Bayramı 2027 tarihleri (8–11 Mart, arife dahil) doğrulanmadı.
- Ücretli stajda 3, ücretsiz stajda 2 belge (görüşmeden).

## Kuruma sorulacaklar

- [x] Yarım gün tatiller (bayram arifesi, 28 Ekim) tam iş günü sayılır (karar 45).

- [ ] 23–24 maddelik kontrol listesinin tamamı (şu an 9 örnek madde var)
- [ ] Güncel boş form şablonları ve Excel şablonları (büro ve danışman)
- [ ] Danışman yalnızca kendi öğrencilerini mi görecek? OBS’ye erişim mümkün mü?
- [ ] Bildirim kanalı: e-posta yeterli mi, Telegram/WhatsApp gerekli mi?
- [ ] Belgelerin saklama süresi (belge türüne göre)
- [x] Yönerge, el kitabı, formlar ve akademik takvim bulundu: `docs/kaynaklar/KAYNAKLAR.md`
- [x] Hocanın soru-cevapları geldi: staj.civa.gen.tr/bilgi (karar 45)
- [ ] EK-2 ücretli her stajda mı, yalnızca işyeri devlet katkısı isteyecekse mi gerekir?
- [ ] Kaynaklar arası çelişkiler: EK-2 başvuruda mı staj sonunda mı, ıslak imza şartı (`docs/kaynaklar/KAYNAKLAR.md`)
- [ ] Giriş şimdilik e-posta ve şifreyle (karar 38). Okul kendi girişini (LDAP, e-Devlet) istiyor mu?

## Sıradaki adımlar

Buradaki ilk liste, yapay zekâyla defter özeti dışında tamamlandı (özet yapılmadı). Güncel iş listesi: `docs/DEVIR.md` → "Sıradaki işler".
