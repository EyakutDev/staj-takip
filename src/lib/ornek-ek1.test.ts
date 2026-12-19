import { describe, expect, it } from "vitest";
import { ek1KuralDenetimi, kontrolMaddelerineCevir } from "./domain/denetim";
import { EK1_ORNEKLERI } from "./ornek-ek1";

describe("sentetik EK-1 örnekleri", () => {
  it.each(EK1_ORNEKLERI.map((o) => [o.kod, o.ad, o] as const))("%s %s: beklenen maddeler yanlış", (_k, _a, o) => {
    const kararlar = ek1KuralDenetimi(o.okuma, o.baglam);
    const yanlis = kararlar.filter((k) => k.sonuc === "YANLIS").map((k) => k.madde);
    const belirsiz = kararlar.filter((k) => k.sonuc === "BELIRSIZ").map((k) => k.madde);
    expect(yanlis).toEqual(o.yanlisMaddeler);
    expect(belirsiz).toEqual(o.belirsizMaddeler ?? []);
  });

  it("kodlar benzersiz", () => {
    const kodlar = EK1_ORNEKLERI.map((o) => o.kod);
    expect(new Set(kodlar).size).toBe(kodlar.length);
  });

  it("kontrol maddelerine çevirir ve model maddeleriyle sıralar", () => {
    const o = EK1_ORNEKLERI.find((x) => x.kod === "S03")!;
    const maddeler = kontrolMaddelerineCevir(ek1KuralDenetimi(o.okuma, o.baglam), [
      { id: "md-19", baslik: "19. Kaşe", sonuc: "OKUNAMADI", kaynak: "YAPAY_ZEKA" },
    ]);
    expect(maddeler.find((m) => m.id === "md-7")?.sonuc).toBe("EKSIK");
    expect(maddeler.find((m) => m.id === "md-1")?.sonuc).toBe("TAMAM");
    const sira = maddeler.map((m) => Number(m.id.slice(3)));
    expect(sira).toEqual([...sira].sort((a, b) => a - b));
    expect(sira).toContain(19);
  });
});
