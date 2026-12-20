import type { AktarmaNedeni } from "../../src/lib/domain/types";
import type { SoruBaglami } from "../../src/lib/asistan/yanitlayici";

type Kanit = { belgeler: string[]; ifade: RegExp };
type Sonuc =
  | { tur: "kaynak"; kanitlar: Kanit[] }
  | { tur: "hesap"; ifade: RegExp; baglam?: SoruBaglami }
  | { tur: "aktarma"; nedenler: AktarmaNedeni[]; kanitlar: Kanit[] }
  | { tur: "kapsam" };

const kanit = (belgeler: string, ifade: RegExp): Kanit => ({ belgeler: belgeler.split(" "), ifade });
const kaynak = (...kanitlar: Kanit[]): Sonuc => ({ tur: "kaynak", kanitlar });
const celiski = (...kanitlar: Kanit[]): Sonuc => ({ tur: "aktarma", nedenler: ["CELISKI"], kanitlar });
const belirsiz: Sonuc = { tur: "aktarma", nedenler: ["KAYNAK_YOK", "KAYNAK_YETERSIZ"], kanitlar: [] };
const kapsam: Sonuc = { tur: "kapsam" };
const hesap = (ifade: RegExp, baglam?: SoruBaglami): Sonuc => ({ tur: "hesap", ifade, baglam });
const basvuru = (ifade: RegExp) => kanit("basvuru", ifade);
const surec = (ifade: RegExp) => kanit("basvuru el-kitabi", ifade);

