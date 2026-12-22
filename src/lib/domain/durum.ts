import type { BasvuruDurumu, Rol } from "./types";

/**
 * Başvuru durum makinesi.
 * Her geçiş hangi rolün yapabileceğini belirtir; UI butonları ve
 * (ileride) API uç noktaları aynı tabloyu kullanır.
 */
export const DURUM_BILGISI: Record<
  BasvuruDurumu,
  { etiket: string; ton: Ton; ogrenciMesaji: string }
> = {
  TASLAK: {
    etiket: "Taslak",
    ton: "gri",
    ogrenciMesaji: "Başvurun henüz gönderilmedi. Kaldığın yerden devam edebilirsin.",
  },
  GONDERILDI: {
    etiket: "Gönderildi",
    ton: "mavi",
    ogrenciMesaji: "Başvurun alındı, komisyon incelemesini bekliyor.",
  },
  INCELENIYOR: {
    etiket: "İnceleniyor",
    ton: "mavi",
    ogrenciMesaji: "Komisyon belgelerini inceliyor.",
  },
  DUZELTME_BEKLIYOR: {
    etiket: "Düzeltme bekliyor",
    ton: "turuncu",
    ogrenciMesaji: "Bazı belgelerinde düzeltme istendi. Ayrıntılar aşağıda.",
  },
  ONAYLANDI: {
    etiket: "Onaylandı",
    ton: "yesil",
    ogrenciMesaji: "Komisyon başvurunu onayladı. Sigorta için büroya iletilecek.",
  },
  BUROYA_ILETILDI: {
    etiket: "Büroya iletildi",
    ton: "mor",
    ogrenciMesaji:
      "Dosyan sigorta işlemleri için staj bürosuna iletildi. Staja başlamadan önce işe giriş bildirgeni e-Devlet'ten kontrol et.",
  },
  STAJDA: {
    etiket: "Stajda",
    ton: "mor",
    ogrenciMesaji: "Staj devam ediyor. Bitince defterini tarayıp yükle.",
  },
  STAJ_SONU_INCELEME: {
    etiket: "Staj sonu inceleme",
    ton: "mavi",
    ogrenciMesaji: "Staj defterin ve sicil fişin komisyonda inceleniyor.",
  },
  STAJ_SONU_DUZELTME: {
    etiket: "Defter düzeltme",
    ton: "turuncu",
    ogrenciMesaji: "Komisyon defterinde düzeltme istedi. Notunu oku, defterin yeni sürümünü yükle.",
  },
  TAMAMLANDI: {
    etiket: "Tamamlandı",
    ton: "yesil",
    ogrenciMesaji:
      "Staj süreciniz staj komisyonu tarafından tamamlanmıştır. Danışmanınızın not girişi beklenmektedir.",
  },
};

export type Ton = "gri" | "mavi" | "turuncu" | "yesil" | "mor" | "kirmizi";

interface Gecis {
  hedef: BasvuruDurumu;
  roller: Rol[];
  eylem: string;
}

export const GECISLER: Record<BasvuruDurumu, Gecis[]> = {
  TASLAK: [{ hedef: "GONDERILDI", roller: ["OGRENCI"], eylem: "Başvuruyu gönder" }],
  GONDERILDI: [{ hedef: "INCELENIYOR", roller: ["KOMISYON"], eylem: "İncelemeye al" }],
  INCELENIYOR: [
    { hedef: "ONAYLANDI", roller: ["KOMISYON"], eylem: "Onayla" },
    { hedef: "DUZELTME_BEKLIYOR", roller: ["KOMISYON"], eylem: "Düzeltmeye gönder" },
  ],
  DUZELTME_BEKLIYOR: [
    { hedef: "GONDERILDI", roller: ["OGRENCI"], eylem: "Düzeltilmiş belgeleri gönder" },
  ],
  ONAYLANDI: [
    { hedef: "BUROYA_ILETILDI", roller: ["KOMISYON"], eylem: "Sigorta için büroya gönder" },
  ],
  BUROYA_ILETILDI: [{ hedef: "STAJDA", roller: ["OGRENCI", "KOMISYON"], eylem: "Staja başladım" }],
  STAJDA: [
    { hedef: "STAJ_SONU_INCELEME", roller: ["OGRENCI"], eylem: "Defteri yükle ve gönder" },
  ],
  STAJ_SONU_INCELEME: [
    { hedef: "TAMAMLANDI", roller: ["KOMISYON"], eylem: "Stajı onayla ve danışman listesine aktar" },
    { hedef: "STAJ_SONU_DUZELTME", roller: ["KOMISYON"], eylem: "Sayfa düzeltmesi iste" },
  ],
  STAJ_SONU_DUZELTME: [
    { hedef: "STAJ_SONU_INCELEME", roller: ["OGRENCI"], eylem: "Düzeltilmiş sayfaları gönder" },
  ],
  TAMAMLANDI: [],
};

