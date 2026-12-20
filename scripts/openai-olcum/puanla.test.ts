import { describe, expect, it } from "vitest";
import { kaynaklariAl } from "../../src/lib/asistan/kaynaklar";
import { kaynakliYanitlayici } from "../../src/lib/asistan/openai-yanitlayici";
import { sahteEk1Denetci } from "../../src/lib/denetci/ornekler";
import { asistaniPuanla, ek1Karsilastir, olcumMetni } from "./puanla";
import { SORULAR } from "./sorular";

describe("OpenAI değerlendirme seti", () => {
  it("50 benzersiz soru içerir ve kanıt etiketleri depodaki kaynakta bulunur", async () => {
    expect(SORULAR).toHaveLength(50);
    expect(new Set(SORULAR.map(({ soru }) => soru)).size).toBe(SORULAR.length);
    const kaynaklar = await kaynaklariAl();
    for (const { id, beklenen } of SORULAR) {
      if (!("kanitlar" in beklenen)) continue;
      for (const k of beklenen.kanitlar) {
        expect(kaynaklar.some((p) => k.belgeler.includes(p.belge) && k.ifade.test(olcumMetni(p.metin))), id).toBe(true);
      }
    }
  });

  it("deterministik hesapları ve çok kaynaklı teslim çelişkisini doğru puanlar", async () => {
    const kaynaklar = await kaynaklariAl();
    for (const { id, soru, beklenen } of SORULAR) {
      if (beklenen.tur !== "hesap" && id !== "A33") continue;
      const sonuc = await kaynakliYanitlayici().yanitla(soru, beklenen.tur === "hesap" ? beklenen.baglam : undefined);
      const puan = asistaniPuanla(beklenen, sonuc, kaynaklar);
      expect(beklenen.tur === "hesap" ? puan.yanitDogru : puan.hakliAktarma, id).toBe(true);
    }
  });

  it("beklenen sayıyı içerse bile uydurma alıntıya doğru kaynak puanı vermez", async () => {
    const { beklenen } = SORULAR[0];
    const metin = "1 Haziran ve 15 Temmuz seçildi. Bu cümle belgede yok.";
    expect(asistaniPuanla(beklenen, {
      tur: "YANIT", metin, dogrulandi: false,
      kaynaklar: [{ baslik: "Staj başvuru süreci", guncelleme: "2026-12-18", alinti: metin }],
    }, await kaynaklariAl())).toMatchObject({ yanitDogru: true, kaynakDogru: false });
  });

  it("EK-1 sonuçlarını sıra yerine madde numarasına göre karşılaştırır", async () => {
    const sahte = await sahteEk1Denetci.denetle("S03");
    const maddeler = ek1Karsilastir(sahte, { ...sahte, kararlar: sahte.kararlar.toReversed() });
    expect(maddeler.find((m) => m.madde === 19)).toMatchObject({ beklenen: "YANLIS", sonuc: "YANLIS" });
    expect(maddeler.every((m) => m.sonuc === m.beklenen)).toBe(true);
  });
});
