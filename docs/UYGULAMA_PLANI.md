# Uygulama planı

Uygulamanın nasıl görüneceği ve nasıl çalışacağı. Tasarımın kaynağı
`docs/tasarim-yonleri/k-canli.html`. Dosya tarayıcıda açılınca 7 ekran alt alta görünür, her
ekranın PNG'si de aynı klasörde (`k-canli-<ekran>.png`). Kararların gerekçesi `docs/KARARLAR.md`
dosyasında, kuralların kaynağı `docs/denetim_kurallari.html` dosyasında.

> Mockup'taki metinler ve sayılar örnektir; yalnızca sentetik veri kullanılır.
> Tasarım birebir piksel kopyası olmak zorunda değildir. Düzen, bileşenler ve davranış korunur.

---

## 1. Tasarım dili (K · Canlı)

### Renkler

Bencho blok kütüphanesindeki `tokens.css` adlandırmasına göre:

| Token | Değer | Kullanım |
|---|---|---|
| `--board` | `#f1f1f0` | Sayfa zemini |
| `--card` | `#ffffff` | Paneller ve kartlar |
| `--surface` | `#f7f7f6` | Panel içi ikincil zemin |
| `--surface-2` | `#ecebe7` | Sayaç rozetleri |
| `--ink` | `#17181a` | Ana metin, birincil (siyah) buton |
| `--ink-2` / `--ink-3` / `--ink-5` | `#3c3b37` / `#5c5b56` / `#85847e` | İkincil metinler |
| `--edge` | `rgba(23,24,26,.08)` | 1px çerçeve, gölge yerine |
| `--signal` | `#2231dd` | Vurgu mavisi: hero, seçili sayaç, bilgi rozeti |
| `--signal-bg` | `#eceefd` | Mavi rozet zemini |
| `--ok` / `--ok-bg` | `#15803d` / `#e8f5ec` | Doğru, onay |
| `--amber` / `--amber-bg` | `#b86e00` / `#fdf3e1` | Belirsiz, uyarı |
| `--ember` / `--ember-bg` | `#b8431c` / `#fbeae4` | Yanlış, engel, resmî tatil |

### Yazı ve biçim

- **Yazı tipi:** Geist; sayılar, numaralar ve tarihler için Geist Mono. İkisi de `next/font` ile yüklenir.
  Gövde metni 14px.
- **Köşeler:** panel 26px, hero 28px, kart 20–22px. Buton, rozet ve menü öğeleri tam yuvarlak (999px).
- **Gölge:** Kullanılmaz. Ayrım `box-shadow: 0 0 0 1px var(--edge)` ile yapılır. Yalnızca birincil
  mavi butonun hafif renkli gölgesi var.
- **Yerleşim:**
  - Sol kenar menüsü 240px; logo, menü öğeleri ve altta kullanıcı kartından oluşur.
  - Sağdaki ana alanın üstünde başlık çubuğu vardır: başlık, gri alt başlık, sağda ⌘K arama ve
    bildirim.
  - Ana alan ekrana göre 2 ya da 3 panele bölünür.
- **Durum renkleri her yerde aynı anlamı taşır:** yeşil doğru, sarı belirsiz ya da uyarı, kırmızı yanlış.
- **Mevcut kodda değişecekler:** 4 renk teması ve `src/components/layout/tema-secici.tsx` kaldırılır.
  `globals.css` yukarıdaki tokenlarla `@theme inline` altında yeniden yazılır.

### Bileşenler

Ortak bileşenler `src/components/ui/` altına yazılır.

