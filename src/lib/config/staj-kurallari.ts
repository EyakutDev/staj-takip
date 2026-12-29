import type { BelgeTuru } from "../domain/types";

/**
 * Bölüme özel kurallar. İleride yönetici panelinden düzenlenecek;
 * böylece sistem başka bölüm ve fakültelere kod değişmeden taşınabilir.
 *
 * Kaynak: docs/denetim_kurallari.html (EK-1 denetim kuralları, sürüm 1).
 */
export const STAJ_KURALLARI = {
  bolum: "Bilgisayar Mühendisliği Bölümü",
  fakulte: "Mühendislik Fakültesi",
  /** Md. 26: Yaz stajı her zaman tam 20 iş günüdür (ne eksik ne fazla). */
  isGunuSayisi: 20,
  /** Md. 21: Belge staj başlangıcından en az 20 gün önce yüklenir.
   *  VARSAYIM: takvim günü olarak sayılır (hocaya sorulacak). */
  basvuruEnGecGunOnce: 20,
  /** Md. 1: Bölüm 2015'te öğrenci almaya başladı. */
  ilkGirisYili: 2015,
  /** Md. 1: Öğrenci numarasının 5–9. haneleri (birinci öğretim, Mühendislik, Bilgisayar). */
  ogrenciNoBirimKodu: "13709",
  /** Md. 25: EK-1 form başlık kutusunun geçerli sürümleri. */
  formSurumleri: [
    {
      ad: "Rev 00",
      dokumanNo: "KDYS.FR.0296",
      ilkYayinTarihi: "19.03.2025",
      revizyonTarihi: "",
      revizyonNo: "00",
      sayfaNo: "1/1",
    },
    {
      ad: "Rev 01",
      dokumanNo: "KDYS.FR.0296",
      ilkYayinTarihi: "19.03.2025",
      revizyonTarihi: "08.07.2026",
      revizyonNo: "01",
      sayfaNo: "1/1",
    },
  ],
  guncelFormSurumu: "Rev 01",
  stajBurosuEposta: "staj-burosu@ornek.edu.tr", // Ayarlardan değiştirilebilir
} as const;

/** Md. 25: form başlık kutusundaki beş alan, formdan okunduğu gibi. */
export interface FormBaslikKutusu {
  dokumanNo: string;
  ilkYayinTarihi: string;
  revizyonTarihi: string;
  revizyonNo: string;
  sayfaNo: string;
}

export const BELGE_ETIKETLERI: Record<BelgeTuru, string> = {
  BASVURU_FORMU: "Staj başvuru formu",
  BASVURU_EXCEL: "Başvuru Excel dosyası",
  EK2_UCRET_FORMU: "Ek 2 · Ücret formu",
  KABUL_BELGESI: "Onaylı staj kabul belgesi",
  STAJ_DEFTERI: "Staj defteri",
  SICIL_FISI: "Staj sicil fişi",
};

/** Görüşme: ücretli stajda 3, ücretsiz stajda 2 belge isteniyor. */
export function gerekliBasvuruBelgeleri(ucretli: boolean): BelgeTuru[] {
  const temel: BelgeTuru[] = ["BASVURU_FORMU", "BASVURU_EXCEL"];
  return ucretli ? [...temel, "EK2_UCRET_FORMU"] : temel;
}

/**
 * Yaz stajı başvurularının açıldığı ve kapandığı gün (AA-GG); giriş ekranında gösterilir.
 * Kaynak: fakültenin başvuru sayfası, "Yaz dönemi başvuruları 1 Haziran – 15 Temmuz arasında yapılır."
 */
export const YAZ_BASVURU_DONEMI = { ilk: "06-01", acilisYazisi: "1 Haziran’da", son: "07-15" };

