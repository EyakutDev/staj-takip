import { describe, expect, it } from "vitest";
import { tatilTakvimi } from "../config/staj-kurallari";
import { isGunuSay } from "./kurallar";
import { bitisTarihiBul } from "./tarih-ayarlayici";

// Örnekler docs/UYGULAMA_PLANI.md 4.2 ve docs/denetim_kurallari.html md. 26'dan.

describe("bitisTarihiBul", () => {
  it("5 Temmuz 2027, cumartesi yok → 2 Ağustos (15 Temmuz düşülür)", () => {
    const s = bitisTarihiBul("2027-07-05");
    expect(s.bitis).toBe("2027-08-02");
    expect(s.isGunu).toBe(20);
    expect(s.atlananTatiller).toEqual([{ tarih: "2027-07-15", ad: "Demokrasi ve Millî Birlik Günü" }]);
    expect(s.pazartesi).toBe(true);
    expect(s.baslangicIsGunu).toBe(true);
  });

  it("5 Temmuz 2027, cumartesi var → 28 Temmuz", () => {
    expect(bitisTarihiBul("2027-07-05", { cumartesi: true }).bitis).toBe("2027-07-28");
  });

  it("9 Ağustos 2027, cumartesi yok → 6 Eylül (30 Ağustos düşülür)", () => {
    const s = bitisTarihiBul("2027-08-09");
    expect(s.bitis).toBe("2027-09-06");
    expect(s.atlananTatiller.map((t) => t.tarih)).toEqual(["2027-08-30"]);
  });

  it("kural belgesi doğru örneği: 03.08.2026 → 28.08.2026 (30 Ağustos pazar, atlanmaz)", () => {
    const s = bitisTarihiBul("2026-08-03");
    expect(s.bitis).toBe("2026-08-28");
    expect(s.atlananTatiller).toEqual([]);
    expect(s.pencere.durum).toBe("UYGUN");
  });

  it("kural belgesi yanlış örneği: 20.07.2026 başlangıçta 20 iş günü 14.08'de biter, 21.08 değil", () => {
    expect(bitisTarihiBul("2026-07-20").bitis).toBe("2026-08-14");
  });

  it("cumartesi seçiliyse cumartesiye denk gelen tatil de atlanır (30 Ağustos 2025 cumartesi)", () => {
    const s = bitisTarihiBul("2025-08-18", { cumartesi: true });
    expect(s.atlananTatiller.map((t) => t.tarih)).toEqual(["2025-08-30"]);
    expect(bitisTarihiBul("2025-08-18").atlananTatiller).toEqual([]);
  });

  it("bulunan aralık isGunuSay ile tam 20 iş günü", () => {
    for (const [bas, cumartesi] of [
      ["2027-07-05", false],
      ["2027-07-05", true],
      ["2027-08-09", false],
      ["2026-07-15", true],
      ["2026-09-21", false],
    ] as const) {
      const s = bitisTarihiBul(bas, { cumartesi });
      const tatiller = [...tatilTakvimi(Number(bas.slice(0, 4))).keys()];
      expect(isGunuSay(bas, s.bitis, tatiller, { cumartesi })).toBe(20);
    }
  });

  it("2027'de güz başlangıcı yayımlanmadığı için pencere bilinmiyor", () => {
    const s = bitisTarihiBul("2027-07-05");
    expect(s.pencere.durum).toBe("BILINMIYOR");
  });

  it("güz yarıyılına taşan staj pencere dışında: 21.09.2026", () => {
    expect(bitisTarihiBul("2026-09-21").pencere.durum).toBe("GEC");
  });

  it("pazar ya da tatilde başlayan staj iş günü değil olarak işaretlenir", () => {
    expect(bitisTarihiBul("2027-07-04").baslangicIsGunu).toBe(false);
    expect(bitisTarihiBul("2027-07-15").baslangicIsGunu).toBe(false);
    expect(bitisTarihiBul("2027-07-10").baslangicIsGunu).toBe(false);
    expect(bitisTarihiBul("2027-07-10", { cumartesi: true }).baslangicIsGunu).toBe(true);
  });

  it("yıl değiştiren aralıkta iki yılın tatillerini kullanır", () => {
    // 2026-12-21 Pzt: 1 Ocak 2027 Cuma atlanır
    const s = bitisTarihiBul("2026-12-21");
    expect(s.atlananTatiller.map((t) => t.tarih)).toEqual(["2027-01-01"]);
    expect(s.bitis).toBe("2027-01-18");
  });

  it("dinî bayram tarihleri tanımsız yılda takvim eksik diye işaretler", () => {
    expect(bitisTarihiBul("2028-07-03").tatilTakvimiTam).toBe(false);
    expect(bitisTarihiBul("2027-07-05").tatilTakvimiTam).toBe(true);
  });

  it("verilen tatil listesini kullanır", () => {
    const s = bitisTarihiBul("2027-07-05", { tatiller: new Map() });
    expect(s.bitis).toBe("2027-07-30");
  });

  it("geçersiz tarihi reddeder", () => {
    expect(() => bitisTarihiBul("2027-02-30")).toThrow();
    expect(() => bitisTarihiBul("05.07.2027")).toThrow();
  });
});
