/**
 * Ücretli model olmadan da yanıtlanan sık sorular. Yanıt yazılmaz; her soru, fakülte kaynaklarındaki
 * birebir cümlelere bağlanır (KARARLAR 19).
 *
 * Asistan tahmin yürütmez (KARARLAR 10): sorunun `sart` köklerinin hepsini içermesi ve bunların,
 * `ek` kelimelerinin ve dolgu kelimelerinin DIŞINDA hiçbir kelime içermemesi gerekir. Tanınmayan tek
 * kelime ("kaybettim", "arkadaşım") yanıtı durdurur; o zaman en yakın sorular önerilir (`yakinSorular`,
 * KARARLAR 46). Kökler `aramaMetni` ile sadeleştirilmiş kelimelerin başında aranır. İlk uyan kayıt
 * geçerlidir: dar kayıt geniş kayıttan önce yazılır.
 */
export interface SikSoru {
  /** Öğrenciye önerilen soru. Kaydın kendi `sart`ına uyar (testli). */
  soru: string;
  sart: string[];
  ek?: string;
  /** Kaynaklar bu konuda farklı yazıyor, geçerli olan belli (KARARLAR 45): modele de sorulmaz. */
  kesin?: true;
  /** "… ne olur?" sorusunu da karşılar; öteki kayıtlar sonucu değil kuralı söylediği için yanıtlamaz. */
  sonuc?: true;
  /** Soruda bu kelime varsa kayıt uymaz. */
  haric?: string;
  alintilar: ReadonlyArray<readonly [belge: string, alinti: string]>;
}

/** Anlamı değiştirmeyen kelimeler (tam kelime). */
const DOLGU = /^(?:staj(?:i|a|in|ini|inin|da|dan|im|imi|ima|imin|imda|imdan|imiz|yeri|lar|lari)?|yaz|yazin|icin|bir|her|en|az|mi|mu|miyim|muyum|miyiz|midir|mudur|acaba|peki|ben|benim|bana|biz|ve|veya|ya|da|de|ki|bu|yani|simdi|tam|tane|olarak|gerek|gerekir|gerekli|gerekiyor|lazim|olur|olmali|zorunlu|sart|zorunda|zorundayim|istiyorum|soyler|misin|misiniz|ogrenebilir)$/u;
/** Olumsuz fiil ("etmezsem", "doldurmadım", "yapmayacağım") sorunun anlamını çevirir. */
const OLUMSUZ = /(?:m[ae]z(?:s[ae]\p{L}*)?|m[ae](?:d|mis|yac|yec)\p{L}*|m[iu]yor\p{L}*)$/u;
/** Kalıplarda bilerek geçen olumsuzlar ("görünmüyor", "olmadan") ve olumsuza benzeyen "firmada". */
const BILINEN_OLUMSUZ = /^(?:firma|gorunm|gelme|cikmad|olma(?:ya|z|d[ai])|al(?:in)?madan|yapilmad)/u;
const NE_OLUR = /\bne ol(?:ur|acak)\b/u;
/** Selam ve teşekkür: sorudan önce atılır. */
const NEZAKET = /\b(?:iyi (?:gunler|aksamlar|calismalar|haftalar)|kolay gelsin|merhaba(?:lar)?|selam(?:lar)?|hoca(?:m|lar|larim)|tesekkur\p{L}*|sagol\p{L}*|lutfen)\b/gu;

const SURE = [
  ["denetim", "Yaz stajı her zaman 20 iş günüdür."],
  ["el-kitabi", "Balıkesir Üniversitesi Bilgisayar Mühendisliği öğrencileri 20 şer günlük 2 staj yapmak zorundadır."],
] as const;
const TOPLAM = [
  ["el-kitabi", "Bilgisayar Mühendisliği Bölümünde toplam zorunlu staj süresi 40 iş günüdür, gönüllü staj olanağı bölümümüzde bulunmamaktadır."],
  SURE[1],
] as const;
const FIRMA = "firma|sirket|isyer|isletme";
const SIGORTA = "sigorta(?!siz)|sgk";
const DONEM_ICI = ["donem", "ici(?:nde|ndeki)?$"];
/** "yapabilir miyim", "yapılır mı"; geçmişi ("yaptım") ve kişiyi ("yapan") almaz. */
const YAP = "yap(?!an|t)|olur$|olabilir|mumkun";
const ET = "et(?!t)|edebil|edil(?!d)|edec|eder";

/** Öğrencinin vermesi; "ne zaman verirler?" gibi başkasının vermesi değil. */
const TESLIM = "teslim|ver(?:me|ecegi|eyim|sem|ebil)";

