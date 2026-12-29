/**
 * Ücretli model olmadan da yanıtlanan sık sorular. Yanıt yazılmaz; her soru, fakülte kaynaklarındaki
 * birebir cümlelere bağlanır (KARARLAR 19). Kaynaklar çelişiyorsa ikisi birden komisyona aktarılır.
 *
 * Asistan tahmin yürütmez (KARARLAR 10): sorunun `sart` köklerinin hepsini içermesi ve bunların,
 * `ek` kelimelerinin ve dolgu kelimelerinin DIŞINDA hiçbir kelime içermemesi gerekir. Tanınmayan tek
 * kelime ("kaybettim", "dönem içi", "arkadaşım") soruyu komisyona gönderir.
 * Kökler `aramaMetni` ile sadeleştirilmiş kelimelerin başında aranır.
 */
export interface SikSoru {
  sart: string[];
  ek?: string;
  celiski?: true;
  alintilar: ReadonlyArray<readonly [belge: string, alinti: string]>;
}

/** Anlamı değiştirmeyen kelimeler (tam kelime). */
const DOLGU = /^(?:staj(?:i|a|in|da|im|imi|imda|yeri|lar)?|yaz|yazin|icin|bir|her|en|az|mi|mu|miyim|muyum|acaba|hocam|merhaba|peki|ben|benim|bana|ve|veya|ya|da|de|gerek|gerekir|gerekli|gerekiyor|lazim|olur|olmali|zorunlu|sart|zorunda)$/u;

const SURE = [
  ["denetim", "Yaz stajı her zaman 20 iş günüdür."],
  ["el-kitabi", "Balıkesir Üniversitesi Bilgisayar Mühendisliği öğrencileri 20 şer günlük 2 staj yapmak zorundadır."],
] as const;
const TOPLAM = [
  ["el-kitabi", "Bilgisayar Mühendisliği Bölümünde toplam zorunlu staj süresi 40 iş günüdür, gönüllü staj olanağı bölümümüzde bulunmamaktadır."],
  SURE[1],
] as const;
const FIRMA = "firma|sirket|isyer|isletme";

