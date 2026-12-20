type Kutu = [sol: number, ust: number, genislik: number, yukseklik: number];

// KDYS.FR.0400 A4 sayfası, sol üstten itibaren PDF noktaları.
export const EK1_ALANLARI = {
  numara: { ad: "Öğrenci numarası", kutu: [417, 183, 143, 26] },
  adSoyad: { ad: "Ad soyad", kutu: [158, 211, 120, 22] },
  iletisim: { ad: "E-posta ve telefon", kutu: [417, 235, 143, 21] },
  firma: { ad: "Firma adı", kutu: [135, 271, 119, 32] },
  baslangic: { ad: "Başlangıç tarihi", kutu: [437, 306, 123, 12] },
  bitis: { ad: "Bitiş tarihi", kutu: [437, 320, 123, 13] },
  cumartesi: { ad: "Cumartesi", kutu: [437, 335, 123, 12] },
  turVeGun: { ad: "Staj türü ve gün sayısı", kutu: [437, 350, 123, 26] },
  ucret: { ad: "Ücret", kutu: [437, 379, 123, 12] },
} satisfies Record<string, { ad: string; kutu: Kutu }>;

export type Ek1Alani = keyof typeof EK1_ALANLARI;
export type Ek1Degerleri = Record<Ek1Alani, string>;
export const EK1_ALAN_ADLARI = Object.keys(EK1_ALANLARI) as Ek1Alani[];

export const EK1_SAYFA = [595.32, 841.92] as const;
export const EK1_KOD_KUTUSU = [518, 797, 32, 32] as const;
export const EK1_KOD_DESENI = /^EK1-1:([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/u;

export type Ek1AlanSonucu = {
  alan: Ek1Alani;
  durum: "ESLESTI" | "FARKLI" | "OKUNAMADI";
  beklenen: string;
  okunan?: string;
};

export type Ek1Karsilastirma =
  | { durum: "TAMAMLANDI"; alanlar: Ek1AlanSonucu[] }
  | { durum: "KOD_YOK" | "KAYIT_YOK" | "OKUNAMADI" };
