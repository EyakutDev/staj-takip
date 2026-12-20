import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, type PDFFont, type PDFPage } from "pdf-lib";
import { TaslakHatasi, type TaslakGirdisi } from "../basvuru/taslak-plani";
import { STAJ_KURALLARI } from "../config/staj-kurallari";
import type { Ogrenci } from "../domain/types";

type Alan = [sol: number, ust: number, genislik: number, yukseklik: number];

// Word'den aktarılan tek sayfalık KDYS.FR.0400 şablonunun kutuları (PDF noktası, üstten).
const ALANLAR = {
  numara: [417, 183, 143, 26],
  adSoyad: [158, 211, 120, 22],
  iletisim: [417, 235, 143, 21],
  firma: [135, 271, 119, 32],
  baslangic: [437, 306, 123, 12],
  bitis: [437, 320, 123, 13],
  cumartesi: [437, 335, 123, 12],
  turVeGun: [437, 350, 123, 26],
  ucret: [437, 379, 123, 12],
} satisfies Record<string, Alan>;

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

function alanaYaz(sayfa: PDFPage, font: PDFFont, [x, ust, genislik, yukseklik]: Alan, metin: string) {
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

export async function doldurulmusEk1(
  ogrenci: Pick<Ogrenci, "ad" | "soyad" | "numara" | "eposta" | "telefon">,
  girdi: TaslakGirdisi,
) {
  const [sablon, yaziTipi] = await Promise.all([
    readFile(path.join(process.cwd(), "src/lib/ek1-pdf/ek1-yaz-staji-kabul-formu.pdf")),
    readFile(path.join(process.cwd(), "src/lib/ek1-pdf/noto-sans.ttf")),
  ]);
  const pdf = await PDFDocument.load(sablon, { updateMetadata: false });
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(yaziTipi, { subset: true });
  const [sayfa] = pdf.getPages();
  const degerler = {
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
  const karakterler = new Set(font.getCharacterSet());
  for (const alan of Object.keys(ALANLAR) as (keyof typeof ALANLAR)[]) {
    const deger = degerler[alan].normalize("NFC");
    if (Array.from(deger).some((harf) => harf !== "\n" && !karakterler.has(harf.codePointAt(0)!))) {
      throw new TaslakHatasi("Bir bilgi EK-1 yazı tipinde desteklenmeyen karakter içeriyor. Bilgiyi kontrol et veya kendi formunu kullan.", 422);
    }
    alanaYaz(sayfa, font, ALANLAR[alan], deger);
  }
  return pdf.save();
}
