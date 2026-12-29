/**
 * Ücretli model olmadan da yanıtlanan sık sorular. Yanıt yazılmaz; her soru, fakülte kaynaklarındaki
 * birebir cümlelere bağlanır (KARARLAR 19). Kaynaklar çelişiyorsa ikisi birden komisyona aktarılır.
 * Kalıplar `aramaMetni` ile sadeleştirilmiş metinde aranır. `degil` başka bir konuyu dışarıda bırakır;
 * emin olunmayan soru eşleşmez ve komisyona gider.
 */
export interface SikSoru {
  soru: RegExp;
  degil?: RegExp;
  celiski?: true;
  alintilar: ReadonlyArray<readonly [belge: string, alinti: string]>;
}

/** Uzun sorular genellikle kişisel bir durum anlatır; kalıp yanıtı yanıltır. */
const EN_COK_KELIME = 12;
/** Kişiye özel durumlar: kalıp yanıt verilmez. */
const OZEL_DURUM = /rapor|hasta|yurt ?disi|mezun|muaf|iki firma|iki sirket|bol(?:erek|ebil|sem)|yarida|birak|iptal|online|uzaktan|yatay|dikey|erasmus/u;

export const SIK_SORULAR: SikSoru[] = [
  { soru: /sigorta giris\S* ne zaman|(?:sigorta|sgk)\S* (?:\S+ )?(?:nereden|nasil|ne zaman) (?:kontrol|bak|gor)|(?:sigorta|sgk)\S* .*kac gun once/u,
    alintilar: [["basvuru", "Staj başlangıcından yaklaşık 3 gün önce e-Devlet üzerinden 4A İşe Giriş/Çıkış Bildirimi kontrol edilir. SGK girişi yapılmadan staja başlanamaz."]] },
  { soru: /(?:sigorta|sgk|prim)\S* .*\bkim\b/u,
    alintilar: [["zorunluluk", "öğrencimizin staj yapacağı gün sayısı kadar SGK primleri Fakültemizce yatırılacaktır."]] },
  { soru: /defter\S* (?:\S+ ){0,6}kac sayfa|kac sayfa (?:\S+ ){0,2}defter/u,
    alintilar: [["el-kitabi", "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır."]] },
  { soru: /defter\S* (?:\S+ ){0,3}(?:ne zaman|kac gun|son gun|ne zamana kadar)|defter teslim (?:tarih|sure)/u, degil: /imza|kase|doldur|yaz/u, celiski: true,
    alintilar: [
      ["el-kitabi", "Stajı tamamladıktan sonra en geç iki ay içerisinde Staj Sicil Fişi zarfınız ve Staj Defterini Bölüm Sekreterliğine teslim ediniz."],
      ["basvuru", "Yaz dönemi stajıysa okul başladıktan sonra 1 ay içinde teslim edilir."],
    ] },
  { soru: /defter\S* .*(?:foto|resim|ekran goruntu|kod)/u,
    alintilar: [["el-kitabi", "Staj defteri doldurulurken fotoğraf ve ekran görüntüleri, yazılım kodları vb. kullanılabilir."]] },
  { soru: /defter\S* .*(?:yazi tipi|punto|font)/u,
    alintilar: [["el-kitabi", "Staj defteri doldurulurken 12 punto Arial/Calibri/Tahoma/Timew New Roman yazıtiplerinden biri kullanılmalıdır."]] },
  { soru: /defter\S* .*(?:imza|kase)/u,
    alintilar: [["el-kitabi", "Staj defterinin her bir sayfasının işyeri sorumlusu tarafından imzalanması ve kaşelenmesi gerekmektedir."]] },
  { soru: /(?:kargo|arkadas)\S* .*(?:teslim|gonder|yolla|ver)/u,
    alintilar: [["basvuru", "Elden teslim edilmek kaydıyla bir arkadaş da teslim edebilir; kargo kabul edilmez."]] },
  { soru: /sicil fis\S* .*(?:kim|nasil|nedir|doldur|zarf)/u,
    alintilar: [["basvuru", "Staj sonunda işyeri tarafından doldurulur, yetkili kişi tarafından imzalanır ve kapalı zarf içinde hazırlanır."]] },
  { soru: /(?:hangi|ne) (?:belge|evrak|form)\S*|(?:belge|evrak)\S* (?:neler|nelerdir)/u, degil: /defter|sicil|bitince|sonunda|sonra|teslim|ucret/u,
    alintilar: [
      ["basvuru", "EK-1 Zorunlu Yaz Stajı Kabul Formu hazırlanır."],
      ["el-kitabi", "EK-3 MF_Staj ve Staj Ücretlerine İşsizlik Fonu Katkı Listesi"],
      ["basvuru", "Ücret alınacaksa EK-2 formu hazırlanır."],
    ] },
  { soru: /ucret\S* .*(?:hangi|ek) (?:\S+ )?(?:form|belge|evrak)|ek[- ]?2\S* .*(?:ne zaman|gerek|kim|zorunlu|sart)/u, degil: /yukl/u,
    alintilar: [["basvuru", "EK-2: Staj Ücretlerine İşsizlik Fonu Katkısı Bilgi Formu, ücret alınacaksa işletmeye onaylatılmalıdır."]] },
  { soru: /(?:imza|kase)\S* .*(?:islak|taran|foto|resim|dijital|elektronik|e-imza)|(?:islak|taranmis|dijital|elektronik) (?:imza|kase)/u,
    alintilar: [
      ["basvuru", "Tüm imzalar ıslak imza olmalıdır."],
      ["basvuru", "Taranmış ya da fotoğraf olarak yapıştırılmış imza/kaşe kabul edilmez."],
    ] },
  { soru: /muhendis\S* (?:olma(?:yan|z|sa|dan)|yok|bulunma|sart|zorunlu|gerek)|sorumlu muhendis/u,
    alintilar: [["basvuru", "Sorumlu mühendis bulunmayan işyerlerinde staj yapılamaz."]] },
  { soru: /(?:yazilim|donanim)\S* (?:\S+ ){0,3}(?:gerek|sart|zorunlu)/u,
    alintilar: [["el-kitabi", "Staj yapılacak işyerinde mutlaka yazılım veya donanım alanında Bilgisayar Mühendisliği faaliyeti yürütülmelidir."]] },
  { soru: /(?:firma|sirket|is ?yeri)\S* .*(?:uygun|kim onay|kim karar)|nerede staj yap|hangi (?:firma|sirket|is ?yer)/u,
    alintilar: [
      ["el-kitabi", "Staj yapılacak işyerinde mutlaka yazılım veya donanım alanında Bilgisayar Mühendisliği faaliyeti yürütülmelidir."],
      ["el-kitabi", "İşyerinizin staj yapmaya uygun olup olmadığına karar verme yetkisi staj komisyonuna aittir."],
    ] },
  { soru: /onay\S* .*(?:nereden|nasil|hangi kanal\S*) (?:gel|ulas)/u,
    alintilar: [["basvuru", "Staj Komisyonu tarafından onaylanan belge öğrencinin başvuru sırasında belirttiği e-posta adresine gönderilir."]] },
  { soru: /onay\S* .*(?:gelmedi|gelmezse|cikmadi)/u,
    alintilar: [["el-kitabi", "Eğer stajınızın başlamasına 10 gün kala hala size onay epostası gelmediyse staj komisyonu ile acilen iletişime geçiniz."]] },
  { soru: /(?:onay|sigorta|sgk)\S* (?:\S+ ){0,3}(?:almadan|olmadan|gelmeden|yapilmadan|cikmadan).*basla/u,
    alintilar: [
      ["basvuru", "Komisyon onayı alınmadan staja başlanmamalıdır."],
      ["basvuru", "SGK girişi yapılmadan staja başlanamaz."],
    ] },
  { soru: /(?:pazartesi|hangi gun)\S* .*basla/u,
    alintilar: [["el-kitabi", "Stajlar olağanüstü bir durum yoksa Pazartesi başlamak zorundadır."]] },
  { soru: /(?:bayram|resmi tatil)\S* .*(?:say|dahil|calis)/u,
    alintilar: [["denetim", "Resmî ve dinî bayramlar iş günü sayılmaz."]] },
  { soru: /basvuru\S* (?:ne zaman (?:basl|acil)|hangi tarih)/u, degil: /donem ici|\d/u,
    alintilar: [["basvuru", "Yaz dönemi başvuruları 1 Haziran – 15 Temmuz arasında yapılır."]] },
  { soru: /donem ici\S* .*(?:haftada|kac gun|yapabil)/u,
    alintilar: [["el-kitabi", "Güz ve Bahar dönemi içerisinde haftada en az üç gün staj yapma imkanı bulunmaktadır (Cumartesi dahil olabilir.)"]] },
  { soru: /(?:kacinci|hangi) sinif/u,
    alintilar: [["el-kitabi", "Öğrencilerin 1. stajlarını 2. sınıftan 2. stajlarını ise 3. sınıftan sonra yaz döneminde yapmaları en uygun olan zamandır."]] },
  { soru: /gonullu staj/u,
    alintilar: [["el-kitabi", "Bilgisayar Mühendisliği Bölümünde toplam zorunlu staj süresi 40 iş günüdür, gönüllü staj olanağı bölümümüzde bulunmamaktadır."]] },
  { soru: /\bobs\S* .*(?:ne zaman|gir|yaz|doldur)/u,
    alintilar: [["el-kitabi", "Sigorta belgeniz oluştuktan sonra OBS’de staj kısmına yapılacak stajın bilgileri girilmelidir."]] },
  { soru: /cumartesi\S* .*(?:is gunu|sayil)/u, degil: /\d|belge/u,
    alintilar: [["el-kitabi", "Eğer işletme Cumartesi günleri çalışıyorsa bu gün de iş günü olarak kabul edilir."]] },
  { soru: /toplam kac (?:is )?gun|staj\S* (?:suresi |toplam |en az ){0,2}kac (?:is )?gun|kac (?:is )?gun(?:luk)? staj|staj suresi (?:ne|kac)|kac (?:tane |kez |defa |kere )?staj\b/u,
    degil: /once|sonra|kala|arasi|kisal|uza|hafta|donem ici|cumartesi|defter|\d/u,
    alintilar: [
      ["denetim", "Yaz stajı her zaman 20 iş günüdür."],
      ["el-kitabi", "Balıkesir Üniversitesi Bilgisayar Mühendisliği öğrencileri 20 şer günlük 2 staj yapmak zorundadır."],
    ] },
];

/** Sadeleştirilmiş soruya karşılık gelen ilk kayıt; emin olunmuyorsa `undefined`. */
export function sikSoruBul(sade: string): SikSoru | undefined {
  if (sade.trim().split(/\s+/u).length > EN_COK_KELIME || OZEL_DURUM.test(sade)) return;
  return SIK_SORULAR.find((s) => s.soru.test(sade) && !s.degil?.test(sade));
}
