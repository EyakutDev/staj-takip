import { describe, expect, it } from "vitest";
import { stajSayaci } from "./staj-sayaci";

const tarihler = { baslangic: "2027-07-05", bitis: "2027-07-10" };
describe("öğrenci staj sayacı", () => {
  it("başlangıçtan önce takvim gününü, stajda bitişe kalan süreyi gösterir", () => {
    expect(stajSayaci({ ...tarihler, durum: "ONAYLANDI" }, "2027-07-02")).toMatchObject({ etiket: "Staja kalan", deger: 3 });
    expect(stajSayaci({ ...tarihler, durum: "STAJDA" }, "2027-07-06")).toMatchObject({ etiket: "Stajın bitişine kalan", deger: 4 });
  });

  it.each(["TAMAMLANDI", "STAJ_SONU_INCELEME", "STAJ_SONU_DUZELTME"] as const)("%s durumunda gelecek tarihli olsa da süreyi gösterir", (durum) => {
    expect(stajSayaci({ ...tarihler, durum, cumartesi: true }, "2026-12-20")).toMatchObject({ etiket: "Staj süresi", deger: 6, birim: "iş günü" });
  });

  it("bitiş tarihi geçmişse negatif gün veya sıfır sayaç göstermez", () => {
    expect(stajSayaci({ ...tarihler, durum: "STAJDA" }, "2027-07-12")).toMatchObject({ deger: 5, birim: "iş günü" });
  });
});
