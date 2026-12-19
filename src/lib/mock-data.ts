/**
 * SENTETİK örnek veri. Gerçek öğrenci veya firma bilgisi içermez.
 * Veritabanı bağlanınca bu dosya seed betiğine dönüşecek.
 */
import type {
  Basvuru,
  Belge,
  BekleyenSoru,
  Bildirim,
  KontrolMaddesi,
  Ogrenci,
  SigortaGonderimi,
} from "./domain/types";

const ogrenciler: Ogrenci[] = [
  { id: "o1", ad: "Elif", soyad: "Kaya", numara: "2210501012", eposta: "elif.kaya@ogr.ornek.edu.tr", telefon: "0532 111 22 33", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o2", ad: "Mert", soyad: "Yılmaz", numara: "2210501027", eposta: "mert.yilmaz@ogr.ornek.edu.tr", telefon: "0541 222 33 44", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o3", ad: "Zeynep", soyad: "Arslan", numara: "2210501033", eposta: "zeynep.arslan@ogr.ornek.edu.tr", telefon: "0555 333 44 55", danisman: "Doç. Dr. B. Şahin" },
  { id: "o4", ad: "Can", soyad: "Öztürk", numara: "2210501048", eposta: "can.ozturk@ogr.ornek.edu.tr", telefon: "0506 444 55 66", danisman: "Doç. Dr. B. Şahin" },
  { id: "o5", ad: "Ayşe", soyad: "Çelik", numara: "2210501051", eposta: "ayse.celik@ogr.ornek.edu.tr", telefon: "0533 555 66 77", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o6", ad: "Burak", soyad: "Koç", numara: "2210501064", eposta: "burak.koc@ogr.ornek.edu.tr", telefon: "0544 666 77 88", danisman: "Doç. Dr. B. Şahin" },
  { id: "o7", ad: "Deniz", soyad: "Aydın", numara: "2210501079", eposta: "deniz.aydin@ogr.ornek.edu.tr", telefon: "0535 777 88 99", danisman: "Dr. Öğr. Üyesi A. Demir" },
  { id: "o8", ad: "Selin", soyad: "Güler", numara: "2210501082", eposta: "selin.guler@ogr.ornek.edu.tr", telefon: "0552 888 99 00", danisman: "Doç. Dr. B. Şahin" },
];

const formKontrolleri = (ozel: Partial<Record<string, Partial<KontrolMaddesi>>> = {}): KontrolMaddesi[] => {
  const temel: KontrolMaddesi[] = [
    { id: "k1", baslik: "Form sürümü güncel", sonuc: "TAMAM", kaynak: "KURAL" },
    { id: "k2", baslik: "Öğrenci bilgileri dolu", sonuc: "TAMAM", kaynak: "KURAL" },
    { id: "k3", baslik: "T.C. kimlik no biçimi", sonuc: "TAMAM", kaynak: "KURAL" },
    { id: "k4", baslik: "Telefon biçimi", sonuc: "TAMAM", kaynak: "KURAL" },
    { id: "k5", baslik: "Staj tarihleri ve süre", sonuc: "TAMAM", kaynak: "KURAL" },
    { id: "k6", baslik: "Öğrenci imzası", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
    { id: "k7", baslik: "Firma yetkilisi imzası", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
    { id: "k8", baslik: "Firma kaşesi okunabilir", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
    { id: "k9", baslik: "Sayfa düzeni bozulmamış", sonuc: "TAMAM", kaynak: "YAPAY_ZEKA" },
  ];
  return temel.map((k) => ({ ...k, ...ozel[k.id] }));
};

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

export const basvurular: Basvuru[] = [
  {
    id: "b-1042",
    ogrenci: ogrenciler[0],
    donem: "2027 Yaz",
    firma: "Ege Akuakültür A.Ş.",
    firmaSehir: "İzmir",
    baslangic: "2027-07-05",
    bitis: "2027-08-13",
    ucretli: true,
    durum: "INCELENIYOR",
    ogrenciAciklamasi:
      "Firma yetkilisinin imzası sayfanın altında, kaşenin üzerinde. Islak imzalı orijinali elimde.",
    belgeler: [
      belge("d1", "BASVURU_FORMU", "INCELEMEDE", formKontrolleri({
        k7: { sonuc: "OKUNAMADI", aciklama: "İmza alanı kaşe ile çakışıyor; imza ayırt edilemedi." },
        k8: { sonuc: "UYARI", aciklama: "Kaşe silik; firma adı kısmen okunuyor." },
      })),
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
      { tarih: "2026-12-08T10:20:00", kullanici: "Sistem", islem: "Ön kontrol", detay: "1 okunamayan, 1 uyarı" },
      { tarih: "2026-12-08T10:22:00", kullanici: "Elif Kaya", islem: "Yine de gönderildi", detay: "Öğrenci açıklama ekledi" },
      { tarih: "2026-12-14T09:05:00", kullanici: "Komisyon · H. Güneş", islem: "İncelemeye alındı" },
    ],
    guncellenme: "2026-12-14T09:05:00",
  },
  {
    id: "b-1043",
    ogrenci: ogrenciler[1],
    donem: "2027 Yaz",
    firma: "Karadeniz Balıkçılık Ltd.",
    firmaSehir: "Trabzon",
    baslangic: "2027-07-12",
    bitis: "2027-08-20",
    ucretli: false,
    durum: "GONDERILDI",
    belgeler: [
      belge("d4", "BASVURU_FORMU", "INCELEMEDE", formKontrolleri()),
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
    firma: "Akdeniz Su Ürünleri Kooperatifi",
    firmaSehir: "Mersin",
    baslangic: "2027-07-01",
    bitis: "2027-07-21",
    ucretli: false,
    durum: "DUZELTME_BEKLIYOR",
    belgeler: [
      belge(
        "d6",
        "BASVURU_FORMU",
        "DUZELTME",
        formKontrolleri({
          k1: { sonuc: "EKSIK", aciklama: "2023 sürümü form kullanılmış." },
          k5: { sonuc: "UYARI", aciklama: "15 iş günü; yönerge en az 20 iş günü istiyor." },
        }),
        1,
        "Lütfen güncel formu (2026-1) indirip tarihleri yönergeye göre düzelterek yeniden yükleyin.",
      ),
      belge("d7", "BASVURU_EXCEL", "KABUL"),
    ],
    gecmis: [
      { tarih: "2026-12-05T11:00:00", kullanici: "Zeynep Arslan", islem: "Başvuru gönderildi" },
      { tarih: "2026-12-09T16:30:00", kullanici: "Komisyon · H. Güneş", islem: "Düzeltmeye gönderildi", detay: "Eski form, kısa süre" },
    ],
    guncellenme: "2026-12-09T16:30:00",
  },
  ...[3, 4, 5].map((i, n): Basvuru => ({
    id: `b-10${45 + n}`,
    ogrenci: ogrenciler[i],
    donem: "2027 Yaz",
    firma: ["Marmara Kültür Balıkçılığı", "Bodrum Deniz Ürünleri", "Sinop Su Ürünleri A.Ş."][n],
    firmaSehir: ["Balıkesir", "Muğla", "Sinop"][n],
    baslangic: "2027-07-05",
    bitis: "2027-08-13",
    ucretli: n === 1,
    durum: "ONAYLANDI",
    belgeler: [
      belge(`d${10 + n}a`, "BASVURU_FORMU", "KABUL", formKontrolleri()),
      belge(`d${10 + n}b`, "BASVURU_EXCEL", "KABUL"),
    ],
    gecmis: [
      { tarih: "2026-12-02T10:00:00", kullanici: ogrenciler[i].ad + " " + ogrenciler[i].soyad, islem: "Başvuru gönderildi" },
      { tarih: "2026-12-10T13:00:00", kullanici: "Komisyon · H. Güneş", islem: "Onaylandı" },
    ],
    guncellenme: "2026-12-10T13:00:00",
  })),
  {
    id: "b-0981",
    ogrenci: ogrenciler[6],
    donem: "2026 Yaz",
    firma: "Ege Akuakültür A.Ş.",
    firmaSehir: "İzmir",
    baslangic: "2026-07-06",
    bitis: "2026-08-14",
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
    firma: "Karadeniz Balıkçılık Ltd.",
    firmaSehir: "Trabzon",
    baslangic: "2026-07-01",
    bitis: "2026-08-10",
    ucretli: true,
    durum: "TAMAMLANDI",
    belgeler: [belge("d30", "STAJ_DEFTERI", "KABUL"), belge("d31", "SICIL_FISI", "KABUL")],
    gecmis: [{ tarih: "2026-12-03T15:00:00", kullanici: "Komisyon · H. Güneş", islem: "Danışman listesine aktarıldı" }],
    guncellenme: "2026-12-03T15:00:00",
  },
];

/** Öğrenci paneli demo kullanıcısı: Elif Kaya */
export const aktifOgrenciBasvurusu = basvurular[0];

export const ogrenciBildirimleri: Bildirim[] = [
  { id: "n1", tarih: "2026-12-14T09:05:00", baslik: "Başvurun incelemeye alındı", metin: "Komisyon belgelerini inceliyor.", okundu: false },
  { id: "n2", tarih: "2026-12-08T10:22:00", baslik: "Başvurun gönderildi", metin: "İmza için yazdığın açıklama komisyona iletildi.", okundu: true },
  { id: "n3", tarih: "2026-12-06T12:00:00", baslik: "Sorunuz cevaplanmıştır", metin: "“Bayram tatili staj süresine sayılır mı?” sorun yetkili tarafından yanıtlandı.", okundu: true },
];

export const sigortaGecmisi: SigortaGonderimi[] = [
  { id: "g3", tarih: "2026-12-01T11:30:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 14, gonderen: "H. Güneş", durum: "GONDERILDI" },
  { id: "g2", tarih: "2026-11-17T10:05:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 18, gonderen: "H. Güneş", durum: "GONDERILDI" },
  { id: "g1", tarih: "2026-11-03T09:45:00", alici: "staj-burosu@ornek.edu.tr", ogrenciSayisi: 11, gonderen: "H. Güneş", durum: "GONDERILDI" },
];

export const bekleyenSorular: BekleyenSoru[] = [
  { id: "q1", ogrenci: "Mert Yılmaz", soru: "Staj sırasında bütünleme sınavım çıkarsa ne olur?", tarih: "2026-12-14T20:11:00", durum: "CEVAPSIZ", benzerSoruSayisi: 3 },
  { id: "q2", ogrenci: "Selin Güler", soru: "Yurt dışında staj yapabilir miyim?", tarih: "2026-12-13T18:40:00", durum: "OTOMATIK_YANIT", otomatikYanit: "Yönergenin 9. maddesine göre yurt dışı stajı komisyon onayı ile mümkündür.", benzerSoruSayisi: 1 },
  { id: "q3", ogrenci: "Can Öztürk", soru: "Hafta sonu çalıştığım günler sayılıyor mu?", tarih: "2026-12-12T09:15:00", durum: "YETKILI_INCELEDI", otomatikYanit: "Cumartesi günleri firma çalışıyorsa sayılabilir; pazar günleri sayılmaz.", benzerSoruSayisi: 5 },
];

export function basvuruBul(id: string): Basvuru | undefined {
  return basvurular.find((b) => b.id === id);
}
