import { describe, expect, it } from "vitest";
import { denemeSiniri, ERISIM_SURESI_MS, erisimAyari, erisimGecerli, erisimJetonu, sifreDogru } from "./erisim";

const ayar = { sifre: "deneme-sifresi", sir: "test-sirri" };
const simdi = Date.UTC(2026, 11, 26);

describe("site erişim şifresi", () => {
  it("şifre yoksa kapı yoktur; şifre varsa oturum sırrı ister", () => {
    expect(erisimAyari({})).toBeNull();
    expect(erisimAyari({ SITE_SIFRESI: "" })).toBeNull();
    expect(() => erisimAyari({ SITE_SIFRESI: "x" })).toThrow(/OTURUM_SIRRI/);
    expect(erisimAyari({ SITE_SIFRESI: "x", OTURUM_SIRRI: "y" })).toEqual({ sifre: "x", sir: "y" });
  });

  it("yalnızca doğru şifreyi kabul eder", () => {
    expect(sifreDogru("deneme-sifresi", ayar)).toBe(true);
    expect(sifreDogru("deneme-sifres", ayar)).toBe(false);
    expect(sifreDogru("", ayar)).toBe(false);
  });

  it("jeton süresi dolunca, şifre ya da sır değişince geçersizdir", () => {
    const jeton = erisimJetonu(ayar, simdi);
    expect(erisimGecerli(jeton, ayar, simdi)).toBe(true);
    expect(erisimGecerli(jeton, ayar, simdi + ERISIM_SURESI_MS)).toBe(false);
    expect(erisimGecerli(jeton, { ...ayar, sifre: "yeni" }, simdi)).toBe(false);
    expect(erisimGecerli(jeton, { ...ayar, sir: "yeni" }, simdi)).toBe(false);
  });

  it("bitişi uzatılmış ya da bozuk jetonu reddeder", () => {
    const [bitis, imza] = erisimJetonu(ayar, simdi).split(".");
    for (const j of [undefined, "", "a.b", `${Number(bitis) + 1}.${imza}`, `${bitis}.${"0".repeat(64)}`, `${bitis}.${imza}.x`]) {
      expect(erisimGecerli(j, ayar, simdi)).toBe(false);
    }
  });

  it("yanlış denemeleri adres başına sınırlar, süre dolunca açar", () => {
    const sinir = denemeSiniri(2, 1000);
    sinir.yanlis("a", 0);
    expect(sinir.dolu("a", 1)).toBe(false);
    sinir.yanlis("a", 1);
    expect(sinir.dolu("a", 2)).toBe(true);
    expect(sinir.dolu("b", 2)).toBe(false);
    expect(sinir.dolu("a", 1000)).toBe(false);
    sinir.yanlis("a", 1001);
    expect(sinir.dolu("a", 1002)).toBe(false);
  });
});