| Bileşen | Nerede | Not |
|---|---|---|
| Pane | Her ekran | Beyaz, 26px köşe, 1px edge |
| Chip / Rozet | Her yer | `c-ok`, `c-amb`, `c-emb`, `c-sig`, `c-n` varyantları |
| Buton | Her yer | `ink` (siyah, birincil), `sig` (mavi), varsayılan (beyaz) |
| Kenar menüsü öğesi | Kenar | Sayaç rozetli; seçili olan beyaz kart görünümünde |
| Segment seçici | Ücretli/Ücretsiz, Hafta/Ay, filtreler | Seçili segment siyah ya da beyaz |
| Etiketli girdi | Başvuru formu | Etiket üstte küçük; odakta 2px siyah çerçeve |
| Madde çubuğu (meter) | Kuyruk satırları, karar paneli | 25 madde; yeşil, sarı ve kırmızı parçalar |
| Rakam sayacı | Öğrenci ana sayfası | "Staja kalan N gün" |
| Halka gösterge | Başvuru ön kontrolü | Ortada iş günü sayısı |
| Kaydırarak onay | Sigorta gönderimi | Geri alınamaz işlemler için (bencho slide-confirm) |
| Toast yığını | Sağ alt | Kısa bildirimler (bencho toast-stack) |
| Yığılmış çubuk grafik | Sigorta, istatistik | Onay, düzeltme ve ret (bencho stacked-bars) |
| Takvim şeridi | Asistan yanıtı, tarih ayarlayıcı | İş günü mavi, tatil çizgili kırmızı, bitiş koyu mavi |

Bencho'dan yalnızca görsel dil alındı, kod kopyalanmadı. Bir bencho bloğunun kodu uyarlanırsa MIT
telif notu dosyanın başında korunur (kaynak: github.com/cabralorenzo/bencho, ücretsiz bölüm).

---

## 2. Sayfa haritası

Mevcut kodda olan yollar ve eklenecekler.

| Yol | K ekranı | Durum |
|---|---|---|
| `/` | Giriş: solda başvuru panosu (tarihler, belgeler), sağda giriş kâğıdı (numara ya da e-posta ve şifre; açıksa deneme hesapları) | Var |
| `/sifre` | Tek kullanımlık bağlantıyla şifre belirleme | Var |
| `/ogrenci/hesap`, `/komisyon/hesap`, `/danisman/hesap` | Hesabım: bilgiler ve şifre değiştirme | Var |
| `/komisyon/kullanicilar` | Kişi ekleme, Excel'den ekleme, danışman atama, hesap kapatma | Var |
| `/ogrenci` | `ogrenci` | Var, K'ya göre yeniden yapılacak |
| `/ogrenci/basvuru` | `basvuru` | Var, K'ya ve "formu sistem doldursun" akışına göre yeniden yapılacak |
| `/ogrenci/asistan` | `asistan` | **Yeni.** Diğer öğrenci sayfalarında sağ altta küçük sohbet penceresi kalır |
| `/ogrenci/defter` | Çizilmedi | Var, K diline uyarlanacak |
| `/komisyon` | `komisyon` (kuyruk) | Var. İncelenecek listesi, filtreler, toplu onay |
| `/komisyon/basvuru/[id]` | `komisyon` (üç panel) | Var, K'ya göre yeniden yapılacak |
| `/komisyon/firmalar` ve `/komisyon/firmalar/[id]` | `firma` | **Yeni** |
| `/komisyon/sigorta` | `sigorta` | Var, K'ya göre yeniden yapılacak |
| `/komisyon/sorular` | `sorular` | Var, K'ya göre yeniden yapılacak |
| `/komisyon/staj-sonu` | Çizilmedi | **Yeni.** Defter ve sicil fişi incelemesi (sonraki faz) |
| `/komisyon/ayarlar` | Çizilmedi | Var. Bölüm kuralları, tatil ve takvim |
| `/danisman` | Çizilmedi | Var |

**Komisyon kenar menüsü:** İncelenecek, Düzeltmede, Sigorta, Sorular, Firmalar, Staj sonu. Her
birinde sayaç var; işlem bekleyen sayaç mavi, öğrenciden düzeltme bekleyen (Düzeltmede) turuncu, büroya
iletilecek (Sigorta) kırmızı.

**Öğrenci kenar menüsü:** Ana sayfa, Başvurum, Staj defteri, Asistan.

---

## 3. Ekranlar

### 3.1 Öğrenci ana sayfası (`k-canli-ogrenci.png`)

- **Hero (mavi gradyan):**
  - Tek cümlelik durum, örneğin "Başvurun komisyonda".
  - Altında 6 adımlı ilerleme çubuğu.
  - Komisyonun neye baktığını söyleyen kısa açıklama, örneğin "Komisyon yalnızca çalışan sayısı
    alanına bakıyor".
