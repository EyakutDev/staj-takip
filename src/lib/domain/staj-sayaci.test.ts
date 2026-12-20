import { describe, expect, it } from "vitest";
import { siradakiTarih } from "./staj-sayaci";

const tarihler = { baslangic: "2027-07-05", bitis: "2027-08-02" };

describe("öğrencinin sıradaki tarihi", () => {
  it("taslak ve düzeltmede son yükleme gününü (başlangıçtan 20 gün önce) gösterir", () => {
    expect(siradakiTarih({ ...tarihler, durum: "TASLAK" }, "2027-06-01")).toMatchObject({
      etiket: "Son yükleme günü", tarih: "2027-06-15", kalanGun: 14, acil: false,
    });
    expect(siradakiTarih({ ...tarihler, durum: "DUZELTME_BEKLIYOR" }, "2027-06-10")).toMatchObject({ kalanGun: 5, acil: true });
  });

  it("son yükleme günü geçtiyse uyarır", () => {
    const s = siradakiTarih({ ...tarihler, durum: "TASLAK" }, "2027-06-20");
    expect(s.kalanGun).toBeLessThan(0);
    expect(s.not).toMatch(/geçti/);
    expect(s.acil).toBe(true);
  });

  it("incelemede ve sigortada staj başlangıcını, stajda bitişi gösterir", () => {
    expect(siradakiTarih({ ...tarihler, durum: "INCELENIYOR" }, "2026-12-21")).toMatchObject({ etiket: "Staj başlangıcı", tarih: "2027-07-05", kalanGun: 196 });
    expect(siradakiTarih({ ...tarihler, durum: "BUROYA_ILETILDI" }, "2027-07-01").not).toMatch(/SGK/);
    expect(siradakiTarih({ ...tarihler, durum: "STAJDA" }, "2027-07-06")).toMatchObject({ etiket: "Staj bitişi", tarih: "2027-08-02" });
  });

  it("staj sonunda tarih uydurmaz", () => {
    expect(siradakiTarih({ ...tarihler, durum: "STAJ_SONU_DUZELTME" }, "2027-08-10").tarih).toBeUndefined();
    expect(siradakiTarih({ baslangic: "2027-07-05", bitis: "2027-07-10", durum: "TAMAMLANDI", cumartesi: true }, "2027-09-01").not)
      .toBe("6 iş günü stajın sayıldı.");
  });
});
