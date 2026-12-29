import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { erisimJetonu } from "@/lib/oturum/erisim";
import { jetonImzala } from "@/lib/oturum/jeton";
import { config, proxy } from "./proxy";

const SIR = "test-sirri";
const istek = (yol: string, cerez: Record<string, string> = {}, method = "GET") => proxy(new NextRequest(`https://staj.test${yol}`, {
  method, headers: { cookie: Object.entries(cerez).map(([k, v]) => `${k}=${v}`).join("; ") },
}));
const gecti = (y: Response) => y.headers.get("x-middleware-next") === "1";
const oturum = (rol: "OGRENCI" | "KOMISYON") => jetonImzala({ kullaniciId: "x", rol, bitis: Date.now() + 60_000 }, SIR);

beforeEach(() => vi.stubEnv("OTURUM_SIRRI", SIR));
afterEach(() => vi.unstubAllEnvs());

describe("rol kapısı", () => {
  beforeEach(() => vi.stubEnv("SITE_SIFRESI", ""));
  it("oturumsuzu girişe, yanlış rolü kendi paneline gönderir", async () => {
    expect((await istek("/komisyon")).headers.get("location")).toBe("https://staj.test/?oturum=gerekli");
    expect((await istek("/komisyon", { staj_oturum: await oturum("OGRENCI") })).headers.get("location")).toBe("https://staj.test/ogrenci");
    expect(gecti(await istek("/komisyon", { staj_oturum: await oturum("KOMISYON") }))).toBe(true);
    expect(gecti(await istek("/"))).toBe(true);
  });
});

describe("giriş ekranı", () => {
  beforeEach(() => vi.stubEnv("SITE_SIFRESI", ""));
  it("oturumu açık olanı paneline geçirir, uyarı varken geçirmez", async () => {
    const staj_oturum = await oturum("OGRENCI");
    expect((await istek("/", { staj_oturum })).headers.get("location")).toBe("https://staj.test/ogrenci");
    // Kapatılmış hesap: panel girişe gönderir, giriş panele geri göndermez.
    expect(gecti(await istek("/?oturum=gerekli", { staj_oturum }))).toBe(true);
    expect(gecti(await istek("/", { staj_oturum }, "POST"))).toBe(true);
    expect(gecti(await istek("/sifre?k=x", { staj_oturum }))).toBe(true);
  });
  it("girişten sonra dönülecek sayfayı taşır", async () => {
    expect((await istek("/ogrenci/defter")).headers.get("location")).toBe("https://staj.test/?oturum=gerekli&donus=%2Fogrenci%2Fdefter");
  });
});

describe("site erişim kapısı", () => {
  beforeEach(() => vi.stubEnv("SITE_SIFRESI", "deneme-sifresi"));
  it("erişim çerezi yokken geçerli oturumu bile durdurur", async () => {
    const staj_oturum = await oturum("KOMISYON");
    for (const yol of ["/", "/komisyon", "/sentetik-ek1/x.pdf", "/erisim/baska", "/%65risim/x"]) {
      expect((await istek(yol, { staj_oturum })).headers.get("location")).toBe("https://staj.test/erisim");
    }
    expect((await istek("/api/belgeler/a/1", { staj_oturum })).status).toBe(401);
  });
  it("şifre ekranını açar ama ona POST'u (sunucu eylemi) ve başka POST'ları kapatır", async () => {
    expect(gecti(await istek("/erisim"))).toBe(true);
    expect(gecti(await istek("/erisim/gir", {}, "POST"))).toBe(true);
    expect((await istek("/erisim", {}, "POST")).status).toBe(401);
    expect((await istek("/", {}, "POST")).status).toBe(401);
  });
  it("erişim çereziyle geçirir, rol kapısı yine çalışır", async () => {
    const staj_erisim = erisimJetonu({ sifre: "deneme-sifresi", sir: SIR });
    expect(gecti(await istek("/", { staj_erisim }))).toBe(true);
    expect((await istek("/komisyon", { staj_erisim })).headers.get("location")).toBe("https://staj.test/?oturum=gerekli");
  });
  it("eşleştirici yalnızca derleme çıktısını ve simgeleri dışarıda bırakır", () => {
    const desen = new RegExp(`^${config.matcher[0]}$`, "u");
    for (const yol of ["/_next/static/a.js", "/icon.png", "/manifest.json", "/staj-192.png"]) expect(desen.test(yol)).toBe(false);
    for (const yol of ["/", "/erisim", "/api/x", "/_next/image", "/icon.png/x", "/api/icon.png", "/sentetik-ek1/a.pdf"]) expect(desen.test(yol)).toBe(true);
  });
});
