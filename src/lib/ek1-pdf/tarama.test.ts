import { expect, it, vi } from "vitest";
import { doldurulmusEk1 } from "./form";
import { ek1AlanlariniKarsilastir } from "./karsilastirma";
import { ek1TaramasiniOku } from "./tarama";

vi.mock("server-only", () => ({}));

const alanlar = {
  numara: "202413709111", adSoyad: "Ece Aydın",
  iletisim: "ece.aydin@ogr.ornek.edu.tr\n0500 000 00 11",
  firma: "Örnek Yazılım", baslangic: "12.07.2027", bitis: "04.08.2027",
  cumartesi: "E", turVeGun: "Yaz stajı - 20 iş günü", ucret: "H",
};

it("EK-1 PDF'indeki iki satırı yerel OCR ile okur", async () => {
  const pdf = await doldurulmusEk1(alanlar, "77cc39a0-5372-4b62-adff-8c37f0bf77cd");
  const sonuc = await ek1TaramasiniOku(Buffer.from(pdf), 1);
  expect(sonuc.durum).toBe("OKUNDU");
  if (sonuc.durum !== "OKUNDU") return;
  const iletisim = sonuc.okumalar.iletisim;
  expect(iletisim?.metin.replace(/ /g, "")).toBe(alanlar.iletisim.replace(/ /g, ""));
  expect(ek1AlanlariniKarsilastir(alanlar, sonuc.okumalar)).toMatchObject({
    alanlar: expect.arrayContaining([expect.objectContaining({ alan: "iletisim", durum: "ESLESTI" })]),
  });
}, 40_000);

it("gerçek © işaretini @ kabul etmez", async () => {
  const degisik = { ...alanlar, iletisim: alanlar.iletisim.replace("@", "©") };
  const pdf = await doldurulmusEk1(degisik, "77cc39a0-5372-4b62-adff-8c37f0bf77cd");
  const sonuc = await ek1TaramasiniOku(Buffer.from(pdf), 1);
  expect(sonuc.durum).toBe("OKUNDU");
  if (sonuc.durum !== "OKUNDU") return;
  expect(ek1AlanlariniKarsilastir(alanlar, sonuc.okumalar)).toMatchObject({
    alanlar: expect.arrayContaining([expect.objectContaining({ alan: "iletisim", durum: "OKUNAMADI" })]),
  });
}, 40_000);
