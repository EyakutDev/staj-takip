import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { SIGORTA_SUTUNLARI, sigortaDosyaAdi, sigortaListesiExcel, type SigortaSatiri } from "./excel";

const satir = (no: string, ad: string, ucretli: boolean): SigortaSatiri => ({
  ogrenci: { numara: no, ad, soyad: "Deneme" }, firma: "Kuzey Yazılım A.Ş.",
  baslangic: "2027-07-05", bitis: "2027-08-02", ucretli, donem: "2027 Yaz",
});

async function oku(veri: Buffer) {
  const kitap = new ExcelJS.Workbook();
  await kitap.xlsx.load(veri as unknown as ArrayBuffer);
  return kitap.getWorksheet("Sigorta listesi")!;
}

describe("sigorta Excel'i", () => {
  it("dosya adı günü taşır", () => {
    expect(sigortaDosyaAdi("2026-12-18")).toBe("sigorta_2026-12-18.xlsx");
  });

  it("başlık, satırlar ve özet satırı doğru yazılır", async () => {
    const sayfa = await oku(await sigortaListesiExcel([satir("202313709012", "Elif", false), satir("0202313709013", "Can", true)], "H. Güneş", "2026-12-18"));
    expect(sayfa.getRow(1).values).toEqual([undefined, ...SIGORTA_SUTUNLARI]);
    const ilk = sayfa.getRow(2);
    expect(ilk.getCell(1).value).toBe(1);
    expect(ilk.getCell(2).value).toBe("202313709012");
    expect(ilk.getCell(6).value).toEqual(new Date("2027-07-05T00:00:00Z"));
    expect(ilk.getCell(6).numFmt).toBe("dd.mm.yyyy");
    expect(ilk.getCell(8).value).toBe("Hayır");
    // Baştaki sıfır kaybolmasın: numara metin olarak kalır.
    expect(sayfa.getRow(3).getCell(2).value).toBe("0202313709013");
    expect(sayfa.getRow(3).getCell(8).value).toBe("Evet");
    expect(sayfa.getRow(5).getCell(1).value).toBe("2 öğrenci · hazırlayan: H. Güneş · 18.12.2026");
  });

  it("boş listede yalnızca başlık ve özet vardır", async () => {
    const sayfa = await oku(await sigortaListesiExcel([], "H. Güneş", "2026-12-18"));
    expect(sayfa.rowCount).toBe(3);
  });
});
