import "server-only";
import type { Rol } from "../domain/types";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { denemeSiniri } from "./erisim";
import { ROL_YOLU } from "./jeton";
import { sifreUyuyor } from "./sifre";

/** Aynı adresten aynı hesaba 8, aynı adresten toplam 40 yanlış denemede 10 dakika bekletir. */
const hesapSiniri = denemeSiniri(8);
const adresSiniri = denemeSiniri(40);
/** Şifre bağlantısı isteği: hesap başına 3, adres başına 15 (10 dakikada). */
export const baglantiSiniri = { hesap: denemeSiniri(3), adres: denemeSiniri(15) };

/** Yayında öndeki Caddy, ziyaretçinin gerçek adresini son sıraya yazar. */
export const istekAdresi = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "bilinmiyor";

/** "@" varsa e-posta, yoksa öğrenci numarası. */
export const kimlikKosulu = (kimlik: string) =>
  kimlik.includes("@") ? { eposta: { equals: kimlik, mode: "insensitive" as const } } : { numara: kimlik.replace(/\s/g, "") };

/** Karşılamada görünen ad: "Elif"; kısaltılmışsa soyadıyla, "H. Güneş". */
export const seslenis = (k: { ad: string; soyad: string }) => (k.ad.replace(/[.\s]/g, "").length > 2 ? k.ad : `${k.ad} ${k.soyad}`.trim());

export type GirisSonucu = { kisi: { id: string; rol: Rol; surum: number; ad: string } } | { neden: "yanlis" | "cok" };

/**
 * E-posta ya da öğrenci numarası ve şifreyle giriş. Hesap yoksa, kapalıysa, şifresi henüz
 * belirlenmemişse ya da şifre yanlışsa yanıt aynıdır: kimin kayıtlı olduğu dışarıdan anlaşılmaz.
 */
export async function girisDene(kimlik: string, sifre: string, adres: string): Promise<GirisSonucu> {
  const anahtar = `${adres}|${kimlik.trim().toLowerCase()}`;
  if (adresSiniri.dolu(adres) || hesapSiniri.dolu(anahtar)) return { neden: "cok" };
  const db = prismaIstemcisi();
  const k = await db.kullanici.findFirst({
    where: kimlikKosulu(kimlik.trim()),
    select: { id: true, rol: true, ad: true, soyad: true, etkin: true, sifreOzeti: true, oturumSurumu: true },
  });
  const uyuyor = await sifreUyuyor(sifre, k?.sifreOzeti);
  if (!k || !uyuyor || !k.etkin || !ROL_YOLU[k.rol]) {
    adresSiniri.yanlis(adres);
    hesapSiniri.yanlis(anahtar);
    return { neden: "yanlis" };
  }
  await db.kullanici.update({ where: { id: k.id }, data: { sonGiris: new Date() } });
  return { kisi: { id: k.id, rol: k.rol, surum: k.oturumSurumu, ad: seslenis(k) } };
}
