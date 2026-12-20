import {
  EK1_ALAN_ADLARI, type Ek1Alani, type Ek1AlanSonucu, type Ek1Degerleri, type Ek1Karsilastirma,
} from "./alanlar";

type Okuma = { metin: string; guven: number; satirGuvenleri?: [number, number] };
export type Ek1Okumalari = Partial<Record<Ek1Alani, Okuma>>;

function duzenle(alan: Ek1Alani, deger: string) {
  const sonuc = deger.normalize("NFC").trim().toLocaleLowerCase("tr").replace(/\s+/gu, " ");
  if (alan === "numara") return sonuc.replace(/\s/g, "");
  if (alan === "baslangic" || alan === "bitis") return sonuc.replace(/\s/g, "").replace(/[/-]/g, ".");
  if (alan === "iletisim") return sonuc.replace(/\s/g, "");
  return sonuc;
}

function okumadaKarismisOlabilir(alan: Ek1Alani, okunan: string, beklenen: string) {
  if (alan === "iletisim") return okunan.replace(/©/g, "@") === beklenen;
  if (alan === "adSoyad" || alan === "firma" || alan === "turVeGun") {
    const isaretsiz = (metin: string) => metin.normalize("NFD").replace(/\p{M}/gu, "");
    return isaretsiz(okunan) === isaretsiz(beklenen);
  }
  return false;
}

/** İki satır da güvenilir olmalı. Fark için yalnızca değişen satırda yüksek güven aranır. */
function iletisimDurumu(beklenen: string, okuma: Okuma): Ek1AlanSonucu["durum"] {
  const asil = beklenen.trim().split(/\r?\n/);
  const satirlar = okuma.metin.trim().split(/\r?\n/);
  if (asil.length !== 2 || satirlar.length !== 2 || !okuma.satirGuvenleri) return "OKUNAMADI";
  let fark = false;
  for (let i = 0; i < 2; i++) {
    const guven = okuma.satirGuvenleri[i];
    const deger = duzenle("iletisim", satirlar[i]);
    if (!deger || !Number.isFinite(guven) || guven < 75 || deger.includes("©")) return "OKUNAMADI";
    if (deger === duzenle("iletisim", asil[i])) continue;
    if (guven < 88) return "OKUNAMADI";
    fark = true;
  }
  return fark ? "FARKLI" : "ESLESTI";
}

export function ek1AlanlariniKarsilastir(beklenen: Ek1Degerleri, okunan: Ek1Okumalari): Ek1Karsilastirma {
  const alanlar: Ek1AlanSonucu[] = [];
  for (const alan of EK1_ALAN_ADLARI) {
    if (!beklenen[alan]) continue;
    const okuma = okunan[alan];
    const okunanDeger = duzenle(alan, okuma?.metin ?? "");
    const beklenenDeger = duzenle(alan, beklenen[alan]);
    const durum = !okuma?.metin || okuma.guven < 75 ? "OKUNAMADI"
      : alan === "iletisim" && beklenen[alan].includes("\n") ? iletisimDurumu(beklenen[alan], okuma)
      : okunanDeger === beklenenDeger ? "ESLESTI"
      : okuma.guven >= 88 && !okumadaKarismisOlabilir(alan, okunanDeger, beklenenDeger) ? "FARKLI" : "OKUNAMADI";
    alanlar.push({
      alan, durum, beklenen: beklenen[alan],
      ...(durum !== "OKUNAMADI" && okuma ? { okunan: okuma.metin } : {}),
    });
  }
  return { durum: "TAMAMLANDI", alanlar };
}
