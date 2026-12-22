/**
 * Yüklenen fotoğrafın gerçekten JPEG olduğunu denetler, boyutunu okur ve üst verisini atar:
 * EXIF, konum, XMP ve yorum bölümleri ile bitiş işaretinden (EOI) sonra eklenmiş veri
 * (hareketli fotoğraf, ikinci resim) çıkar; renk için gereken APP0 (JFIF), APP2 (ICC) ve APP14 (Adobe) kalır. Telefonda küçültme bunları zaten
 * silmeli; sunucu buna güvenmez. Görüntü verisine dokunulmaz.
 */
export interface Jpeg {
  en: number;
  boy: number;
  veri: Buffer;
}

const EOI = Buffer.from([0xff, 0xd9]);
const SOF = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);

export function jpegOku(girdi: Uint8Array): Jpeg | null {
  const b = Buffer.from(girdi.buffer, girdi.byteOffset, girdi.byteLength);
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return null;
  const parcalar: Buffer[] = [b.subarray(0, 2)];
  let i = 2;
  let en = 0;
  let boy = 0;
  while (i + 4 <= b.length) {
    if (b[i] !== 0xff) return null;
    const isaret = b[i + 1];
    if (isaret === 0xff) { i++; continue; }
    const uzunluk = b.readUInt16BE(i + 2);
    if (uzunluk < 2 || i + 2 + uzunluk > b.length) return null;
    if (SOF.has(isaret)) {
      if (uzunluk < 7) return null;
      boy = b.readUInt16BE(i + 5);
      en = b.readUInt16BE(i + 7);
    }
    const ustVeri = (isaret >= 0xe1 && isaret <= 0xef && isaret !== 0xe2 && isaret !== 0xee) || isaret === 0xfe;
    if (!ustVeri) parcalar.push(b.subarray(i, i + 2 + uzunluk));
    i += 2 + uzunluk;
    // Taramanın başı: buradan bitiş işaretine kadar görüntü verisi, olduğu gibi kalır. Sıkıştırılmış
    // veride FF D9 geçemez (FF'den sonra 00 ya da RST gelir), ilk FF D9 bitiştir.
    if (isaret === 0xda) {
      if (!en || !boy) return null;
      const bitis = b.indexOf(EOI, i);
      if (bitis < 0) return null;
      parcalar.push(b.subarray(i, bitis + 2));
      return { en, boy, veri: Buffer.concat(parcalar) };
    }
  }
  return null;
}
