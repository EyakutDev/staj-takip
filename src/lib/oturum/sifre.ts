import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { EN_COK_SIFRE } from "./sifre-kurali";

/**
 * Şifre saklama: Node'un kendi scrypt'i (yeni paket yok). Biçim `scrypt$N$r$p$tuz$ozet`;
 * ayarlar özetin içinde durur, ileride değişince eski şifreler çalışmaya devam eder.
 */
const AYAR = { N: 2 ** 15, r: 8, p: 3 };
const UZUNLUK = 32;

const hesapla = (sifre: string, tuz: Buffer, ayar: typeof AYAR) =>
  new Promise<Buffer>((tamam, hata) => {
    const secenek: ScryptOptions = { ...ayar, maxmem: 256 * ayar.N * ayar.r };
    // NFC: aynı Türkçe harf farklı klavyelerde farklı kodlanabilir.
    scrypt(sifre.normalize("NFC"), tuz, UZUNLUK, secenek, (e, ozet) => (e ? hata(e) : tamam(ozet)));
  });

export async function sifreOzetle(sifre: string) {
  const tuz = randomBytes(16);
  const ozet = await hesapla(sifre, tuz, AYAR);
  return ["scrypt", AYAR.N, AYAR.r, AYAR.p, tuz.toString("base64url"), ozet.toString("base64url")].join("$");
}

let bosOzet: Promise<string> | undefined;

/**
 * Şifre özetle tutuyor mu? Özet yoksa (hesap yok ya da şifresi belirlenmemiş) aynı süren boş bir
 * hesap yapılır: yanıt süresinden hesabın var olduğu anlaşılmasın.
 */
export async function sifreUyuyor(sifre: string, ozet: string | null | undefined) {
  if (sifre.length > EN_COK_SIFRE) return false;
  const hedef = ozet ?? (await (bosOzet ??= sifreOzetle(randomBytes(16).toString("hex"))));
  const [tur, N, r, p, tuz, beklenen] = hedef.split("$");
  if (tur !== "scrypt" || !tuz || !beklenen) return false;
  const b = Buffer.from(beklenen, "base64url");
  const h = await hesapla(sifre, Buffer.from(tuz, "base64url"), { N: Number(N), r: Number(r), p: Number(p) });
  return b.length === h.length && timingSafeEqual(b, h) && Boolean(ozet);
}
