import type { Ek1Okuma } from "../domain/denetim";
import { DURUM_BILGISI, KARAR_DURUMLARI, komisyonGecisi } from "../domain/durum";
import { firmaOnayiylaEslesir, type FirmaOnaylari } from "../domain/firmalar";
import type { BasvuruDurumu, Belge, KontrolSonucu } from "../domain/types";

/**
 * Komisyon kararının etkisi (UYGULAMA_PLANI 3.3). Veritabanına dokunmaz: ne değişeceğini
 * hesaplar, `karar.ts` bunu tek bir işlemde uygular. Ekrandaki kurallarla aynıdır; sunucu
 * istemciye güvenmeden yeniden denetler.
 */

export type MaddeKarari = "SAYILIR" | "SAYILMAZ" | "SOR";
export type KararTuru = "onay" | "duzeltme";

export interface KararGirdisi {
  tur: KararTuru;
  /** Düzeltmede öğrencinin göreceği gerekçe. */
  gerekce?: string;
  /** "belgeId:maddeKodu" → karar. Yalnızca sistemin TAMAM demediği maddeler. */
  kararlar: Record<string, MaddeKarari>;
}

export interface KararOncesi {
  durum: BasvuruDurumu;
  /** EK-1 okuması ve firmanın onaylı alanları: eşleşen belirsiz maddeler yeniden sorulmaz (karar 18). */
  ek1?: Ek1Okuma | null;
  firmaOnaylari?: FirmaOnaylari;
  belgeler: { id: string; tur: Belge["tur"]; durum: Belge["durum"]; kontroller: { kod: string; sonuc: KontrolSonucu }[] }[];
}

export interface KararPlani {
  /** GONDERILDI'den gelindiyse önce INCELENIYOR'a geçilir (işlem kaydı için). */
  incelemeyeAlindi: boolean;
  hedef: BasvuruDurumu;
  kontroller: { belgeId: string; kod: string; sonuc: KontrolSonucu; aciklama: string }[];
  belgeler: { belgeId: string; durum: Belge["durum"]; komisyonNotu: string | null }[];
  islem: { islem: string; detay?: string; notMetni?: string };
  bildirim: { baslik: string; metin: string; baglanti: string };
}

export class KararHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

export const GEREKCE_EN_AZ = 5;
export const GEREKCE_EN_FAZLA = 2000;
const EN_FAZLA_MADDE = 200;
const MADDE_KARARLARI: MaddeKarari[] = ["SAYILIR", "SAYILMAZ", "SOR"];

const MADDE_SONUCU: Record<MaddeKarari, { sonuc: KontrolSonucu; aciklama: string }> = {
  SAYILIR: { sonuc: "TAMAM", aciklama: "Komisyon kararı: sayılır." },
  SAYILMAZ: { sonuc: "EKSIK", aciklama: "Komisyon kararı: sayılmaz, düzeltilmeli." },
  SOR: { sonuc: "EKSIK", aciklama: "Komisyon bu madde için öğrenciden açıklama istedi." },
};

const ISLEM: Partial<Record<BasvuruDurumu, string>> = {
  ONAYLANDI: "Onaylandı",
  DUZELTME_BEKLIYOR: "Düzeltmeye gönderildi",
  TAMAMLANDI: "Danışman listesine aktarıldı",
  STAJ_SONU_DUZELTME: "Defter düzeltmesi istendi",
};

const BILDIRIM: Partial<Record<BasvuruDurumu, { baslik: string; baglanti: string }>> = {
  ONAYLANDI: { baslik: "Başvurun onaylandı", baglanti: "/ogrenci" },
  DUZELTME_BEKLIYOR: { baslik: "Başvurunda düzeltme istendi", baglanti: "/ogrenci/basvuru" },
  TAMAMLANDI: { baslik: "Stajın tamamlandı", baglanti: "/ogrenci" },
  STAJ_SONU_DUZELTME: { baslik: "Defterinde düzeltme istendi", baglanti: "/ogrenci/defter" },
};

/** İstek gövdesini denetler; bilinmeyen alanları atar. */
export function kararGirdisiniAyikla(govde: unknown): KararGirdisi {
  const g = (govde ?? {}) as Record<string, unknown>;
  if (g.tur !== "onay" && g.tur !== "duzeltme") throw new KararHatasi("Karar türü onay ya da düzeltme olmalı.", 400);
  const ham = g.kararlar ?? {};
  if (typeof ham !== "object" || Array.isArray(ham)) throw new KararHatasi("Madde kararları geçersiz.", 400);
  const girisler = Object.entries(ham as Record<string, unknown>);
  if (girisler.length > EN_FAZLA_MADDE) throw new KararHatasi("Çok fazla madde kararı.", 400);
  const kararlar: Record<string, MaddeKarari> = {};
  for (const [anahtar, k] of girisler) {
    if (!/^[\w-]{1,64}:[\w-]{1,64}$/u.test(anahtar) || !MADDE_KARARLARI.includes(k as MaddeKarari)) {
      throw new KararHatasi("Madde kararları geçersiz.", 400);
    }
    kararlar[anahtar] = k as MaddeKarari;
  }
  if (g.gerekce !== undefined && typeof g.gerekce !== "string") throw new KararHatasi("Gerekçe metin olmalı.", 400);
  return { tur: g.tur, kararlar, ...(typeof g.gerekce === "string" ? { gerekce: g.gerekce } : {}) };
}

