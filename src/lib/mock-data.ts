/**
 * SENTETİK örnek veri. Gerçek öğrenci veya firma bilgisi içermez: numaralar ve TC kimlik
 * numaraları uydurmadır (algoritmaya uyar), telefonlar 0000'lı, e-postalar ".ornek" alan adlıdır.
 * Veritabanı bağlanınca bu dosya seed betiğine dönüşecek.
 *
 * Başvuru formlarının kontrolleri elle yazılmaz: EK-1 okuması kural denetiminden
 * (`ek1KuralDenetimi`) geçirilir; yalnızca model maddeleri (0, 9, 10, 19, 20, 22) burada verilir.
 */
import { ek1KuralDenetimi, kontrolMaddelerineCevir, maddeKimligi, type Ek1Okuma } from "./domain/denetim";
import type {
  Basvuru,
  Belge,
  BekleyenSoru,
  Bildirim,
  IslemKaydi,
  KontrolMaddesi,
  Ogrenci,
  SigortaGonderimi,
} from "./domain/types";
import { DOGRU_EK1 } from "./ornek-ek1";

const ogrenciler: Ogrenci[] = [
  { id: "o1", ad: "Elif", soyad: "Kaya", numara: "202313709012", eposta: "elif.kaya@ogr.ornek.edu.tr", telefon: "0500 000 00 01", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o2", ad: "Mert", soyad: "Yılmaz", numara: "202313709027", eposta: "mert.yilmaz@ogr.ornek.edu.tr", telefon: "0500 000 00 02", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o3", ad: "Zeynep", soyad: "Arslan", numara: "202313709033", eposta: "zeynep.arslan@ogr.ornek.edu.tr", telefon: "0500 000 00 03", danisman: "Doç. Dr. B. Şahin" },
  { id: "o4", ad: "Can", soyad: "Öztürk", numara: "202313709048", eposta: "can.ozturk@ogr.ornek.edu.tr", telefon: "0500 000 00 04", danisman: "Doç. Dr. B. Şahin" },
  { id: "o5", ad: "Ayşe", soyad: "Çelik", numara: "202313709051", eposta: "ayse.celik@ogr.ornek.edu.tr", telefon: "0500 000 00 05", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o6", ad: "Burak", soyad: "Koç", numara: "202313709064", eposta: "burak.koc@ogr.ornek.edu.tr", telefon: "0500 000 00 06", danisman: "Doç. Dr. B. Şahin" },
  { id: "o7", ad: "Deniz", soyad: "Aydın", numara: "202213709079", eposta: "deniz.aydin@ogr.ornek.edu.tr", telefon: "0500 000 00 07", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o8", ad: "Selin", soyad: "Güler", numara: "202213709082", eposta: "selin.guler@ogr.ornek.edu.tr", telefon: "0500 000 00 08", danisman: "Doç. Dr. B. Şahin" },
  { id: "o9", ad: "Kerem", soyad: "Polat", numara: "202313709095", eposta: "kerem.polat@ogr.ornek.edu.tr", telefon: "0500 000 00 09", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o10", ad: "Duru", soyad: "Yalçın", numara: "202313709103", eposta: "duru.yalcin@ogr.ornek.edu.tr", telefon: "0500 000 00 10", danisman: "Doç. Dr. B. Şahin" },
];

const TC = ["10000000146", "10000000214", "10000000382", "10000000450", "10000000528", "10000000696", "10000000764", "10000000832", "10000000900", "10000001068"];

interface Firma {
  ad: string;
  sehir: string;
  alan: string;
  telefon: string;
  eposta: string;
  yetkili: string;
  unvan: string;
  yetkiliEposta: string;
  yetkiliTelefon: string;
  /** Md. 9 ve 10: formlarda yazan çalışan ve mühendis sayısı. */
  calisanSayisi: string;
  muhendisSayisi: string;
}

const firmalar: Firma[] = [
  { ad: "Kuzey Yazılım A.Ş.", sehir: "Balıkesir", alan: "Kurumsal yazılım geliştirme", telefon: "0266 000 00 10", eposta: "ik@kuzeyyazilim.ornek", yetkili: "H. Alper Yılmaz", unvan: "Yazılım Geliştirme Müdürü", yetkiliEposta: "alper.yilmaz@kuzeyyazilim.ornek", yetkiliTelefon: "0266 000 00 11", calisanSayisi: "45", muhendisSayisi: "12 (10 Bilgisayar, 2 Elektronik)" },
  { ad: "Ege Veri Teknolojileri Ltd. Şti.", sehir: "İzmir", alan: "Veri analitiği", telefon: "0232 000 00 20", eposta: "staj@egeveri.ornek", yetkili: "Gül Ertan", unvan: "İnsan Kaynakları Uzmanı", yetkiliEposta: "gul.ertan@egeveri.ornek", yetkiliTelefon: "0232 000 00 21", calisanSayisi: "28", muhendisSayisi: "9 (7 Bilgisayar, 2 Endüstri)" },
  { ad: "Marmara Bulut Bilişim A.Ş.", sehir: "İstanbul", alan: "Bulut altyapı hizmetleri", telefon: "0850 000 00 30", eposta: "info@marmarabulut.ornek", yetkili: "Dr. Kerem Aksoy", unvan: "Teknik Direktör", yetkiliEposta: "kerem.aksoy@marmarabulut.ornek", yetkiliTelefon: "0216 000 00 31", calisanSayisi: "120", muhendisSayisi: "40 (34 Bilgisayar, 6 Elektrik-Elektronik)" },
  { ad: "Anadolu Gömülü Sistemler Ltd. Şti.", sehir: "Ankara", alan: "Gömülü yazılım", telefon: "0312 000 00 40", eposta: "iletisim@anadolugomulu.ornek", yetkili: "Serap Duman", unvan: "Ar-Ge Müdürü", yetkiliEposta: "serap.duman@anadolugomulu.ornek", yetkiliTelefon: "0312 000 00 41", calisanSayisi: "36", muhendisSayisi: "14 (8 Elektronik, 6 Bilgisayar)" },
  { ad: "Körfez Siber Güvenlik A.Ş.", sehir: "Kocaeli", alan: "Siber güvenlik", telefon: "0262 000 00 50", eposta: "ik@korfezsiber.ornek", yetkili: "Onur Taş", unvan: "Güvenlik Operasyonları Müdürü", yetkiliEposta: "onur.tas@korfezsiber.ornek", yetkiliTelefon: "0262 000 00 51", calisanSayisi: "52", muhendisSayisi: "18 (15 Bilgisayar, 3 Elektronik)" },
  { ad: "Kazdağı Oyun Stüdyosu Ltd. Şti.", sehir: "Balıkesir", alan: "Oyun geliştirme", telefon: "0266 000 00 60", eposta: "studio@kazdagioyun.ornek", yetkili: "Ece Bulut", unvan: "Proje Yöneticisi", yetkiliEposta: "ece.bulut@kazdagioyun.ornek", yetkiliTelefon: "0266 000 00 61", calisanSayisi: "15", muhendisSayisi: "6 (6 Bilgisayar)" },
  { ad: "Trakya Robotik A.Ş.", sehir: "Edirne", alan: "Endüstriyel robot yazılımı", telefon: "0284 000 00 70", eposta: "ik@trakyarobotik.ornek", yetkili: "Mete Kalkan", unvan: "Yazılım Ekip Lideri", yetkiliEposta: "mete.kalkan@trakyarobotik.ornek", yetkiliTelefon: "0284 000 00 71", calisanSayisi: "24", muhendisSayisi: "8 (5 Bilgisayar, 3 Mekatronik)" },
];

const isoTr = (iso: string) => iso.split("-").reverse().join(".");

/** Öğrenci ve firmadan EK-1 okuması üretir; `degisiklik` bilerek yapılan hataları ekler. */
function ek1(oi: number, f: Firma, baslangic: string, bitis: string, ucretli: boolean, onay: string, degisiklik: Partial<Ek1Okuma> = {}): Ek1Okuma {
  const o = ogrenciler[oi];
  return {
    ...DOGRU_EK1,
    ogrenciNo: o.numara,
    adSoyad: `${o.ad} ${o.soyad}`,
    tcKimlik: TC[oi],
    ogrenciEposta: o.eposta,
    ogrenciTelefon: o.telefon,
    firmaAdi: f.ad,
    faaliyetAlani: f.alan,
    firmaTelefon: f.telefon,
    firmaEposta: f.eposta,
    yetkiliAdSoyad: f.yetkili,
    yetkiliUnvan: f.unvan,
    yetkiliEposta: f.yetkiliEposta,
    yetkiliTelefon: f.yetkiliTelefon,
    calisanSayisi: f.calisanSayisi,
    muhendisSayisi: f.muhendisSayisi,
    baslangic: isoTr(baslangic),
    bitis: isoTr(bitis),
    ucret: ucretli ? "E" : "H",
    onayTarihi: isoTr(onay),
    ...degisiklik,
  };
}

/** Model maddeleri (0, 9, 10, 19, 20, 22). Varsayılan: hepsi doğru. */
function modelMaddeleri(ozel: Partial<Record<number, Partial<KontrolMaddesi>>> = {}): KontrolMaddesi[] {
  const temel: [number, string][] = [
    [0, "Belge türü"],
    [9, "Çalışan sayısı"],
    [10, "Mühendis sayısı"],
    [19, "Kaşe"],
    [20, "Yetkili imzası"],
    [22, "Öğrenci imzası"],
  ];
  return temel.map(([madde, baslik]) => ({
    id: maddeKimligi(madde),
    baslik: `${madde}. ${baslik}`,
    sonuc: "TAMAM",
    kaynak: "YAPAY_ZEKA",
    ...ozel[madde],
  }));
}

/** EK-1 kontrolleri: kural denetimi + model maddeleri. */
function ek1Kontrolleri(okuma: Ek1Okuma, yuklemeTarihi: string, model: Partial<Record<number, Partial<KontrolMaddesi>>> = {}) {
  return kontrolMaddelerineCevir(ek1KuralDenetimi(okuma, { yuklemeTarihi }), modelMaddeleri(model));
}

function belge(
  id: string,
  tur: Belge["tur"],
  durum: Belge["durum"],
  kontroller: KontrolMaddesi[] = [],
  surumSayisi = 1,
  komisyonNotu?: string,
): Belge {
  return {
    id,
    tur,
    durum,
    kontroller,
    komisyonNotu,
    surumler: Array.from({ length: surumSayisi }, (_, i) => ({
      surum: i + 1,
      dosyaAdi: `${tur.toLowerCase()}_v${i + 1}.pdf`,
      yuklenmeTarihi: `2026-12-${String(8 + i * 3).padStart(2, "0")}T10:${10 + i}:00`,
      sayfaSayisi: tur === "STAJ_DEFTERI" ? 20 : tur === "BASVURU_EXCEL" ? 1 : 2,
    })),
  };
}

// Her EK-1 okuması bir kez üretilir; hem görüntüleyici (`ek1`) hem denetim aynı değeri kullanır.
const OKUMA_1042 = ek1(0, firmalar[0], "2027-07-05", "2027-08-02", true, "2026-12-07", { yetkiliEposta: "" });
const OKUMA_1043 = ek1(1, firmalar[1], "2027-07-12", "2027-08-09", false, "2026-12-12");
const OKUMA_1044 = ek1(2, firmalar[2], "2027-07-01", "2027-07-21", false, "2026-12-04", {
  baslikKutusu: { ...DOGRU_EK1.baslikKutusu!, revizyonNo: "00", revizyonTarihi: "14/07/2026" },
});
const OKUMA_1048 = ek1(8, firmalar[0], "2027-07-05", "2027-08-02", false, "2026-12-14", { calisanSayisi: "50'den fazla" });
const OKUMA_1049 = ek1(9, firmalar[6], "2027-07-19", "2027-08-13", true, "2026-12-15", { yetkiliUnvan: "" });

export const basvurular: Basvuru[] = [
  {
    id: "b-1042",
    ogrenci: ogrenciler[0],
    donem: "2027 Yaz",
    firma: firmalar[0].ad,
    firmaSehir: firmalar[0].sehir,
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: true,
    durum: "INCELENIYOR",
    ek1: OKUMA_1042,
    ogrenciAciklamasi:
      "Firma yetkilisinin imzası kaşenin üzerinde kaldı. Yetkilinin e-postası kaşede yok, firmaya sordum.",
    belgeler: [
      belge("d1", "BASVURU_FORMU", "INCELEMEDE", ek1Kontrolleri(
        OKUMA_1042,
        "2026-12-08",
        {
          20: { sonuc: "OKUNAMADI", aciklama: "İmza kaşe ile çakışıyor; imza ayırt edilemedi." },
          19: { sonuc: "UYARI", aciklama: "Kaşe silik; firma adı kısmen okunuyor." },
        },
      )),
      belge("d2", "BASVURU_EXCEL", "INCELEMEDE", [
        { id: "x1", baslik: "Zorunlu sütunlar dolu", sonuc: "TAMAM", kaynak: "KURAL" },
        { id: "x2", baslik: "Formla tutarlı (tarih, firma)", sonuc: "TAMAM", kaynak: "KURAL" },
      ]),
      belge("d3", "EK2_UCRET_FORMU", "INCELEMEDE", [
        { id: "e1", baslik: "Ücret bilgisi dolu", sonuc: "TAMAM", kaynak: "KURAL" },
        { id: "e2", baslik: "Firma imzası", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
      ]),
    ],
    gecmis: [
      { tarih: "2026-12-08T10:12:00", kullanici: "Elif Kaya", islem: "Başvuru oluşturuldu" },
      { tarih: "2026-12-08T10:20:00", kullanici: "Sistem", islem: "Ön kontrol", detay: "1 eksik, 1 okunamayan, 2 uyarı" },
      { tarih: "2026-12-08T10:22:00", kullanici: "Elif Kaya", islem: "Yine de gönderildi", detay: "Öğrenci açıklama ekledi" },
      { tarih: "2026-12-14T09:05:00", kullanici: "Komisyon · H. Güneş", islem: "İncelemeye alındı" },
    ],
    guncellenme: "2026-12-14T09:05:00",
  },
  {
    id: "b-1043",
    ogrenci: ogrenciler[1],
    donem: "2027 Yaz",
    firma: firmalar[1].ad,
    firmaSehir: firmalar[1].sehir,
    baslangic: "2027-07-12",
    bitis: "2027-08-09",
    ucretli: false,
    durum: "GONDERILDI",
    ek1: OKUMA_1043,
    belgeler: [
      belge("d4", "BASVURU_FORMU", "INCELEMEDE", ek1Kontrolleri(
        OKUMA_1043,
        "2026-12-13",
      )),
      belge("d5", "BASVURU_EXCEL", "INCELEMEDE", [
        { id: "x1", baslik: "Zorunlu sütunlar dolu", sonuc: "TAMAM", kaynak: "KURAL" },
      ]),
    ],
    gecmis: [{ tarih: "2026-12-13T14:40:00", kullanici: "Mert Yılmaz", islem: "Başvuru gönderildi" }],
    guncellenme: "2026-12-13T14:40:00",
  },
  {
    id: "b-1044",
    ogrenci: ogrenciler[2],
    donem: "2027 Yaz",
    firma: firmalar[2].ad,
    firmaSehir: firmalar[2].sehir,
    baslangic: "2027-07-01",
    bitis: "2027-07-21",
    ucretli: false,
    durum: "DUZELTME_BEKLIYOR",
    ek1: OKUMA_1044,
    belgeler: [
      belge(
        "d6",
        "BASVURU_FORMU",
        "DUZELTME",
        ek1Kontrolleri(OKUMA_1044, "2026-12-05"),
        1,
        "Lütfen güncel formu (Rev 01) indirin. Staj tam 20 iş günü olmalı ve bahar bütünlemesinden sonra (en erken 03.07.2027) başlamalı.",
      ),
      belge("d7", "BASVURU_EXCEL", "KABUL"),
    ],
    gecmis: [
      { tarih: "2026-12-05T11:00:00", kullanici: "Zeynep Arslan", islem: "Başvuru gönderildi" },
      { tarih: "2026-12-09T16:30:00", kullanici: "Komisyon · H. Güneş", islem: "Düzeltmeye gönderildi", detay: "Başlık kutusu, iş günü, takvim" },
    ],
    guncellenme: "2026-12-09T16:30:00",
  },
  ...[3, 4, 5].map((i, n): Basvuru => {
    const okuma = ek1(i, firmalar[3 + n], "2027-07-05", "2027-08-02", n === 1, "2026-12-01");
    return {
    id: `b-10${45 + n}`,
    ogrenci: ogrenciler[i],
    donem: "2027 Yaz",
    firma: firmalar[3 + n].ad,
    firmaSehir: firmalar[3 + n].sehir,
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: n === 1,
    durum: "ONAYLANDI",
    ek1: okuma,
    belgeler: [
      belge(`d${10 + n}a`, "BASVURU_FORMU", "KABUL", ek1Kontrolleri(okuma, "2026-12-02")),
      belge(`d${10 + n}b`, "BASVURU_EXCEL", "KABUL"),
    ],
    gecmis: [
      { tarih: "2026-12-02T10:00:00", kullanici: ogrenciler[i].ad + " " + ogrenciler[i].soyad, islem: "Başvuru gönderildi" },
      { tarih: "2026-12-10T13:00:00", kullanici: "Komisyon · H. Güneş", islem: "Onaylandı" },
    ],
    guncellenme: "2026-12-10T13:00:00",
    };
  }),
  {
    id: "b-0981",
    ogrenci: ogrenciler[6],
    donem: "2026 Yaz",
    firma: firmalar[0].ad,
    firmaSehir: firmalar[0].sehir,
    baslangic: "2026-08-03",
    bitis: "2026-08-28",
    ucretli: false,
    durum: "STAJ_SONU_INCELEME",
    belgeler: [
      belge("d20", "STAJ_DEFTERI", "INCELEMEDE", [
        { id: "s1", baslik: "Tüm sayfalar okunabilir", sonuc: "UYARI", aciklama: "Sayfa 7 ve 14 bulanık tarama.", kaynak: "YAPAY_ZEKA" },
        { id: "s2", baslik: "Her sayfada firma onayı", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
        { id: "s3", baslik: "Gün sayısı yönergeye uygun", sonuc: "TAMAM", kaynak: "KURAL" },
      ]),
      belge("d21", "SICIL_FISI", "INCELEMEDE", [
        { id: "f1", baslik: "Mühürlü zarfla elden teslim alındı", sonuc: "TAMAM", aciklama: "11.12.2026 · H. Güneş", kaynak: "INSAN" },
      ]),
    ],
    gecmis: [{ tarih: "2026-12-11T09:00:00", kullanici: "Deniz Aydın", islem: "Staj defteri yüklendi" }],
    guncellenme: "2026-12-11T09:00:00",
  },
  {
    id: "b-0975",
    ogrenci: ogrenciler[7],
    donem: "2026 Yaz",
    firma: firmalar[1].ad,
    firmaSehir: firmalar[1].sehir,
    baslangic: "2026-07-20",
    bitis: "2026-08-14",
    ucretli: true,
    durum: "TAMAMLANDI",
    belgeler: [belge("d30", "STAJ_DEFTERI", "KABUL"), belge("d31", "SICIL_FISI", "KABUL")],
    gecmis: [{ tarih: "2026-12-03T15:00:00", kullanici: "Komisyon · H. Güneş", islem: "Danışman listesine aktarıldı" }],
    guncellenme: "2026-12-03T15:00:00",
  },
  {
    // İkinci sürüm: ilk formda mühendis sayısı boştu; çalışan sayısı kesin değil.
    id: "b-1048",
    ogrenci: ogrenciler[8],
    donem: "2027 Yaz",
    firma: firmalar[0].ad,
    firmaSehir: firmalar[0].sehir,
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: false,
    durum: "GONDERILDI",
    ek1: OKUMA_1048,
    belgeler: [
      {
        ...belge("d40", "BASVURU_FORMU", "INCELEMEDE", ek1Kontrolleri(OKUMA_1048, "2026-12-15", {
          9: { sonuc: "UYARI", aciklama: "Kural sıfırdan büyük bir sayı istiyor. Yazılan değer kesin bir sayı değil, ama bir alt sınır veriyor." },
        }), 2),
        degisiklikler: [{ madde: 10, alan: "Mühendis sayısı", eski: "", yeni: firmalar[0].muhendisSayisi }],
      },
      belge("d41", "BASVURU_EXCEL", "INCELEMEDE", [
        { id: "x1", baslik: "Zorunlu sütunlar dolu", sonuc: "TAMAM", kaynak: "KURAL" },
      ]),
    ],
    gecmis: [
      { tarih: "2026-12-08T11:30:00", kullanici: "Kerem Polat", islem: "Başvuru gönderildi" },
      { tarih: "2026-12-10T10:00:00", kullanici: "Komisyon · H. Güneş", islem: "Düzeltmeye gönderildi", detay: "Md. 10 mühendis sayısı boş" },
      { tarih: "2026-12-15T09:40:00", kullanici: "Kerem Polat", islem: "Düzeltilmiş belgeler gönderildi", detay: "EK-1 v2" },
    ],
    guncellenme: "2026-12-15T09:40:00",
  },
  {
    // Firma daha önce hiç öğrenci almamış ("ilk kez"); yetkilinin unvanı boş.
    id: "b-1049",
    ogrenci: ogrenciler[9],
    donem: "2027 Yaz",
    firma: firmalar[6].ad,
    firmaSehir: firmalar[6].sehir,
    baslangic: "2027-07-19",
    bitis: "2027-08-13",
    ucretli: true,
    durum: "GONDERILDI",
    ek1: OKUMA_1049,
    belgeler: [
      belge("d50", "BASVURU_FORMU", "INCELEMEDE", ek1Kontrolleri(OKUMA_1049, "2026-12-16")),
      belge("d51", "BASVURU_EXCEL", "INCELEMEDE", [
        { id: "x1", baslik: "Zorunlu sütunlar dolu", sonuc: "TAMAM", kaynak: "KURAL" },
      ]),
      belge("d52", "EK2_UCRET_FORMU", "INCELEMEDE", [
        { id: "e1", baslik: "Ücret bilgisi dolu", sonuc: "TAMAM", kaynak: "KURAL" },
        { id: "e2", baslik: "Firma imzası", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
      ]),
    ],
    gecmis: [{ tarih: "2026-12-16T16:05:00", kullanici: "Duru Yalçın", islem: "Başvuru gönderildi" }],
    guncellenme: "2026-12-16T16:05:00",
  },
];

/**
 * Demo verinin "bugün"ü. Ekranlar gerçek saat yerine bunu kullanır; böylece sayfalar statik
 * çizilir ve sayaçlar veriyle tutarlı kalır. Veritabanı gelince kaldırılacak.
 */
export const DEMO_BUGUN = "2026-12-19";

/** Öğrenci paneli demo kullanıcısı: Elif Kaya */
export const aktifOgrenciBasvurusu = basvurular[0];

export const ogrenciBildirimleri: Bildirim[] = [
  { id: "n1", tarih: "2026-12-14T09:05:00", baslik: "Başvurun incelemeye alındı", metin: "Komisyon belgelerini inceliyor.", okundu: false },
  { id: "n2", tarih: "2026-12-08T10:22:00", baslik: "Başvurun gönderildi", metin: "İmza için yazdığın açıklama komisyona iletildi.", okundu: true },
  { id: "n3", tarih: "2026-12-06T12:00:00", baslik: "Sorunuz cevaplanmıştır", metin: "“Bayram tatili staj süresine sayılır mı?” sorun yetkili tarafından yanıtlandı.", okundu: true },
];

/**
 * Listede yer almayan, daha önce karara bağlanmış 2027 başvurularının sentetik karar kaydı.
 * Sigorta geçmişindeki 43 öğrenciyle (11 + 18 + 14) tutarlıdır; dönem grafiği bunu da sayar.
 * [haftanın pazartesisi, onay, düzeltme]
 */
const ESKI_HAFTALAR: [string, number, number][] = [
  ["2026-10-26", 6, 2],
  ["2026-11-02", 5, 1],
  ["2026-11-09", 9, 3],
  ["2026-11-16", 9, 2],
  ["2026-11-23", 8, 1],
  ["2026-11-30", 6, 2],
];
export const eskiKararlar: Pick<IslemKaydi, "tarih" | "islem">[] = ESKI_HAFTALAR.flatMap(([pzt, onay, duzeltme]) => [
  ...Array.from({ length: onay }, (_, i) => ({ tarih: `${pzt}T${String(9 + (i % 8)).padStart(2, "0")}:00:00`, islem: "Onaylandı" })),
  ...Array.from({ length: duzeltme }, (_, i) => ({ tarih: `${pzt}T${String(10 + i).padStart(2, "0")}:30:00`, islem: "Düzeltmeye gönderildi" })),
]);
/** Eski kararlardaki başvuru sayısı (her onay bir başvuru; düzeltilenler sonra onaylananlar arasında). */
export const eskiBasvuruSayisi = ESKI_HAFTALAR.reduce((t, [, onay]) => t + onay, 0);

export const sigortaGecmisi: SigortaGonderimi[] = [
  { id: "g3", tarih: "2026-12-01T11:30:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 14, gonderen: "H. Güneş", durum: "GONDERILDI" },
  { id: "g2", tarih: "2026-11-17T10:05:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 18, gonderen: "H. Güneş", durum: "GONDERILDI" },
  { id: "g1", tarih: "2026-11-03T09:45:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 11, gonderen: "H. Güneş", durum: "GONDERILDI" },
];

export const bekleyenSorular: BekleyenSoru[] = [
  { id: "q1", ogrenci: "Mert Yılmaz", soru: "Staj sırasında bütünleme sınavım çıkarsa ne olur?", tarih: "2026-12-14T20:11:00", durum: "CEVAPSIZ", benzerSoruSayisi: 3 },
  { id: "q2", ogrenci: "Selin Güler", soru: "Yurt dışında staj yapabilir miyim?", tarih: "2026-12-13T18:40:00", durum: "OTOMATIK_YANIT", otomatikYanit: "Yurt dışı stajı yapılabilir; EK-1'de \"Yurtdışı Stajı mı?\" alanı E işaretlenir ve SGK işlemlerini öğrenci kendisi yaptırır (EK-1 formu).", benzerSoruSayisi: 1 },
  { id: "q3", ogrenci: "Can Öztürk", soru: "Hafta sonu çalıştığım günler sayılıyor mu?", tarih: "2026-12-12T09:15:00", durum: "YETKILI_INCELEDI", otomatikYanit: "Cumartesi günleri firma çalışıyorsa sayılabilir; pazar günleri sayılmaz.", benzerSoruSayisi: 5 },
];

export function basvuruBul(id: string): Basvuru | undefined {
  return basvurular.find((b) => b.id === id);
}
