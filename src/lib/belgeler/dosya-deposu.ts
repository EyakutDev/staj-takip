import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, unlink } from "node:fs/promises";
import { join } from "node:path";

const KOK = join(process.cwd(), ".staj-dosyalari");
const ANAHTAR = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/u;

export async function dosyayiSakla(veri: Buffer) {
  const anahtar = randomUUID();
  const yol = join(KOK, anahtar);
  await mkdir(KOK, { recursive: true, mode: 0o700 });
  const dosya = await open(yol, "wx", 0o600);
  try {
    try {
      await dosya.writeFile(veri);
    } finally {
      await dosya.close();
    }
  } catch (e) {
    await unlink(yol).catch(() => undefined);
    throw e;
  }
  return anahtar;
}

export function dosyayiSil(anahtar: string) {
  if (!ANAHTAR.test(anahtar)) throw new Error("Dosya anahtarı geçersiz.");
  return unlink(join(KOK, anahtar));
}

export async function dosyayiOku(anahtar: string) {
  if (!ANAHTAR.test(anahtar)) return undefined;
  try {
    return await readFile(join(KOK, anahtar));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw e;
  }
}
