import { describe, expect, it } from "vitest";
import { sifreOzetle, sifreUyuyor } from "./sifre";
import { sifreHatasi } from "./sifre-kurali";

// scrypt bilerek yavaştır; bilgisayar yoğunken varsayılan 5 saniye yetmeyebiliyor.
describe("şifre özeti", { timeout: 30_000 }, () => {
  it("doğru şifreyi tanır, yanlışı ve boş özeti reddeder", async () => {
    const ozet = await sifreOzetle("uzun bir çay molası");
    expect(ozet).toMatch(/^scrypt\$32768\$8\$3\$/);
    expect(ozet).not.toContain("molası");
    expect(await sifreUyuyor("uzun bir çay molası", ozet)).toBe(true);
    expect(await sifreUyuyor("uzun bir çay molasi", ozet)).toBe(false);
    expect(await sifreUyuyor("uzun bir çay molası", null)).toBe(false);
    expect(await sifreUyuyor("x", "bozuk")).toBe(false);
  });

  it("aynı şifre her seferinde başka özet verir", async () => {
    expect(await sifreOzetle("aynı şifre burada")).not.toBe(await sifreOzetle("aynı şifre burada"));
  });

  it("farklı kodlanmış aynı Türkçe harfi eşit sayar", async () => {
    const metin = "çığlık atan gürgen";
    expect(await sifreUyuyor(metin.normalize("NFD"), await sifreOzetle(metin.normalize("NFC")))).toBe(true);
  });
});

describe("şifre kuralı", () => {
  it.each(["kısa", "123456789", "1234567890", "aaaaaaaaaaaa", "ababababababab", "x".repeat(201)])("%s kabul edilmez", (s) => {
    expect(sifreHatasi(s)).toBeTruthy();
  });
  it("e-posta ya da numarayla aynı şifreyi kabul etmez", () => {
    expect(sifreHatasi("202313709012", ["a@b.c", "202313709012"])).toMatch(/numaranla/);
    expect(sifreHatasi("Elif.Kaya12", ["elif.kaya12@ogr.ornek.edu.tr"])).toMatch(/e-postan/);
  });
  it("uzun ve sıradan olmayan şifreyi kabul eder", () => {
    expect(sifreHatasi("üç kedi bir balkon", ["a@b.c", null, undefined])).toBeNull();
  });
});
