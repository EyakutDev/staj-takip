import { describe, expect, it, vi } from "vitest";
import type { Basvuru } from "../domain/types";

vi.mock("server-only", () => ({}));
vi.mock("../veri/okuma", () => ({ firmaGruplariOku: async () => [] }));
const { FirmaKaydiHatasi, notuAyikla, onaylariAyikla } = await import("./kayit");
const { firmaKaydiniBirlestir } = await import("../domain/firmalar");

const grup = { basvurular: [
  { ek1: { firmaTelefon: "0266 555 01 02", calisanSayisi: "40" } },
  { ek1: { firmaTelefon: "0266 555 0102", calisanSayisi: "42" } },
  {},
] as unknown as Basvuru[] };

const durum = (f: () => unknown) => {
  try { f(); } catch (e) { if (e instanceof FirmaKaydiHatasi) return e.durum; throw e; }
  return null;
};

describe("firma notu denetimi", () => {
  it("boşlukları kırpar", () => expect(notuAyikla("  Kaşe yeni.  ")).toBe("Kaşe yeni."));
  it.each([[""], ["   "], [5], [null], ["x".repeat(501)]])("geçersiz notu reddeder: %j", (n) => {
    expect(durum(() => notuAyikla(n))).toBe(400);
  });
});

describe("firma onayı denetimi", () => {
  it("formlarda geçen değeri kabul eder", () => {
    expect(onaylariAyikla({ 9: "42", 7: "0266 555 0102" }, grup)).toEqual({ 9: "42", 7: "0266 555 0102" });
  });
  it("formlarda olmayan değeri reddeder", () => {
    expect(durum(() => onaylariAyikla({ 9: "999" }, grup))).toBe(409);
  });
  it.each([[{}], [null], [[]], [{ 19: "kaşe" }], [{ 3: "x" }], [{ 9: "" }], [{ 9: 42 }]])("geçersiz onayı reddeder: %j", (o) => {
    expect(durum(() => onaylariAyikla(o, grup))).toBe(400);
  });
});

describe("firma kaydını birleştirme", () => {
  it("notlar en yenisi üstte, aynı maddede son onay geçerli", () => {
    const k = firmaKaydiniBirlestir(
      [{ metin: "eski", yazan: "A", tarih: "2026-12-01T10:00:00" }, { metin: "yeni", yazan: "B", tarih: "2026-12-05T10:00:00" }],
      [{ madde: 9, deger: "40", tarih: "2026-12-01T10:00:00" }, { madde: 9, deger: "42", tarih: "2026-12-03T10:00:00" }, { madde: 7, deger: "x", tarih: "2026-12-02T10:00:00" }],
    );
    expect(k.notlar.map((n) => n.metin)).toEqual(["yeni", "eski"]);
    expect(k.onaylar).toEqual({ 9: "42", 7: "x" });
  });
});
