import { createCanvas } from "@napi-rs/canvas";
import jsQR from "jsqr";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createWorker, PSM } from "tesseract.js";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const { sayfa, qrKutusu, desen, alanlar } = JSON.parse(process.argv[2]);
const SCALE = 3.5;

async function sayfayiCiz(dosya) {
  const is = getDocument({
    data: new Uint8Array(dosya), isEvalSupported: false, maxImageSize: 24_000_000,
    canvasMaxAreaInBytes: 96_000_000, useSystemFonts: true, verbosity: 0,
  });
  try {
    const pdf = await is.promise;
    const p = await pdf.getPage(1);
    const olcu = p.getViewport({ scale: 1 });
    const view = p.getViewport({ scale: (sayfa[1] * SCALE) / Math.max(olcu.width, olcu.height) });
    const canvas = createCanvas(Math.ceil(view.width), Math.ceil(view.height));
    await p.render({ canvasContext: canvas.getContext("2d"), viewport: view }).promise;
    return canvas;
  } finally {
    await is.destroy();
  }
}

function hizala(kaynak, konum) {
  const { topLeftCorner: a, topRightCorner: b, bottomLeftCorner: c } = konum;
  const yatay = { x: b.x - a.x, y: b.y - a.y };
  const dikey = { x: c.x - a.x, y: c.y - a.y };
  const aci = Math.atan2(yatay.y, yatay.x);
  const yan = Math.round(aci / (Math.PI / 2)) % 2 !== 0;
  const boy = yan ? kaynak.width : kaynak.height;
  const en = yan ? kaynak.height : kaynak.width;
  const xOlcek = en / sayfa[0];
  const yOlcek = boy / sayfa[1];
  const xQr = Math.hypot(yatay.x, yatay.y) / qrKutusu[2];
  const yQr = Math.hypot(dikey.x, dikey.y) / qrKutusu[3];
  // QR'nin açısı sayfanın yönünü verir. QR ve sayfa ölçekleri uyuşmazsa
  // kutuların konumu güvenilir değildir (ör. kırpılmış veya eğik fotoğraf).
  if (Math.abs(xQr / xOlcek - 1) > 0.045 || Math.abs(yQr / yOlcek - 1) > 0.045) return null;
  const cos = Math.cos(aci);
  const sin = Math.sin(aci);
  const x = SCALE / xOlcek;
  const y = SCALE / yOlcek;
  const dx = qrKutusu[0] * SCALE - (cos * a.x + sin * a.y) * x;
  const dy = qrKutusu[1] * SCALE - (-sin * a.x + cos * a.y) * y;
  const canvas = createCanvas(Math.ceil(sayfa[0] * SCALE), Math.ceil(sayfa[1] * SCALE));
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(cos * x, -sin * y, sin * x, cos * y, dx, dy);
  ctx.drawImage(kaynak, 0, 0);
  return canvas;
}

// Türkçe model, formdaki @ işaretini sıklıkla © okuyor. Yalnızca glifin
// ortasında dört dikey çizgi ve sağ altta açıklık görülürse @ kabul et.
function kuyrukluA(ctx, { x0, y0, x1, y1 }) {
  const en = x1 - x0;
  const boy = y1 - y0;
  if (en < 12 || boy < 12 || Math.abs(en / boy - 1) > 0.2) return false;
  const { data } = ctx.getImageData(x0, y0, en, boy);
  let dortCizgi = 0;
  let aciklik = 0;
  for (let y = 0; y < boy; y++) {
    let cizgi = 0;
    let siyah = false;
    for (let x = 0; x < en; x++) {
      const koyu = data[4 * (y * en + x)] < 150;
      if (koyu && !siyah) cizgi++;
      siyah = koyu;
    }
    if (y >= boy * 0.4 && y <= boy * 0.6 && cizgi === 4) dortCizgi++;
    if (y >= boy * 0.68 && y <= boy * 0.85 && cizgi === 1) aciklik++;
  }
  return dortCizgi >= 2 && aciklik >= 1;
}

