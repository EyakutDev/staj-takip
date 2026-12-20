import { describe, expect, it } from "vitest";
import { ek1AlanlariniKarsilastir } from "./karsilastirma";

const beklenen = {
  numara: "202313709045",
  adSoyad: "Işıl Gökçe",
  iletisim: "isil@example.test\n0500 000 00 09",
  firma: "Ölçüm A.Ş.",
  baslangic: "12.07.2027",
  bitis: "04.08.2027",
  cumartesi: "E",
  turVeGun: "Yaz stajı - 20 iş günü",
  ucret: "H",
};

describe("EK-1 tarama karşılaştırması", () => {
  it("yazım boşluklarını ve tarih ayraçlarını tolere eder, değişen değeri gösterir", () => {
    expect(ek1AlanlariniKarsilastir(beklenen, {
      numara: { metin: "2023 13709045", guven: 91 },
      adSoyad: { metin: "IŞIL  GÖKÇE", guven: 94 },
      baslangic: { metin: "12 / 07 / 2027", guven: 90 },
      bitis: { metin: "05.08.2027", guven: 94 },
    })).toMatchObject({ durum: "TAMAMLANDI", alanlar: expect.arrayContaining([
      { alan: "numara", durum: "ESLESTI", beklenen: beklenen.numara, okunan: "2023 13709045" },
      { alan: "adSoyad", durum: "ESLESTI", beklenen: beklenen.adSoyad, okunan: "IŞIL  GÖKÇE" },
      { alan: "baslangic", durum: "ESLESTI", beklenen: beklenen.baslangic, okunan: "12 / 07 / 2027" },
      { alan: "bitis", durum: "FARKLI", beklenen: beklenen.bitis, okunan: "05.08.2027" },
    ]) });
  });

  it("belirsiz OCR çıktısını fark veya eşleşme olarak sunmaz ve yazılmamış alanı denetlemez", () => {
    const sonuc = ek1AlanlariniKarsilastir({ ...beklenen, iletisim: "" }, {
      numara: { metin: beklenen.numara, guven: 50 },
      bitis: { metin: "05.08.2027", guven: 87 },
      firma: { metin: "Ölçüm Â.Ş.", guven: 94 },
    });
    expect(sonuc).toMatchObject({ durum: "TAMAMLANDI", alanlar: expect.arrayContaining([
      { alan: "numara", durum: "OKUNAMADI", beklenen: beklenen.numara },
      { alan: "bitis", durum: "OKUNAMADI", beklenen: beklenen.bitis },
      { alan: "firma", durum: "OKUNAMADI", beklenen: beklenen.firma },
    ]) });
    if (sonuc.durum === "TAMAMLANDI") expect(sonuc.alanlar.some((a) => a.alan === "iletisim" || a.okunan)).toBe(false);
  });
});

describe("iki satırlı iletişim", () => {
  function durum(metin: string, satirGuvenleri?: [number, number]) {
    const sonuc = ek1AlanlariniKarsilastir(beklenen, { iletisim: { metin, guven: 94, satirGuvenleri } });
    if (sonuc.durum === "TAMAMLANDI") return sonuc.alanlar.find((a) => a.alan === "iletisim")?.durum;
  }

  it("satırlar ayrı doğrulanır, telefonun yazım boşlukları önemsizdir", () => {
    expect(durum("isil@example.test\r\n05000000009", [75, 95])).toBe("ESLESTI");
  });

  it("eksik, belirsiz veya doğrulanmamış satırı kabul etmez", () => {
    expect(durum("isil@example.test", [99, 99])).toBe("OKUNAMADI");
    expect(durum(beklenen.iletisim, [74, 99])).toBe("OKUNAMADI");
    expect(durum(beklenen.iletisim.replace("@", "©"), [99, 99])).toBe("OKUNAMADI");
    expect(durum(beklenen.iletisim)).toBe("OKUNAMADI");
  });

  it("değişen telefon veya e-posta için o satırın güvenine bakar", () => {
    const telefon = beklenen.iletisim.replace("09", "08");
    expect(durum(telefon, [78, 88])).toBe("FARKLI");
    expect(durum(telefon, [98, 87])).toBe("OKUNAMADI");
    expect(durum(beklenen.iletisim.replace("isil", "ipek"), [92, 76])).toBe("FARKLI");
  });

  it("tek satırlık iletişim kaydını önceki gibi karşılaştırır", () => {
    const metin = "isil@example.test";
    expect(ek1AlanlariniKarsilastir({ ...beklenen, iletisim: metin }, { iletisim: { metin, guven: 94 } }))
      .toMatchObject({ alanlar: expect.arrayContaining([expect.objectContaining({ alan: "iletisim", durum: "ESLESTI" })]) });
  });
});
