import type { AsistanYaniti } from "./yanitlayici";

export type Mesaj = { kimden: "ogrenci"; metin: string } | { kimden: "asistan"; yanit: AsistanYaniti };
export type SohbetSayfasi = { mesajlar: Mesaj[]; onceki: number | null };
export const SAYFA_BOYU = 25;

/** En yeniden eskiye okunan kayıtları konuşma sırasına çevirir. Fazladan satır sonraki sayfayı gösterir. */
export function sohbetSayfasi(satirlar: { id: number; soru: string; yanit: AsistanYaniti }[]): SohbetSayfasi {
  const kayitlar = satirlar.slice(0, SAYFA_BOYU).reverse();
  return {
    onceki: satirlar.length > SAYFA_BOYU ? kayitlar[0].id : null,
    mesajlar: kayitlar.flatMap(({ soru, yanit }): Mesaj[] => [
      { kimden: "ogrenci", metin: soru },
      { kimden: "asistan", yanit },
    ]),
  };
}

export function komisyonListesineGirer(yanit: AsistanYaniti): yanit is Extract<AsistanYaniti, { tur: "YETKILIYE_AKTARILDI" | "YANIT" }> {
  return yanit.tur === "YETKILIYE_AKTARILDI" ||
    (yanit.tur === "YANIT" && !yanit.dogrulandi && yanit.kaynaklar.some((k) => k.alinti));
}
