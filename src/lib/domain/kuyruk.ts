/**
 * Komisyon kuyruğu (UYGULAMA_PLANI 3.3): listeler, firma gruplaması, "Hazır" grubu ve "ilk kez" rozeti.
 */
import type { Basvuru, BasvuruDurumu, KontrolMaddesi } from "./types";
import { basvuruYolu, firmaGruplari, type FirmaGrubu } from "./firmalar";

export type KuyrukListesi = "inceleme" | "duzeltme" | "stajsonu";

export const KUYRUK_LISTELERI: Record<KuyrukListesi, { baslik: string; href: string; durumlar: BasvuruDurumu[] }> = {
  inceleme: { baslik: "İncelenecek", href: "/komisyon", durumlar: ["GONDERILDI", "INCELENIYOR"] },
  duzeltme: { baslik: "Düzeltmede", href: "/komisyon/duzeltme", durumlar: ["DUZELTME_BEKLIYOR", "STAJ_SONU_DUZELTME"] },
  stajsonu: { baslik: "Staj sonu", href: "/komisyon/staj-sonu", durumlar: ["STAJ_SONU_INCELEME"] },
};

/** Düzeltmede ve staj sonu başvuruları kendi listelerinin altında açılır; menü adrese bakar. */
const AYRINTI_KOKU: Partial<Record<KuyrukListesi, string>> = { duzeltme: "/komisyon/duzeltme", stajsonu: "/komisyon/staj-sonu" };

/** Başvurunun ayrıntı sayfası hangi listenin altında açılır: "basvuru" İncelenecek ve diğerleri. */
export function ayrintiListesi(durum: BasvuruDurumu): "basvuru" | "duzeltme" | "stajsonu" {
  const liste = kuyrukListesiBul(durum);
  return liste && AYRINTI_KOKU[liste] ? (liste as "duzeltme" | "stajsonu") : "basvuru";
}

/** Başvurunun komisyon ayrıntı adresi, bulunduğu listenin altında. Firma sırası yalnızca İncelenecek'te. */
export function kuyrukYolu(b: Pick<Basvuru, "id" | "durum">, firmaId?: string) {
  const liste = ayrintiListesi(b.durum);
  return liste === "basvuru" ? basvuruYolu(b.id, firmaId) : `${AYRINTI_KOKU[liste]}/${b.id}`;
}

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
  const kayitlar = tumu.some((x) => x.id === b.id) ? tumu : [...tumu, b];
  return firmaGruplari(kayitlar).find((g) => g.basvurular.some((x) => x.id === b.id))?.basvurular.length === 1;
}

export type KuyrukGorunumu = "tumu" | "firmaya" | "sorunlu";

export interface KuyrukGrubu {
  anahtar: string;
  baslik: string | null;
  /** Firma grubunda: firma ilk kez öğrenci alıyor. */
  ilkKez?: boolean;
  firmaId?: string;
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
export function kuyrukGruplari(liste: Basvuru[], gorunum: KuyrukGorunumu, firmalar?: FirmaGrubu[]): KuyrukGrubu[] {
  if (gorunum === "sorunlu") {
    return [{ anahtar: "sorunlu", baslik: null, basvurular: liste.filter((b) => !hazirMi(b)) }];
  }
  if (gorunum === "firmaya") {
    return (firmalar ?? firmaGruplari(liste))
      .map((firma) => {
        const ids = new Set(firma.basvurular.map((b) => b.id));
        const basvurular = liste.filter((b) => ids.has(b.id));
        return { anahtar: firma.id, firmaId: firma.id, baslik: firma.ad, ilkKez: firma.basvurular.length === 1, basvurular };
      })
      .filter((g) => g.basvurular.length > 0)
      .sort((a, b) => b.basvurular.length - a.basvurular.length || a.baslik.localeCompare(b.baslik, "tr"));
  }
  const hazir = liste.filter(hazirMi);
  const kalan = liste.filter((b) => !hazirMi(b));
  return [
    ...(hazir.length ? [{ anahtar: "hazir", baslik: "Hazır", hazir: true, basvurular: hazir }] : []),
    { anahtar: "kalan", baslik: hazir.length ? "İncelenecek" : null, basvurular: kalan },
  ];
}