export function kararPlani(once: KararOncesi, girdi: KararGirdisi): KararPlani {
  if (!KARAR_DURUMLARI.includes(once.durum)) {
    throw new KararHatasi("Bu başvuru için şu an komisyon kararı verilemez. Sayfayı yenile.", 409);
  }

  // Her madde kararı bu başvurudaki, sistemin TAMAM demediği bir maddeye ait olmalı.
  const kontroller: KararPlani["kontroller"] = [];
  const geriDonenBelgeler = new Set<string>();
  for (const [anahtar, k] of Object.entries(girdi.kararlar)) {
    const [belgeId, kod] = anahtar.split(":");
    const belge = once.belgeler.find((b) => b.id === belgeId);
    const kontrol = belge?.kontroller.find((x) => x.kod === kod);
    if (!belge || !kontrol) throw new KararHatasi("Karar verilen bir madde bu başvuruda yok. Sayfayı yenile.", 409);
    if (kontrol.sonuc === "TAMAM") throw new KararHatasi("Sistemin geçtiği maddeye karar verilmez.", 400);
    kontroller.push({ belgeId, kod, ...MADDE_SONUCU[k] });
    if (k !== "SAYILIR") geriDonenBelgeler.add(belgeId);
  }

  // Firma onayıyla eşleşen, komisyonun ayrıca karar vermediği EK-1 maddeleri kabul edilir.
  const firmaOnayli = new Set<string>();
  if (once.ek1 && once.firmaOnaylari) {
    for (const b of once.belgeler.filter((x) => x.tur === "BASVURU_FORMU")) {
      for (const k of b.kontroller) {
        const anahtar = `${b.id}:${k.kod}`;
        const kontrol = { id: k.kod, sonuc: k.sonuc, baslik: "", kaynak: "KURAL" as const };
        if (!girdi.kararlar[anahtar] && firmaOnayiylaEslesir(once.ek1, kontrol, once.firmaOnaylari)) {
          firmaOnayli.add(anahtar);
          kontroller.push({ belgeId: b.id, kod: k.kod, sonuc: "TAMAM", aciklama: "Firmanın onaylı bilgisiyle eşleşti." });
        }
      }
    }
  }

  const gerekce = girdi.gerekce?.trim() ?? "";
  if (girdi.tur === "onay" && geriDonenBelgeler.size > 0) {
    throw new KararHatasi("Sayılmaz ya da öğrenciye sorulacak madde varken onaylanamaz.", 400);
  }
  if (girdi.tur === "onay") {
    // Onay için sistemin geçmediği her maddeye karar verilmiş olmalı.
    const acik = once.belgeler.filter((b) => b.durum !== "YUKLENMEDI")
      .flatMap((b) => b.kontroller.filter((k) => k.sonuc !== "TAMAM").map((k) => `${b.id}:${k.kod}`))
      .filter((anahtar) => !girdi.kararlar[anahtar] && !firmaOnayli.has(anahtar));
    if (acik.length) throw new KararHatasi(`${acik.length} madde için karar verilmeden onaylanamaz.`, 400);
  }
  if (girdi.tur === "duzeltme" && (gerekce.length < GEREKCE_EN_AZ || gerekce.length > GEREKCE_EN_FAZLA)) {
    throw new KararHatasi(`Gerekçe ${GEREKCE_EN_AZ}–${GEREKCE_EN_FAZLA} karakter olmalı.`, 400);
  }

  const hedef = komisyonGecisi(once.durum, girdi.tur);
  const yuklenmis = once.belgeler.filter((b) => b.durum !== "YUKLENMEDI");
  let belgeler: KararPlani["belgeler"];
  if (girdi.tur === "onay") {
    belgeler = yuklenmis.map((b) => ({ belgeId: b.id, durum: "KABUL", komisyonNotu: null }));
  } else {
    // Gerekçe, geri çevrilen maddelerin belgelerine yazılır; madde seçilmeden yazılmış serbest bir
    // gerekçe, henüz kabul edilmemiş belgelere (yoksa ilk belgeye) gider.
    const hedefler = geriDonenBelgeler.size
      ? once.belgeler.filter((b) => geriDonenBelgeler.has(b.id))
      : yuklenmis.filter((b) => b.durum !== "KABUL");
    const secilen = hedefler.length ? hedefler : once.belgeler.slice(0, 1);
    belgeler = secilen.map((b) => ({ belgeId: b.id, durum: "DUZELTME", komisyonNotu: gerekce }));
  }

  const kabulSayisi = kontroller.filter((k) => k.sonuc === "TAMAM").length;
  const ilkSatir = gerekce.split("\n").map((s) => s.replace(/^[•\-\s]+/u, "").trim()).find(Boolean) ?? "";
  const detay = girdi.tur === "duzeltme"
    ? (ilkSatir.length > 120 ? `${ilkSatir.slice(0, 119)}…` : ilkSatir)
    : kabulSayisi ? `${kabulSayisi} madde komisyonca kabul edildi` : undefined;
  const bildirim = BILDIRIM[hedef]!;

  return {
    incelemeyeAlindi: once.durum === "GONDERILDI",
    hedef,
    kontroller,
    belgeler,
    islem: { islem: ISLEM[hedef]!, ...(detay ? { detay } : {}), ...(girdi.tur === "duzeltme" ? { notMetni: gerekce } : {}) },
    bildirim: { ...bildirim, metin: DURUM_BILGISI[hedef].ogrenciMesaji },
  };
}
