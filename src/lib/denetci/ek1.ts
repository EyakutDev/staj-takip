import { bosMu, dahiliNumaraMi, telefonlariAyir } from "../domain/bicim";
import { EK1_MADDELERI, ek1KuralDenetimi, kontrolMaddelerineCevir, madde25,
  type DenetimBaglami, type Ek1Okuma, type MaddeKarari, type MaddeSonucu } from "../domain/denetim";

export const MODEL_MADDELERI = [0, 9, 10, 19, 20, 22] as const;
export type ModelMaddesi = (typeof MODEL_MADDELERI)[number];
export type Gozlem = { sonuc: MaddeSonucu; gerekce: string };

export interface Ek1Okumasi {
  alanlar: Ek1Okuma;
  /** Görüldüğü hâlde boş olan alanlardan ayrı tutulur. */
  okunamayan: ReadonlySet<keyof Ek1Okuma>;
  /** Kaşenin kendisi ya da içindeki iletişim bilgisi ayırt edilemedi. */
  okunamayanKase: ReadonlySet<"firmaTelefon" | "firmaEposta" | "yetkiliTelefon" | "yetkiliEposta">;
  gozlemler: Record<ModelMaddesi, Gozlem>;
}

export interface Ek1DenetimSonucu {
  okuma: Ek1Okuma;
  kararlar: MaddeKarari[];
  kontroller: ReturnType<typeof kontrolMaddelerineCevir>;
}

export interface Ek1Denetci {
  denetle(kod: string): Promise<Ek1DenetimSonucu>;
}

const ALANLAR: Partial<Record<number, readonly (keyof Ek1Okuma)[]>> = {
  1: ["ogrenciNo"],
  2: ["adSoyad"],
  3: ["tcKimlik"],
  4: ["ogrenciEposta", "ogrenciTelefon"],
  5: ["firmaAdi"],
  6: ["faaliyetAlani"],
  7: ["firmaTelefon"],
  8: ["firmaEposta"],
  11: ["yurtDisi"],
  12: ["baslangic", "bitis"],
  13: ["cumartesi"],
  14: ["ucret"],
  15: ["yetkiliAdSoyad"],
  16: ["yetkiliUnvan"],
  17: ["yetkiliEposta"],
  18: ["yetkiliTelefon"],
  21: ["onayTarihi", "baslangic"],
  26: ["baslangic", "bitis", "cumartesi", "gunSayisi"],
};

/** İki uygulama da aynı kural motorundan geçer. Okunamayan değer eksik bir alan sayılmaz. */
export function ek1DenetiminiTamamla(okuma: Ek1Okumasi, baglam: DenetimBaglami): Ek1DenetimSonucu {
  const { alanlar, okunamayan, okunamayanKase, gozlemler } = okuma;
  const belgeUygun = gozlemler[0].sonuc === "DOGRU";
  const kurallar = new Map(belgeUygun ? ek1KuralDenetimi(alanlar, baglam).map((k) => [k.madde, k]) : []);
  const kararlar = EK1_MADDELERI.map(({ madde, kararTuru }): MaddeKarari => {
    const karar = (sonuc: MaddeSonucu, gerekce: string, okunamadi = false): MaddeKarari =>
      ({ madde, kararTuru, sonuc, gerekce, ...(okunamadi ? { okunamadi } : {}) });

    if (madde === 0) return karar(gozlemler[0].sonuc, gozlemler[0].gerekce);
    if (!belgeUygun) return karar("BELIRSIZ", "EK-1 yaz stajı formu doğrulanamadığı için bu madde değerlendirilmedi.");
    if (madde === 25) {
      return okunamayan.has("baslikKutusu")
        ? karar("BELIRSIZ", "Başlık kutusundaki alanların tamamı okunamadı.", true)
        : kurallar.get(madde) ?? madde25(alanlar);
    }
    if (madde === 9 || madde === 10) {
      const alan = madde === 9 ? "calisanSayisi" : "muhendisSayisi";
      if (okunamayan.has(alan)) return karar("BELIRSIZ", "Sayı alanı okunamadı.", true);
      if (bosMu(alanlar[alan])) return karar("YANLIS", "Sayı alanı boş.");
      return karar(gozlemler[madde].sonuc, gozlemler[madde].gerekce);
    }
    if (madde === 19 || madde === 20 || madde === 22) {
      return karar(gozlemler[madde].sonuc, gozlemler[madde].gerekce);
    }

    const gecerli = kurallar.get(madde)!;
    const uyrukOkunamadi = madde === 3 && alanlar.tcKimlik?.trim().startsWith("99") && okunamayan.has("uyruk");
    const dahiliVar = madde === 18 && !!alanlar.yetkiliTelefon && telefonlariAyir(alanlar.yetkiliTelefon).some(dahiliNumaraMi);
    const firmaDahili = dahiliVar && gecerli.sonuc !== "DOGRU" &&
      (okunamayan.has("firmaTelefon") || okunamayanKase.has("firmaTelefon"));
    const kaseOkunamadi = gecerli.sonuc !== "DOGRU" && (
      (madde === 7 && bosMu(alanlar.firmaTelefon) && okunamayanKase.has("firmaTelefon")) ||
      (madde === 8 && bosMu(alanlar.firmaEposta) && okunamayanKase.has("firmaEposta")) ||
      (madde === 17 && bosMu(alanlar.yetkiliEposta) && okunamayanKase.has("yetkiliEposta")) ||
      (madde === 18 && (bosMu(alanlar.yetkiliTelefon) || dahiliVar) && okunamayanKase.has("yetkiliTelefon"))
    );
    if (uyrukOkunamadi || firmaDahili || kaseOkunamadi || ALANLAR[madde]?.some((a) => okunamayan.has(a))) {
      return karar("BELIRSIZ", "Bu kural için gereken bilgi okunamadı. Belgeyi komisyonda incele.", true);
    }
    return gecerli;
  });
  return { okuma: belgeUygun ? alanlar : {}, kararlar, kontroller: kontrolMaddelerineCevir(kararlar) };
}
