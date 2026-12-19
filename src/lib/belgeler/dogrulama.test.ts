import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { belgeYuklenebilirMi, yuklenebilenTur } from "./dosya";
import { dosyaAdiniDogrula, dosyaSayfaSayisi, yuklenenDosyayiOku } from "./dogrulama";

describe("belge yükleme", () => {
  it("belge türüne uygun dosya adını korur ve yol içeren adları reddeder", () => {
    expect(dosyaAdiniDogrula(encodeURIComponent("Staj Başvurusu.PDF"), "BASVURU_FORMU")).toBe("Staj Başvurusu.PDF");
    expect(() => dosyaAdiniDogrula("alt%2Fdosya.pdf", "BASVURU_FORMU")).toThrow("Dosya adı");
    expect(() => dosyaAdiniDogrula("dosya.pdf", "BASVURU_EXCEL")).toThrow(".xlsx");
  });

  it("PDF sayfa sayısını dosyadan okur ve geçersiz içeriği reddeder", async () => {
    const pdf = await PDFDocument.create();
    pdf.addPage();
    pdf.addPage();
    await expect(dosyaSayfaSayisi(Buffer.from(await pdf.save()), "BASVURU_FORMU")).resolves.toBe(2);
    await expect(dosyaSayfaSayisi(Buffer.from("geçersiz dosya"), "BASVURU_FORMU")).rejects.toMatchObject({ durum: 415 });
    await expect(dosyaSayfaSayisi(Buffer.from("%PDF-1.7\n%%EOF"), "BASVURU_FORMU")).rejects.toMatchObject({ durum: 415 });
  });

  it("Excel için geçersiz paketleri reddeder", async () => {
    await expect(dosyaSayfaSayisi(Buffer.from("PK\u0003\u0004"), "BASVURU_EXCEL")).rejects.toMatchObject({ durum: 415 });
  });

  it("uzunluk başlığı olmadan gelen dosyaya da boyut sınırı uygular", async () => {
    const istek = new Request("http://localhost/api/belgeler", { method: "POST", body: new Uint8Array(5 * 1024 * 1024 + 1) });
    await expect(yuklenenDosyayiOku(istek, "BASVURU_EXCEL")).rejects.toMatchObject({ durum: 413 });
  });

  it("komisyon incelemesindeki veya tamamlanmış belgeye öğrenci sürümü eklenmesini engeller", () => {
    expect(belgeYuklenebilirMi("DUZELTME_BEKLIYOR", "BASVURU_FORMU")).toBe(true);
    expect(belgeYuklenebilirMi("INCELENIYOR", "BASVURU_FORMU")).toBe(false);
    expect(belgeYuklenebilirMi("STAJDA", "BASVURU_FORMU")).toBe(false);
    expect(belgeYuklenebilirMi("STAJDA", "STAJ_DEFTERI")).toBe(true);
    expect(belgeYuklenebilirMi("TAMAMLANDI", "STAJ_DEFTERI")).toBe(false);
    expect(yuklenebilenTur("SICIL_FISI")).toBe(false);
  });
});
