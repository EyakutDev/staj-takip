import { PDFDocument } from "pdf-lib";

export interface PdfSayfasi {
  /** JPEG baytları. */
  jpeg: Uint8Array;
  en: number;
  boy: number;
}

/** A4'ün kısa kenarı (punto). Dikey sayfa bu genişlikte, yatay sayfa bu yükseklikte olur. */
const A4_KISA = 595.28;

/**
 * Taranmış ya da fotoğrafı çekilmiş sayfaları sırasıyla tek PDF yapar: her fotoğraf kendi
 * oranında, kısa kenarı A4 genişliğinde bir sayfa olur, kenarlık ve kırpma yoktur.
 * Tarayıcıda da sunucuda da çalışır.
 */
export async function fotograflardanPdf(sayfalar: PdfSayfasi[]): Promise<Uint8Array> {
  if (!sayfalar.length) throw new Error("En az bir sayfa seç.");
  const pdf = await PDFDocument.create();
  pdf.setTitle("Staj defteri");
  pdf.setProducer("Staj Takip");
  pdf.setCreator("Staj Takip");
  for (const s of sayfalar) {
    const resim = await pdf.embedJpg(s.jpeg);
    const oran = A4_KISA / Math.min(s.en, s.boy);
    const en = s.en * oran;
    const boy = s.boy * oran;
    pdf.addPage([en, boy]).drawImage(resim, { x: 0, y: 0, width: en, height: boy });
  }
  return pdf.save();
}