export function gecisMumkunMu(
  mevcut: BasvuruDurumu,
  hedef: BasvuruDurumu,
  rol: Rol,
): boolean {
  return GECISLER[mevcut].some((g) => g.hedef === hedef && g.roller.includes(rol));
}

export function gecisYap(mevcut: BasvuruDurumu, hedef: BasvuruDurumu, rol: Rol): BasvuruDurumu {
  if (!gecisMumkunMu(mevcut, hedef, rol)) {
    throw new Error(`Geçersiz geçiş: ${mevcut} → ${hedef} (${rol})`);
  }
  return hedef;
}

/** Komisyonun karar verebildiği durumlar. */
export const KARAR_DURUMLARI: BasvuruDurumu[] = ["GONDERILDI", "INCELENIYOR", "STAJ_SONU_INCELEME"];

/** Komisyonun onay ya da düzeltme geçişi. Gönderilmiş başvuru önce incelemeye alınır. */
export function komisyonGecisi(durum: BasvuruDurumu, tur: "onay" | "duzeltme"): BasvuruDurumu {
  const d = durum === "GONDERILDI" ? gecisYap(durum, "INCELENIYOR", "KOMISYON") : durum;
  const g = GECISLER[d].find((x) => x.roller.includes("KOMISYON") && x.hedef.includes("DUZELTME") === (tur === "duzeltme"));
  if (!g) throw new Error(`${d} durumunda komisyon ${tur} yapamaz`);
  return gecisYap(d, g.hedef, "KOMISYON");
}

/** Öğrenci zaman çizelgesinde gösterilen ana aşamalar (düzeltme döngüleri hariç). */
export const ANA_ASAMALAR: { durumlar: BasvuruDurumu[]; etiket: string; kisa: string }[] = [
  { durumlar: ["TASLAK", "GONDERILDI"], etiket: "Başvuru", kisa: "Başvuru" },
  { durumlar: ["INCELENIYOR", "DUZELTME_BEKLIYOR"], etiket: "Komisyon incelemesi", kisa: "Komisyon" },
  { durumlar: ["ONAYLANDI", "BUROYA_ILETILDI"], etiket: "Sigorta", kisa: "Sigorta" },
  { durumlar: ["STAJDA"], etiket: "Staj", kisa: "Staj" },
  { durumlar: ["STAJ_SONU_INCELEME", "STAJ_SONU_DUZELTME"], etiket: "Defter ve sicil fişi", kisa: "Defter" },
  { durumlar: ["TAMAMLANDI"], etiket: "Tamamlandı", kisa: "Not" },
];

/** Öğrenci ana sayfasındaki hero: tek cümlelik durum ve iki kısa not. */
export const OGRENCI_HERO: Record<BasvuruDurumu, { baslik: string; notlar: string[] }> = {
  TASLAK: { baslik: "Başvurun taslakta", notlar: ["Komisyona henüz gönderilmedi"] },
  GONDERILDI: { baslik: "Başvurun gönderildi", notlar: ["Komisyon sıraya aldı", "Senden bir şey beklenmiyor"] },
  INCELENIYOR: { baslik: "Başvurun komisyonda", notlar: ["Karar genelde 1–2 iş günü", "Senden bir şey beklenmiyor"] },
  DUZELTME_BEKLIYOR: { baslik: "Düzeltme istendi", notlar: ["Yalnızca işaretli maddeleri düzelt"] },
  ONAYLANDI: { baslik: "Başvurun onaylandı", notlar: ["Sigorta için büroya iletilecek"] },
  BUROYA_ILETILDI: { baslik: "Sigorta girişin yapılıyor", notlar: ["İşe giriş bildirgeni e-Devlet'ten kontrol et"] },
  STAJDA: { baslik: "Stajdasın", notlar: ["Bitince defterini yükle"] },
  STAJ_SONU_INCELEME: { baslik: "Defterin komisyonda", notlar: ["Senden bir şey beklenmiyor"] },
  STAJ_SONU_DUZELTME: { baslik: "Defter düzeltmesi istendi", notlar: ["Defterin tamamını yeniden yükle"] },
  TAMAMLANDI: { baslik: "Stajın tamamlandı", notlar: ["Danışmanının not girişi bekleniyor"] },
};

export function asamaIndeksi(durum: BasvuruDurumu): number {
  return ANA_ASAMALAR.findIndex((a) => a.durumlar.includes(durum));
}
