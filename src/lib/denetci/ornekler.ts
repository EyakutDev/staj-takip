import { EK1_ORNEKLERI } from "../ornek-ek1";
import { ek1DenetiminiTamamla, type Ek1Denetci, type Gozlem } from "./ek1";

const PDF_ORNEKLERI = new Set(["S00", "S03", "S08"]);

export const denetimOrnekleri = EK1_ORNEKLERI.map(({ kod, ad, aciklama, baglam }) =>
  ({ kod, ad, aciklama, yuklemeTarihi: baglam.yuklemeTarihi, pdf: PDF_ORNEKLERI.has(kod) }));

export function ornekBul(kod: string) {
  return EK1_ORNEKLERI.find((o) => o.kod === kod);
}

/** Kullanıcıdan gelen dosya veya yol hiçbir zaman model girdisi olmaz. */
export function sentetikPdfAdi(kod: string) {
  return PDF_ORNEKLERI.has(kod) ? `${kod}.pdf` : undefined;
}

const varlik = (nesne: string, varMi = true): Gozlem => ({
  sonuc: varMi ? "DOGRU" : "YANLIS",
  gerekce: varMi ? `Sentetik örnekte ${nesne} görünüyor.` : `Sentetik örnekte ${nesne} yok.`,
});

export const sahteEk1Denetci: Ek1Denetci = {
  async denetle(kod) {
    const ornek = ornekBul(kod);
    if (!ornek) throw new Error("EK-1 örneği bulunamadı.");
    return ek1DenetiminiTamamla({
      alanlar: ornek.okuma,
      okunamayan: new Set(),
      okunamayanKase: new Set(),
      gozlemler: {
        0: varlik("EK-1 yaz stajı başlığı"),
        9: varlik("pozitif çalışan sayısı"),
        10: varlik("mühendis sayısı ve alanları"),
        19: varlik("işyeri kaşesi", kod !== "S03"),
        20: varlik("yetkili imzası"),
        22: varlik("öğrenci imzası"),
      },
    }, ornek.baglam);
  },
};
