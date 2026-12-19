import { PDFDocument } from "pdf-lib";
import { fromBuffer } from "yauzl";
import { belgeBicimi, type YuklenebilenBelgeTuru } from "./dosya";

export class BelgeHatasi extends Error {
  constructor(mesaj: string, readonly durum: number) {
    super(mesaj);
  }
}

export function dosyaAdiniDogrula(kodluAd: string | null, tur: YuklenebilenBelgeTuru) {
  let ad: string;
  try {
    ad = decodeURIComponent(kodluAd ?? "").normalize("NFC").trim();
  } catch {
    throw new BelgeHatasi("Dosya adı geçersiz.", 400);
  }
  if (!ad || ad.length > 160 || /[\\/\p{Cc}\p{Cf}]/u.test(ad)) {
    throw new BelgeHatasi("Dosya adı geçersiz.", 400);
  }
  const { uzanti } = belgeBicimi(tur);
  if (ad.length <= uzanti.length || !ad.toLowerCase().endsWith(uzanti)) {
    throw new BelgeHatasi(`Bu belge için ${uzanti} dosyası seç.`, 415);
  }
  return ad;
}

export async function yuklenenDosyayiOku(request: Request, tur: YuklenebilenBelgeTuru) {
  const { sinirMb } = belgeBicimi(tur);
  const sinir = sinirMb * 1024 * 1024;
  const boyutHatasi = () => new BelgeHatasi(`Dosya en fazla ${sinirMb} MB olabilir.`, 413);
  if (Number(request.headers.get("content-length")) > sinir) throw boyutHatasi();
  const okuyucu = request.body?.getReader();
  if (!okuyucu) throw new BelgeHatasi("Yüklenecek dosyayı seç.", 400);
  const parcalar: Uint8Array[] = [];
  let toplam = 0;
  try {
    for (;;) {
      const { value, done } = await okuyucu.read();
      if (done) break;
      toplam += value.byteLength;
      if (toplam > sinir) {
        await okuyucu.cancel().catch(() => undefined);
        throw boyutHatasi();
      }
      parcalar.push(value);
    }
  } finally {
    okuyucu.releaseLock();
  }
  if (!toplam) throw new BelgeHatasi("Dosya boş.", 400);
  return Buffer.concat(parcalar, toplam);
}

/** XLSX paketinin gerekli girdilerini doğrular. Arşivdeki dosyalar açılmaz. */
function xlsxMi(dosya: Buffer): Promise<boolean> {
  return new Promise((resolve) => {
    fromBuffer(dosya, { lazyEntries: true, strictFileNames: true }, (hata, zip) => {
      if (hata || !zip) return resolve(false);
      const gerekli = new Set(["[Content_Types].xml", "xl/workbook.xml"]);
      const bitir = (gecerli: boolean) => {
        zip.close();
        resolve(gecerli);
      };
      if (zip.entryCount > 2048) return bitir(false);
      zip.on("error", () => bitir(false));
      zip.on("entry", (girdi) => {
        gerekli.delete(girdi.fileName);
        zip.readEntry();
      });
      zip.on("end", () => bitir(gerekli.size === 0));
      zip.readEntry();
    });
  });
}

export async function dosyaSayfaSayisi(dosya: Buffer, tur: YuklenebilenBelgeTuru) {
  if (tur === "BASVURU_EXCEL") {
    if (await xlsxMi(dosya)) return 1;
    throw new BelgeHatasi("Dosya geçerli bir XLSX çalışma kitabı değil.", 415);
  }
  try {
    if (!dosya.subarray(0, 8).toString("ascii").startsWith("%PDF-")) throw new Error();
    const pdf = await PDFDocument.load(dosya, { updateMetadata: false, throwOnInvalidObject: true });
    const sayfa = pdf.getPageCount();
    if (sayfa > 0 && sayfa <= 500) return sayfa;
  } catch {
    // Kullanıcıya ayrıştırıcının iç hatası yerine belge biçimi bildirilir.
  }
  throw new BelgeHatasi("Şifresiz, geçerli ve en fazla 500 sayfalık bir PDF seç.", 415);
}