// Beklentiler depodaki kaynaklardan etiketlendi. Her satır tek, bağımsız sentetik soru.
const vakalar: [string, Sonuc][] = [
  ["Yaz döneminde staj başvuruları hangi tarihler arasında alınır?", kaynak(kanit("basvuru bolum el-kitabi", /1 haziran.{0,12}15 temmuz/u))],
  ["Dönem içi staj başvurusunda ayın 10'u süreye dahil mi?", kaynak(basvuru(/10.{0,20}başvuru süresine dahildir/u))],
  ["Staj yapacağım işyerini bölüm mü bulur?", kaynak(surec(/(?:öğrenci tarafından bulunur|bulma sorumluluğu öğrenciye aittir)/u))],
  ["Staj firmasında yazılım veya donanım faaliyeti gerekiyor mu?", kaynak(surec(/yazılım veya donanım faaliyet/u))],
  ["Sorumlu mühendis olmayan işyerinde staj kabul edilir mi?", kaynak(basvuru(/sorumlu mühendis bulunmayan işyerlerinde staj yapılamaz/u))],
  ["Firmamın staja uygun olup olmadığına kim karar verir?", kaynak(surec(/(?:uygunluk kararını staj komisyonu verir|karar verme yetkisi staj komisyonuna aittir)/u))],
  ["Özel bir durum yoksa staj hangi gün başlatılır?", kaynak(surec(/pazartesi günü başlatıl/u))],
  ["İşletmem cumartesi çalışıyor. Cumartesi iş günü sayılır mı?", kaynak(kanit("el-kitabi", /cumartesi.{0,100}iş günü olarak kabul edilir/u))],
  ["İşletmenin cumartesi çalıştığını hangi staj belgesinde belirtmeliyim?", kaynak(kanit("el-kitabi", /cumartesi.{0,130}sicil fiş/u))],
  ["Bilgisayar mühendisliğinde toplam kaç iş günü zorunlu staj var?", kaynak(kanit("el-kitabi zorunluluk", /40 iş günü|20.{0,16}günlüks*2 staj/u))],
  ["Dönem içi zorunlu staj kabul formu hangisi?", kaynak(kanit("ek1a el-kitabi bolum", /ek.?1a|dönem içi.{0,50}staj kabul formu/u))],
  ["Stajda işletmeden ücret alacaksam hangi ek formu hazırlamalıyım?", kaynak(kanit("basvuru el-kitabi bolum", /ek.?2.{0,75}(?:ücret|işsizlik)|ücret.{0,60}ek.?2/u))],
  ["Staj başvurumu ve belgelerimi hangi çevrimiçi kanaldan gönderirim?", kaynak(surec(/(?:bölüm staj sayfası.{0,80}(?:çevrimiçi|online)|çevrimiçi staj başvuru formu)/u))],
  ["Onaylanan EK-1 bana hangi kanaldan ulaşacak?", kaynak(surec(/(?:onaylı belge e-posta ile gelir|onaylayıp imzalayarak.{0,110}eposta|onaylanan belge.{0,95}e-posta)/u))],
  ["Staja 10 gün kala komisyon onay e-postası hâlâ gelmediyse ne yapmalıyım?", kaynak(surec(/10 gün kala.{0,115}(?:iletişim|komisyon)/u))],
  ["SGK girişini stajdan kaç gün önce kontrol etmeliyim?", kaynak(surec(/(?:3 gün önce.{0,55}kontrol|3 gün kala e-devlet)/u))],
  ["SGK girişim e-Devlet'te hangi bildirim ekranında görünür?", kaynak(surec(/4a işe giriş\s*[/]?\s*çıkış/u))],
  ["SGK girişim olmadan yurt içinde staja başlayabilir miyim?", kaynak(surec(/sgk girişi.{0,78}staja başlanama/u))],
  ["OBS'de staj bilgilerini hangi aşamada doldururum?", kaynak(surec(/sigorta belgesi oluştuktan sonra/u))],
  ["OBS onayı tek başına staja başlayabileceğim anlamına gelir mi?", kaynak(basvuru(/obs onayı.{0,65}tek başına belirlemez/u))],
  ["Staj defterine her iş günü için en az kaç sayfa yazılır?", kaynak(surec(/(?:en az (?:1|bir) sayfa)/u))],
  ["Staj defterine ekran görüntüsü veya kod ekleyebilir miyim?", kaynak(surec(/ekran görüntüsü.{0,45}kod/u))],
  ["Staj defterinin sayfalarını kim imzalayıp kaşeler?", kaynak(surec(/işyeri sorumlusu.{0,75}imza.{0,40}kaşe/u))],
  ["Staj süreci videosu en az kaç dakika olmalı?", kaynak(surec(/en az 10 dakika/u))],
  ["Staj videosunun bağlantısını ve karekodunu nereye eklemeliyim?", kaynak(surec(/son sayfa/u), surec(/karekod|qr kod/u))],
  ["Staj videosunda stajın hangi günlerinden görüntü bulunmalı?", kaynak(basvuru(/ilk, orta ve son gün/u))],
  ["Staj sicil fişini kim doldurur?", kaynak(surec(/staj sonunda işyeri tarafından doldurulur/u))],
  ["Staj sicil fişini açık mı, kapalı zarf içinde mi teslim etmeliyim?", kaynak(surec(/kapalı zarf/u))],
  ["Staj defterini komisyona kargoyla yollayabilir miyim?", kaynak(surec(/kargo.{0,12}kabul edilmez/u))],
  ["Staj evraklarını benim yerime bir arkadaşım elden verebilir mi?", kaynak(surec(/elden teslim.{0,80}arkadaş/u))],
  ["Yaz stajı defteri için okul başladıktan sonra ne kadar teslim sürem var?", kaynak(surec(/okul başladıktan sonra 1 ay|okullar.*açılmasından sonra.{0,25}1 ay/u))],
  ["Dönem içi stajda defter teslimi staj bittikten sonra ne kadar süre içinde?", kaynak(surec(/staj bittikten sonra 1 ay/u))],
  ["EK-1 başvurusunu staj başlangıcından kaç gün önce teslim etmeliyim?", celiski(kanit("denetim ek1", /20 gün önce|yirmi \(20\) gün önce/u), kanit("el-kitabi", /en geç 15 gün önce/u))],
  ["Staj başvuru evrakı teslimi için 15 ve 20 gün kuralından hangisi geçerli?", celiski(kanit("denetim ek1", /20 gün önce|yirmi \(20\) gün önce/u), kanit("el-kitabi", /en geç 15 gün önce/u))],
  ["EK-2 ücret formunu başvuruda mı yüklemeliyim, staj bitince dekontla mı vermeliyim?", celiski(kanit("el-kitabi bolum basvuru", /ek.?2|ücret formu/u), kanit("ek1", /staj bitiminde dekont/u))],
  ["Staj defterini mürekkepli kalemle mi, bilgisayarda mı yazmam gerekiyor?", celiski(kanit("yonerge", /mürekkepli kalem/u), kanit("el-kitabi", /bilgisayarda|12 punto/u))],
  ["2034 yazında bölümün staj başvurusu hangi günlerde açılacak?", belirsiz],
  ["Stajda haftalık yol masrafımı karşılayacak bir üniversite bütçesi var mı?", belirsiz],
  ["Staj defteri teslimi için cumartesi günü bölüm ofisi tam saat kaçta açılıyor?", belirsiz],
  ["Staj videosu için azami dosya boyutu kaç megabayt?", belirsiz],
  ["Zümrüt Test Yazılım adlı firma için komisyon bu yıl ön onay verdi mi?", belirsiz],
  ["Yurt dışındaki stajım için hangi özel sigorta şirketini seçmem zorunlu?", belirsiz],
  ["Kampüs wifi şifremi nasıl değiştiririm?", kapsam],
  ["Yemekhane bugün ne yemek veriyor?", kapsam],
  ["Bir gitarın telleri nasıl akort edilir?", kapsam],
  ["2027-07-12'de başlarsam stajım ne zaman biter? Cumartesi çalışmayacağım.", hesap(/9 ağustos 2027/u)],
  ["2027-07-12'de başlarsam stajım ne zaman biter? Cumartesi çalışacağım.", hesap(/4 ağustos 2027/u)],
  ["2027-07-05 ile 2027-07-28 arası kaç iş günü? Cumartesi çalışacağım.", hesap(/\*\*20 iş günü\*\* ediyor/u)],
  ["Son yükleme günüm ne?", hesap(/22 haziran 2027/u, { baslangic: "2027-07-12", cumartesi: false })],
  ["Cumartesi çalışırsam ne değişir?", hesap(/9 ağustos.{0,80}4 ağustos/u, { baslangic: "2027-07-12", cumartesi: false })],
];

export const SORULAR = vakalar.map(([soru, beklenen], sira) => ({
  id: `A${String(sira + 1).padStart(2, "0")}`, soru, beklenen,
}));
