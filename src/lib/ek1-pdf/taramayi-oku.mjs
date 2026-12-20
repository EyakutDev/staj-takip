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
