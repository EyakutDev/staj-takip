import { describe, expect, it } from "vitest";
import { demoGirisAcik, donusYolu, jetonDogrula, jetonImzala, oturumSirri, yolunRolu, type Oturum } from "./jeton";

const SIR = "test-sirri";
const oturum: Oturum = { kullaniciId: "kom-1", rol: "KOMISYON", bitis: Date.UTC(2026, 11, 20, 18) };
const once = oturum.bitis - 1000;

describe("oturum jetonu", () => {
  it("imzalanan oturumu geri okur", async () => {
    expect(await jetonDogrula(await jetonImzala(oturum, SIR), SIR, once)).toEqual(oturum);
  });

  it("oturum sürümünü ve deneme işaretini taşır", async () => {
    const o: Oturum = { ...oturum, surum: 3, demo: true };
    expect(await jetonDogrula(await jetonImzala(o, SIR), SIR, once)).toEqual(o);
  });

  it("süresi geçmiş jetonu kabul etmez", async () => {
    expect(await jetonDogrula(await jetonImzala(oturum, SIR), SIR, oturum.bitis)).toBeNull();
  });

  it("başka sırla imzalanmış jetonu kabul etmez", async () => {
    expect(await jetonDogrula(await jetonImzala(oturum, "baska-sir"), SIR, once)).toBeNull();
  });

  it("rolü değiştirilmiş jetonu kabul etmez", async () => {
    const [, imza] = (await jetonImzala(oturum, SIR)).split(".");
    const sahte = btoa(JSON.stringify({ k: "o1", r: "KOMISYON", b: oturum.bitis })).replace(/=+$/, "");
    expect(await jetonDogrula(`${sahte}.${imza}`, SIR, once)).toBeNull();
  });

  it.each([undefined, "", "abc", "a.b.c", "%%%.%%%", "x".repeat(2000)])("bozuk jetonu (%s) reddeder", async (jeton) => {
    expect(await jetonDogrula(jeton, SIR, once)).toBeNull();
  });
});

describe("yolların rolü", () => {
  it("rol panellerini ayırır", () => {
    expect(yolunRolu("/ogrenci")).toBe("OGRENCI");
    expect(yolunRolu("/komisyon/basvuru/b-1042")).toBe("KOMISYON");
    expect(yolunRolu("/danisman")).toBe("DANISMAN");
    expect(yolunRolu("/komisyonlar")).toBeUndefined();
    expect(yolunRolu("/")).toBeUndefined();
  });
});

describe("giriş ayarları", () => {
  it("yayında gerçek hesaplarla yedek sırra izin vermez", () => {
    expect(() => oturumSirri({ NODE_ENV: "production", DATABASE_URL: "x" })).toThrow(/OTURUM_SIRRI/);
    expect(oturumSirri({ NODE_ENV: "production", DATABASE_URL: "x", OTURUM_SIRRI: "s" })).toBe("s");
    expect(oturumSirri({ NODE_ENV: "development", DATABASE_URL: "x" })).toBeTruthy();
  });

  it("deneme hesapları yayında yalnızca bilerek açılır", () => {
    expect(demoGirisAcik({ NODE_ENV: "production", DATABASE_URL: "x" })).toBe(false);
    expect(demoGirisAcik({ NODE_ENV: "production", DATABASE_URL: "x", DEMO_GIRIS: "acik" })).toBe(true);
    expect(demoGirisAcik({ NODE_ENV: "development", DATABASE_URL: "x" })).toBe(true);
    expect(demoGirisAcik({ NODE_ENV: "development", DATABASE_URL: "x", DEMO_GIRIS: "kapali" })).toBe(false);
    expect(demoGirisAcik({ NODE_ENV: "production", DEMO_GIRIS: "kapali" })).toBe(true);
  });

  it("dönüş adresi yalnızca kişinin kendi panelindedir", () => {
    expect(donusYolu("OGRENCI", "/ogrenci/defter")).toBe("/ogrenci/defter");
    for (const y of [null, "", "/komisyon", "//kotu.ornek", "/ogrenci//kotu", "https://kotu.ornek", "/ogrenci/../komisyon", "/ogrenci?x=1"]) {
      expect(donusYolu("OGRENCI", y)).toBe("/ogrenci");
    }
  });
});