const BASVURU_SURESI = ["bilgi", "Başvuru, staj başlangıcından en az 10 gün önce yapılmalıdır. Formun altında 20 gün yazsa da sistemde 10 gün uygulanır."] as const;
const BASVURU_DONEMI = [
  ["bilgi", "2027 yaz stajı 1 Haziran – 16 Temmuz"],
  ["bilgi", "Yaz stajı başvuruları 1 Haziran'da açılır ve o yılın takvimde yazan son başvuru gününün sonunda kapanır."],
] as const;
const TESLIM_SURESI = ["bilgi", "Teslim süresi yaz stajında güz yarıyılı başladıktan sonraki 30 gün, dönem içi stajda ise staj bittikten sonraki 30 gündür."] as const;
const SICIL_TESLIM = [
  ["bilgi", "Kapalı zarf elden teslim edilir."],
  ["bilgi", "Defter teslim edilmeden sicil fişi kabul edilmez."],
] as const;
const ISLAK_IMZA = [
  ["basvuru", "Tüm imzalar ıslak imza olmalıdır."],
  ["basvuru", "Taranmış ya da fotoğraf olarak yapıştırılmış imza/kaşe kabul edilmez."],
] as const;
const FAALIYET = ["el-kitabi", "Staj yapılacak işyerinde mutlaka yazılım veya donanım alanında Bilgisayar Mühendisliği faaliyeti yürütülmelidir."] as const;
const MUHENDIS = ["basvuru", "Sorumlu mühendis bulunmayan işyerlerinde staj yapılamaz."] as const;
const BASKA_DAL = ["bilgi", "İşyerinde bilgisayar veya yazılım mühendisi ya da bu alanda çalışan başka daldan bir sorumlu mühendis bulunmalıdır."] as const;
const EK2 = ["basvuru", "EK-2: Staj Ücretlerine İşsizlik Fonu Katkısı Bilgi Formu, ücret alınacaksa işletmeye onaylatılmalıdır."] as const;
const PAZARTESI = [
  ["el-kitabi", "Stajlar olağanüstü bir durum yoksa Pazartesi başlamak zorundadır."],
  ["bilgi", "Stajın pazartesi başlaması beklenir. Başka bir gün başlamak için başvuru ekranında geçerli bir gerekçe yazılır."],
] as const;
const DEGISIKLIK = [
  ["bilgi", "İşyerinden kaynaklı, sağlık veya benzeri çok geçerli bir sebep gerekir, kararı komisyon verir."],
  ["bilgi", "Tarih değişikliği ve vazgeçme, stajdan en az 5 gün önce dilekçeyle fakülteye de bildirilir: mfstaj@balikesir.edu.tr"],
] as const;
const DONEM_ICI_KURALI = ["bilgi", "Dönem içi staj güz veya bahar yarıyılında, haftada en az üç gün yapılır. Staj günlerinde devam zorunluluğu olan ders bulunmamalıdır."] as const;

