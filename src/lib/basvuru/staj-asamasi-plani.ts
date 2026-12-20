import { gecisMumkunMu, gecisYap } from "../domain/durum";
import type { BasvuruDurumu, Belge, BelgeTuru } from "../domain/types";
import { GonderimHatasi } from "./gonderim-plani";

/** Staj aşamasındaki öğrenci adımları için hata; durum kodu API yanıtına aynen gider. */
export { GonderimHatasi as StajAsamasiHatasi };

export type StajAdimi = "staj-baslat" | "defter-teslim";

export function stajAdiminiAyikla(govde: unknown): StajAdimi {
  const adim = govde && typeof govde === "object" ? (govde as Record<string, unknown>).adim : undefined;
  if (adim === "staj-baslat" || adim === "defter-teslim") return adim;
  throw new GonderimHatasi("Geçersiz işlem.", 400);
}

export interface StajAsamasiOncesi {
  durum: BasvuruDurumu;
  baslangic: string;
  belgeler: { tur: BelgeTuru; durum: Belge["durum"]; surumler: readonly unknown[] }[];
}

export interface StajAsamasiPlani {
  hedef: BasvuruDurumu;
  islem: string;
  detay?: string;
}

/**
 * Öğrencinin "Staja başladım" adımı (BUROYA_ILETILDI → STAJDA). Kullanıcı kararı (20.12.2026):
 * başlangıç tarihi gelmemiş olsa da engellenmez; erken basılırsa işlem kaydına not düşülür.
 */
export function stajaBaslamaPlani(once: StajAsamasiOncesi, bugun: string): StajAsamasiPlani {
  if (!gecisMumkunMu(once.durum, "STAJDA", "OGRENCI")) {
    throw new GonderimHatasi("Bu aşamada staja başlama işaretlenemez. Sayfayı yenile.", 409);
  }
  const erken = bugun < once.baslangic;
  return {
    hedef: gecisYap(once.durum, "STAJDA", "OGRENCI"),
    islem: "Staja başlandı",
    detay: erken ? `Başlangıç tarihinden (${once.baslangic}) önce işaretlendi` : undefined,
  };
}

/** Defter teslim edilebilir mi: son sürüm yüklenmiş ve komisyonun düzeltme isteği karşılanmış olmalı. */
export function defterTeslimEngeli(once: Pick<StajAsamasiOncesi, "belgeler">): string | null {
  const defter = once.belgeler.find((b) => b.tur === "STAJ_DEFTERI");
  if (!defter || defter.surumler.length === 0 || defter.durum === "YUKLENMEDI") return "Önce staj defterini yükle.";
  if (defter.durum === "DUZELTME") return "Komisyonun istediği düzeltmeyle defterin yeni sürümünü yükle.";
  return null;
}

/**
 * Öğrencinin "Defteri teslim et" adımı: STAJDA ya da STAJ_SONU_DUZELTME → STAJ_SONU_INCELEME.
 * Sicil fişi işyerince kapalı zarfla teslim edildiği için burada aranmaz.
 */
export function defterTeslimPlani(once: StajAsamasiOncesi): StajAsamasiPlani {
  if (!gecisMumkunMu(once.durum, "STAJ_SONU_INCELEME", "OGRENCI")) {
    throw new GonderimHatasi("Defter şu an teslim edilemez. Sayfayı yenile.", 409);
  }
  const engel = defterTeslimEngeli(once);
  if (engel) throw new GonderimHatasi(engel, 400);
  const duzeltme = once.durum === "STAJ_SONU_DUZELTME";
  return {
    hedef: gecisYap(once.durum, "STAJ_SONU_INCELEME", "OGRENCI"),
    islem: duzeltme ? "Düzeltilmiş defter teslim edildi" : "Defter teslim edildi",
  };
}

export function stajAsamasiPlani(adim: StajAdimi, once: StajAsamasiOncesi, bugun: string): StajAsamasiPlani {
  return adim === "staj-baslat" ? stajaBaslamaPlani(once, bugun) : defterTeslimPlani(once);
}
