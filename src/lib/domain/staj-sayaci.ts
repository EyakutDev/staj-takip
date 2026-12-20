import { gunFarki, isGunuSay } from "./kurallar";
import { resmiTatiller } from "../config/staj-kurallari";
import type { Basvuru } from "./types";

export function stajSayaci(b: Pick<Basvuru, "durum" | "baslangic" | "bitis" | "cumartesi" | "ek1">, bugun: string) {
  const yil = Number(b.baslangic.slice(0, 4));
  const sonYil = Number(b.bitis.slice(0, 4));
  const tatiller = resmiTatiller(yil).concat(sonYil === yil ? [] : resmiTatiller(sonYil));
  const isGunu = isGunuSay(b.baslangic, b.bitis, tatiller, { cumartesi: b.cumartesi ?? b.ek1?.cumartesi === "E" });
  const basladi = b.durum === "STAJDA";
  const bitti = b.durum === "TAMAMLANDI" || b.durum === "STAJ_SONU_INCELEME" || b.durum === "STAJ_SONU_DUZELTME";
  if (bitti || bugun > b.bitis) return { etiket: "Staj süresi", deger: isGunu, birim: "iş günü", isGunu };
  const devam = basladi || bugun >= b.baslangic;
  return {
    etiket: devam ? "Stajın bitişine kalan" : "Staja kalan",
    deger: gunFarki(bugun, devam ? b.bitis : b.baslangic), birim: "gün", isGunu,
  };
}
