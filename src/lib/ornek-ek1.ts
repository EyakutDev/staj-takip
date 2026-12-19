/**
 * SENTETİK EK-1 örnekleri. Gerçek öğrenci, firma ya da kişi bilgisi içermez; TC kimlik
 * numaraları yalnızca algoritmaya uyan uydurma numaralardır, telefonlar 0000'lı sahte numaralardır.
 *
 * Her örnek, modelin formdan okuyacağı alan değerlerini (`Ek1Okuma`) ve kural denetiminin
 * bulması beklenen yanlış maddeleri taşır. Hatalı örnekler docs/denetim_kurallari.html'deki
 * yanlış örneklerden türetildi. Denetçi (iş 7) ve arayüz bu örneklerle sınanır.
 */
import type { DenetimBaglami, Ek1Okuma } from "./domain/denetim";

export interface Ek1Ornegi {
  kod: string;
  ad: string;
  /** Örnekte bilerek yapılan hata ve kural belgesindeki karşılığı. */
  aciklama: string;
  okuma: Ek1Okuma;
  baglam: DenetimBaglami;
  /** Kural denetiminin "yanlış" bulması gereken maddeler. */
  yanlisMaddeler: number[];
  /** "Belirsiz" kalması gereken maddeler. */
  belirsizMaddeler?: number[];
}

/** Kurallara tam uyan sentetik bir EK-1 (2026 yazı). */
export const DOGRU_EK1: Ek1Okuma = {
  ogrenciNo: "202313709012",
  adSoyad: "Elif Kaya",
  tcKimlik: "10000000146",
  ogrenciEposta: "elif.kaya@ogr.ornek.edu.tr",
  ogrenciTelefon: "0500 000 00 01",
  firmaAdi: "Kuzey Yazılım A.Ş.",
  faaliyetAlani: "Kurumsal yazılım geliştirme",
  firmaTelefon: "0266 000 00 10",
  firmaEposta: "ik@kuzeyyazilim.ornek",
  calisanSayisi: "45",
  muhendisSayisi: "12 (10 Bilgisayar, 2 Elektronik)",
  yurtDisi: "H",
  baslangic: "03.08.2026",
  bitis: "28.08.2026",
  cumartesi: "H",
  ucret: "E",
  yetkiliAdSoyad: "H. Alper Yılmaz",
  yetkiliUnvan: "Yazılım Geliştirme Müdürü",
  yetkiliEposta: "alper.yilmaz@kuzeyyazilim.ornek",
  yetkiliTelefon: "0266 000 00 11",
  onayTarihi: "08.07.2026",
  gunSayisi: "20",
  baslikKutusu: {
    dokumanNo: "KDYS.FR.0296",
    ilkYayinTarihi: "19.03.2025",
    revizyonTarihi: "08.07.2026",
    revizyonNo: "01",
    sayfaNo: "1/1",
  },
};

const BAGLAM_2026: DenetimBaglami = { yuklemeTarihi: "2026-07-10" };

const ornek = (
  kod: string,
  ad: string,
  aciklama: string,
  degisiklik: Partial<Ek1Okuma>,
  yanlisMaddeler: number[],
  baglam: DenetimBaglami = BAGLAM_2026,
  belirsizMaddeler?: number[],
): Ek1Ornegi => ({ kod, ad, aciklama, okuma: { ...DOGRU_EK1, ...degisiklik }, baglam, yanlisMaddeler, belirsizMaddeler });

