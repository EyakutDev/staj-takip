import ExcelJS from "exceljs";
import type { Basvuru } from "../domain/types";
import { zamanaCevir } from "../veri/zaman";

/** Büroya giden sigorta listesinin sütunları (karar 11: danışman listesinden ayrı). */
export const SIGORTA_SUTUNLARI = ["Sıra", "Öğrenci no", "Ad", "Soyad", "Firma", "Başlangıç", "Bitiş", "Ücretli", "Dönem"] as const;

export type SigortaSatiri = Pick<Basvuru, "baslangic" | "bitis" | "ucretli" | "donem" | "firma"> & {
  ogrenci: Pick<Basvuru["ogrenci"], "numara" | "ad" | "soyad">;
};

export { sigortaDosyaAdi } from "./dosya-adi";

/**
 * Sigorta listesi Excel'i. Tarihler metin değil gerçek Excel tarihidir (büro sıralayıp
 * süzebilsin). TC kimlik no yok: sistemde tutulmuyor (KVKK); büro OBS'den eşleştirir.
 * VARSAYIM: büronun kendi şablonu gelince sütunlar ona göre düzenlenecek (KARARLAR, açık soru).
 */
export async function sigortaListesiExcel(satirlar: SigortaSatiri[], hazirlayan: string, gun: string): Promise<Buffer> {
  const kitap = new ExcelJS.Workbook();
  kitap.creator = "Staj Takip";
  kitap.created = zamanaCevir(gun);
  const sayfa = kitap.addWorksheet("Sigorta listesi", { views: [{ state: "frozen", ySplit: 1 }] });
  sayfa.columns = SIGORTA_SUTUNLARI.map((baslik) => ({ header: baslik, key: baslik }));

  satirlar.forEach((b, i) => {
    sayfa.addRow([
      i + 1, b.ogrenci.numara, b.ogrenci.ad, b.ogrenci.soyad, b.firma,
      zamanaCevir(b.baslangic), zamanaCevir(b.bitis), b.ucretli ? "Evet" : "Hayır", b.donem,
    ]);
  });

  const baslik = sayfa.getRow(1);
  baslik.font = { bold: true };
  baslik.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFEDEDEA" } };
  sayfa.getColumn(2).numFmt = "@";
  for (const no of [6, 7]) sayfa.getColumn(no).numFmt = "dd.mm.yyyy";
  sayfa.columns.forEach((sutun) => {
    let en = 6;
    sutun.eachCell?.({ includeEmpty: false }, (h) => {
      const metin = h.value instanceof Date ? "00.00.0000" : String(h.value ?? "");
      en = Math.max(en, metin.length + 2);
    });
    sutun.width = Math.min(en, 48);
  });
  sayfa.addRow([]);
  sayfa.addRow([`${satirlar.length} öğrenci · hazırlayan: ${hazirlayan} · ${gun.split("-").reverse().join(".")}`]).font = { italic: true };

  return Buffer.from(await kitap.xlsx.writeBuffer());
}