export const SIK_SORULAR: SikSoru[] = [
  // ── Sigorta ──
  { soru: "Sigorta girişimi ne zaman kontrol etmeliyim?",
    sart: [SIGORTA, "kontrol", "ne$|nasil|nereden|kac$"], ek: "giris|zaman|gun|once|stajdan|et|edil|edevlet",
    alintilar: [["basvuru", "Staj başlangıcından yaklaşık 3 gün önce e-Devlet üzerinden 4A İşe Giriş/Çıkış Bildirimi kontrol edilir. SGK girişi yapılmadan staja başlanamaz."]] },
  { soru: "Sigorta girişim görünmüyor, ne yapmalıyım?",
    sonuc: true, sart: [SIGORTA, "gorunmu|gorunmed|yapilmam|yok$"], ek: `giris|edevlet|ne$|${YAP}|hala$|hale$|basla`,
    alintilar: [["bilgi", "Giriş görünmüyorsa staja başlamaz ve hemen komisyona haber verir."]] },
  { soru: "Sigorta primimi kim yatırıyor?",
    sart: [`${SIGORTA}|prim`, "kim$", "yatir|ode"], ek: "prim|tarafindan",
    alintilar: [["zorunluluk", "öğrencimizin staj yapacağı gün sayısı kadar SGK primleri Fakültemizce yatırılacaktır."]] },
  { soru: "Sigorta işlemleri için kime yazmalıyım?",
    sart: [SIGORTA, "kime$|kiminle$|iletisim|eposta|mail"], ek: "sor|ulas|yaz|islem|ile$|gec|adres|hangi$|ne$",
    alintilar: [["bilgi", "SGK işlemleriyle ilgili iletişim: mfstaj@balikesir.edu.tr"]] },

  // ── Staj defteri ──
  { soru: "Staj defterine kaç sayfa yazmalıyım?",
    sart: ["defter", "kac$", "sayfa"], ek: "gun|is$|yazmali|yazil|yazac|doldur|tutmali",
    alintilar: [["el-kitabi", "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır."]] },
  { soru: "İki stajın defterini birlikte teslim edebilir miyim?",
    sart: ["iki$|2$", "birlikte|beraber|ayni$|birden", TESLIM], ek: `defter|anda|evrak|belge|${ET}`,
    alintilar: [["bilgi", "İki staj yapıldıysa birlikte teslim edilebilir."]] },
  { soru: "Defteri ve sicil fişini ne zamana kadar teslim etmeliyim?", kesin: true,
    sart: ["defter|sicil", TESLIM, "ne$|son$|kac$|sure|tarih|gec$"],
    ek: `zaman|kadar|gun|sicil|fis|${ET}|var$|sonra|bittikten|bitince|icinde|ici$|donem|okul|basla|basliyor|hafta|ay$`,
    alintilar: [TESLIM_SURESI] },
  { soru: "Staj defteri teslim edilmek zorunda mı ve nasıl teslim edilir?", kesin: true,
    sart: ["defter", `${TESLIM}|yukle`, "zorunda|zorunlu|sart$|gerek|nasil|nereye|kime$|fiziksel|fiziki|basili|cikti|kagit|elden|dijital|pdf|taray|tarat"],
    ek: `olarak|${ET}|sisteme|hali|halini`,
    alintilar: [
      ["bilgi", "Evet, staj defterini teslim etmeniz gerekir."],
      ["bilgi", "Defter eksiksiz ve okunaklı taranır, tek PDF olarak bu sisteme yüklenir. Fiziksel defter yalnızca istenirse verilir."],
      TESLIM_SURESI,
    ] },
  { soru: "Staj defteri nasıl doldurulur?",
    sart: ["defter", "nasil|neler$|ne$", "doldur|yaz(?:il|mali|ac)|tut(?:ul|mali|ac)|hazirla"], ek: `sekilde|${ET}`,
    alintilar: [
      ["el-kitabi", "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır."],
      ["el-kitabi", "Staj defterinin her bir sayfasının işyeri sorumlusu tarafından imzalanması ve kaşelenmesi gerekmektedir."],
      ["el-kitabi", "Staj defteri doldurulurken fotoğraf ve ekran görüntüleri, yazılım kodları vb. kullanılabilir."],
    ] },
  { soru: "Staj videosu kaç dakika olmalı?",
    sart: ["video|vlog", "kac$|dakika|cek"], ek: `surec|ol|uzun|hazirla|${ET}`,
    alintilar: [["basvuru", "En az 10 dakikalık video hazırlanır."]] },
  { soru: "Deftere fotoğraf ya da ekran görüntüsü koyabilir miyim?",
    sart: ["defter", "foto|resim|goruntu|kod$", "koy|ekle|kullan"], ek: "ekran|yazilim|kod",
    alintilar: [["el-kitabi", "Staj defteri doldurulurken fotoğraf ve ekran görüntüleri, yazılım kodları vb. kullanılabilir."]] },
  { soru: "Defterde hangi yazı tipini ve kaç puntoyu kullanmalıyım?",
    sart: ["defter", "punto|font|tipi", "hangi$|kac$|ne$"], ek: "yazi|yazil|yazmali|kullan|ile$|olmal",
    alintilar: [["el-kitabi", "Staj defteri doldurulurken 12 punto Arial/Calibri/Tahoma/Timew New Roman yazıtiplerinden biri kullanılmalıdır."]] },
  { soru: "Staj defterini kim imzalayıp kaşeliyor?",
    sart: ["defter", "imzal|kasel", "kim$"], ek: "sayfa",
    alintilar: [["el-kitabi", "Staj defterinin her bir sayfasının işyeri sorumlusu tarafından imzalanması ve kaşelenmesi gerekmektedir."]] },
  { soru: "Evrakları kargoyla ya da arkadaşımla gönderebilir miyim?",
    sart: ["defter|evrak|sicil", "kargo|arkadas", `${TESLIM}|gonder|yolla`], ek: "fis|elden|yerime|komisyona|et|edebil",
    alintilar: [["basvuru", "Elden teslim edilmek kaydıyla bir arkadaş da teslim edebilir; kargo kabul edilmez."]] },

  // ── Sicil fişi ──
  { soru: "Sicil fişi zarfını öğrenci işleri mi mühürler?",
    sart: ["zarf", "muhurle|kasele|kapat", "isleri|okul|bolum|fakulte|ben$"], ek: "sicil|fis|ogrenci",
    alintilar: [["bilgi", "Hayır, zarfı işyeri kaşeler veya mühürler."]] },
  { soru: "Sicil fişini kim dolduruyor, zarfı kim kapatıyor?",
    sart: ["sicil|zarf", "kim$", "doldur|imzal|muhur|kasel|kapat|hazirla"], ek: "sicil|fis|zarf|tarafindan",
    alintilar: [
      ["basvuru", "Staj sonunda işyeri tarafından doldurulur, yetkili kişi tarafından imzalanır ve kapalı zarf içinde hazırlanır."],
      ["bilgi", "Staj bitince işyeri doldurur, zarfa koyar ve zarfı kaşe veya mühürle kapatır."],
    ] },
  { soru: "Sicil fişi zarfının üstüne ne yazılır?",
    sart: ["zarf", "ne$|neler", "yazil|yazmali|yazac|yaziyor"], ek: "sicil|fis|ust|uzer",
    alintilar: [["bilgi", "Zarfın üstüne ad soyad, öğrenci numarası, bölüm, staj yeri ve staj tarihleri yazılır."]] },
  { soru: "Sicil fişi zarfına imza ve kaşe gerekli mi?",
    sart: ["zarf", "kase|muhur|imza"], ek: `sicil|fis|kapa|ust|uzer|yeter|vur|bas|${ET}`,
    alintilar: [["bilgi", "Zarfın kapandığı yere kaşe veya mühür vurulmalıdır, yalnızca imza yetmez. Böylece zarfın açılmadığı anlaşılır."]] },
  { soru: "Sicil fişini nasıl teslim edeceğim?",
    sart: ["sicil", `${TESLIM}|zarf`], ek: `fis|nasil|acik|kapali|icinde|elden|kime$|nereye|${ET}|zarf`,
    alintilar: SICIL_TESLIM },

  // ── Belgeler ve form ──
  { soru: "Dönem içi staj için hangi form kullanılıyor?",
    sart: [...DONEM_ICI, "form|belge|evrak"], ek: "hangi|ne$|neler|kullan|doldur|hazirla|kabul|basvur|yukle|isten",
    alintilar: [["bilgi", "Yaz stajının formu EK-1 (KDYS.FR.0296), dönem içi stajın formu EK-1A'dır (KDYS.FR.0297)."]] },
  { soru: "Başvuru için hangi belgeler gerekli?",
    sart: ["belge|evrak", "hangi$|ne$|neler|kac$", "basvur|gerek|hazirla|lazim|yukle|isten"], ek: "ucret",
    alintilar: [
      ["basvuru", "EK-1 Zorunlu Yaz Stajı Kabul Formu hazırlanır."],
      ["el-kitabi", "EK-3 MF_Staj ve Staj Ücretlerine İşsizlik Fonu Katkı Listesi"],
      ["basvuru", "Ücret alınacaksa EK-2 formu hazırlanır."],
    ] },
  { soru: "Kabul formunun aslını teslim etmem gerekiyor mu?",
    sart: ["asil|asli|orijinal", "form|ek1|kabul|belge"], ek: `teslim|ver|nereye|kime$|ne$|zaman|${ET}|islak|imzali|onay|sonra`,
    alintilar: [["bilgi", "Onaydan sonra kabul formunun ıslak imzalı ve kaşeli aslı bölüm sekreterliğine teslim edilir."]] },
  { soru: "Tarama uygulamasının sayfaya koyduğu logo sorun olur mu?",
    sart: ["logo|filigran|damga", "tara|uygulama|sayfa|belge"], ek: "sorun|ol|koy|tara|uygulama|sayfa|belge|cik|kabul|edil|kal",
    alintilar: [["bilgi", "Belgenin okunmasını engellemiyorsa sorun olmaz."]] },
  { soru: "Belgeleri tarayıcıyla mı taratmalıyım, fotoğrafını mı çekmeliyim?",
    sart: ["belge|evrak|form", "foto|telefon", "tara|cek|yukle"], ek: "tara|cek|yeter|ol|scanner|ile$|kabul|edil",
    alintilar: [["bilgi", "Fark etmez. Önemli olan belgenin okunaklı yüklenmesidir."]] },
  { soru: "Ek 2 formunu doldurmam gerekiyor mu?",
    sart: ["ek2$", "gerek|lazim|zorunlu|sart|doldur"], ek: "ne$|zaman|hangi$|durumda|form|ucretsiz", alintilar: [EK2] },
  { soru: "Ücret alırsam hangi formu hazırlamalıyım?",
    sart: ["ucret(?!siz)", "hangi$", "form"], ek: "al|ek$|hazirla|doldur|isletmeden|firmadan", alintilar: [EK2] },
  { soru: "İmza ve kaşe ıslak mı olmalı?",
    sart: ["imza|kase", "islak|dijital|elektronik|taran|yapistir|resim"], ek: "kabul|edil|imza|kase", alintilar: ISLAK_IMZA },
  { soru: "Stajın zorunlu olduğunu gösteren belge alabilir miyim?",
    sart: ["zorunlu", "belge(?:si|yi|sini|sine)?$|yazi(?:si)?$", "zorunluluk|goster|isti|iste"], ek: `oldug|${FIRMA}|al|ver|nereden|nasil|var$`,
    alintilar: [["bilgi", "İşyeri isterse stajın zorunlu olduğunu gösteren belge verilebilir"]] },

  // ── İşyeri ──
  { soru: "Sorumlu mühendis başka bir daldan olabilir mi?",
    sart: ["muhendis(?!lig)", "elektrik|elektronik|makine|endustri|baska|farkli|kim$|hangi$"], ek: "sorumlu|ol|yeter|kabul|edil|dal|bolum|alan(?!i)|bilgisayar|yazilim|elektronik",
    alintilar: [BASKA_DAL] },
  { soru: "Mühendis olmayan işyerinde staj yapabilir miyim?",
    sart: ["muhendis(?!lig)", "yok|olmaya|olmaz|olmadan|bulunmaya|sart$|zorunlu|gerek|olmasi"], ek: `sorumlu|bilgisayar|yazilim|yapabil|yapil|kabul|edil|yer(?:de)?$|${FIRMA}`,
    alintilar: [MUHENDIS] },
  { soru: "İşyerinde yazılım ya da donanım faaliyeti şart mı?",
    sart: [FIRMA, "yazilim|donanim", "gerek|sart$|zorunlu|olmali"], ek: "faaliyet|alan|olma", alintilar: [FAALIYET] },
  { soru: "Bir firmanın staja uygun olup olmadığına kim karar veriyor?",
    sart: [`${FIRMA}|yer(?:i|im|imin|inin)?$`, "uygun"], ek: "kim$|karar|ver|olup|olmadig|oldug|nasil|anla|ogren",
    alintilar: [
      ["el-kitabi", "İşyerinizin staj yapmaya uygun olup olmadığına karar verme yetkisi staj komisyonuna aittir."],
      ["bilgi", "Belirli bir firma için önceden uygun denmez, komisyona sorulur."],
    ] },
  { soru: "Hangi firmalarda staj yapabilirim?",
    sart: ["hangi$", `${FIRMA}|yerlerde$`, "yapabil|yapil"], alintilar: [FAALIYET, MUHENDIS] },
  { soru: "Staj yerini kim buluyor?",
    sart: [`${FIRMA}|yer(?:i|ini|imi)?$`, "bul(?!ama|un|du)"], ek: "kim$|okul|universite|bolum|ogrenci|kendi|mi$|yapac",
    alintilar: [["bilgi", "Staj yerini öğrenci bulur, sorumluluk öğrencinindir."]] },

  // ── Onay ──
  { soru: "Onay e-postası gelmedi, ne yapmalıyım?",
    sart: ["onay", "gelme(?!den)|cikmad"], ek: "eposta|komisyon|hala|ne$|yapma|10$|gun$|kala$",
    alintilar: [["el-kitabi", "Eğer stajınızın başlamasına 10 gün kala hala size onay epostası gelmediyse staj komisyonu ile acilen iletişime geçiniz."]] },
  { soru: "OBS'de onay görünmüyor, staja başlayabilir miyim?",
    sart: ["obs", "onay"], ek: "gorun|yok$|basla|basliyor|ne$|engel|olmadan|gerek|sorun",
    alintilar: [["bilgi", "OBS'de onayın görünmemesi staja başlamayı engellemez, onay stajdan sonra da verilebilir."]] },
  { soru: "Onaylanan belge bana nasıl ulaşacak?",
    sart: ["onay(?!siz)", "hangi$|nereden|nasil", "gelecek|gelir|ulas"], ek: "ek1|belge|kanal",
    alintilar: [["basvuru", "Staj Komisyonu tarafından onaylanan belge öğrencinin başvuru sırasında belirttiği e-posta adresine gönderilir."]] },
  { soru: "Onay ya da sigorta girişi olmadan staja başlayabilir miyim?",
    sart: ["onay|sigorta|sgk", "almadan|alinmadan|olmadan|gelmeden|yapilmadan|cikmadan", "basla|basliyor"], ek: "komisyon|giris",
    alintilar: [
      ["basvuru", "Komisyon onayı alınmadan staja başlanmamalıdır."],
      ["basvuru", "SGK girişi yapılmadan staja başlanamaz."],
    ] },

  // ── Başvuru ──
  { soru: "Dönem içi staj başvurusu ne zaman yapılır?", kesin: true,
    sart: [...DONEM_ICI, "basvur"], ek: `ne$|zaman|son$|gun|kadar|kac|ay|tarih|hangi|acil|basla|basliyor|10$|dahil|sure|${YAP}|${ET}`,
    alintilar: [["bilgi", "Dönem içi staj başvuruları her ayın 10'una kadar (10'u dahil) yapılır."]] },
  { soru: "Formda 20 gün yazıyor, başvuruda hangi süre geçerli?", kesin: true,
    sart: ["10$|15$|20$", "gecerli|dogru|yaziyor", "once|form|kitab|hangi|basvur|evrak|belge"], ek: "gun|el$|kitab|basvur|evrak|belge|teslim|sure|kural|10$|15$|20$",
    alintilar: [BASVURU_SURESI] },
  { soru: "Staja az gün kala başvursam kabul edilir mi?", kesin: true,
    sart: ["[0-9]+$|az$", "kala$|once$", "yukle|basvur|gonder"], ek: `gun|stajdan|hafta|gec|sorun|belge|form|evrak|kabul|${ET}`,
    alintilar: [BASVURU_SURESI, ["bilgi", "Daha geç gönderilen başvuruda staj geçersiz sayılabilir."]] },
  { soru: "Başvurumu stajdan kaç gün önce yapmalıyım?", kesin: true,
    sart: ["basvur|belge|form|evrak|ek1", "kac$|ne$", "once|kala$"],
    ek: `gun|zaman|hafta|stajdan|basla|basliyor|yap(?!t)|teslim|gonder|yukle|${ET}|kabul|tarihinden`,
    alintilar: [BASVURU_SURESI] },
  { soru: "Başvurular ne zaman başlıyor, son gün ne zaman?", kesin: true,
    sart: ["basvur", "ne$|hangi$|son$|kacinda|kacina", "zaman|tarih|gun|basla|basliyor|acil|kapan|bit|kadar|ay(?:da|a)?$"],
    ek: `acil|alin|kapan|bit|zaman|tarih|arasinda|donem|gun|kadar|gec$|erken|suresi|${YAP}|${ET}`,
    alintilar: [...BASVURU_DONEMI, BASVURU_SURESI] },
  { soru: "Belgelerimi en geç ne zaman yüklemeliyim?", kesin: true,
    sart: ["belge|form|evrak|ek1", "ne$|son$|kac$", "yukle|gonder|teslim"], ek: `zaman|kadar|gec$|gun|tarih|${ET}`,
    alintilar: [BASVURU_SURESI] },
  { soru: "Staj başvurusu nasıl yapılıyor?",
    sart: ["basvur", "nasil"], ek: `${YAP}|${ET}|adim|yapacag`,
    alintilar: [["bilgi", "Adımlar: bilgiler ekranda girilir, sistemin doldurduğu kabul formu indirilir, öğrenci imzalar, işyeri imzalar ve kaşeler, form taranıp sisteme yüklenir ve başvuru gönderilir."]] },

  // ── Süre, günler, tatiller ──
  { soru: "Staj pazartesi mi başlamak zorunda?",
    sart: ["pazartesi|sali$|carsamba|persembe|cuma(?!rtesi)|hangi$", "basla|basliyor"], ek: "gun|ozel|durum|yoksa|disinda|haricinde", alintilar: PAZARTESI },
  { soru: "Arife günü ve 28 Ekim iş günü sayılır mı?", kesin: true,
    sart: ["arife|yarim$|28$", "sayil|dahil|is$|tatil"], ek: "gun|ekim|bayram|sayil|dahil",
    alintilar: [["bilgi", "Arife ve 28 Ekim gibi yarım günler tam iş günü sayılır."]] },
  { soru: "Bayramlar staj süresine sayılır mı?",
    sart: ["bayram|resmi", "sayil|dahil"], ek: "tatil|gun|is$|sure|calisir",
    alintilar: [["bilgi", "Resmî ve dinî bayramlar ile pazar günleri sayılmaz."]] },
  { soru: "Pazar günleri iş günü sayılır mı?",
    sart: ["pazar(?!te)", "sayil|dahil"], ek: "is$|gun|sure",
    alintilar: [["bilgi", "Resmî ve dinî bayramlar ile pazar günleri sayılmaz."]] },
  { soru: "Cumartesi iş günü sayılır mı?",
    sart: ["cumartesi", "sayil"], ek: `is$|gun|calis|olarak|${FIRMA}`,
    alintilar: [["el-kitabi", "Eğer işletme Cumartesi günleri çalışıyorsa bu gün de iş günü olarak kabul edilir."]] },
  { soru: "20 iş gününden fazla ya da eksik staj yapabilir miyim?", kesin: true,
    sart: ["20$", "fazla|eksik|az$|uzun|kisa"], ek: `gun|is$|${YAP}|kabul|edil`,
    alintilar: [["bilgi", "Başlama ve bitiş tarihleri arasında tam 20 iş günü olmalıdır. Kabul formunda yazan günden fazla staj yapılamaz."]] },
  { soru: "Yaz stajı en geç ne zaman bitmeli?",
    sart: ["gec$|son$", "bit(?!ti|ir)"], ek: "ne$|zaman|kadar|okul",
    alintilar: [["bilgi", "Yaz stajı, bahar bütünleme sınavları bittikten sonra başlar ve güz yarıyılı başlamadan biter."]] },

  // ── Dönem içi staj ve sınıf ──
  { soru: "Haftada iki günüm boş, dönem içi staj yapabilir miyim?",
    sart: [...DONEM_ICI, "haftada$", "bir$|iki$|1$|2$"], ek: `gun|bos|${YAP}`,
    alintilar: [["bilgi", "Hayır. Dönem içi staj haftada üç günden az olamaz."]] },
  { soru: "Dönem içi staj haftada kaç gün yapılır?",
    sart: [...DONEM_ICI, "haftada$", "kac$|uc$|3$|dort$|4$|bes$|5$"], ek: `gun|bos|${YAP}`,
    alintilar: [["el-kitabi", "Güz ve Bahar dönemi içerisinde haftada en az üç gün staj yapma imkanı bulunmaktadır (Cumartesi dahil olabilir.)"]] },
  { soru: "Dönem içinde staj yapabilir miyim?",
    haric: "zorunda", sart: [...DONEM_ICI, `${YAP}|nasil|sart|basla|basliyor`], ek: "ne$|zaman|kosul|okul|ders$|varken", alintilar: [DONEM_ICI_KURALI] },
  { soru: "Devam zorunluluğu olan dersim varken staj yapabilir miyim?",
    sart: ["ders", "devam"], ek: `zorunlu|ol|gun|engel|var|yok|donem|ici$|${YAP}`,
    alintilar: [["bilgi", "Staj günlerinde devam zorunluluğu olan ders bulunmamalıdır. Devam zorunluluğu olmayan ders staja engel değildir."]] },
  { soru: "Yalnızca stajı kalmış öğrenci ne zaman staj yapabilir?",
    sart: ["kalmis|kaldi$|kalan", "yalniz|sadece|tek$"], ek: `ogrenci|ne$|zaman|basla|basliyor|istedig|yil|donem|ici$|${YAP}`,
    alintilar: [["bilgi", "Mezuniyet şartlarını tamamlamış, yalnızca stajı kalmış öğrenci yıl boyunca istediği zaman staj yapabilir. Ders seçimi yapması gerekmez."]] },
  { soru: "Bütünleme döneminde staj yapabilir miyim?",
    sart: ["butunleme(?!den)", YAP], ek: "donem|sinav|hafta|sirasinda|sinav|icinde",
    alintilar: [["bilgi", "Dersleri devam eden öğrenci bütünleme döneminde staj yapamaz, bütünleme sınavı olmasa da bu değişmez. Yalnızca stajı kalmış öğrenci yapabilir."]] },
  { soru: "Kaçıncı sınıfta staj yapabilirim?",
    sart: ["sinif", `${YAP}|basla`], ek: "hangi$|kacinci|sonra|[1-4]$|birinci|ikinci|ucuncu|dorduncu|ilk$|ne$|zaman|biter|bitince|sonu",
    alintilar: [
      ["el-kitabi", "Öğrencilerin 1. stajlarını 2. sınıftan 2. stajlarını ise 3. sınıftan sonra yaz döneminde yapmaları en uygun olan zamandır."],
      ["bilgi", "Staj yazın veya dönem içinde yapılabilir. İkisi için de en erken zaman, eğitime başlanan yılın bahar yarıyılı sınavlarının bitişidir."],
    ] },
  { soru: "Gönüllü staj yapabilir miyim?",
    sart: ["gonullu$", "yapabil|yapil|var$"], alintilar: [TOPLAM[0]] },

  // ── Değişiklik, rapor, yurt dışı ──
  { soru: "Staj yerimi ya da tarihimi değiştirebilir miyim?",
    sart: ["degis", `tarih|yer(?:i|im|imi|ini)?$|${FIRMA}`], ek: `nasil|ne$|${YAP}|${ET}|tarih|onay|sonra|basla|basliyor|gun`,
    alintilar: [...DEGISIKLIK, ["bilgi", "Değişiklik kabul edilirse yeni form imzalatılıp başvuru yeniden gönderilir. Yeni onay olmadan staja başlanmaz."]] },
  { soru: "Stajdan vazgeçebilir ya da stajımı iptal edebilir miyim?",
    sart: ["vazgec|iptal"], ek: `nasil|ne$|${YAP}|${ET}|stajdan|basvuru`, alintilar: DEGISIKLIK },
  { soru: "Stajda rapor alırsam ne olur?",
    sonuc: true, sart: ["rapor(?:u|um|lu)?$|hasta(?!ne)", "al|hasta|saglik|doktor|gun|sayil|sure|eksik|tamamla|bildir"], ek: `al|ol|ne$|${YAP}|saglik|doktor|staj|sirasinda|gun|sayil|sure|eksik|tamamla|bildir`,
    alintilar: [
      ["bilgi", "Komisyonun onayladığı raporun staj gününe denk gelen iş günleri stajdan sayılmaz, eksik kalan günler sonra tamamlanır."],
      ["bilgi", "Öğrenci raporunu staj bürosuna da kendisi e-postayla iletir: mfstaj@balikesir.edu.tr"],
    ] },
  { soru: "Erasmus stajını zorunlu staja saydırabilir miyim?",
    sart: ["erasmus"], ek: `say|yerine|gec|kabul|edil|${YAP}`,
    alintilar: [["bilgi", "Evet. Önce Erasmus stajınızın bilgilerini Staj Komisyonu'na bildirin ve onay alın. Staj defterini ve sicil fişini normal stajdaki gibi doldurup teslim edin."]] },
  { soru: "Yurt dışında staj yapabilir miyim?",
    sart: ["yurt(?:disi|disinda)?$", "disi$|disinda$|yurtdisi"], ek: `kural|sigorta|sgk|giris|kabul|edil|say|${YAP}`,
    alintilar: [
      ["bilgi", "Yurt içi stajın kuralları geçerlidir. SGK girişi istenmez, bölüm onayı yeterlidir."],
      ["bilgi", "Fakültenin kaza sigortası yurt dışında uygulanmaz, öğrenci sigortasını kendi imkânlarıyla yaptırır."],
    ] },

  // ── Değerlendirme ──
  { soru: "Staj sonucuna nasıl itiraz edebilirim?",
    sart: ["itiraz|redde"], ek: `nasil|nere|kime$|sonuc|karar|sure|kac$|gun|dilekce|ne$|zaman|${YAP}|${ET}`,
    alintilar: [["bilgi", "Sonuca, ilan edildikten sonraki 5 iş günü içinde bölüm başkanlığına dilekçeyle itiraz edilir."]] },
  { soru: "Eksik kalan günleri tamamlarken en az 10 gün şartı var mı?",
    sart: ["eksik", "tamamla"], ek: "gun|kal|10$|sart|var$|kac$|nasil|ne$",
    alintilar: [["bilgi", "Eksik günler tamamlanırken en az 10 günlük staj şartı aranmaz."]] },
  { soru: "Yatay ya da dikey geçişle geldim, önceki stajım sayılır mı?",
    sart: ["yatay|dikey"], ek: "gec|gel|onceki|eski|say|kabul|edil|yatay|dikey",
    alintilar: [["bilgi", "Yatay ve dikey geçişle gelenlerin önceki stajlarını bölüm değerlendirir."]] },

  // ── OBS ve süre ──
  { soru: "Staj yapmak zorunlu mu?",
    sart: ["staj", "zorunlu$|zorunda|sart$|mecbur"], ek: `yapma|${YAP}|bilgisayar|muhendisligi`, alintilar: TOPLAM },
  { soru: "Kendi başvurumun durumunu nereden görürüm?",
    sart: ["basvur", "durum|onaylandi|sonuc"], ek: "ne$|kendi|nere|gor|ogren|belli|oldu$|nasil",
    alintilar: [["bilgi", "Komisyon başvuruyu onaylar, düzeltme ister veya reddeder. Sonuç sistemde görünür ve e-postayla bildirilir."]] },
  { soru: "Staj bilgilerimi OBS'ye ne zaman girmeliyim?",
    sart: ["obs", "gir(?!emi)|yazil|yazma|doldur", "ne$|hangi$"], ek: "zaman|asama|bilgi|kayd",
    alintilar: [["el-kitabi", "Sigorta belgeniz oluştuktan sonra OBS’de staj kısmına yapılacak stajın bilgileri girilmelidir."]] },
  { soru: "Toplam kaç iş günü staj yapmam gerekiyor?",
    sart: ["toplam", "kac$", "gun|staj$"], ek: "is$|var$|yapma|bilgisayar|muhendisligi|sure", alintilar: TOPLAM },
  { soru: "Kaç staj yapmam gerekiyor?",
    sart: ["kac$", "staj$", "yapma|yapac|yapil"], ek: "tane|kez|kere|defa|bilgisayar|muhendisligi", alintilar: TOPLAM },
  { soru: "Yaz stajı kaç iş günü sürer?",
    sart: ["staj", "kac$", "gun(?:u|luk|dur)?$"], ek: "is$|sure(?:si|m)?$|yapma|yapac|yapil|surer|suruyor|bilgisayar|muhendisligi", alintilar: SURE },
  { soru: "Staj süresi ne kadar?", sart: ["suresi$", "kadar|nedir"], ek: "ne$", alintilar: SURE },
];

