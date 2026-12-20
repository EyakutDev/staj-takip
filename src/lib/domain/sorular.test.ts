import { describe, expect, it } from "vitest";
import { haftaOzeti, ilkSoran, iyelikEki, ogrencininSorulari, komisyonYanitla, otomatikYanitiIncele, sekmedekiler, soruSekmesi } from "./sorular";
import type { SoruGrubu } from "./types";

const aktarilan: SoruGrubu = {
  id: "a",
  baslik: "Rapor alırsam?",
  ogrenciSayisi: 2,
  sorular: [
    { id: "a2", ogrenci: "Mert", metin: "?", tarih: "2026-12-18T10:00:00" },
    { id: "a1", ogrenci: "Elif", metin: "?", tarih: "2026-12-16T10:00:00" },
  ],
  aktarma: { neden: "KAYNAK_YOK", tarih: "2026-12-16T10:01:00", bakilan: [], aciklama: "", taslak: "Taslak" },
  kapsam: "",
};

const otomatik: SoruGrubu = {
  id: "k",
  baslik: "Cumartesi?",
  ogrenciSayisi: 14,
  sorular: [{ id: "k1", ogrenci: "Duru", metin: "?", tarih: "2026-12-10T09:00:00" }],
  yanit: { metin: "28 Temmuz", durum: "OTOMATIK", kaynaklar: [], tarih: "2026-12-10T09:00:01", alici: 14, arsivde: false },
  kapsam: "",
};

describe("sorular", () => {
  it("sekme veriden türetilir", () => {
    expect(soruSekmesi(aktarilan)).toBe("aktarilan");
    expect(soruSekmesi(otomatik)).toBe("kontrol");
    const yanitli = komisyonYanitla(aktarilan, "Yanıt", { hepsine: true, arsive: true }, "H. Güneş", "2026-12-19T10:00:00");
    expect(soruSekmesi(yanitli)).toBe("arsiv");
    expect(sekmedekiler([aktarilan, otomatik, yanitli], "arsiv")).toEqual([yanitli]);
  });

  it("hepsine gönderilmezse yanıt yalnızca ilk soran öğrenciye gider", () => {
    expect(ilkSoran(aktarilan)).toBe("Elif");
    const g = komisyonYanitla(aktarilan, " Yanıt ", { hepsine: false, arsive: false }, "H. Güneş", "2026-12-19T10:00:00");
    expect(g.yanit).toMatchObject({ metin: "Yanıt", alici: 1, arsivde: false, durum: "KOMISYON_ONAYLI" });
    expect(() => komisyonYanitla(aktarilan, "  ", { hepsine: true, arsive: true }, "x", "y")).toThrow();
  });

  it("otomatik yanıt değişmeden onaylanırsa inceledi, değişirse düzeltti olur", () => {
    expect(otomatikYanitiIncele(otomatik, "28 Temmuz ", "H. Güneş", "t").yanit?.durum).toBe("YETKILI_INCELEDI");
    const d = otomatikYanitiIncele(otomatik, "29 Temmuz", "H. Güneş", "t");
    expect(d.yanit).toMatchObject({ durum: "YETKILI_DUZELTTI", arsivde: true, yetkili: "H. Güneş" });
    expect(() => otomatikYanitiIncele(aktarilan, "x", "y", "t")).toThrow();
  });

  it("hafta özeti son 7 günü sayar, aktarılanları asistana yazmaz", () => {
    expect(haftaOzeti([aktarilan, otomatik], "2026-12-19")).toEqual({ soru: 2, asistan: 0 });
    expect(haftaOzeti([aktarilan, otomatik], "2026-12-16")).toEqual({ soru: 2, asistan: 1 });
  });

  it("aynı gruptaki eski ve gelecekteki soruları yedi günlük özete katmaz", () => {
    expect(haftaOzeti([aktarilan], "2026-12-23")).toEqual({ soru: 1, asistan: 0 });
    expect(haftaOzeti([aktarilan], "2026-12-15")).toEqual({ soru: 0, asistan: 0 });
  });

  it("sayıya iyelik eki", () => {
    expect([40, 20, 3, 6, 9, 10, 100, 1000, 14, 0].map(iyelikEki)).toEqual([
      "40'ı", "20'si", "3'ü", "6'sı", "9'u", "10'u", "100'ü", "1000'i", "14'ü", "0'ı",
    ]);
  });

  it("öğrencinin soruları: yanıt ulaşmadıysa komisyonda görünür", () => {
    expect(ogrencininSorulari("Elif", [aktarilan, otomatik]).map((x) => x.durum)).toEqual(["KOMISYONDA"]);
    const yalnizIlk = komisyonYanitla(aktarilan, "Yanıt", { hepsine: false, arsive: false }, "H. Güneş", "t");
    expect(ogrencininSorulari("Elif", [yalnizIlk])[0].durum).toBe("KOMISYON_ONAYLI");
    expect(ogrencininSorulari("Mert", [yalnizIlk])[0].durum).toBe("KOMISYONDA");
    expect(ogrencininSorulari("Duru", [otomatik])[0]).toMatchObject({ durum: "OTOMATIK", yanit: { metin: "28 Temmuz" } });
  });
});