export const SIK_SORULAR: SikSoru[] = [
  { sart: ["sigorta(?!siz)|sgk", "kontrol", "ne$|nasil|nereden|kac$"], ek: "giris|zaman|gun|once|stajdan|et|edil|edevlet",
    alintilar: [["basvuru", "Staj başlangıcından yaklaşık 3 gün önce e-Devlet üzerinden 4A İşe Giriş/Çıkış Bildirimi kontrol edilir. SGK girişi yapılmadan staja başlanamaz."]] },
  { sart: ["sigorta(?!siz)|sgk|prim", "kim$", "yatir|ode"], ek: "prim|tarafindan",
    alintilar: [["zorunluluk", "öğrencimizin staj yapacağı gün sayısı kadar SGK primleri Fakültemizce yatırılacaktır."]] },
  { sart: ["defter", "kac$", "sayfa"], ek: "gun|is$|yazmali|yazil|yazac|doldur|tutmali",
    alintilar: [["el-kitabi", "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır."]] },
  { sart: ["defter", "teslim", "ne$|son$|kac$|sure|tarih"], ek: "zaman|kadar|gun|sicil|fis|et|edil|edec|sonra|bittikten|bitince|icinde", celiski: true,
    alintilar: [
      ["el-kitabi", "Stajı tamamladıktan sonra en geç iki ay içerisinde Staj Sicil Fişi zarfınız ve Staj Defterini Bölüm Sekreterliğine teslim ediniz."],
      ["basvuru", "Yaz dönemi stajıysa okul başladıktan sonra 1 ay içinde teslim edilir."],
    ] },
  { sart: ["defter", "foto|resim|goruntu|kod$", "koy|ekle|kullan"], ek: "ekran|yazilim|kod",
    alintilar: [["el-kitabi", "Staj defteri doldurulurken fotoğraf ve ekran görüntüleri, yazılım kodları vb. kullanılabilir."]] },
  { sart: ["defter", "punto|font|tipi", "hangi$|kac$|ne$"], ek: "yazi|yazil|yazmali|kullan|ile$|olmal",
    alintilar: [["el-kitabi", "Staj defteri doldurulurken 12 punto Arial/Calibri/Tahoma/Timew New Roman yazıtiplerinden biri kullanılmalıdır."]] },
  { sart: ["defter", "imzal|kasel", "kim$"], ek: "sayfa",
    alintilar: [["el-kitabi", "Staj defterinin her bir sayfasının işyeri sorumlusu tarafından imzalanması ve kaşelenmesi gerekmektedir."]] },
  { sart: ["defter|evrak|sicil", "kargo|arkadas", "teslim|gonder|yolla|ver"], ek: "fis|elden|yerime|komisyona|et|edebil",
    alintilar: [["basvuru", "Elden teslim edilmek kaydıyla bir arkadaş da teslim edebilir; kargo kabul edilmez."]] },
  { sart: ["sicil", "kim$|zarf", "doldur|imzal|teslim"], ek: "fis|acik|kapali|icinde|et|edil",
    alintilar: [["basvuru", "Staj sonunda işyeri tarafından doldurulur, yetkili kişi tarafından imzalanır ve kapalı zarf içinde hazırlanır."]] },
  { sart: ["belge|evrak", "hangi$|ne$|neler|kac$", "basvur|gerek|hazirla|lazim|yukle|isten"], ek: "ucret",
    alintilar: [
      ["basvuru", "EK-1 Zorunlu Yaz Stajı Kabul Formu hazırlanır."],
      ["el-kitabi", "EK-3 MF_Staj ve Staj Ücretlerine İşsizlik Fonu Katkı Listesi"],
      ["basvuru", "Ücret alınacaksa EK-2 formu hazırlanır."],
    ] },
  { sart: ["ek2$", "gerek|lazim|zorunlu|sart|doldur"], ek: "ne$|zaman|hangi$|durumda|form|ucretsiz",
    alintilar: [["basvuru", "EK-2: Staj Ücretlerine İşsizlik Fonu Katkısı Bilgi Formu, ücret alınacaksa işletmeye onaylatılmalıdır."]] },
  { sart: ["ucret(?!siz)", "hangi$", "form"], ek: "al|ek$|hazirla|doldur|isletmeden|firmadan",
    alintilar: [["basvuru", "EK-2: Staj Ücretlerine İşsizlik Fonu Katkısı Bilgi Formu, ücret alınacaksa işletmeye onaylatılmalıdır."]] },
  { sart: ["imza|kase", "islak|dijital|elektronik|taran"], ek: "kabul|edil",
    alintilar: [
      ["basvuru", "Tüm imzalar ıslak imza olmalıdır."],
      ["basvuru", "Taranmış ya da fotoğraf olarak yapıştırılmış imza/kaşe kabul edilmez."],
    ] },
  { sart: ["muhendis(?!lig)", "yok|olmaya|olmaz|olmadan|bulunmaya|sart$|zorunlu|gerek|olmasi"], ek: `sorumlu|bilgisayar|yazilim|yapabil|yapil|kabul|edil|${FIRMA}`,
    alintilar: [["basvuru", "Sorumlu mühendis bulunmayan işyerlerinde staj yapılamaz."]] },
  { sart: [FIRMA, "yazilim|donanim", "gerek|sart$|zorunlu|olmali"], ek: "faaliyet|alan|olma",
    alintilar: [["el-kitabi", "Staj yapılacak işyerinde mutlaka yazılım veya donanım alanında Bilgisayar Mühendisliği faaliyeti yürütülmelidir."]] },
  { sart: [FIRMA, "uygun", "kim$"], ek: "karar|ver|olup|olmadig",
    alintilar: [["el-kitabi", "İşyerinizin staj yapmaya uygun olup olmadığına karar verme yetkisi staj komisyonuna aittir."]] },
  { sart: ["hangi$", FIRMA, "yapabil|yapil"],
    alintilar: [
      ["el-kitabi", "Staj yapılacak işyerinde mutlaka yazılım veya donanım alanında Bilgisayar Mühendisliği faaliyeti yürütülmelidir."],
      ["basvuru", "Sorumlu mühendis bulunmayan işyerlerinde staj yapılamaz."],
    ] },
  { sart: ["onay", "gelme(?!den)|cikmad"], ek: "eposta|komisyon|hala|ne$|yapma|10$|gun$|kala$",
    alintilar: [["el-kitabi", "Eğer stajınızın başlamasına 10 gün kala hala size onay epostası gelmediyse staj komisyonu ile acilen iletişime geçiniz."]] },
  { sart: ["onay(?!siz)", "hangi$|nereden|nasil", "gelecek|gelir|ulas"], ek: "ek1|belge|kanal",
    alintilar: [["basvuru", "Staj Komisyonu tarafından onaylanan belge öğrencinin başvuru sırasında belirttiği e-posta adresine gönderilir."]] },
  { sart: ["onay|sigorta|sgk", "almadan|alinmadan|olmadan|gelmeden|yapilmadan|cikmadan", "basla"], ek: "komisyon|giris",
    alintilar: [
      ["basvuru", "Komisyon onayı alınmadan staja başlanmamalıdır."],
      ["basvuru", "SGK girişi yapılmadan staja başlanamaz."],
    ] },
  { sart: ["pazartesi|hangi$", "basla"], ek: "gun|ozel|durum|yoksa",
    alintilar: [["el-kitabi", "Stajlar olağanüstü bir durum yoksa Pazartesi başlamak zorundadır."]] },
  { sart: ["bayram|resmi", "sayil|dahil"], ek: "tatil|gun|is$|sure|calisir",
    alintilar: [["denetim", "Resmî ve dinî bayramlar iş günü sayılmaz."]] },
  { sart: ["basvuru", "ne$|hangi$", "baslar|basliyor|baslay|acil|alin|yapil"], ek: "zaman|tarih|arasinda|donem|gun",
    alintilar: [["basvuru", "Yaz dönemi başvuruları 1 Haziran – 15 Temmuz arasında yapılır."]] },
  { sart: ["donem", "ici$", "haftada$", "kac$"], ek: "gun|yapabil|yapil|yapma",
    alintilar: [["el-kitabi", "Güz ve Bahar dönemi içerisinde haftada en az üç gün staj yapma imkanı bulunmaktadır (Cumartesi dahil olabilir.)"]] },
  { sart: ["sinif", "hangi$|kacinci", "yapil|yapma|yapabil"], ek: "sonra",
    alintilar: [["el-kitabi", "Öğrencilerin 1. stajlarını 2. sınıftan 2. stajlarını ise 3. sınıftan sonra yaz döneminde yapmaları en uygun olan zamandır."]] },
  { sart: ["gonullu$", "yapabil|yapil|var$"], alintilar: [TOPLAM[0]] },
  { sart: ["obs", "gir(?!emi)|yazil|yazma|doldur", "ne$|hangi$"], ek: "zaman|asama|bilgi|kayd",
    alintilar: [["el-kitabi", "Sigorta belgeniz oluştuktan sonra OBS’de staj kısmına yapılacak stajın bilgileri girilmelidir."]] },
  { sart: ["cumartesi", "sayil"], ek: `is$|gun|calis|olarak|${FIRMA}`,
    alintilar: [["el-kitabi", "Eğer işletme Cumartesi günleri çalışıyorsa bu gün de iş günü olarak kabul edilir."]] },
  { sart: ["toplam", "kac$", "gun|staj$"], ek: "is$|var$|yapma|bilgisayar|muhendisligi|sure", alintilar: TOPLAM },
  { sart: ["kac$", "staj$", "yapma|yapac|yapil"], ek: "tane|kez|kere|defa|bilgisayar|muhendisligi", alintilar: TOPLAM },
  { sart: ["staj", "kac$", "gun(?:u|luk|dur)?$"], ek: "is$|sure(?:si|m)?$|yapma|yapac|yapil|surer|suruyor|bilgisayar|muhendisligi", alintilar: SURE },
  { sart: ["suresi$", "kadar|nedir"], ek: "ne$", alintilar: SURE },
];

/** Bitişik ve kesme işaretli yazımları birleştirir: "EK-2'yi" → "ek2", "iş yeri" → "isyeri". */
function kelimeler(sade: string): string[] {
  return sade.replace(/['’]\p{L}+/gu, "").replace(/\bek[- ]?(\d)\b/gu, "ek$1").replace(/\bis yer/gu, "isyer")
    .replace(/\be[- ](?=posta|devlet)/gu, "e").match(/[\p{L}\p{N}]+/gu) ?? [];
}

const DERLENMIS = SIK_SORULAR.map((s) => ({
  s, sart: s.sart.map((k) => new RegExp(`^(?:${k})`, "u")),
  izinli: new RegExp(`^(?:${[...s.sart, ...(s.ek ? [s.ek] : [])].join("|")})`, "u"),
}));

/** Sadeleştirilmiş soruya karşılık gelen kayıt; tanınmayan tek kelime varsa `undefined`. */
export function sikSoruBul(sade: string): SikSoru | undefined {
  const k = kelimeler(sade);
  return DERLENMIS.find(({ sart, izinli }) =>
    sart.every((d) => k.some((x) => d.test(x))) && k.every((x) => DOLGU.test(x) || izinli.test(x)))?.s;
}
