import { describe, expect, it } from "vitest";
import { NotHatasi, notGirdisiniAyikla, notIsaretiPlani } from "./not-plani";

describe("notIsaretiPlani", () => {
  it("tamamlanan stajda işaretler ve geri alır", () => {
    expect(notIsaretiPlani({ durum: "TAMAMLANDI", isaretli: false }, true)).toEqual({ degisti: true, islem: "Not girişi işaretlendi" });
    expect(notIsaretiPlani({ durum: "TAMAMLANDI", isaretli: true }, false)).toEqual({ degisti: true, islem: "Not girişi işareti geri alındı" });
  });

  it("tekrar eden istek bir şey değiştirmez", () => {
    expect(notIsaretiPlani({ durum: "TAMAMLANDI", isaretli: true }, true).degisti).toBe(false);
  });

  it("tamamlanmamış stajda 409", () => {
    expect(() => notIsaretiPlani({ durum: "STAJ_SONU_INCELEME", isaretli: false }, true)).toThrow(NotHatasi);
  });
});

describe("notGirdisiniAyikla", () => {
  it("yalnızca boolean kabul eder", () => {
    expect(notGirdisiniAyikla({ girildi: true })).toBe(true);
    expect(() => notGirdisiniAyikla({ girildi: "evet" })).toThrow(NotHatasi);
    expect(() => notGirdisiniAyikla(null)).toThrow(NotHatasi);
  });
});