/** Bitişik ve kesme işaretli yazımları birleştirir: "EK-2'yi" → "ek2", "iş yeri" → "isyeri". */
export function kelimeler(sade: string): string[] {
  return sade.replace(NEZAKET, " ").replace(/['’]\p{L}+/gu, "").replace(/\bek[- ]?(\d)\b/gu, "ek$1").replace(/\bis yer/gu, "isyer")
    .replace(/\be[- ](?=posta|devlet)/gu, "e").match(/[\p{L}\p{N}]+/gu) ?? [];
}

export const dolguMu = (kelime: string) => DOLGU.test(kelime);

const DERLENMIS = SIK_SORULAR.map((s) => ({
  s, haric: s.haric && new RegExp(`^(?:${s.haric})`, "u"), sart: s.sart.map((k) => new RegExp(`^(?:${k})`, "u")),
  izinli: new RegExp(`^(?:${[...s.sart, ...(s.ek ? [s.ek] : [])].join("|")})`, "u"),
}));

/** Sadeleştirilmiş soruya karşılık gelen kayıt; tanınmayan tek kelime varsa `undefined`. */
export function sikSoruBul(sade: string): SikSoru | undefined {
  const k = kelimeler(sade);
  if (k.some((x) => OLUMSUZ.test(x) && !BILINEN_OLUMSUZ.test(x))) return undefined;
  const neOlur = NE_OLUR.test(sade);
  return DERLENMIS.find(({ s, haric, sart, izinli }) =>
    (!neOlur || s.sonuc) && !(haric && k.some((x) => haric.test(x))) &&
    sart.every((d) => k.some((x) => d.test(x))) && k.every((x) => DOLGU.test(x) || izinli.test(x)))?.s;
}

/** Tek başına konu belirtmeyen kelimeler: öneri yalnızca bunlara bakarak yapılmaz. */
const GENEL = /^(?:ne|neler|neden|nedir|niye|nasil|kac|kacta|hangi|hangisi|kim|kime|nerede|nereye|nereden|zaman|gun|gunu|gunum|gunler|gunde|is|yer|yeri|yerde|son|sonra|once|erken|gec|kadar|ile|var|yok|al|ol|ver|et|yap|olur|oldu|olsam|kabul|mumkun|sorun|bilgi|hakkinda|iki|uc|tek|ayni|baska|farkli|yeni|[0-9]+)$|^(?:ogrenci|bolum|okul|universite|surec|kural|elektronik|kaldi|kala|al(?:ac|ir|ab|dim|mak)|yap|ol|ed|ver|iste|sor|soyle|diye|gerek|lazim)/u;

/**
 * Tam tanınmayan soruya en yakın kayıtların soruları (en fazla üç). Bir kaydın önerilmesi için
 * sorudaki bir konu kelimesinin ("defter", "sigorta") o kaydın `sart`ına uyması ve `sart`ın en az
 * yarısının soruda geçmesi gerekir; alakasız öneri göstermektense soru komisyona gider.
 */
export function yakinSorular(sade: string): string[] {
  const k = [...new Set(kelimeler(sade))].filter((x) => !DOLGU.test(x));
  const konular = k.filter((x) => !GENEL.test(x));
  return DERLENMIS.flatMap(({ s, sart, izinli }) => {
    const konu = konular.filter((x) => sart.some((d) => d.test(x))).length;
    if (!konu) return [];
    const uyan = sart.filter((d) => k.some((x) => d.test(x))).length / sart.length;
    if (uyan < 0.5) return [];
    const taninan = k.filter((x) => izinli.test(x)).length / k.length;
    return [{ soru: s.soru, puan: konu + uyan + taninan }];
  }).sort((a, b) => b.puan - a.puan).slice(0, 3).map((x) => x.soru);
}
