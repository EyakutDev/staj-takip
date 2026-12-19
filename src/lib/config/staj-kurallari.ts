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

/** Her yıl aynı güne denk gelen resmî tatiller (AA-GG). */
const SABIT_TATILLER = ["01-01", "04-23", "05-01", "05-19", "07-15", "08-30", "10-29"];

/**
 * Dinî bayramlar, arife günü dahil (denetim kurallarındaki "Yaz dönemine düşen bayramlar"
 * tablosu arifeyi de aralığa katıyor).
 *
 * VARSAYIM: Arife ve 28 Ekim yarım gündür; kural belgesinde yarım gün hükmü yok, bu yüzden
 * bütün gün tatil sayılır. Hocaya sorulacak (KARARLAR → "Kuruma sorulacaklar").
 * Ramazan Bayramı tarihleri Diyanet takviminden doğrulanmalı; yaz stajını etkilemez.
 */
const DINI_BAYRAMLAR: Record<number, string[]> = {
  2023: ["04-20", "04-21", "04-22", "04-23", "06-27", "06-28", "06-29", "06-30", "07-01"],
  2024: ["04-09", "04-10", "04-11", "04-12", "06-15", "06-16", "06-17", "06-18", "06-19"],
  2025: ["03-29", "03-30", "03-31", "04-01", "06-05", "06-06", "06-07", "06-08", "06-09"],
  2026: ["03-19", "03-20", "03-21", "03-22", "05-26", "05-27", "05-28", "05-29", "05-30"],
  2027: ["03-08", "03-09", "03-10", "03-11", "05-15", "05-16", "05-17", "05-18", "05-19"],
};

/** 28 Ekim yarım gün (bkz. yukarıdaki varsayım). */
const YARIM_GUN_SABIT = ["10-28"];

/** Bir yılın resmî ve dinî tatilleri, ISO biçiminde ve sıralı. */
export function resmiTatiller(yil: number): string[] {
  const gunler = new Set([...SABIT_TATILLER, ...YARIM_GUN_SABIT, ...(DINI_BAYRAMLAR[yil] ?? [])]);
  return [...gunler].map((g) => `${yil}-${g}`).sort();
}

/** Dinî bayram tarihleri girilmiş yıllar. Diğer yıllarda yalnızca sabit tatiller bilinir. */
export function tatilTakvimiBiliniyorMu(yil: number): boolean {
  return yil in DINI_BAYRAMLAR;
}

/** Geriye dönük uyumluluk: arayüz ve asistan 2027 listesini kullanıyor. */
export const RESMI_TATILLER_2027: string[] = resmiTatiller(2027);
