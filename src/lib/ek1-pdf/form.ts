import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import { TaslakHatasi, type TaslakGirdisi } from "../basvuru/taslak-plani";
import { STAJ_KURALLARI } from "../config/staj-kurallari";
import type { Ogrenci } from "../domain/types";
import { EK1_ALANLARI, EK1_ALAN_ADLARI, EK1_KOD_KUTUSU, type Ek1Degerleri } from "./alanlar";

const trTarih = (iso: string) => iso.split("-").reverse().join(".");

function satirlaraAyir(metin: string, font: PDFFont, boyut: number, genislik: number) {
  const satirlar: string[] = [];
  for (const paragraf of metin.split("\n")) {
    let satir = "";
    for (const kelime of paragraf.split(" ")) {
      if (font.widthOfTextAtSize(kelime, boyut) > genislik) return undefined;
      const aday = satir ? `${satir} ${kelime}` : kelime;
      if (font.widthOfTextAtSize(aday, boyut) <= genislik) satir = aday;
      else {
        satirlar.push(satir);
        satir = kelime;
      }
    }
    satirlar.push(satir);
  }
  return satirlar;
}

function alanaYaz(sayfa: PDFPage, font: PDFFont, [x, ust, genislik, yukseklik]: readonly number[], metin: string) {
  if (!metin) return;
  for (let boyut = 9; boyut >= 7; boyut -= 0.5) {
    const satirlar = satirlaraAyir(metin, font, boyut, genislik);
    const satirAraligi = boyut + 1;
    if (!satirlar || satirlar.length * satirAraligi > yukseklik) continue;
    const ilkSatir = ust + (yukseklik - satirlar.length * satirAraligi) / 2 + boyut - 1;
    satirlar.forEach((satir, sira) => sayfa.drawText(satir, {
      x, y: sayfa.getHeight() - ilkSatir - sira * satirAraligi, size: boyut, font,
    }));
    return;
  }
  throw new TaslakHatasi("Bir bilgi EK-1 alanına sığmıyor. Firma adını kontrol et veya kendi formunu kullan.", 422);
}

export function ek1Degerleri(
  ogrenci: Pick<Ogrenci, "ad" | "soyad" | "numara" | "eposta" | "telefon">,
  girdi: TaslakGirdisi,
): Ek1Degerleri {
  return {
    numara: ogrenci.numara,
    adSoyad: `${ogrenci.ad} ${ogrenci.soyad}`,
    iletisim: [ogrenci.eposta, ogrenci.telefon].filter(Boolean).join("\n"),
    firma: girdi.firma,
    baslangic: trTarih(girdi.baslangic),
    bitis: trTarih(girdi.bitis),
    cumartesi: girdi.cumartesi ? "E" : "H",
    turVeGun: `Yaz stajı - ${STAJ_KURALLARI.isGunuSayisi} iş günü`,
    ucret: girdi.ucretli ? "E" : "H",
  };
}

export async function doldurulmusEk1(alanlar: Ek1Degerleri, ciktiId?: string) {
  const [sablon, yaziTipi] = await Promise.all([
    readFile(path.join(process.cwd(), "src/lib/ek1-pdf/ek1-yaz-staji-kabul-formu.pdf")),
    readFile(path.join(process.cwd(), "src/lib/ek1-pdf/noto-sans.ttf")),
  ]);
  const pdf = await PDFDocument.load(sablon, { updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(yaziTipi, { subset: true });
  const [sayfa] = pdf.getPages();
  const karakterler = new Set(font.getCharacterSet());
  for (const alan of EK1_ALAN_ADLARI) {
    const deger = alanlar[alan].normalize("NFC");
    if (Array.from(deger).some((harf) => harf !== "\n" && !karakterler.has(harf.codePointAt(0)!))) {
      throw new TaslakHatasi("Bir bilgi EK-1 yazı tipinde desteklenmeyen karakter içeriyor. Bilgiyi kontrol et veya kendi formunu kullan.", 422);
    }
    alanaYaz(sayfa, font, EK1_ALANLARI[alan].kutu, deger);
  }
  if (ciktiId) {
    const qr = QRCode.create(`EK1-1:${ciktiId}`, { errorCorrectionLevel: "M" }).modules;
    const [x, ust, genislik] = EK1_KOD_KUTUSU;
    const birim = genislik / qr.size;
    for (let satir = 0; satir < qr.size; satir++) {
      for (let sutun = 0; sutun < qr.size; sutun++) {
        if (!qr.get(satir, sutun)) continue;
        sayfa.drawRectangle({
          x: x + sutun * birim, y: sayfa.getHeight() - ust - (satir + 1) * birim,
          width: birim, height: birim, color: rgb(0, 0, 0),
        });
      }
    }
  }
  return pdf.save();
}
