import { firmaDegerAnahtari } from "../domain/firmalar";
import { bitisTarihiBul } from "../domain/tarih-ayarlayici";
import type { BasvuruDurumu } from "../domain/types";
import { GonderimHatasi } from "./gonderim-plani";

export { GonderimHatasi as TaslakHatasi };

/**
 * VARSAYIM (belgelerde yazmıyor): öğrenci yeni başvuruyu ancak önceki başvurularının hepsi
 * tamamlandıysa açar. Aksi hâlde öğrenci ekranları (son başvuruyu gösterir) süren stajı kaybeder.
 */
export function yeniBasvuruAcilabilir(durumlar: BasvuruDurumu[]): boolean {
  return durumlar.every((d) => d === "TAMAMLANDI");
}

export const FIRMA_ADI = { enAz: 2, enFazla: 200 } as const;
export const FIRMA_SEHRI = { enAz: 2, enFazla: 80 } as const;

export interface TaslakGirdisi {
  firma: string;
  /** Yalnızca firma kayıtlı değilse kullanılır. */
  firmaSehir?: string;
  baslangic: string;
  bitis: string;
  cumartesi: boolean;
  ucretli: boolean;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
function gecerliTarih(v: unknown): v is string {
  if (typeof v !== "string" || !ISO.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

/**
 * Taslak isteği: kurallar (ön kontrol) gönderirken denetlenir; taslak yalnızca kaydedilebilir
 * olmalı. Başvuru kaydı firma ve tarih olmadan tutulamaz: firma adı ve geçerli başlangıç gerekli.
 * Bitiş, öğrenci kendi formunu yüklemiyorsa sistemce hesaplanır.
 */
export function taslakGirdisiniAyikla(govde: unknown): TaslakGirdisi {
  const g = (govde && typeof govde === "object" ? govde : {}) as Record<string, unknown>;
  const firma = typeof g.firma === "string" ? g.firma.trim().replace(/\s+/g, " ") : "";
  if (firma.length < FIRMA_ADI.enAz || firma.length > FIRMA_ADI.enFazla) throw new GonderimHatasi("Firma adını yaz.", 400);
  const sehir = typeof g.firmaSehir === "string" ? g.firmaSehir.trim().replace(/\s+/g, " ") : "";
  if (sehir.length > FIRMA_SEHRI.enFazla) throw new GonderimHatasi(`Şehir en fazla ${FIRMA_SEHRI.enFazla} karakter olabilir.`, 400);
  if (!gecerliTarih(g.baslangic)) throw new GonderimHatasi("Geçerli bir başlangıç tarihi gir.", 400);
  if (typeof g.cumartesi !== "boolean" || typeof g.ucretli !== "boolean" || typeof g.kendiFormu !== "boolean") {
    throw new GonderimHatasi("Başvuru bilgileri eksik.", 400);
  }
  let bitis: string;
  if (g.kendiFormu) {
    if (!gecerliTarih(g.elleBitis) || g.elleBitis < g.baslangic) throw new GonderimHatasi("Geçerli bir bitiş tarihi gir.", 400);
    bitis = g.elleBitis;
  } else {
    bitis = bitisTarihiBul(g.baslangic, { cumartesi: g.cumartesi }).bitis;
  }
  return { firma, firmaSehir: sehir || undefined, baslangic: g.baslangic, bitis, cumartesi: g.cumartesi, ucretli: g.ucretli };
}

/** Yazılan ad kayıtlı bir firmayla aynı mı (firma gruplarıyla aynı ad anahtarı: büyük/küçük harf, noktalama). */
export function kayitliFirmayiBul<T extends { ad: string }>(firmalar: T[], ad: string): T | undefined {
  const anahtar = firmaDegerAnahtari(5, ad);
  return anahtar ? firmalar.find((f) => firmaDegerAnahtari(5, f.ad) === anahtar) : undefined;
}