/** Her yıl aynı güne denk gelen resmî tatiller (AA-GG → ad). */
const SABIT_TATILLER: Record<string, string> = {
  "01-01": "Yılbaşı",
  "04-23": "Ulusal Egemenlik ve Çocuk Bayramı",
  "05-01": "Emek ve Dayanışma Günü",
  "05-19": "Atatürk'ü Anma, Gençlik ve Spor Bayramı",
  "07-15": "Demokrasi ve Millî Birlik Günü",
  "08-30": "Zafer Bayramı",
  // VARSAYIM: 28 Ekim yarım gün; bütün gün sayılır (aşağıya bak).
  "10-28": "Cumhuriyet Bayramı arifesi",
  "10-29": "Cumhuriyet Bayramı",
};

/**
 * Dinî bayramlar: arife günü (AA-GG) ve bayram gün sayısı. Denetim kurallarındaki "Yaz dönemine
 * düşen bayramlar" tablosu arifeyi de bayram aralığına katıyor.
 *
 * VARSAYIM: Arife ve 28 Ekim yarım gündür; kural belgesinde yarım gün hükmü yok, bu yüzden
 * bütün gün tatil sayılır (KARARLAR 21). Ramazan Bayramı 2027 Diyanet takviminden
 * doğrulanmalı; yaz stajını etkilemez.
 */
const DINI_BAYRAMLAR: Record<number, { ramazanArife: string; kurbanArife: string }> = {
  2023: { ramazanArife: "04-20", kurbanArife: "06-27" },
  2024: { ramazanArife: "04-09", kurbanArife: "06-15" },
  2025: { ramazanArife: "03-29", kurbanArife: "06-05" },
  2026: { ramazanArife: "03-19", kurbanArife: "05-26" },
  2027: { ramazanArife: "03-08", kurbanArife: "05-15" },
};

function gunEkle(yil: number, aaGg: string, gun: number): string {
  const [ay, g] = aaGg.split("-").map(Number);
  return new Date(Date.UTC(yil, ay - 1, g + gun)).toISOString().slice(0, 10);
}

/** Bir yılın resmî ve dinî tatilleri: ISO tarih → ad. Aynı güne iki tatil düşerse adlar birleşir. */
export function tatilTakvimi(yil: number): Map<string, string> {
  const takvim = new Map<string, string>();
  const ekle = (tarih: string, ad: string) => {
    const onceki = takvim.get(tarih);
    takvim.set(tarih, onceki ? `${onceki} · ${ad}` : ad);
  };
  for (const [aaGg, ad] of Object.entries(SABIT_TATILLER)) ekle(`${yil}-${aaGg}`, ad);

  const dini = DINI_BAYRAMLAR[yil];
  if (dini) {
    ekle(gunEkle(yil, dini.ramazanArife, 0), "Ramazan Bayramı arifesi");
    for (let i = 1; i <= 3; i++) ekle(gunEkle(yil, dini.ramazanArife, i), `Ramazan Bayramı ${i}. gün`);
    ekle(gunEkle(yil, dini.kurbanArife, 0), "Kurban Bayramı arifesi");
    for (let i = 1; i <= 4; i++) ekle(gunEkle(yil, dini.kurbanArife, i), `Kurban Bayramı ${i}. gün`);
  }
  return new Map([...takvim].sort(([a], [b]) => a.localeCompare(b)));
}

/** Bir yılın resmî ve dinî tatilleri, ISO biçiminde ve sıralı. */
export function resmiTatiller(yil: number): string[] {
  return [...tatilTakvimi(yil).keys()];
}

/** Dinî bayram tarihleri girilmiş yıllar. Diğer yıllarda yalnızca sabit tatiller bilinir. */
export function tatilTakvimiBiliniyorMu(yil: number): boolean {
  return yil in DINI_BAYRAMLAR;
}

/** Geriye dönük uyumluluk: arayüz ve asistan 2027 listesini kullanıyor. */
export const RESMI_TATILLER_2027: string[] = resmiTatiller(2027);