- **Sayaç:** "Staja kalan N gün" ve staj tarihleri, örneğin "5 Tem – 2 Ağu 2027 · 20 iş günü".
- **Görev listesi** (GOV.UK "task list" düzeni). Her satırda belgenin ya da adımın adı ve sağda bir
  durum rozeti var. EK-1 için örnek rozet: "24 / 25 · 1 madde komisyonda".
- **Asistan kartı:** Son soru ve kaynaklı yanıtı.

### 3.2 Başvuru (`k-canli-basvuru.png`)

- **Sol panel, 1 · Staj bilgileri:**
  - Firma adı, başlangıç ve bitiş tarihi.
  - Ücretli / Ücretsiz segment seçici. Ücretli seçilince EK-2 yükleme alanı belirir.
- **Sol panel, 2 · Belgeler:**
  - EK-1 ve EK-3 her zaman istenir, EK-2 ücretliyse istenir.
  - Her belgenin durumu görünür: yüklendi ya da kontrol ediliyor.
  - Sürükle-bırak alanı ve telefondan tarama seçeneği var.
- **Sağ panel, ön kontrol (siz yazdıkça çalışır):**
  - Halka gösterge iş günü sayısını gösterir.
  - Altında kontrol listesi: tarihler yaz dönemine uygun mu, zamanında yükleme ("Son gün 15
    Haziran 2027 · N gün var"), EK-1'deki ücret alanı öğrencinin seçimiyle aynı mı (md. 14).
  - **ENGEL** gönderimi durdurur. **UYARI** varsa öğrenci bir açıklama yazarak yine de gönderebilir.
- **Üst sağda:** Taslağı kaydet ve Komisyona gönder butonları.

**Bu ekrana eklenecek akış: formu sistem doldursun** (kullanıcı onayladı)

1. Öğrencinin kişisel bilgileri profilinden gelir. Öğrenci yalnızca staj bilgilerini girer:
   firma, başlangıç tarihi, cumartesi çalışılıp çalışılmayacağı ve ücret.
2. **Bitiş tarihini sistem hesaplar:** başlangıçtan itibaren tam 20 iş günü sayar, tatilleri
   düşer, cumartesi seçiliyse onu da sayar.
3. Sistem bu bilgilerle önceden doldurulmuş bir EK-1 PDF'i üretir.
4. Öğrenci PDF'i firmaya imzalatıp kaşeletir, tarayıp yükler.
5. Sonuç: md. 1–4, 12, 21, 25 ve 26 baştan doğru gelir. Denetim yalnızca firmanın doldurduğu
   alanlara, imza ve kaşeye bakar. Sistemin bastığı bir alan sonradan değiştirilmişse işaretlenir.
6. Kendi doldurduğu formu yüklemek isteyen öğrenci için eski yol açık kalır; o zaman 25 maddenin
   hepsi denetlenir.

### 3.3 Komisyon inceleme (`k-canli-komisyon.png`)

Üç panelden oluşur.

- **Sol, kuyruk:**
  - Üstte Tümü / Firmaya göre / Sorunlu seçici. "Firmaya göre" seçilince başvurular firma başlıkları altında
    gruplanır, örneğin "Ege Yazılım A.Ş. · 2 · Firma →".
  - Daha önce hiç öğrenci almamış firmaya "ilk kez" rozeti düşer.
  - Her satırda avatar, ad, tarih, sürüm rozeti (v2) ve 25 maddelik meter.
- **Orta, belge görüntüleyici:**
  - Sekmeler: EK-1 / EK-2 / Geçmiş, sağda sürüm rozeti.
  - **Değişen alanlar kartı:** "v1 → v2 · 1 alan değişti · Md. 10 artık doğru" ve altında
    eski → yeni değer. Sürgülü karşılaştırma yok (karar 17).
  - Belgenin satırlarında madde işaretleri: yeşil nokta doğru, numaralı sarı belirsiz, numaralı
    yeşil yeni düzelmiş.
  - Altta araç çubuğu: Sorunlu / Tümü / yakınlaştırma.
- **Sağ, karar paneli:**
  - Öğrencinin adı, tarihleri, ücret durumu ve sürümü.
  - 25 maddelik bölümlü çubuk, örneğin "24 doğru · 1 belirsiz".
  - **Soru kartı:** Sistemin emin olmadığı her madde için bir kart. Kartta şunlar var:
    - madde no ve karar türü (KURAL / MODEL / PDF),
    - tek cümlelik soru, örneğin "“50'den fazla” bir çalışan sayısı sayılır mı?",
    - belgeden büyütülmüş kırpıntı,
    - modelin gerekçesi,
    - **Aynı firma** satırı: "Firmanın diğer 2 formunda 64 yazıyor",
    - **Geçmiş** satırı: "Benzer 2 durumda Sayılır dedin",
    - üç seçenek: Sayılır / Sayılmaz / Öğrenciye sor.
  - "+23 diğer madde geçti" kapalı grubu.
  - Altta Düzeltme iste ve Onayla (⌘↵).
- **Eklenecekler:**
  - **Toplu onay:** 25/25 çıkan başvurular kuyrukta "Hazır" grubunda toplanır ve tek seferde
    onaylanır.
  - **Hazır gerekçe:** "Düzeltme iste"ye basınca gerekçe yanlış maddelerden kendiliğinden yazılır,
    komisyon düzenleyebilir. Öğrenci düzeltmesi gereken maddeyi ve örneğini görür.
  - **Klavye:** J/K başvurular arasında geçer, 1/2/3 karar seçer, ⌘↵ onaylar.

### 3.4 Firma (`k-canli-firma.png`)

- **Sol:** Firma listesi; Bu dönem / Tüm yıllar / Tutarsız sekmeleri, şehir filtresi ve sıralama.
  Her satırda öğrenci sayısı ve "ilk kez" rozeti.
- **Üst:** Firma özeti: ad, şehir, alan, ilk staj yılı. Sayılar: bu dönem, toplam staj, sorun bildirimi.
- **Orta:**
  - Bu dönemki öğrencilerin staj tarihleri zaman çizelgesinde.
  - Altında durum tablosu: öğrenci, durum, madde sayısı.
  - "Önceki yıllar" kapalı satırı.
  - Butonlar: Firmaya not ekle ve "N başvuruyu sırayla incele".
- **Sağ, firma bilgileri karşılaştırması:**
  - Aynı firmanın formlarındaki firma alanları (md. 5–10, 15–19) yan yana gösterilir.
  - Hepsinde aynıysa yeşil "3 formda aynı" rozeti, farklıysa sarı.
  - **"Firma bilgilerini bir kez onayla":** Onaylanan değerlerle aynı çıkan alanlar sonraki
    formlarda tekrar sorulmaz.
- **Firma eşleştirme:** Formlardaki firma adı, telefon ve e-posta karşılaştırılarak aynı firma
  bulunur; yazım farkları için benzerlik eşleşmesi kullanılır.

### 3.5 Sigorta (`k-canli-sigorta.png`)

- **Sol:**
  - Onaylanmış ve büroya gönderilmemiş öğrencilerin tablosu; onay kutuları, numara, firma, tarih,
    ücret.
  - Dosya adı, örneğin `sigorta_2026-12-18.xlsx`.
  - **"Kaydırarak N öğrenciyi büroya gönder":** Excel mfstaj@balikesir.edu.tr adresine gider. Alıcı
    ayarlardan değiştirilebilir. Aynı öğrenci iki kez gönderilmez.
- **Sağ:** Dönem istatistikleri (başvuru sayısı, kuralla geçen madde oranı, ortalama karar süresi),
  haftalık yığılmış çubuk grafik ve son gönderimler.
- **Toast:** "Liste hazırlandı" gibi kısa bildirimler.

### 3.6 Öğrenci asistanı (`k-canli-asistan.png`)

- **Sohbet:**
  - **Hesap sorusu:** Yanıtta takvim şeridi ve "20 iş günü" özeti, düşülen tatil satırı
    ("−1 · 30 Ağu Pzt · Zafer Bayramı") ve "HESAP · tarih fonksiyonu hesapladı, model değil" etiketi.
    Son yükleme günü de yanıtta yazar.
  - **Yayımlanmamış bilgi:** Sarı not, örneğin "2027–28 güz başlangıcı henüz yayımlanmadı".
  - **Kaynak:** Her yanıtın altında kaynak rozetleri, örneğin "Denetim kuralları · md. 26",
    "Staj el kitabı 2025".
  - Altta öneri soruları ve yazma kutusu.
- **Sağ, tarih ayarlayıcı:**
  - Başlangıç tarihi ve cumartesi (Hayır/Evet) seçimi.
  - Mavi kartta bitiş tarihi, örneğin "6 Eylül 2027 · Pazartesi · tam 20 iş günü".
  - O yaz hafta içine denk gelen tatiller, her biri "düşüldü" ya da "aralık dışı".
  - "Bu tarihleri başvuruma aktar" butonu.
- **Sağ, Sorulmuş Sorular:** Öğrencinin sorduğu sorular ve durumları: Komisyon onaylı, Komisyonda,
  Yetkili düzeltti. Aynı liste asistan kartında ve pencerelerinde de var: "Sorulmuş Sorular" düğmesi
  kartı yerinde döndürür, sayfa değişmez.

### 3.7 Komisyon soruları (`k-canli-sorular.png`)

- **Sol:**
  - Sekmeler: Aktarılan / Kontrol (otomatik yanıtlar) / Arşiv.
  - Sorular benzerliğe göre gruplanır, örneğin "4 öğrenci".
  - Her grupta aktarılma nedeni yazar: Kaynak bulunamadı, Kaynak yetersiz ya da Kaynaklar çelişkili.
- **Sağ:**
  - Grubun öğrenci soruları.
  - **NEDEN kutusu:** Asistanın baktığı en yakın kaynaklar ve neden yanıt vermediği.
  - **Komisyon yanıtı:** Yazma alanı ve "Asistana taslak yazdır" seçeneği.
  - İki anahtar: "N öğrencinin hepsine gönder" ve "Onaylı yanıt olarak arşive ekle".
  - "Öğrenci böyle görecek" önizlemesi, "Komisyon onaylı" rozetiyle.
  - Butonlar: Kaynağa madde ekle ve Yanıtla ve arşive ekle (⌘↵).

---

## 4. Akışlar ve kurallar

### 4.1 Denetim (EK-1, 25 madde)

- Kaynak: `docs/denetim_kurallari.html`. Maddeler 0–22, 25 ve 26; 23 ve 24 kaldırıldı.
- **Karar türleri:** 18 madde kuralla, 0, 9, 10 ve 25 modelle, 19, 20 ve 22 model ve PDF
  incelemesiyle karar verir.
- **Sonuç:** Her madde doğru, yanlış ya da belirsiz döner ve gerekçe yazar. Belirsiz olanlar
  komisyonun soru kartına düşer.
- **Biçim kuralları:**
  - Öğrenci no `YYYY13709NNN` biçiminde; yıl 2015 ile bu yıl arasında.
  - TC kimlik sağlama hanesiyle kontrol edilir. 99 ile başlıyorsa uyruk da istenir.
  - Telefon ve e-posta biçimleri belgede tanımlı.
  - Kaşe istisnası: Kaşede telefon ya da e-posta yazıyorsa ilgili alan boş olabilir.
  - Form başlık kutusu için iki geçerli sürüm var: Rev 00 (revizyon tarihi boş) ve Rev 01 (08.07.2026).
- **Tarih kuralları:**
  - Yaz stajı tam 20 iş günüdür. Resmî ve dinî bayramlar düşülür. Cumartesi "E" ise cumartesi iş
    günü sayılır, cumartesiye denk gelen tatil de düşülür.
  - Staj bahar bütünlemesinden sonra başlar, güz yarıyılından önce biter. 2027 için pencere
    03.07.2027'de açılıyor.
  - Özel bir durum yoksa staj pazartesi başlar (el kitabı).
- **Teslim:** Md. 21'e göre belge başlangıçtan en az 10 gün önce yüklenir (KARARLAR 45). Takvim günü varsayıldı,
  hocaya sorulacak.
- **Mimari:**
  - Denetçi tek bir arayüzün arkasında durur, sahte ve OpenAI uygulamaları vardır.
  - Kesin kurallar önce çalışır, model yalnızca kuralın karar veremediği maddelere bakar.
  - OpenAI'ye yalnızca sentetik belge gönderilir.

### 4.2 Tarih ayarlayıcı

- **Fonksiyon:** `bitisTarihiBul(baslangic, cumartesi, tatiller)` bitiş tarihini ve atlanan
  günleri döndürür.
- **Testlerle güvence altına alınacak örnekler:**
  - 5 Tem 2027, cumartesi yok → 2 Ağu (15 Temmuz düşülür).
  - 5 Tem 2027, cumartesi var → 28 Tem.
  - 9 Ağu 2027, cumartesi yok → 6 Eyl (30 Ağustos düşülür).
  - Kural belgesindeki örnekler: 03.08–28.08.2026 doğru; 20.07–21.08.2026 yanlış (25 iş günü).
- **Tatil listesi** `staj-kurallari.ts` içinde tutulur, komisyon ayarlarından güncellenebilir.
  Kurban Bayramı 2027 için tarihler 16–19 Mayıs (15 Mayıs arife, iş günü).
- **Yarım gün tatiller** (arife, 28 Ekim) tam iş günü sayılır (KARARLAR 45).

### 4.3 Asistan

- **Kaynaklar:** `docs/kaynaklar/metin/` ve `docs/denetim_kurallari.html`. Her kaynak maddelere
  bölünür; her maddenin kimliği, yürürlük tarihi ve bölümü tutulur.
- **Soru dört yola ayrılır:**
  1. **Hesap:** Tarih fonksiyonları çağrılır (OpenAI fonksiyon çağırma).
  2. **Kişisel:** Öğrencinin kendi kaydından cevaplanır. Modele TC kimlik gibi bilgiler gitmez.
  3. **Kural ya da süreç:** Önce komisyonun onayladığı yanıtlara, sonra yönerge ve el kitabına
     bakılır. Yanıt madde ve birebir alıntıyla verilir.
  4. **Bulunamayan:** Asistan tahmin yürütmez. Yakın sorular varsa önce onları önerir (KARARLAR 46),
     yoksa ya da öğrenci isterse soru komisyona aktarılır.
- **Alıntı doğrulaması:** Alıntı kaynak metinde geçmiyorsa yanıt gösterilmez, soru komisyona aktarılır.
- **Kaynaklar çelişiyorsa:** Bölümün staj bilgi sayfası bu konuda açıksa o geçerlidir (KARARLAR 45).
  Değilse asistan iki kaynağı birden gösterip komisyona aktarır.
- **Yanıt durumları:** Otomatik yanıt, Yetkili inceledi, Yetkili düzeltti, Komisyon onaylı.
- **Ölçüm:** Kaynaklı yaklaşık 50 soruluk bir değerlendirme seti hazırlanır. Doğru cevap, doğru
  kaynak ve haklı aktarma oranları ölçülür.

### 4.4 Belgeler

- **Ücretsiz staj:** EK-1 ve EK-3 (Excel listesi).
- **Ücretli staj:** Bunlara ek olarak EK-2.
- EK-2'nin zamanı kaynaklar arasında çelişkili, bkz. `KAYNAKLAR.md`.
- Belgeler sürümlenir; her işlem kim, ne zaman, hangi sürüm olarak işlem kaydına yazılır.

---

## 5. Veri modeli notları

`prisma/schema.prisma` bir taslaktır. Eklenecekler:

- **Firma:** ad, şehir, alan, telefon, e-posta ve onaylanmış alan değerleri. Basvuru bir
  Firma'ya bağlanır.
- **KontrolMaddesi:** Her madde için karar türü (KURAL/MODEL/PDF), gerekçe ve belgedeki konumu
  (işaret için).
- **Soru:** Grup, aktarılma nedeni, durum ve onaylı yanıt.
- **Kaynak:** Kaynak maddelerinin kimliği, metni ve yürürlük tarihi.