export const EK1_ORNEKLERI: Ek1Ornegi[] = [
  ornek("S00", "Kurallara uyan form", "Hata yok; bütün kural maddeleri doğru.", {}, []),
  ornek(
    "S01",
    "Yabancı uyruklu, uyruk yok",
    "TC kimlik no 99 ile başlıyor, uyruk yazılmamış (md. 3, kural belgesi Örnek 01).",
    { adSoyad: "Aras Mammadov", tcKimlik: "99100000188" },
    [3],
  ),
  ornek(
    "S02",
    "Öğrenci telefonu yok",
    "Yalnızca e-posta yazılmış, telefon boş (md. 4, Örnek 03 ve 16).",
    { ogrenciTelefon: "" },
    [4],
  ),
  ornek(
    "S03",
    "Kısa firma numarası, firma e-postası yok",
    "Firma telefonu kısa numara (md. 7, Örnek 06); firma e-postası boş, kaşe yok (md. 8, Örnek 11).",
    { firmaTelefon: "612 1400", firmaEposta: "—" },
    [7, 8],
  ),
  ornek(
    "S04",
    "Kaşe istisnası",
    "Firma telefonu ve e-postası boş ama kaşede yazıyor; yetkili telefonu dahili numara. Hata yok.",
    { firmaTelefon: "", firmaEposta: "", firmaKasesi: { telefon: true, eposta: true }, yetkiliTelefon: "10116" },
    [],
  ),
  ornek(
    "S05",
    "E/H alanları boş",
    "Yurt dışı alanında yalnızca \"—\" (Örnek 10), ücret alanı boş (md. 11, 14).",
    { yurtDisi: "—", ucret: "" },
    [11, 14],
  ),
  ornek(
    "S06",
    "25 iş günü",
    "20.07–21.08.2026 arası 25 iş günü, formda 20 gün yazıyor (md. 26, Örnek 19).",
    { baslangic: "20.07.2026", bitis: "21.08.2026", onayTarihi: "20.06.2026" },
    [26],
    { yuklemeTarihi: "2026-06-25" },
  ),
  ornek(
    "S07",
    "Güz yarıyılına taşan staj",
    "21.09–13.10.2026 hem 17 iş günü hem 14.09.2026'da başlayan güz yarıyılıyla çakışıyor (md. 26, Örnek 01).",
    { baslangic: "21.09.2026", bitis: "13.10.2026" },
    [26],
    { yuklemeTarihi: "2026-08-20" },
  ),
  ornek(
    "S08",
    "Başlık kutusuna elle tarih",
    "Revizyon No 00 iken Revizyon Tarihi elle 14/07/2026 yazılmış (md. 25, Örnek 02).",
    {
      baslikKutusu: {
        dokumanNo: "KDYS.FR.0296",
        ilkYayinTarihi: "19.03.2025",
        revizyonTarihi: "14/07/2026",
        revizyonNo: "00",
        sayfaNo: "1/1",
      },
    },
    [25],
  ),
  ornek(
    "S09",
    "Geç teslim",
    "Belge staj başlangıcından 10 gün önce yüklendi; en az 20 gün olmalı (md. 21).",
    { onayTarihi: "20.07.2026" },
    [21],
    { yuklemeTarihi: "2026-07-24" },
  ),
  ornek(
    "S10",
    "Yetkili bilgileri eksik",
    "Yetkili telefonu yalnızca dahili numara ve firma numarası yok; yetkili e-postası boş, kaşede de yok (md. 7, 17, 18).",
    { firmaTelefon: "", yetkiliTelefon: "10116", yetkiliEposta: "" },
    [7, 17, 18],
  ),
  ornek(
    "S11",
    "Biçim hataları",
    "Öğrenci no 11 hane (md. 1), ad tek sözcük (md. 2), tarih takvimde yok (md. 12, 26).",
    { ogrenciNo: "20231370901", adSoyad: "Elif", bitis: "31.08.2026x" },
    [1, 2, 12, 26],
  ),
  ornek(
    "S12",
    "2027 yazı",
    "05.07–02.08.2027 tam 20 iş günü; 2027-28 güz takvimi yayımlanmadığı için md. 26 belirsiz.",
    { baslangic: "05.07.2027", bitis: "02.08.2027", onayTarihi: "01.06.2027" },
    [],
    { yuklemeTarihi: "2027-06-01" },
    [26],
  ),
];
