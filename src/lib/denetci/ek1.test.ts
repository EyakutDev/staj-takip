import { describe, expect, it } from "vitest";
import type { Ek1Okuma, MaddeSonucu } from "../domain/denetim";
import { DOGRU_EK1, EK1_ORNEKLERI } from "../ornek-ek1";
import { ek1DenetiminiTamamla, MODEL_MADDELERI, type Ek1Okumasi, type Gozlem } from "./ek1";
import { denetimOrnekleri, sahteEk1Denetci, sentetikPdfAdi } from "./ornekler";

const BAGLAM = { yuklemeTarihi: "2026-07-10" };
const gozlem = (sonuc: MaddeSonucu = "DOGRU"): Gozlem => ({ sonuc, gerekce: "Sentetik gözlem." });
const tumGozlemler = (degisiklik: Partial<Record<number, Gozlem>> = {}) =>
  ({ ...Object.fromEntries(MODEL_MADDELERI.map((m) => [m, gozlem()])), ...degisiklik }) as Ek1Okumasi["gozlemler"];

function okuma(degisiklik: Partial<Ek1Okumasi> = {}): Ek1Okumasi {
  return { alanlar: DOGRU_EK1, okunamayan: new Set(), okunamayanKase: new Set(), gozlemler: tumGozlemler(), ...degisiklik };
}
const sonucu = (o: Ek1Okumasi, madde: number) => {
  const s = ek1DenetiminiTamamla(o, BAGLAM);
  const i = s.kararlar.findIndex((k) => k.madde === madde);
  return { karar: s.kararlar[i], kontrol: s.kontroller[i] };
};
const sorunlular = (kararlar: { madde: number; sonuc: MaddeSonucu }[], sonuc: MaddeSonucu) =>
  kararlar.filter((k) => k.sonuc === sonuc).map((k) => k.madde);

describe("sahte EK-1 denetçisi", () => {
  it.each(EK1_ORNEKLERI.map((o) => [o.kod, o] as const))("%s örneğinde kural maddelerini doğru bulur", async (kod, ornek) => {
    const { kararlar, kontroller } = await sahteEk1Denetci.denetle(kod);
    expect(kontroller).toHaveLength(kararlar.length);
    // Model gözlemine bırakılan maddeler (imza, kaşe, sayı) dışındakiler kural motorundan gelir.
    const kural = kararlar.filter((k) => !(MODEL_MADDELERI as readonly number[]).includes(k.madde));
    expect(sorunlular(kural, "YANLIS")).toEqual(ornek.yanlisMaddeler);
    expect(sorunlular(kural, "BELIRSIZ")).toEqual(ornek.belirsizMaddeler ?? []);
  });

  it("S03'teki eksik kaşeyi model maddesi olarak yanlış sayar", async () => {
    const { kararlar } = await sahteEk1Denetci.denetle("S03");
    expect(kararlar.find((k) => k.madde === 19)).toMatchObject({ sonuc: "YANLIS", kararTuru: "MODEL_PDF" });
  });

  it("bilinmeyen örnek kodunu reddeder", async () => {
    await expect(sahteEk1Denetci.denetle("../S00")).rejects.toThrow("bulunamadı");
  });

  it("yalnızca depodaki sentetik PDF'lere dosya adı verir", () => {
    expect(denetimOrnekleri.filter((o) => o.pdf).map((o) => o.kod)).toEqual(["S00", "S03", "S08"]);
    expect(sentetikPdfAdi("S03")).toBe("S03.pdf");
    expect(sentetikPdfAdi("S01")).toBeUndefined();
    expect(sentetikPdfAdi("../../.env.local")).toBeUndefined();
  });
});

describe("denetimin tamamlanması", () => {
  it("okunamayan alanı eksik saymaz, komisyona Okunamadı olarak bırakır", () => {
    const alanlar: Ek1Okuma = { ...DOGRU_EK1, firmaAdi: undefined };
    const { karar, kontrol } = sonucu(okuma({ alanlar, okunamayan: new Set(["firmaAdi"]) }), 5);
    expect(karar).toMatchObject({ sonuc: "BELIRSIZ", okunamadi: true });
    expect(kontrol.sonuc).toBe("OKUNAMADI");
  });

  it("açıkça boş bırakılan alanı yanlış sayar", () => {
    const { karar, kontrol } = sonucu(okuma({ alanlar: { ...DOGRU_EK1, firmaAdi: "" } }), 5);
    expect(karar.sonuc).toBe("YANLIS");
    expect(karar.okunamadi).toBeUndefined();
    expect(kontrol.sonuc).not.toBe("OKUNAMADI");
  });

  it("çalışan sayısı okunamazsa belirsiz, boşsa yanlış, doluysa model gözlemi geçerli", () => {
    expect(sonucu(okuma({ okunamayan: new Set(["calisanSayisi"]) }), 9).karar).toMatchObject({ sonuc: "BELIRSIZ", okunamadi: true });
    expect(sonucu(okuma({ alanlar: { ...DOGRU_EK1, calisanSayisi: "" } }), 9).karar.sonuc).toBe("YANLIS");
    expect(sonucu(okuma({ gozlemler: tumGozlemler({ 9: gozlem("YANLIS") }) }), 9).karar.sonuc).toBe("YANLIS");
  });

  it("başlık kutusu okunamazsa form sürümüne karar vermez", () => {
    const alanlar = { ...DOGRU_EK1, baslikKutusu: undefined };
    expect(sonucu(okuma({ alanlar, okunamayan: new Set(["baslikKutusu"]) }), 25).karar)
      .toMatchObject({ sonuc: "BELIRSIZ", okunamadi: true });
  });

  it("kaşesi okunamayan boş firma e-postası belirsiz kalır", () => {
    const alanlar = { ...DOGRU_EK1, firmaEposta: "" };
    expect(sonucu(okuma({ alanlar }), 8).karar.sonuc).toBe("YANLIS");
    expect(sonucu(okuma({ alanlar, okunamayanKase: new Set(["firmaEposta"]) }), 8).karar)
      .toMatchObject({ sonuc: "BELIRSIZ", okunamadi: true });
  });

  it("belge EK-1 değilse diğer maddeleri değerlendirmez ve okumayı göstermez", () => {
    const s = ek1DenetiminiTamamla(okuma({ gozlemler: tumGozlemler({ 0: gozlem("YANLIS") }) }), BAGLAM);
    expect(s.kararlar[0]).toMatchObject({ madde: 0, sonuc: "YANLIS" });
    expect(s.kararlar.slice(1).every((k) => k.sonuc === "BELIRSIZ")).toBe(true);
    expect(s.okuma).toEqual({});
  });

  it("imza ve kaşe maddelerinde modelin gözlemini kullanır", () => {
    const o = okuma({ gozlemler: tumGozlemler({ 20: gozlem("BELIRSIZ"), 22: gozlem("YANLIS") }) });
    expect(sonucu(o, 20).karar.sonuc).toBe("BELIRSIZ");
    expect(sonucu(o, 22).karar.sonuc).toBe("YANLIS");
    expect(sonucu(o, 19).karar.sonuc).toBe("DOGRU");
  });
});
