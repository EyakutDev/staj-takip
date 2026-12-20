import { ACIKLAMA_EN_AZ, ACIKLAMA_EN_FAZLA, basvuruOnKontrolu, type OnKontrolGirdisi } from "../domain/basvuru-onkontrol";
import { gecisMumkunMu, gecisYap } from "../domain/durum";
import type { BasvuruDurumu, Belge, BelgeTuru } from "../domain/types";

export class GonderimHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

export type GonderimGirdisi = OnKontrolGirdisi;

/** İstek gövdesini ayıklar; biçimi bozuksa 400. Tarihlerin kuralları ön kontrolde denetlenir. */
export function gonderimGirdisiniAyikla(govde: unknown): GonderimGirdisi {
  const g = (govde && typeof govde === "object" ? govde : {}) as Record<string, unknown>;
  const metin = (v: unknown) => (typeof v === "string" ? v : undefined);
  if (typeof g.baslangic !== "string" || typeof g.cumartesi !== "boolean" || typeof g.ucretli !== "boolean"
    || typeof g.kendiFormu !== "boolean") {
    throw new GonderimHatasi("Başvuru bilgileri eksik.", 400);
  }
  const aciklama = metin(g.aciklama)?.trim();
  if (aciklama && aciklama.length > ACIKLAMA_EN_FAZLA) throw new GonderimHatasi(`Açıklama en fazla ${ACIKLAMA_EN_FAZLA} karakter olabilir.`, 400);
  return {
    baslangic: g.baslangic, cumartesi: g.cumartesi, ucretli: g.ucretli, kendiFormu: g.kendiFormu,
    elleBitis: g.kendiFormu ? metin(g.elleBitis) : undefined,
    aciklama: aciklama || undefined,
  };
}

export interface GonderimOncesi {
  durum: BasvuruDurumu;
  belgeler: { tur: BelgeTuru; durum: Belge["durum"]; surumler: readonly unknown[] }[];
}

export interface GonderimPlani {
  hedef: BasvuruDurumu;
  baslangic: string;
  bitis: string;
  cumartesi: boolean;
  ucretli: boolean;
  /** Uyarı yoksa önceki açıklama silinir. */
  ogrenciAciklamasi: string | null;
  islem: string;
  detay?: string;
}

/**
 * Öğrencinin "Komisyona gönder" isteği: durum gönderilebilir olmalı (taslak ya da düzeltme
 * bekliyor), ön kontrol sunucuda yeniden hesaplanır; engel varsa ya da uyarı açıklamasız ise
 * gönderilmez. Bitiş tarihi, öğrenci kendi formunu yüklemiyorsa sistemce hesaplanır.
 */
export function gonderimPlani(once: GonderimOncesi, girdi: GonderimGirdisi, bugun: string): GonderimPlani {
  if (!gecisMumkunMu(once.durum, "GONDERILDI", "OGRENCI")) {
    throw new GonderimHatasi("Başvurun şu an gönderilemez. Sayfayı yenile.", 409);
  }
  const k = basvuruOnKontrolu(girdi, once.belgeler, bugun);
  if (k.engel) {
    const ilk = k.kontroller.find((x) => x.seviye === "engel");
    throw new GonderimHatasi(`Gönderilemez: ${ilk?.baslik ?? "kırmızı maddeler var"}.`, 400);
  }
  if (!k.gonderilebilir) throw new GonderimHatasi(`Uyarılar için en az ${ACIKLAMA_EN_AZ} karakterlik açıklama yaz.`, 400);

  const duzeltme = once.durum === "DUZELTME_BEKLIYOR";
  return {
    hedef: gecisYap(once.durum, "GONDERILDI", "OGRENCI"),
    baslangic: girdi.baslangic,
    bitis: k.bitis,
    cumartesi: girdi.cumartesi,
    ucretli: girdi.ucretli,
    ogrenciAciklamasi: k.uyari ? girdi.aciklama ?? null : null,
    islem: k.uyari ? "Yine de gönderildi" : duzeltme ? "Düzeltilmiş belgeler gönderildi" : "Başvuru gönderildi",
    detay: k.uyari ? "Öğrenci açıklama ekledi" : undefined,
  };
}
