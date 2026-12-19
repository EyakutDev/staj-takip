import { describe, expect, it } from "vitest";
import {
  adSoyadGecerli,
  bosMu,
  dahiliNumaraMi,
  ehDegeri,
  epostaBicimiGecerli,
  ogrenciNoGecerli,
  tarihCoz,
  telefonTuru,
} from "./bicim";

// Örnekler docs/denetim_kurallari.html → "Ortak tanımlar" ve ilgili maddelerden.

describe("boş sayılan değer", () => {
  it.each(["", "   ", "-", "—", "yok", "YOK", undefined])("%j boştur", (v) => {
    expect(bosMu(v)).toBe(true);
  });
  it("dolu değeri boş saymaz", () => {
    expect(bosMu("Hayır")).toBe(false);
  });
});

describe("E/H alanı", () => {
  it.each([
    ["E", "E"],
    ["H", "H"],
    ["Evet", "E"],
    ["Hayır", "H"],
    ["hayır", "H"],
  ])("%s → %s", (v, beklenen) => {
    expect(ehDegeri(v)).toBe(beklenen);
  });
  it.each(["", "—", "Belki", "X"])("%j geçersiz", (v) => {
    expect(ehDegeri(v)).toBeNull();
  });
});

describe("tarih biçimi", () => {
  it.each(["03.08.2026", "03/08/2026", "03-08-2026", "3 Ağustos 2026", "3 ağustos 2026"])("%s → 2026-08-03", (v) => {
    expect(tarihCoz(v)).toBe("2026-08-03");
  });
  it("takvimde olmayan tarihi reddeder", () => {
    expect(tarihCoz("31.06.2026")).toBeNull();
    expect(tarihCoz("29.02.2027")).toBeNull();
  });
  it("ay-gün sırasını ve iki haneli yılı reddeder", () => {
    expect(tarihCoz("2026-08-03")).toBeNull();
    expect(tarihCoz("03.08.26")).toBeNull();
  });
});

describe("e-posta biçimi", () => {
  it.each(["ali.veli@gmail.com", "staj@firma.com.tr"])("%s geçerli", (v) => {
    expect(epostaBicimiGecerli(v)).toBe(true);
  });
  it.each(["ali@@gmail.com", "@gmail.com", "ali@gmail", "ali veli@gmail.com", "ali@gmail."])("%s geçersiz", (v) => {
    expect(epostaBicimiGecerli(v)).toBe(false);
  });
});

describe("telefon biçimi", () => {
  it.each([
    ["0850 222 07 24", "850"],
    ["+90 216 234 3410", "SABIT"],
    ["444 1 234", "444"],
    ["0532 123 45 67", "CEP"],
    ["90 532 123 45 67", "CEP"],
    ["(0266) 612 14 00", "SABIT"],
  ])("%s → %s", (v, tur) => {
    expect(telefonTuru(v)).toBe(tur);
  });
  it("kısa numarayı reddeder (Örnek 06: 612 1400)", () => {
    expect(telefonTuru("612 1400")).toBeNull();
  });
  it("dahili numarayı tanır", () => {
    expect(dahiliNumaraMi("10116")).toBe(true);
    expect(dahiliNumaraMi("0532 123 45 67")).toBe(false);
  });
});

describe("öğrenci numarası (md. 1)", () => {
  it("doğru örnek: 202313709045", () => {
    expect(ogrenciNoGecerli("202313709045", 2026)).toBe(true);
  });
  it("yanlış örnek: 201213709045 (yıl 2015'ten önce)", () => {
    expect(ogrenciNoGecerli("201213709045", 2026)).toBe(false);
  });
  it("yanlış örnek: 20231370904 (11 hane)", () => {
    expect(ogrenciNoGecerli("20231370904", 2026)).toBe(false);
  });
  it("başka bölüm kodunu ve gelecek yılı reddeder", () => {
    expect(ogrenciNoGecerli("202313705045", 2026)).toBe(false);
    expect(ogrenciNoGecerli("202713709045", 2026)).toBe(false);
  });
});

describe("ad soyad (md. 2 ve 15)", () => {
  it("öğrenci adını kabul eder", () => {
    expect(adSoyadGecerli("Elif Şükran Çağlayan")).toBe(true);
  });
  it.each(["Elif", "Elif K", "Elif Kaya2", "Elif-Kaya"])("%s öğrenci adı olarak geçersiz", (v) => {
    expect(adSoyadGecerli(v)).toBe(false);
  });
  it("yetkilide unvan ve noktalı kısaltma kabul edilir", () => {
    expect(adSoyadGecerli("Doç. Dr. Hüseyin GÜNEŞ", { yetkili: true })).toBe(true);
    expect(adSoyadGecerli("H. Alper Yılmaz", { yetkili: true })).toBe(true);
  });
  it("öğrencide unvan kabul edilmez", () => {
    expect(adSoyadGecerli("Doç. Dr. Hüseyin GÜNEŞ")).toBe(false);
  });
  it("yalnızca unvan yazılmışsa yetkili adı geçersiz", () => {
    expect(adSoyadGecerli("Dr. Yılmaz", { yetkili: true })).toBe(false);
  });
});