async function iletisimSatiri(worker, hucre, ust, alt, eposta) {
  let enIyi;
  for (const olcek of [1, 0.8, 1.5, 1.6, 1.3, 2.5]) {
    const en = Math.round(hucre.width * olcek);
    const boy = Math.round((alt - ust) * olcek);
    const satir = createCanvas(en, boy + 28);
    const ctx = satir.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, en, boy + 28);
    ctx.drawImage(hucre, 0, ust, hucre.width, alt - ust, 0, 14, en, boy);
    const { data } = await worker.recognize(satir.toBuffer("image/png"), {}, { text: true, blocks: eposta });
    if (data.confidence < 75) continue;
    let metin = data.text.trim();
    if (eposta) {
      const simgeler = data.blocks?.flatMap((b) => b.paragraphs.flatMap((p) =>
        p.lines.flatMap((l) => l.words.flatMap((w) => w.symbols)))) ?? [];
      const isaret = simgeler.find((s) => s.text === "©");
      if (isaret && kuyrukluA(ctx, isaret.bbox)) metin = metin.replace("©", "@");
      if (!/^[^@©\s]+@[^@©\s]+\.[^@©\s]+$/u.test(metin)) continue;
    } else if (!/^\+?[\d ().-]+$/.test(metin)) continue;

    // İki güvenilir okuma uyuşmadan sonuç verme. Beklenen değer OCR sürecine gelmez.
    const aday = { metin, guven: data.confidence };
    if (!enIyi) {
      enIyi = aday;
      continue;
    }
    if (metin.replace(/\s/g, "") !== enIyi.metin.replace(/\s/g, "")) return null;
    return aday.guven > enIyi.guven ? aday : enIyi;
  }
  return null;
}

async function iletisimOku(worker, hucre, kenar) {
  const en = hucre.width - 2 * kenar;
  const boy = hucre.height - 2 * kenar;
  const { data } = hucre.getContext("2d").getImageData(kenar, kenar, en, boy);
  // Boş satırı kutunun ortasına yakın ara. Harflerin alt uzantılarını kesme.
  const dolu = [];
  for (let y = 0; y < boy; y++) {
    let koyu = 0;
    for (let x = 0; x < en; x++) if (data[4 * (y * en + x)] < 160) koyu++;
    if (koyu > 3) dolu.push(y);
  }
  const ayrim = dolu.findIndex((y, i) => i > 0 && y - dolu[i - 1] >= 3 &&
    dolu[i - 1] >= boy * 0.34 && y <= boy * 0.68);
  if (ayrim < 0) return null; // Tek satır veya ayırt edilemeyen blok.
  const kes = kenar + Math.round((dolu[ayrim - 1] + dolu[ayrim] + 1) / 2);
  await worker.setParameters({ tessedit_pageseg_mode: PSM.SINGLE_LINE, user_defined_dpi: "250" });
  const adres = await iletisimSatiri(worker, hucre, kenar, kes, true);
  const telefon = await iletisimSatiri(worker, hucre, kes, kenar + boy, false);
  if (!adres || !telefon) return { metin: "", guven: 0 };
  return {
    metin: adres.metin + "\n" + telefon.metin,
    guven: Math.min(adres.guven, telefon.guven),
    satirGuvenleri: [adres.guven, telefon.guven],
  };
}

async function oku(kaynak) {
  const img = kaynak.getContext("2d").getImageData(0, 0, kaynak.width, kaynak.height);
  const qr = jsQR(img.data, kaynak.width, kaynak.height, { inversionAttempts: "dontInvert" });
  if (!qr || !new RegExp(desen, "u").test(qr.data)) return { durum: "KOD_YOK" };
  const canvas = hizala(kaynak, qr.location);
  if (!canvas) return { durum: "OKUNAMADI" };
  const langPath = join(dirname(require.resolve("@tesseract.js-data/tur/package.json")), "4.0.0_best_int");
  const worker = await createWorker("tur", 1, { langPath, cacheMethod: "none" });
  try {
    const okumalar = {};
    for (const [alan, kutu] of Object.entries(alanlar)) {
      const [x, y, en, boy] = kutu.map((deger) => Math.round(deger * SCALE));
      const kenar = 14;
      const hucre = createCanvas(en + kenar * 2, boy + kenar * 2);
      const ctx = hucre.getContext("2d");
      ctx.fillStyle = "white";
      ctx.fillRect(0, 0, hucre.width, hucre.height);
      ctx.drawImage(canvas, x, y, en, boy, kenar, kenar, en, boy);
      if (alan === "iletisim") {
        const okuma = await iletisimOku(worker, hucre, kenar);
        if (okuma) {
          okumalar[alan] = okuma;
          continue;
        }
      }
      const blok = alan === "firma" || alan === "iletisim";
      await worker.setParameters({ tessedit_pageseg_mode: blok ? PSM.SINGLE_BLOCK : PSM.SINGLE_LINE, user_defined_dpi: "250" });
      const { data } = await worker.recognize(hucre.toBuffer("image/png"));
      okumalar[alan] = { metin: data.text.trim().slice(0, 512), guven: data.confidence };
    }
    return { durum: "OKUNDU", kod: qr.data, okumalar };
  } finally {
    await worker.terminate();
  }
}

try {
  const parcalar = [];
  for await (const parca of process.stdin) parcalar.push(parca);
  const sonuc = await oku(await sayfayiCiz(Buffer.concat(parcalar)));
  process.stdout.write(JSON.stringify(sonuc));
} catch {
  // Belge içeriği ve OCR metni süreç günlüklerine yazılmaz.
  process.exitCode = 1;
}
