import { komisyonListesineGirer } from "./sohbet";
import { aramaMetni } from "../domain/metin";
import type { OgrenciSorusu, SoruGrubu } from "../domain/types";
import type { AsistanYaniti, Kaynak } from "./yanitlayici";

/*
 * Asistan sorularının komisyon listesine nasıl yazılacağı (saf hesap). Sunucu, asistan yanıtını
 * ürettiği istekte bu planı veritabanındaki gruplara uygular; tarayıcıda kayıt tutulmaz.
 */

export const soruAnahtari = (soru: string) => aramaMetni(soru)
  .replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/** Aynı soru ya da sayıları aynı, kelimelerinin çoğu ortak soru. */
export function benzerSoru(a: string, b: string) {
  const x = new Set(soruAnahtari(a).split(" "));
  const y = new Set(soruAnahtari(b).split(" "));
  const ortak = [...x].filter((k) => y.has(k)).length;
  return soruAnahtari(a) === soruAnahtari(b) || (ortak >= 5 && ortak / new Set([...x, ...y]).size >= 0.85 &&
    (a.match(/\d+/gu) ?? []).join(" ") === (b.match(/\d+/gu) ?? []).join(" "));
}

/** Onay rozeti yalnızca komisyonun arşive aldığı ve aynı soruya verdiği yanıtta kullanılır. */
export function arsivYaniti(soru: string, gruplar: SoruGrubu[]): AsistanYaniti | undefined {
  const eslesen = gruplar.filter((g) => g.yanit?.arsivde && g.yanit.durum !== "OTOMATIK" &&
    g.sorular.some((s) => soruAnahtari(s.metin) === soruAnahtari(soru)));
  if (eslesen.length !== 1) return;
  const yanit = eslesen[0].yanit!;
  return { tur: "YANIT", metin: yanit.metin, dogrulandi: true,
    kaynaklar: yanit.kaynaklar.map((baslik) => ({ baslik, guncelleme: yanit.tarih.slice(0, 10) })) };
}

const kaynakAdi = (k: Kaynak) => [k.baslik, k.madde].filter(Boolean).join(" · ");

/**
 * Asistan yanıtından sonra yazılacak grup. Komisyona aktarılan soru, yanıtsız ve aynı nedenle
 * aktarılmış benzer bir gruba eklenir; yoksa yeni grup açılır. Kaynaklı ama doğrulanmamış yanıt
 * "kontrol bekleyen otomatik yanıt" olarak yeni grup olur. Yazılacak bir şey yoksa `undefined`.
 */
export function asistanSoruKaydi(
  gruplar: SoruGrubu[],
  girdi: { soru: string; ogrenci: string; yanit: AsistanYaniti; tarih: string; yeniId: string },
  ayniOgrenci: (s: OgrenciSorusu) => boolean = (s) => s.ogrenci === girdi.ogrenci,
): SoruGrubu | undefined {
  const { soru, ogrenci, yanit, tarih, yeniId } = girdi;
  const aktarilan = yanit.tur === "YETKILIYE_AKTARILDI";
  if (!komisyonListesineGirer(yanit)) return;
  const kaynakli = yanit.tur === "YANIT";

  const neden = aktarilan ? yanit.neden ?? "KAYNAK_YETERSIZ" : undefined;
  const grup = aktarilan ? gruplar.find((g) => !g.yanit && g.aktarma?.neden === neden &&
    g.sorular.some((s) => benzerSoru(s.metin, soru))) : undefined;
  if (grup?.sorular.some((s) => ayniOgrenci(s) && soruAnahtari(s.metin) === soruAnahtari(soru))) return;

  const kayit = { id: yeniId, ogrenci, metin: soru, tarih };
  if (grup) {
    return { ...grup, sorular: [...grup.sorular, kayit],
      ogrenciSayisi: grup.ogrenciSayisi + Number(!grup.sorular.some(ayniOgrenci)) };
  }
  const kaynaklar = yanit.kaynaklar ?? [];
  const alintilar = kaynaklar.flatMap((k) => k.alinti ? [`${k.alinti} (${kaynakAdi(k)})`] : []);
  return {
    id: yeniId, baslik: soru, ogrenciSayisi: 1, sorular: [kayit], kapsam: "Staj asistanı",
    aktarma: neden ? {
      neden, tarih, aciklama: yanit.metin,
      bakilan: kaynaklar.map((k) => ({ ad: kaynakAdi(k), konu: k.alinti ?? "İlgili kaynak" })),
      taslak: alintilar.join("\n\n"),
    } : undefined,
    yanit: kaynakli ? {
      metin: alintilar.join("\n\n"), durum: "OTOMATIK", kaynaklar: kaynaklar.map(kaynakAdi),
      alici: 1, arsivde: false, tarih,
    } : undefined,
  };
}
