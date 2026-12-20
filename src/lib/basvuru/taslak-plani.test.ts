import { describe, expect, it } from "vitest";
import { TaslakHatasi, kayitliFirmayiBul, taslakGirdisiniAyikla, yeniBasvuruAcilabilir } from "./taslak-plani";

const durum = (f: () => unknown) => {
  try { f(); } catch (e) { if (e instanceof TaslakHatasi) return e.durum; throw e; }
  return null;
};
const temel = { firma: "  Deneme  Yazılım A.Ş. ", firmaSehir: "Balıkesir", baslangic: "2027-07-05", cumartesi: false, ucretli: false, kendiFormu: false };

describe("yeni başvuru açılabilir mi", () => {
  it("önceki stajların hepsi tamamlandıysa ya da hiç yoksa", () => {
    expect(yeniBasvuruAcilabilir([])).toBe(true);
    expect(yeniBasvuruAcilabilir(["TAMAMLANDI", "TAMAMLANDI"])).toBe(true);
  });
  it.each(["TASLAK", "GONDERILDI", "STAJ_SONU_INCELEME", "DUZELTME_BEKLIYOR"] as const)("%s varken açılmaz", (d) => {
    expect(yeniBasvuruAcilabilir(["TAMAMLANDI", d])).toBe(false);
  });
});

describe("taslak isteği", () => {
  it("firma adını sadeleştirir, bitişi sistem hesaplar", () => {
    const g = taslakGirdisiniAyikla(temel);
    expect(g).toMatchObject({ firma: "Deneme Yazılım A.Ş.", firmaSehir: "Balıkesir", baslangic: "2027-07-05", cumartesi: false });
    expect(g.bitis > g.baslangic).toBe(true);
  });
  it("kendi formunda elle girilen bitiş kullanılır", () => {
    expect(taslakGirdisiniAyikla({ ...temel, kendiFormu: true, elleBitis: "2027-07-23" }).bitis).toBe("2027-07-23");
  });
  it.each([
    [{ ...temel, firma: " " }],
    [{ ...temel, firma: "x".repeat(201) }],
    [{ ...temel, firmaSehir: "x".repeat(81) }],
    [{ ...temel, baslangic: "2027-02-30" }],
    [{ ...temel, ucretli: "E" }],
    [{ ...temel, kendiFormu: true, elleBitis: "2027-07-01" }],
    [null],
  ])("geçersiz isteği reddeder: %#", (g) => {
    expect(durum(() => taslakGirdisiniAyikla(g))).toBe(400);
  });
});

describe("kayıtlı firma eşleşmesi", () => {
  const firmalar = [{ id: "firma-1", ad: "Kuzey Yazılım A.Ş." }, { id: "firma-2", ad: "Ege Veri Teknolojileri Ltd. Şti." }];
  it("büyük/küçük harf ve noktalama farkını yok sayar", () => {
    expect(kayitliFirmayiBul(firmalar, "kuzey yazılım a.ş")?.id).toBe("firma-1");
    expect(kayitliFirmayiBul(firmalar, "KUZEY YAZILIM AŞ")?.id).toBe("firma-1");
  });
  it("farklı firmayı eşleştirmez", () => {
    expect(kayitliFirmayiBul(firmalar, "Kuzey Robotik A.Ş.")).toBeUndefined();
    expect(kayitliFirmayiBul(firmalar, "...")).toBeUndefined();
  });
});
