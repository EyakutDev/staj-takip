import { describe, expect, it } from "vitest";
import {
  basvuruOnKontrol,
  gonderimEngelliMi,
  isGunuSay,
  tcKimlikBicimiGecerli,
  telefonBicimiGecerli,
} from "./kurallar";
import { gecisMumkunMu, gecisYap } from "./durum";

describe("T.C. kimlik biçimi", () => {
  it("algoritmaya uyan numarayı kabul eder", () => {
    expect(tcKimlikBicimiGecerli("10000000146")).toBe(true);
  });
  it("hatalı kontrol hanesini reddeder", () => {
    expect(tcKimlikBicimiGecerli("10000000147")).toBe(false);
  });
  it("0 ile başlayanı reddeder", () => {
    expect(tcKimlikBicimiGecerli("01234567890")).toBe(false);
  });
});

describe("telefon biçimi", () => {
  it.each(["0532 123 45 67", "+90 532 123 45 67", "05321234567"])("%s geçerli", (t) => {
    expect(telefonBicimiGecerli(t)).toBe(true);
  });
  it("sabit hattı reddeder", () => {
    expect(telefonBicimiGecerli("0212 123 45 67")).toBe(false);
  });
});

describe("iş günü sayımı", () => {
  it("hafta sonlarını ve tatilleri düşer", () => {
    // 2027-04-19 Pazartesi → 2027-04-30 Cuma: 10 iş günü, 23 Nisan tatil → 9
    expect(isGunuSay("2027-04-19", "2027-04-30", ["2027-04-23"])).toBe(9);
  });
});

describe("başvuru ön kontrolü", () => {
  const temel = {
    tcKimlik: "10000000146",
    telefon: "05321234567",
    baslangic: "2027-07-01",
    bitis: "2027-08-15",
    ucretli: false,
    yuklenenBelgeler: ["BASVURU_FORMU", "BASVURU_EXCEL"] as const,
    bugun: "2027-05-01",
  };

  it("eksiksiz başvuruda bulgu üretmez", () => {
    expect(basvuruOnKontrol({ ...temel, yuklenenBelgeler: [...temel.yuklenenBelgeler] })).toEqual([]);
  });

  it("ücretli stajda Ek 2 eksikse gönderimi engeller", () => {
    const b = basvuruOnKontrol({
      ...temel,
      ucretli: true,
      yuklenenBelgeler: [...temel.yuklenenBelgeler],
    });
    expect(b.map((x) => x.kod)).toContain("BELGE_EKSIK");
    expect(gonderimEngelliMi(b)).toBe(true);
  });

  it("kısa süre yalnızca uyarıdır, gönderim engellenmez", () => {
    const b = basvuruOnKontrol({
      ...temel,
      bitis: "2027-07-09",
      yuklenenBelgeler: [...temel.yuklenenBelgeler],
    });
    expect(b.map((x) => x.kod)).toEqual(["TARIH_SURE"]);
    expect(gonderimEngelliMi(b)).toBe(false);
  });
});

describe("durum makinesi", () => {
  it("komisyon inceleme sonrası onaylayabilir", () => {
    expect(gecisYap("INCELENIYOR", "ONAYLANDI", "KOMISYON")).toBe("ONAYLANDI");
  });
  it("öğrenci kendi başvurusunu onaylayamaz", () => {
    expect(gecisMumkunMu("INCELENIYOR", "ONAYLANDI", "OGRENCI")).toBe(false);
    expect(() => gecisYap("INCELENIYOR", "ONAYLANDI", "OGRENCI")).toThrow();
  });
});
