import { describe, expect, it } from "vitest";
import { imzaYolu } from "./imza";

describe("imza çizimi", () => {
  it("aynı ada hep aynı, farklı adlara farklı imza çizer", () => {
    const adlar = ["202313709012", "elif.kaya@ogr.ornek.edu.tr", "h.gunes@ornek.edu.tr", "b.sahin@ornek.edu.tr", "a"];
    expect(imzaYolu(adlar[0])).toBe(imzaYolu(adlar[0]));
    expect(new Set(adlar.map(imzaYolu)).size).toBe(adlar.length);
    for (const a of adlar) expect(imzaYolu(a)).toMatch(/^M[\d.,-]+(C[\d. -]+)+$/);
  });
});
