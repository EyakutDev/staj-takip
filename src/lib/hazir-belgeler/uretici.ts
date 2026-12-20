import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { ek2Alanlari, ek3Satiri, type HazirBelgeBilgisi } from "./degerler";

const klasor = () => path.join(process.cwd(), "src/lib/hazir-belgeler");

/** Ek 2'yi doldurur. Alanlar düzenlenebilir kalır; boş alanları öğrenci ve firma tamamlar. */
export async function doldurulmusEk2(b: HazirBelgeBilgisi): Promise<Uint8Array> {
  const [sablon, yaziTipi] = await Promise.all([
    readFile(path.join(klasor(), "ek2-issizlik-fonu-bilgi-formu.pdf")),
    readFile(path.join(process.cwd(), "src/lib/ek1-pdf/noto-sans.ttf")),
  ]);
  const pdf = await PDFDocument.load(sablon, { updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(yaziTipi, { subset: true });
  const form = pdf.getForm();
  for (const [ad, deger] of Object.entries(ek2Alanlari(b))) {
    const alan = form.getTextField(ad);
    alan.setText(deger.normalize("NFC"));
    alan.setFontSize(0); // kutuya sığacak boyut
  }
  // Türkçe harfler için görünümler gömülü yazı tipiyle yeniden çizilir.
  form.updateFieldAppearances(font);
  return pdf.save();
}

/** EK-3 listesini şablon üzerine yazar; başlıklar, birleşik hücreler ve biçim korunur. */
export async function doldurulmusEk3(b: HazirBelgeBilgisi): Promise<Uint8Array> {
  const kitap = new ExcelJS.Workbook();
  await kitap.xlsx.readFile(path.join(klasor(), "ek3-staj-ve-ucret-listesi.xlsx"));
  const sayfa = kitap.worksheets[0];
  const satir = sayfa.getRow(3);
  ek3Satiri(b).forEach((deger, i) => {
    if (deger !== "") satir.getCell(i + 1).value = deger;
  });
  satir.commit();
  return new Uint8Array(await kitap.xlsx.writeBuffer());
}
