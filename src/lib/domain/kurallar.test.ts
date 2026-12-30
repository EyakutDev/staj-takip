import { describe, expect, it } from "vitest";
import {
  basvuruOnKontrol,
  belgeSonGunu,
  gonderimEngelliMi,
  isGunuSay,
  takvimPenceresiDenetle,
  tcKimlikBicimiGecerli,
  telefonBicimiGecerli,
} from "./kurallar";
import { resmiTatiller } from "../config/staj-kurallari";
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

describe("belgeler için son gün (md. 21)", () => {
  it("başlangıçtan 10 takvim günü öncedir", () => {
    expect(belgeSonGunu("2027-07-05")).toBe("2027-06-25");
    expect(belgeSonGunu("2027-01-10")).toBe("2026-12-31");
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
  it("cumartesi seçiliyse cumartesileri sayar, cumartesiye denk gelen tatili düşer", () => {
    // 2027-08-23 Pzt → 2027-08-28 Cmt: 6 gün; 30 Ağustos dışarıda
    expect(isGunuSay("2027-08-23", "2027-08-28", [], { cumartesi: true })).toBe(6);
    expect(isGunuSay("2027-08-23", "2027-08-28", ["2027-08-28"], { cumartesi: true })).toBe(5);
    expect(isGunuSay("2027-08-23", "2027-08-28")).toBe(5);
  });
  it("2027 tatil takvimiyle: 05.07–02.08.2027 tam 20 iş günü (15 Temmuz düşülür)", () => {
    expect(isGunuSay("2027-07-05", "2027-08-02", resmiTatiller(2027))).toBe(20);
  });
  it("Kurban Bayramı 2027 16–19 Mayıs; arife ve 28 Ekim iş günüdür", () => {
    const t = resmiTatiller(2027);
    expect(["2027-05-15", "2027-03-08", "2027-10-28"].filter((g) => t.includes(g))).toEqual([]);
    expect(["2027-05-16", "2027-05-17", "2027-05-18", "2027-05-19"].every((g) => t.includes(g))).toBe(true);
  });
});

describe("akademik takvim penceresi", () => {
  it("2026 penceresi 15.07–13.09", () => {
    expect(takvimPenceresiDenetle("2026-08-03", "2026-08-28").durum).toBe("UYGUN");
    expect(takvimPenceresiDenetle("2026-07-13", "2026-08-07").durum).toBe("ERKEN");
    expect(takvimPenceresiDenetle("2026-09-07", "2026-10-02").durum).toBe("GEC");
  });
  it("2027 bitişi bilinmiyor, erken başlangıç yine de yakalanır", () => {
    expect(takvimPenceresiDenetle("2027-07-05", "2027-08-02").durum).toBe("BILINMIYOR");
    expect(takvimPenceresiDenetle("2027-06-28", "2027-07-23").durum).toBe("ERKEN");
  });
});

describe("başvuru ön kontrolü", () => {
  const temel = {
    tcKimlik: "10000000146",
    telefon: "05321234567",
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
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

  it("20 iş gününden uzun staj da uyarı verir (tam 20 olmalı)", () => {
    const b = basvuruOnKontrol({ ...temel, bitis: "2027-08-03", yuklenenBelgeler: [...temel.yuklenenBelgeler] });
    expect(b.map((x) => x.kod)).toEqual(["TARIH_SURE"]);
  });

  it("pazartesi dışı başlangıç, bütünleme öncesi ve geç teslim uyarı verir", () => {
    const b = basvuruOnKontrol({
      ...temel,
      baslangic: "2027-07-01",
      bitis: "2027-07-29",
      bugun: "2027-06-25",
      yuklenenBelgeler: [...temel.yuklenenBelgeler],
    });
    expect(b.map((x) => x.kod)).toEqual(["TARIH_TAKVIM", "TARIH_PAZARTESI", "TESLIM_SURESI"]);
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
