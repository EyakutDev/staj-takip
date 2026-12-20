import {
  EK1_ALAN_ADLARI, type Ek1Alani, type Ek1AlanSonucu, type Ek1Degerleri, type Ek1Karsilastirma,
} from "./alanlar";

export type Ek1Okumalari = Partial<Record<Ek1Alani, { metin: string; guven: number }>>;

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

export function ek1AlanlariniKarsilastir(beklenen: Ek1Degerleri, okunan: Ek1Okumalari): Ek1Karsilastirma {
  const alanlar: Ek1AlanSonucu[] = [];
  for (const alan of EK1_ALAN_ADLARI) {
    if (!beklenen[alan]) continue;
    const okuma = okunan[alan];
    const okunanDeger = duzenle(alan, okuma?.metin ?? "");
    const beklenenDeger = duzenle(alan, beklenen[alan]);
    const durum = !okuma?.metin || okuma.guven < 75 ? "OKUNAMADI"
      : okunanDeger === beklenenDeger ? "ESLESTI"
      : okuma.guven >= 88 && !okumadaKarismisOlabilir(alan, okunanDeger, beklenenDeger) ? "FARKLI" : "OKUNAMADI";
    alanlar.push({
      alan, durum, beklenen: beklenen[alan],
      ...(durum !== "OKUNAMADI" && okuma ? { okunan: okuma.metin } : {}),
    });
  }
  return { durum: "TAMAMLANDI", alanlar };
}
