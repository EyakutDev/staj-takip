/**
 * Komisyon kuyruğu (UYGULAMA_PLANI 3.3): listeler, firma gruplaması, "Hazır" grubu ve "ilk kez" rozeti.
 */
import type { Basvuru, BasvuruDurumu, KontrolMaddesi } from "./types";

export type KuyrukListesi = "inceleme" | "duzeltme" | "stajsonu";

export const KUYRUK_LISTELERI: Record<KuyrukListesi, { baslik: string; href: string; durumlar: BasvuruDurumu[] }> = {
  inceleme: { baslik: "İncelenecek", href: "/komisyon", durumlar: ["GONDERILDI", "INCELENIYOR"] },
  duzeltme: { baslik: "Düzeltmede", href: "/komisyon/duzeltme", durumlar: ["DUZELTME_BEKLIYOR", "STAJ_SONU_DUZELTME"] },
  stajsonu: { baslik: "Staj sonu", href: "/komisyon/staj-sonu", durumlar: ["STAJ_SONU_INCELEME"] },
};

/** Başvurunun hangi kuyruk listesinde durduğu; hiçbirinde değilse null. */
export function kuyrukListesiBul(durum: BasvuruDurumu): KuyrukListesi | null {
  for (const [ad, l] of Object.entries(KUYRUK_LISTELERI)) if (l.durumlar.includes(durum)) return ad as KuyrukListesi;
  return null;
}

export function listedekiler(basvurular: Basvuru[], liste: KuyrukListesi): Basvuru[] {
  const durumlar = KUYRUK_LISTELERI[liste].durumlar;
  // Eski gönderilen önce: kuyrukta sıra bekleyen en uzun bekleyen.
  return basvurular.filter((b) => durumlar.includes(b.durum)).sort((a, b) => a.guncellenme.localeCompare(b.guncellenme));
}

export const tumKontroller = (b: Basvuru): KontrolMaddesi[] => b.belgeler.flatMap((d) => d.kontroller);

/** Komisyonun bakması gereken maddeler (doğru olmayanlar). */
export const sorunluMaddeler = (b: Basvuru): KontrolMaddesi[] => tumKontroller(b).filter((k) => k.sonuc !== "TAMAM");

/**
 * "Hazır": EK-1'in 25 maddesi ve diğer belgelerin kontrolleri doğru. Bu başvurular toplu onaylanabilir.
 * Kontrolü hiç olmayan başvuru hazır sayılmaz (denetim yapılmamış demektir).
 */
export function hazirMi(b: Basvuru): boolean {
  const k = tumKontroller(b);
  return k.length > 0 && k.every((x) => x.sonuc === "TAMAM");
}

/** Firma daha önce (bu başvuru dışında) hiç öğrenci almamışsa true. */
export function ilkKezMi(b: Basvuru, tumu: Basvuru[]): boolean {
  return !tumu.some((x) => x.id !== b.id && x.firma === b.firma);
}

export type KuyrukGorunumu = "tumu" | "firmaya" | "sorunlu";

export interface KuyrukGrubu {
  anahtar: string;
  baslik: string | null;
  /** Firma grubunda: firma ilk kez öğrenci alıyor. */
  ilkKez?: boolean;
  /** "Hazır" grubu: toplu onaylanabilir. */
  hazir?: boolean;
  basvurular: Basvuru[];
}

/**
 * Kuyruğu görünüme göre gruplar.
 * - tumu: üstte "Hazır" grubu (varsa), altında kalanlar.
 * - firmaya: firma başlıkları altında, en kalabalık firma önce.
 * - sorunlu: yalnızca doğru olmayan maddesi olanlar.
 */
export function kuyrukGruplari(liste: Basvuru[], gorunum: KuyrukGorunumu, tumu: Basvuru[] = liste): KuyrukGrubu[] {
  if (gorunum === "sorunlu") {
    return [{ anahtar: "sorunlu", baslik: null, basvurular: liste.filter((b) => !hazirMi(b)) }];
  }
  if (gorunum === "firmaya") {
    const firmalar = new Map<string, Basvuru[]>();
    for (const b of liste) firmalar.set(b.firma, [...(firmalar.get(b.firma) ?? []), b]);
    return [...firmalar.entries()]
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "tr"))
      .map(([firma, bs]) => ({ anahtar: firma, baslik: firma, ilkKez: bs.every((b) => ilkKezMi(b, tumu)) && bs.length === 1, basvurular: bs }));
  }
  const hazir = liste.filter(hazirMi);
  const kalan = liste.filter((b) => !hazirMi(b));
  return [
    ...(hazir.length ? [{ anahtar: "hazir", baslik: "Hazır", hazir: true, basvurular: hazir }] : []),
    { anahtar: "kalan", baslik: hazir.length ? "İncelenecek" : null, basvurular: kalan },
  ];
}
