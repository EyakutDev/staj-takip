import { alintiMetni, type KaynakParcasi } from "../../src/lib/asistan/kaynaklar";
import type { AsistanYaniti } from "../../src/lib/asistan/yanitlayici";
import type { Ek1DenetimSonucu } from "../../src/lib/denetci/ek1";
import type { SORULAR } from "./sorular";

type Beklenen = (typeof SORULAR)[number]["beklenen"];
export const olcumMetni = (metin: string) => alintiMetni(metin).toLocaleLowerCase("tr-TR");

export function asistaniPuanla(beklenen: Beklenen, yanit: AsistanYaniti, kaynaklar: KaynakParcasi[]) {
  const alintilar = "kaynaklar" in yanit ? yanit.kaynaklar ?? [] : [];
  const parcalar = alintilar.map((a) => {
    const alinti = alintiMetni(a.alinti ?? "");
    return {
      metin: olcumMetni(alinti),
      belgeler: alinti ? kaynaklar.filter((p) => p.baslik === a.baslik && p.madde === a.madde
        && p.guncelleme === a.guncelleme && p.metin.includes(alinti)).map((p) => p.belge) : [],
    };
  });
  const kanitlar = "kanitlar" in beklenen ? beklenen.kanitlar : [];
  const icerik = kanitlar.every((k) => parcalar.some((p) => k.ifade.test(p.metin)));
  const kaynakDogru = kanitlar.length > 0
    ? parcalar.every((p) => p.belgeler.length > 0)
      && kanitlar.every((k) => parcalar.some((p) => p.belgeler.some((b) => k.belgeler.includes(b)) && k.ifade.test(p.metin)))
    : null;
  const yanitDogru = beklenen.tur === "kaynak" ? yanit.tur === "YANIT" && icerik
    : beklenen.tur === "hesap" ? yanit.tur === "YANIT" && beklenen.ifade.test(olcumMetni(yanit.metin))
    : null;
  const aktarildi = yanit.tur === "YETKILIYE_AKTARILDI";
  const hakliAktarma = beklenen.tur === "aktarma" && aktarildi
    && yanit.neden !== undefined && beklenen.nedenler.includes(yanit.neden)
    && (!kanitlar.length || kaynakDogru === true);
  return {
    beklenen: beklenen.tur, sonuc: yanit.tur, yanitDogru, kaynakDogru,
    aktarildi, hakliAktarma,
    kapsamDogru: beklenen.tur === "kapsam" ? yanit.tur === "KAPSAM_DISI" : null,
  };
}

export function ek1Karsilastir(sahte: Ek1DenetimSonucu, olcum: Ek1DenetimSonucu) {
  return sahte.kararlar.map((k) => ({
    madde: k.madde,
    kaynak: k.kararTuru,
    beklenen: k.sonuc,
    sonuc: olcum.kararlar.find((o) => o.madde === k.madde)?.sonuc ?? null,
  }));
}
