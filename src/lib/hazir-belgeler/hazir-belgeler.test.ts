import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { ek2Alanlari, ek3Satiri, hazirBelgeBilgisi } from "./degerler";
import { doldurulmusEk2, doldurulmusEk3 } from "./uretici";

const bilgi = hazirBelgeBilgisi(
  { ad: "Şule", soyad: "Güçlü", numara: "202313709099", eposta: "sule.guclu@ogr.ornek.edu.tr", telefon: "0500 000 00 99" },
  { firma: "Örnek Yazılım Ltd. Şti.", baslangic: "2027-07-05", bitis: "2027-08-02", cumartesi: false },
);

describe("hazır belgeler", () => {
  it("Ek 2 alanlarını öğrenci ve staj bilgilerinden üretir, bilinmeyenleri boş bırakır", () => {
    const a = ek2Alanlari(bilgi);
    expect(a).toMatchObject({ Text1: "05", Text2: "07", Text3: "27", Text111: "02", Text222: "08", fill_2: "Şule Güçlü",
      fill_11: "Örnek Yazılım Ltd. Şti.", Tarih32_af_date: "05.07.2027", fill_1: "20" });
    expect(a).not.toHaveProperty("TC Kimlik No");
    expect(a).not.toHaveProperty("İBAN");
  });

  it("EK-3 satırı şablonun 21 sütununa denk gelir", () => {
    const s = ek3Satiri(bilgi);
    expect(s).toHaveLength(21);
    expect(s[7]).toBe("Değil");
    expect(s[13]).toBe("Örnek Yazılım Ltd. Şti.");
  });

  it("Ek 2 PDF'i Türkçe harflerle doldurulur ve alanlar düzenlenebilir kalır", async () => {
    const pdf = await PDFDocument.load(await doldurulmusEk2(bilgi));
    const form = pdf.getForm();
    expect(form.getTextField("fill_2").getText()).toBe("Şule Güçlü");
    expect(form.getTextField("fill_11").getText()).toBe("Örnek Yazılım Ltd. Şti.");
    expect(form.getTextField("TC Kimlik No").getText() ?? "").toBe("");
    expect(form.getTextField("TC Kimlik No").isReadOnly()).toBe(false);
  });

  it("EK-3 Excel'i şablonun başlıklarını korur ve 3. satırı doldurur", async () => {
    const kitap = new ExcelJS.Workbook();
    await kitap.xlsx.load((await doldurulmusEk3(bilgi)).buffer as ArrayBuffer);
    const sayfa = kitap.worksheets[0];
    expect(String(sayfa.getCell("B2").value)).toMatch(/Adı Soyadı/);
    expect(sayfa.getCell("B3").value).toBe("Şule Güçlü");
    expect(sayfa.getCell("I3").value).toBe("05.07.2027");
    expect(sayfa.getCell("N3").value).toBe("Örnek Yazılım Ltd. Şti.");
    expect(sayfa.getCell("C3").value ?? null).toBeNull();
  });
});
