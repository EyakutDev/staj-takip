import { describe, expect, it } from "vitest";
import { basvuruPanosu } from "./basvuru-donemi";

const ozet = (bugun: string) => {
  const p = basvuruPanosu(bugun);
  return [p.baslik, `${p.yaprak.gun} ${p.yaprak.ay} ${p.yaprak.haftaGunu}`, p.satirlar[0].baslik, p.satirlar[0].aciklama];
};

describe("başvuru panosu", () => {
  it("başvurular açılmadan önce açılışa kalan günü gösterir", () => {
    expect(ozet("2027-01-04")).toEqual(["2027 yaz stajı", "1 Haziran Salı", "Başvurular 1 Haziran’da açılır", "148 gün kaldı"]);
    expect(ozet("2027-05-31")[3]).toBe("1 gün kaldı");
  });
  it("son gün geçince gelecek yaza döner", () => {
    expect(ozet("2026-12-29")).toEqual(["2027 yaz stajı", "1 Haziran Salı", "Başvurular 1 Haziran’da açılır", "154 gün kaldı"]);
    expect(ozet("2027-07-16")[0]).toBe("2028 yaz stajı");
  });
  it("başvurular açıkken yaprak son günü gösterir", () => {
    expect(ozet("2027-06-01")).toEqual(["2027 yaz stajı", "15 Temmuz Perşembe", "Başvurular açık", "Kapanmasına 44 gün kaldı"]);
    expect(ozet("2027-07-15")).toEqual(["2027 yaz stajı", "15 Temmuz Perşembe", "Başvurular açık", "Bugün son gün"]);
  });
  it("öteki satırlar bölüm kurallarından gelir", () => {
    expect(basvuruPanosu("2027-01-04").satirlar.slice(1).map((s) => s.baslik)).toEqual(["Son gün 15 Temmuz", "Staj 20 iş günü sürer"]);
  });
});
