import type { AktarmaNedeni, OgrenciSorusu, SoruGrubu, SoruYaniti, YanitDurumu } from "./types";

/**
 * Komisyon soruları (UYGULAMA_PLANI 3.7). Grubun sekmesi veriden türetilir:
 * - aktarılan: asistan yanıt vermedi, komisyon henüz yanıtlamadı;
 * - kontrol: asistan otomatik yanıt verdi, yetkili bakmadı;
 * - arşiv: yetkili yanıtladı ya da otomatik yanıtı inceledi.
 */
export type SoruSekmesi = "aktarilan" | "kontrol" | "arsiv";

export const AKTARMA_NEDENI: Record<AktarmaNedeni, { etiket: string; uyari: boolean }> = {
  KAYNAK_YOK: { etiket: "Kaynak bulunamadı", uyari: false },
  KAYNAK_YETERSIZ: { etiket: "Kaynak yetersiz", uyari: false },
  CELISKI: { etiket: "Kaynaklar çelişkili", uyari: true },
};

export const YANIT_DURUMU: Record<YanitDurumu, string> = {
  OTOMATIK: "Otomatik yanıt",
  YETKILI_INCELEDI: "Yetkili inceledi",
  YETKILI_DUZELTTI: "Yetkili düzeltti",
  KOMISYON_ONAYLI: "Komisyon onaylı",
};

export function soruSekmesi(g: SoruGrubu): SoruSekmesi {
  if (!g.yanit) return "aktarilan";
  return g.yanit.durum === "OTOMATIK" ? "kontrol" : "arsiv";
}

/** Gruptaki en son sorunun tarihi. */
export function sonSoruTarihi(g: SoruGrubu): string {
  return g.sorular.reduce((son, s) => (s.tarih > son ? s.tarih : son), "");
}

/** Sekmedeki gruplar: aktarılanlar son soruya, arşiv yanıt tarihine göre en yeni önce; kontrolde en kalabalık önce. */
export function sekmedekiler(gruplar: SoruGrubu[], sekme: SoruSekmesi): SoruGrubu[] {
  const liste = gruplar.filter((g) => soruSekmesi(g) === sekme);
  if (sekme === "arsiv") return liste.sort((a, b) => (b.yanit!.tarih > a.yanit!.tarih ? 1 : -1));
  if (sekme === "kontrol") return liste.sort((a, b) => b.ogrenciSayisi - a.ogrenciSayisi);
  return liste.sort((a, b) => (sonSoruTarihi(b) > sonSoruTarihi(a) ? 1 : -1));
}

export function yediGunBaslangici(bugun: string) {
  const sinir = new Date(`${bugun}T00:00:00Z`);
  sinir.setUTCDate(sinir.getUTCDate() - 6);
  return sinir.toISOString().slice(0, 10);
}

/** Veritabanısız demoda yalnızca tarihli sorular sayılır, grup büyüklüğü tahmin olarak kullanılmaz. */
export function haftaOzeti(gruplar: SoruGrubu[], bugun: string) {
  const esik = yediGunBaslangici(bugun);
  let soru = 0;
  let asistan = 0;
  for (const g of gruplar) {
    for (const s of g.sorular) {
      const gun = s.tarih.slice(0, 10);
      if (gun < esik || gun > bugun) continue;
      soru++;
      if (!g.aktarma && g.yanit) asistan++;
    }
  }
  return { soru, asistan };
}

/** Komisyon aktarılan gruba yanıt verir. Hepsine gönderilmezse yalnızca ilk soran öğrenciye gider. */
export function komisyonYanitla(
  g: SoruGrubu,
  metin: string,
  secim: { hepsine: boolean; arsive: boolean },
  yetkili: string,
  tarih: string,
): SoruGrubu {
  const temiz = metin.trim();
  if (!temiz) throw new Error("Yanıt boş olamaz.");
  return {
    ...g,
    yanit: {
      metin: temiz,
      durum: "KOMISYON_ONAYLI",
      kaynaklar: [],
      yetkili,
      tarih,
      alici: secim.hepsine ? g.ogrenciSayisi : 1,
      arsivde: secim.arsive,
    },
  };
}

/** Yetkili otomatik yanıtı inceler; metni değiştirdiyse "Yetkili düzeltti" olur. */
export function otomatikYanitiIncele(g: SoruGrubu, yeniMetin: string, yetkili: string, tarih: string): SoruGrubu {
  if (!g.yanit || g.yanit.durum !== "OTOMATIK") throw new Error("Bu grupta incelenecek otomatik yanıt yok.");
  const temiz = yeniMetin.trim();
  if (!temiz) throw new Error("Yanıt boş olamaz.");
  const duzeltildi = temiz !== g.yanit.metin.trim();
  return {
    ...g,
    yanit: {
      ...g.yanit,
      metin: temiz,
      durum: duzeltildi ? "YETKILI_DUZELTTI" : "YETKILI_INCELEDI",
      yetkili,
      tarih,
      arsivde: true,
    },
  };
}

/** Yanıtı sıradaki istemeyen öğrenci: hepsine gönderilmezse ilk soran. */
export function ilkSoran(g: SoruGrubu, sahip: (s: OgrenciSorusu) => string | null = (s) => s.ogrenci): string | undefined {
  const ilk = [...g.sorular].sort((a, b) => a.tarih.localeCompare(b.tarih))[0];
  return ilk ? sahip(ilk) ?? undefined : undefined;
}

const BIRLER = ["", "i", "si", "ü", "ü", "i", "sı", "si", "i", "u"];
const ONLAR = ["", "u", "si", "u", "ı", "si", "ı", "i", "i", "ı"];

/** Sayıya iyelik eki: "40'ı", "20'si", "3'ü" (son okunan sözcüğe göre). */
export function iyelikEki(n: number): string {
  const sayi = Math.abs(Math.trunc(n));
  let ek: string;
  if (sayi === 0) ek = "ı";
  else if (sayi % 10) ek = BIRLER[sayi % 10];
  else if (sayi % 100) ek = ONLAR[(sayi % 100) / 10];
  else if (sayi % 1000) ek = "ü";
  else ek = "i";
  return `${n}'${ek}`;
}

/** Öğrencinin "Sorulmuş Sorular" listesindeki bir soru: kendi yazdığı metin ve grubun durumu. */
export interface OgrencininSorusu {
  soru: OgrenciSorusu;
  /** "Komisyonda" ya da yanıt durumu. */
  durum: "KOMISYONDA" | YanitDurumu;
  yanit?: SoruYaniti;
}

/** Öğrencinin sorduğu sorular, en yeni önce. Yanıt yalnızca o öğrenciye ulaştıysa gösterilir. */
export function ogrencininSorulari(
  ogrenci: string, gruplar: SoruGrubu[], sahip: (s: OgrenciSorusu) => string | null = (s) => s.ogrenci,
): OgrencininSorusu[] {
  return gruplar
    .flatMap((g) =>
      g.sorular
        .filter((s) => sahip(s) === ogrenci)
        .map((soru): OgrencininSorusu => {
          // Hepsine gönderilmeyen komisyon yanıtı yalnızca ilk sorana gider.
          const ulasti = g.yanit && (g.yanit.alici >= g.ogrenciSayisi || ilkSoran(g, sahip) === ogrenci);
          return ulasti ? { soru, durum: g.yanit!.durum, yanit: g.yanit } : { soru, durum: "KOMISYONDA" };
        }),
    )
    .sort((a, b) => (b.soru.tarih > a.soru.tarih ? 1 : -1));
}
