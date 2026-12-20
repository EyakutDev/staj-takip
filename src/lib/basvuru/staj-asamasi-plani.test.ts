import { describe, expect, it } from "vitest";
import type { BasvuruDurumu, Belge } from "../domain/types";
import {
  defterTeslimEngeli,
  defterTeslimPlani,
  stajAdiminiAyikla,
  StajAsamasiHatasi,
  stajAsamasiPlani,
  stajaBaslamaPlani,
  type StajAsamasiOncesi,
} from "./staj-asamasi-plani";

const once = (durum: BasvuruDurumu, defter?: Belge["durum"], surum = 1): StajAsamasiOncesi => ({
  durum,
  baslangic: "2027-07-05",
  belgeler: defter ? [{ tur: "STAJ_DEFTERI", durum: defter, surumler: Array(surum).fill({}) }] : [],
});

const hataKodu = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    expect(e).toBeInstanceOf(StajAsamasiHatasi);
    return (e as InstanceType<typeof StajAsamasiHatasi>).durum;
  }
  throw new Error("hata beklendi");
};

describe("stajAdiminiAyikla", () => {
  it("yalnızca bilinen adımları kabul eder", () => {
    expect(stajAdiminiAyikla({ adim: "staj-baslat" })).toBe("staj-baslat");
    expect(stajAdiminiAyikla({ adim: "defter-teslim" })).toBe("defter-teslim");
    expect(hataKodu(() => stajAdiminiAyikla({ adim: "onayla" }))).toBe(400);
    expect(hataKodu(() => stajAdiminiAyikla(null))).toBe(400);
  });
});

describe("stajaBaslamaPlani", () => {
  it("büroya iletilen başvuruyu stajda yapar", () => {
    expect(stajaBaslamaPlani(once("BUROYA_ILETILDI"), "2027-07-05")).toEqual({ hedef: "STAJDA", islem: "Staja başlandı", detay: undefined });
  });

  it("başlangıçtan önce engellemez, işlem kaydına not düşer", () => {
    const p = stajaBaslamaPlani(once("BUROYA_ILETILDI"), "2026-12-19");
    expect(p.hedef).toBe("STAJDA");
    expect(p.detay).toContain("2027-07-05");
  });

  it("başka durumlarda 409", () => {
    for (const d of ["ONAYLANDI", "STAJDA", "TAMAMLANDI", "GONDERILDI"] as const) {
      expect(hataKodu(() => stajaBaslamaPlani(once(d), "2027-07-05"))).toBe(409);
    }
  });
});

describe("defterTeslimPlani", () => {
  it("yüklenmiş defterle stajdan staj sonu incelemeye geçer", () => {
    expect(defterTeslimPlani(once("STAJDA", "INCELEMEDE"))).toEqual({ hedef: "STAJ_SONU_INCELEME", islem: "Defter teslim edildi" });
  });

  it("düzeltmeden sonra yeni sürümle yeniden teslim", () => {
    expect(defterTeslimPlani(once("STAJ_SONU_DUZELTME", "INCELEMEDE", 2)).islem).toBe("Düzeltilmiş defter teslim edildi");
  });

  it("defter yoksa ya da düzeltilmediyse 400", () => {
    expect(hataKodu(() => defterTeslimPlani(once("STAJDA")))).toBe(400);
    expect(hataKodu(() => defterTeslimPlani(once("STAJDA", "YUKLENMEDI", 0)))).toBe(400);
    expect(hataKodu(() => defterTeslimPlani(once("STAJ_SONU_DUZELTME", "DUZELTME")))).toBe(400);
  });

  it("staj aşaması dışında 409", () => {
    for (const d of ["BUROYA_ILETILDI", "STAJ_SONU_INCELEME", "TAMAMLANDI"] as const) {
      expect(hataKodu(() => defterTeslimPlani(once(d, "INCELEMEDE")))).toBe(409);
    }
  });

  it("engel metni arayüzle ortak", () => {
    expect(defterTeslimEngeli(once("STAJDA"))).toBe("Önce staj defterini yükle.");
    expect(defterTeslimEngeli(once("STAJDA", "INCELEMEDE"))).toBeNull();
  });
});

describe("stajAsamasiPlani", () => {
  it("adıma göre doğru planı seçer", () => {
    expect(stajAsamasiPlani("staj-baslat", once("BUROYA_ILETILDI"), "2027-07-05").hedef).toBe("STAJDA");
    expect(stajAsamasiPlani("defter-teslim", once("STAJDA", "INCELEMEDE"), "2027-08-03").hedef).toBe("STAJ_SONU_INCELEME");
  });
});
