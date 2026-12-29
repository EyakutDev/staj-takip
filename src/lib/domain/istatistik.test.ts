import { describe, expect, it } from "vitest";
import { aylikKararlar, donemOzeti, haftalikKararlar, guncelDonem } from "./istatistik";
import type { Basvuru, IslemKaydi, KontrolMaddesi } from "./types";

function b(id: string, gecmis: [string, string][], kontroller: Partial<KontrolMaddesi>[] = [], donem = "2027 Yaz"): Basvuru {
  return {
    id,
    donem,
    firma: "F",
    firmaSehir: "X",
    durum: "ONAYLANDI",
    guncellenme: "2026-12-10",
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: false,
    ogrenci: { id, ad: "A", soyad: "B", numara: "202313709001", eposta: "a@ornek", telefon: "0500 000 00 00", danisman: "X", danismanId: "" },
    belgeler: [
      {
        id: `${id}-d`,
        tur: "BASVURU_FORMU",
        durum: "KABUL",
        surumler: [],
        kontroller: kontroller.map((k, i) => ({ id: `md-${i}`, baslik: "", sonuc: "TAMAM", kaynak: "KURAL", ...k })),
      },
    ],
    gecmis: gecmis.map(([tarih, islem]): IslemKaydi => ({ tarih, islem, kullanici: "K" })),
  };
}

describe("dönem istatistikleri", () => {
  it("başvuru sayısı, kuralla geçen oran ve ortalama karar süresi", () => {
    const liste = [
      b("1", [["2026-12-01T10:00:00", "Başvuru gönderildi"], ["2026-12-03T10:00:00", "Onaylandı"]], [{}, {}, { sonuc: "EKSIK" }, { kaynak: "YAPAY_ZEKA", sonuc: "UYARI" }]),
      b("2", [["2026-12-02T10:00:00", "Başvuru gönderildi"], ["2026-12-03T10:00:00", "Düzeltmeye gönderildi"]], [{}]),
      b("3", [["2026-12-05T10:00:00", "Başvuru gönderildi"]]),
      b("eski", [["2025-12-01T10:00:00", "Onaylandı"]], [], "2026 Yaz"),
    ];
    // Kural maddeleri: 4, doğru 3 → %75. Karar süreleri 2 ve 1 gün → 1,5.
    expect(donemOzeti(liste, "2027 Yaz")).toEqual({ basvuru: 3, kurallaGecenYuzde: 75, ortalamaKararGunu: 1.5 });
  });

  it("karar yoksa oran ve süre boş", () => {
    expect(donemOzeti([b("1", [["2026-12-01T10:00:00", "Başvuru gönderildi"]])], "2027 Yaz")).toEqual({
      basvuru: 1,
      kurallaGecenYuzde: null,
      ortalamaKararGunu: null,
    });
  });

  it("kararlar pazartesi başlayan haftalara düşer, boş haftalar sıfır", () => {
    const liste = [b("1", [["2026-12-14T09:00:00", "Onaylandı"], ["2026-12-20T09:00:00", "Düzeltmeye gönderildi"], ["2026-12-01T09:00:00", "Onaylandı"]])];
    const h = haftalikKararlar(liste.flatMap((x) => x.gecmis), "2026-12-20", 3);
    expect(h).toEqual([
      { baslangic: "2026-11-30", onay: 1, duzeltme: 0 },
      { baslangic: "2026-12-07", onay: 0, duzeltme: 0 },
      { baslangic: "2026-12-14", onay: 1, duzeltme: 1 },
    ]);
  });

  it("ayın ilk günü önceki ayın haftasında olsa da kendi ayında sayılır, gelecek karar sayılmaz", () => {
    const kararlar = ["2026-11-30", "2026-12-01", "2026-12-03"].map((tarih) => ({ tarih, islem: "Onaylandı" }));
    expect(aylikKararlar(kararlar, "2026-12-02", 1)).toEqual([
      { baslangic: "2026-11-01", onay: 1, duzeltme: 0 },
      { baslangic: "2026-12-01", onay: 1, duzeltme: 0 },
    ]);
    expect(haftalikKararlar(kararlar, "2026-12-02", 1)[0].onay).toBe(2);
  });

  it("taslakları dışlar, karar süresini ilk gönderimden hesaplar", () => {
    const kayit = b("1", [["2026-12-01", "Başvuru oluşturuldu"], ["2026-12-05", "Yine de gönderildi"],
      ["2026-12-06", "Düzeltmeye gönderildi"], ["2026-12-09", "Onaylandı"]]);
    const eksik = b("2", [["2026-12-04", "Onaylandı"]]);
    expect(donemOzeti([kayit, eksik, { ...kayit, durum: "TASLAK" }], "2027 Yaz"))
      .toMatchObject({ basvuru: 2, ortalamaKararGunu: 1 });
  });
});

describe("güncel dönem", () => {
  const b = (donem: string, baslangic: string, durum: "TASLAK" | "GONDERILDI" = "GONDERILDI") => ({ donem, baslangic, durum });
  it("son eklenen kaydı ya da taslağı değil, en ileri tarihli stajı esas alır", () => {
    expect(guncelDonem([b("2027 Yaz", "2027-07-05"), b("Deneme", "2026-12-14"), b("2028 Yaz", "2028-07-03", "TASLAK")], "2027-07-20")).toBe("2027 Yaz");
    expect(guncelDonem([], "2027-07-20")).toBeUndefined();
  });
  it("yeni yazın ilk başvurusu gelince yeni döneme geçer", () => {
    expect(guncelDonem([b("2027 Yaz", "2027-07-05"), b("2028 Yaz", "2028-07-03")], "2028-06-02")).toBe("2028 Yaz");
  });
  it("yanlış yazılmış uzak yıl bütün ekranı değiştirmez", () => {
    expect(guncelDonem([b("2027 Yaz", "2027-07-05"), b("2037 Yaz", "2037-07-06")], "2027-06-10")).toBe("2027 Yaz");
  });
});
