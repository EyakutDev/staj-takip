import { describe, expect, it } from "vitest";
import { aralikTatilleri, isGunuSay } from "../domain/kurallar";
import { bitisTarihiBul } from "../domain/tarih-ayarlayici";
import { acilisGunu, GUNLUK_SABLONU, gunlukAyikla, gunlukMetni, notDolu, gunlukDenetle, gunlukGunleri, gunlukOkunur, gunlukYazilir, haftalaraAyir, GUNLUK_EN_FAZLA } from "./plan";

const staj = { baslangic: "2027-07-05", bitis: "2027-08-02", cumartesi: false };
const b = { ...staj, durum: "STAJDA" as const };

describe("günlük günleri", () => {
  it.each([false, true])("cumartesi=%s iken staj hesabıyla aynı 20 iş gününü verir", (cumartesi) => {
    const { bitis } = bitisTarihiBul(staj.baslangic, { cumartesi });
    const gunler = gunlukGunleri({ baslangic: staj.baslangic, bitis, cumartesi });
    expect(gunler).toHaveLength(20);
    expect(gunler).toHaveLength(isGunuSay(staj.baslangic, bitis, aralikTatilleri(staj.baslangic, bitis), { cumartesi }));
    expect([gunler[0], gunler.at(-1)]).toEqual([staj.baslangic, bitis]);
    expect(gunler).not.toContain("2027-07-15");
    expect(gunler.includes("2027-07-10")).toBe(cumartesi);
  });
  it("haftalara pazartesiden ayırır, hafta ortasında başlayan stajı da", () => {
    expect(haftalaraAyir(gunlukGunleri(staj)).map((h) => [h.no, h.gunler.length])).toEqual([[1, 5], [2, 4], [3, 5], [4, 5], [5, 1]]);
    expect(haftalaraAyir(["2027-07-08", "2027-07-09", "2027-07-12"]).map((h) => h.gunler.length)).toEqual([2, 1]);
  });
  it("açılışta bugünü ya da geçmişteki son iş gününü seçer", () => {
    const gunler = gunlukGunleri(staj);
    expect(acilisGunu(gunler, "2027-07-07")).toBe("2027-07-07");
    expect(acilisGunu(gunler, "2027-07-11")).toBe("2027-07-09");
    expect(acilisGunu(gunler, "2027-06-01")).toBe("2027-07-05");
    expect(acilisGunu(gunler, "2027-12-01")).toBe("2027-08-02");
  });
});

describe("günlüğe yazma kuralı", () => {
  it("bugüne ve geçmiş iş gününe izin verir", () => {
    expect(() => gunlukDenetle(b, "2027-07-07", "2027-07-07")).not.toThrow();
    expect(() => gunlukDenetle(b, "2027-07-05", "2027-07-07")).not.toThrow();
  });
  it.each([["2027-07-08", 400], ["2027-07-04", 400], ["2027-07-02", 400]])("%s gününü reddeder", (gun, durum) => {
    expect(() => gunlukDenetle(b, gun, "2027-07-07")).toThrowError(expect.objectContaining({ durum }));
  });
  it("staj başlamadan ve onaylandıktan sonra yazdırmaz", () => {
    expect(gunlukYazilir("BUROYA_ILETILDI") || gunlukOkunur("BUROYA_ILETILDI")).toBe(false);
    expect([gunlukYazilir("TAMAMLANDI"), gunlukOkunur("TAMAMLANDI")]).toEqual([false, true]);
    expect(() => gunlukDenetle({ ...b, durum: "TAMAMLANDI" }, "2027-07-05", "2027-07-07")).toThrowError(expect.objectContaining({ durum: 409 }));
  });
  it("gövdeyi doğrular", () => {
    expect(gunlukAyikla({ gun: "2027-07-05", metin: "a\u0000b" })).toEqual({ gun: "2027-07-05", metin: "ab" });
    for (const g of [null, {}, { gun: "05.07.2027", metin: "x" }, { gun: "2027-07-05", metin: "x".repeat(GUNLUK_EN_FAZLA + 1) }]) {
      expect(() => gunlukAyikla(g)).toThrowError(expect.objectContaining({ durum: 400 }));
    }
  });
});

describe("günlük dosyası", () => {
  it("boş bırakılan şablonu yazılmamış sayar", () => {
    expect([notDolu(GUNLUK_SABLONU), notDolu(" \n"), notDolu(undefined)]).toEqual([false, false, false]);
    expect(notDolu(GUNLUK_SABLONU.replace("- ", "- Ekranı çizdim"))).toBe(true);
    expect(gunlukMetni({ ad: "A", firma: "F", gunler: ["2027-07-05"], notlar: { "2027-07-05": GUNLUK_SABLONU } })).toContain("1 iş günü, 0 günü yazıldı");
  });
  it("her iş gününü sırayla, boş günleri işaretleyerek yazar", () => {
    const metin = gunlukMetni({ ad: "Ece Aydın", firma: "Kuzey Yazılım A.Ş.", gunler: ["2027-07-05", "2027-07-06"], notlar: { "2027-07-06": "Şema\nçizdim ğüşıöç" } });
    expect(metin.startsWith("\uFEFFSTAJ GÜNLÜĞÜ\r\nEce Aydın · Kuzey Yazılım A.Ş.\r\n")).toBe(true);
    expect(metin).toContain("2 iş günü, 1 günü yazıldı");
    expect(metin).toContain("1. gün · 5 Temmuz 2027 Pazartesi\r\n");
    expect(metin.indexOf("(not yazılmamış)")).toBeLessThan(metin.indexOf("2. gün"));
    expect(metin).toContain("Şema\r\nçizdim ğüşıöç\r\n");
    expect(metin).not.toMatch(/[^\r]\n/u);
  });
});
