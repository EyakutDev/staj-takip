import { describe, expect, it } from "vitest";
import { basvurular } from "../mock-data";
import { aramaSonuclari, komisyonAramaKayitlari } from "./arama";
import { firmaGruplari } from "./firmalar";

const kayitlar = komisyonAramaKayitlari(basvurular, firmaGruplari(basvurular));
const ara = (metin: string) => aramaSonuclari(kayitlar, metin).map((k) => k.baslik);

describe("üst çubuk araması", () => {
  it("öğrenciyi adıyla, soyadıyla ve numarasıyla bulur", () => {
    const elif = basvurular.find((b) => b.id === "b-1042")!;
    for (const metin of ["elif", "ELİF KAYA", "kaya elif", elif.ogrenci.numara]) expect(ara(metin)[0]).toBe("Elif Kaya");
  });

  it("Türkçe harf farkını gözetmez", () => {
    expect(ara("yilmaz")).toContain("Mert Yılmaz");
    expect(ara("YILMAZ")).toContain("Mert Yılmaz");
  });

  it("başvuruyu bulunduğu listenin adresinde açar", () => {
    expect(aramaSonuclari(kayitlar, "zeynep")[0].adres).toBe("/komisyon/duzeltme/b-1044");
    expect(aramaSonuclari(kayitlar, "elif")[0].adres).toBe("/komisyon/basvuru/b-1042");
  });

  it("firmayı ve o firmadaki öğrencileri bulur, adı eşleşen firma önce gelir", () => {
    const firma = basvurular[0].firma;
    const sonuc = aramaSonuclari(kayitlar, firma);
    expect(sonuc[0]).toMatchObject({ tur: "Firma", baslik: firma });
    expect(sonuc.some((k) => k.tur === "Öğrenci")).toBe(true);
  });

  it("boş aramada ve eşleşme yokken boş döner, sonucu sınırlar", () => {
    expect(ara("  ")).toEqual([]);
    expect(ara("olmayankisi")).toEqual([]);
    expect(aramaSonuclari(kayitlar, "a", 3)).toHaveLength(3);
  });
});
