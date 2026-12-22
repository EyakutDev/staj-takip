import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument } from "pdf-lib";
import { fotograflardanPdf } from "./fotograftan-pdf";

const jpeg = (en: number, boy: number) => {
  const c = createCanvas(en, boy);
  c.getContext("2d").fillRect(0, 0, en / 2, boy / 2);
  return { jpeg: new Uint8Array(c.toBuffer("image/jpeg")), en, boy };
};

describe("fotoğraflardan PDF", () => {
  it("her fotoğrafı sırasıyla, oranını koruyarak bir sayfa yapar", async () => {
    const pdf = await PDFDocument.load(await fotograflardanPdf([jpeg(300, 400), jpeg(400, 300), jpeg(300, 400)]));
    const boyutlar = pdf.getPages().map((s) => s.getSize()).map(({ width, height }) => [Math.round(width), Math.round(height)]);
    expect(boyutlar).toEqual([[595, 794], [794, 595], [595, 794]]);
    expect(pdf.getTitle()).toBe("Staj defteri");
  });
  it("boş listeyi ve JPEG olmayanı reddeder", async () => {
    await expect(fotograflardanPdf([])).rejects.toThrow("En az bir sayfa");
    await expect(fotograflardanPdf([{ jpeg: new Uint8Array([1, 2, 3]), en: 1, boy: 1 }])).rejects.toThrow();
  });
});
