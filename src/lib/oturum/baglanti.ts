import { createHash, randomBytes } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { sifreOzetle } from "./sifre";
import { sifreHatasi } from "./sifre-kurali";

/** Kişinin kendi istediği bağlantı 30 dakika, komisyonun daveti 7 gün geçerlidir. */
export const BAGLANTI_SURESI_MS = { istek: 30 * 60 * 1000, davet: 7 * 24 * 60 * 60 * 1000 } as const;
export type BaglantiTuru = keyof typeof BAGLANTI_SURESI_MS;

const ozetle = (gizli: string) => createHash("sha256").update(gizli).digest("hex");
const bicimli = (gizli: unknown): gizli is string => typeof gizli === "string" && /^[\w-]{43}$/.test(gizli);

/** Tek kullanımlık şifre bağlantısı üretir; kişinin önceki bağlantısı geçersiz olur. */
export async function baglantiUret(db: Pick<PrismaClient, "sifreBaglantisi">, kullaniciId: string, tur: BaglantiTuru, adres: string) {
  const gizli = randomBytes(32).toString("base64url");
  const veri = { ozet: ozetle(gizli), bitis: new Date(Date.now() + BAGLANTI_SURESI_MS[tur]), olusturulma: new Date() };
  await db.sifreBaglantisi.upsert({ where: { kullaniciId }, create: { kullaniciId, ...veri }, update: veri });
  return `${adres}/sifre?k=${gizli}`;
}

const KISI = { id: true, ad: true, soyad: true, unvan: true, rol: true, eposta: true, numara: true, etkin: true, sifreOzeti: true } as const;

/** Bağlantı kime ait? Süresi geçmiş, kullanılmış ya da kapalı hesabınkiyse `null`. Bağlantıyı harcamaz. */
export async function baglantiyiOku(db: PrismaClient, gizli: unknown) {
  if (!bicimli(gizli)) return null;
  const b = await db.sifreBaglantisi.findUnique({ where: { ozet: ozetle(gizli) }, include: { kullanici: { select: KISI } } });
  return b && b.bitis > new Date() && b.kullanici.etkin ? b.kullanici : null;
}

export class SifreIslemiHatasi extends Error {}

/**
 * Bağlantıyla yeni şifre yazar. Bağlantı aynı işlemde silinir: aynı anda iki kez gönderilse de
 * bir kez çalışır. Oturum sürümü arttığı için kişinin açık öteki oturumları kapanır.
 */
export async function baglantiylaSifreYaz(db: PrismaClient, gizli: unknown, sifre: string) {
  const gecersiz = () => new SifreIslemiHatasi("Bu bağlantı kullanılmış ya da süresi dolmuş. Yeni bir bağlantı iste.");
  const kisi = await baglantiyiOku(db, gizli);
  if (!kisi) throw gecersiz();
  const kural = sifreHatasi(sifre, [kisi.eposta, kisi.numara]);
  if (kural) throw new SifreIslemiHatasi(kural);
  const sifreOzeti = await sifreOzetle(sifre);
  return db.$transaction(async (tx) => {
    const { count } = await tx.sifreBaglantisi.deleteMany({ where: { ozet: ozetle(gizli as string), bitis: { gt: new Date() } } });
    if (count !== 1) throw gecersiz();
    return tx.kullanici.update({
      where: { id: kisi.id, etkin: true },
      data: { sifreOzeti, oturumSurumu: { increment: 1 }, sonGiris: new Date() },
      select: { id: true, rol: true, ad: true, soyad: true, oturumSurumu: true },
    });
  });
}
