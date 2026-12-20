import "server-only";
import { execFile } from "node:child_process";
import path from "node:path";
import { EK1_ALANLARI, EK1_ALAN_ADLARI, EK1_KOD_DESENI, EK1_KOD_KUTUSU, EK1_SAYFA } from "./alanlar";
import type { Ek1Okumalari } from "./karsilastirma";

export type Ek1Tarama = { durum: "OKUNDU"; kod: string; okumalar: Ek1Okumalari }
  | { durum: "KOD_YOK" | "OKUNAMADI" };

const ayarlar = JSON.stringify({
  sayfa: EK1_SAYFA, qrKutusu: EK1_KOD_KUTUSU, desen: EK1_KOD_DESENI.source,
  alanlar: Object.fromEntries(EK1_ALAN_ADLARI.map((alan) => [alan, EK1_ALANLARI[alan].kutu])),
});
let calisan = 0;

/** PDF ve OCR, kısıtlı süre/çıktıyla ayrı süreçte çalışır. Yükleme OCR hatasında da saklanır. */
export async function ek1TaramasiniOku(belge: Buffer, sayfaSayisi: number): Promise<Ek1Tarama> {
  if (sayfaSayisi !== 1 || calisan >= 2) return { durum: "OKUNAMADI" };
  calisan++;
  try {
    const cevap = await new Promise<string>((resolve, reject) => {
      const surec = execFile(process.execPath, [
        path.join(process.cwd(), "src/lib/ek1-pdf/taramayi-oku.mjs"), ayarlar,
      ], {
        timeout: 30_000, maxBuffer: 64 * 1024, windowsHide: true,
        env: { NODE_ENV: process.env.NODE_ENV, SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP },
      },
      (hata, cikti) => hata ? reject(hata) : resolve(cikti));
      surec.stdin?.on("error", reject);
      surec.stdin?.end(belge);
    });
    return JSON.parse(cevap) as Ek1Tarama;
  } catch {
    return { durum: "OKUNAMADI" };
  } finally {
    calisan--;
  }
}
