import type { BasvuruDurumu, BelgeTuru } from "../domain/types";

export const PDF_MIME = "application/pdf";
export const XLSX_MIME = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

const BASVURU_BELGELERI = ["BASVURU_FORMU", "BASVURU_EXCEL", "EK2_UCRET_FORMU"] as const;
const YUKLENEBILEN_BELGELER = [...BASVURU_BELGELERI, "STAJ_DEFTERI"] as const;
export type YuklenebilenBelgeTuru = (typeof YUKLENEBILEN_BELGELER)[number];

export function yuklenebilenTur(deger: string | null): deger is YuklenebilenBelgeTuru {
  return YUKLENEBILEN_BELGELER.some((tur) => tur === deger);
}

export function belgeBicimi(tur: BelgeTuru) {
  return tur === "BASVURU_EXCEL"
    ? { uzanti: ".xlsx", mime: XLSX_MIME, sinirMb: 5 }
    : { uzanti: ".pdf", mime: PDF_MIME, sinirMb: 15 };
}

export function belgeYuklenebilirMi(durum: BasvuruDurumu, tur: YuklenebilenBelgeTuru) {
  if (tur === "STAJ_DEFTERI") {
    return durum === "STAJDA" || durum === "STAJ_SONU_DUZELTME";
  }
  return durum === "TASLAK" || durum === "GONDERILDI" || durum === "DUZELTME_BEKLIYOR";
}

export function belgeDosyaYolu(belgeId: string, surum: number) {
  return `/api/belgeler/${encodeURIComponent(belgeId)}/${surum}`;
}

/** Başvuru formundaki belge satırının çapası; ana sayfadaki bağlantılar buraya gelir. */
export const belgeCapasi = (tur: BelgeTuru) => `belge-${tur}`;
