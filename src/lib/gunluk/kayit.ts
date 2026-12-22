import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { dosyayiOku, dosyayiSakla, dosyayiSil } from "../belgeler/dosya-deposu";
import { defterBelgesi } from "../defter/word";
import { jpegOku } from "./jpeg";
import type { Ek1Okuma } from "../domain/denetim";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { gunYaz, zamanaCevir } from "../veri/zaman";
import { GunlukHatasi, gunlukDenetle, gunlukGunleri, gunlukOkunur, gunlukYazilir, GUNLUK_FOTO_KENAR, GUNLUK_FOTO_SAYISI, notDolu, type GunlukGirdisi } from "./plan";

/**
 * Öğrencinin kendi günlüğü (ISO gün → not). Bilerek önbelleksiz ve `VeriDeposu` dışında:
 * ortak önbellek komisyon ekranlarını da besler, notları yalnızca sahibi görür.
 */
export async function gunluguOku(ogrenciId: string, basvuruId: string): Promise<Record<string, string>> {
  if (!process.env.DATABASE_URL) return {};
  const kayitlar = await prismaIstemcisi().gunlukKaydi.findMany({
    where: { basvuruId, basvuru: { ogrenciId } },
    orderBy: { gun: "asc" },
    select: { gun: true, metin: true },
  });
  return Object.fromEntries(kayitlar.map((k) => [gunYaz(k.gun), k.metin]));
}

/**
 * Öğrencinin kendi başvurusunun staj defteri: bölüm şablonuyla, her iş günü bir sayfa, günlük
 * notlarıyla doldurulmuş Word belgesi. Not yazılmamış günün sayfası elle doldurulmak üzere boştur.
 */
export async function defterDosyasi(kullanici: OturumKullanicisi, basvuruId: string) {
  const b = await prismaIstemcisi().basvuru.findFirst({
    where: { id: basvuruId, ogrenciId: kullanici.id },
    select: {
      durum: true, baslangic: true, bitis: true, cumartesi: true, ek1: true, donem: true,
      firma: { select: { ad: true } }, ogrenci: { select: { ad: true, soyad: true, numara: true } },
    },
  });
  if (!b) throw new GunlukHatasi("Başvuru bulunamadı.", 404);
  if (!gunlukOkunur(b.durum)) throw new GunlukHatasi("Defter staj başlayınca hazırlanır.", 409);
  const cumartesi = b.cumartesi ?? (b.ek1 as Ek1Okuma | null)?.cumartesi === "E";
  const gunler = gunlukGunleri({ baslangic: gunYaz(b.baslangic), bitis: gunYaz(b.bitis), cumartesi });
  const [notlar, fotolar] = await Promise.all([gunluguOku(kullanici.id, basvuruId), defterFotograflari(kullanici.id, basvuruId)]);
  const [kapak, sayfa] = await Promise.all(["kapak", "sayfa"].map((ad) => readFile(path.join(process.cwd(), `src/lib/defter/${ad}.docx`))));
  return defterBelgesi(kapak, sayfa, {
    adSoyad: `${b.ogrenci.ad} ${b.ogrenci.soyad}`, numara: b.ogrenci.numara ?? "",
    stajTuru: /yaz/iu.test(b.donem) ? "Yaz stajı" : "Dönem içi staj", stajYeri: b.firma.ad,
    baslangic: gunler[0], bitis: gunler.at(-1)!,
    gunler: gunler.map((gun) => ({ gun, metin: notDolu(notlar[gun]) ? notlar[gun] : "", fotograflar: fotolar[gun] })),
  });
}

/** Bir günün notunu yazar; boş not kaydı siler. */
export async function gunlugeYaz(kullanici: OturumKullanicisi, basvuruId: string, { gun, metin }: GunlukGirdisi, bugun: string) {
  const db = prismaIstemcisi();
  const b = await db.basvuru.findFirst({
    where: { id: basvuruId, ogrenciId: kullanici.id },
    select: { durum: true, baslangic: true, bitis: true, cumartesi: true, ek1: true },
  });
  if (!b) throw new GunlukHatasi("Başvuru bulunamadı.", 404);
  const cumartesi = b.cumartesi ?? (b.ek1 as Ek1Okuma | null)?.cumartesi === "E";
  gunlukDenetle({ durum: b.durum, baslangic: gunYaz(b.baslangic), bitis: gunYaz(b.bitis), cumartesi }, gun, bugun);

  const tarih = zamanaCevir(gun);
  if (!metin.trim()) {
    await db.gunlukKaydi.deleteMany({ where: { basvuruId, gun: tarih } });
    return;
  }
  await db.gunlukKaydi.upsert({
    where: { basvuruId_gun: { basvuruId, gun: tarih } },
    create: { basvuruId, gun: tarih, metin },
    update: { metin },
  });
}

export interface GunlukFotosu {
  id: string;
  en: number;
  boy: number;
}

/** Öğrencinin günlük fotoğrafları, güne göre, eklenme sırasıyla. */
export async function fotograflariOku(ogrenciId: string, basvuruId: string): Promise<Record<string, GunlukFotosu[]>> {
  if (!process.env.DATABASE_URL) return {};
  const kayitlar = await prismaIstemcisi().gunlukFotografi.findMany({
    where: { basvuruId, basvuru: { ogrenciId } },
    orderBy: [{ gun: "asc" }, { olusturulma: "asc" }],
    select: { id: true, gun: true, en: true, boy: true },
  });
  const sonuc: Record<string, GunlukFotosu[]> = {};
  for (const { gun, ...f } of kayitlar) (sonuc[gunYaz(gun)] ??= []).push(f);
  return sonuc;
}

/** Bir güne fotoğraf ekler. Dosya önce diske yazılır; kayıt olmazsa silinir. */
export async function fotografEkle(kullanici: OturumKullanicisi, basvuruId: string, gun: string, girdi: Uint8Array, bugun: string) {
  const jpeg = jpegOku(girdi);
  if (!jpeg) throw new GunlukHatasi("Fotoğraf okunamadı. Başka bir fotoğraf dene.", 415);
  if (jpeg.en > GUNLUK_FOTO_KENAR * 2 || jpeg.boy > GUNLUK_FOTO_KENAR * 2) throw new GunlukHatasi("Fotoğraf çok büyük.", 413);
  const db = prismaIstemcisi();
  const anahtar = await dosyayiSakla(jpeg.veri);
  try {
    return await db.$transaction(async (tx) => {
      // Aynı güne aynı anda yapılan yüklemeler sınırı birlikte aşmasın.
      const kilit = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Basvuru" WHERE "id" = ${basvuruId} AND "ogrenciId" = ${kullanici.id} FOR UPDATE
      `;
      if (!kilit.length) throw new GunlukHatasi("Başvuru bulunamadı.", 404);
      const b = await tx.basvuru.findUniqueOrThrow({ where: { id: basvuruId }, select: { durum: true, baslangic: true, bitis: true, cumartesi: true, ek1: true } });
      const cumartesi = b.cumartesi ?? (b.ek1 as Ek1Okuma | null)?.cumartesi === "E";
      gunlukDenetle({ durum: b.durum, baslangic: gunYaz(b.baslangic), bitis: gunYaz(b.bitis), cumartesi }, gun, bugun);
      const tarih = zamanaCevir(gun);
      if (await tx.gunlukFotografi.count({ where: { basvuruId, gun: tarih } }) >= GUNLUK_FOTO_SAYISI) {
        throw new GunlukHatasi(`Bir güne en fazla ${GUNLUK_FOTO_SAYISI} fotoğraf eklenebilir.`, 409);
      }
      return tx.gunlukFotografi.create({
        data: { basvuruId, gun: tarih, dosyaYolu: anahtar, en: jpeg.en, boy: jpeg.boy, boyut: jpeg.veri.byteLength },
        select: { id: true, en: true, boy: true },
      });
    });
  } catch (e) {
    const kayit = await db.gunlukFotografi.findFirst({ where: { dosyaYolu: anahtar }, select: { id: true } }).catch(() => undefined);
    if (kayit === null) await dosyayiSil(anahtar).catch(() => undefined);
    throw e;
  }
}

/** Deftere girecek fotoğraflar, dosyalarıyla. Diskte bulunamayan dosya atlanır. */
async function defterFotograflari(ogrenciId: string, basvuruId: string) {
  const kayitlar = await prismaIstemcisi().gunlukFotografi.findMany({
    where: { basvuruId, basvuru: { ogrenciId } },
    orderBy: [{ gun: "asc" }, { olusturulma: "asc" }],
    select: { gun: true, en: true, boy: true, dosyaYolu: true },
  });
  const sonuc: Record<string, { veri: Uint8Array; en: number; boy: number }[]> = {};
  for (const k of kayitlar) {
    const veri = await dosyayiOku(k.dosyaYolu);
    if (veri) (sonuc[gunYaz(k.gun)] ??= []).push({ veri, en: k.en, boy: k.boy });
  }
  return sonuc;
}

/** Fotoğrafın dosyası; yalnızca başvurunun sahibine. */
export async function fotografDosyasi(kullanici: OturumKullanicisi, basvuruId: string, fotoId: string) {
  const f = await prismaIstemcisi().gunlukFotografi.findFirst({
    where: { id: fotoId, basvuruId, basvuru: { ogrenciId: kullanici.id } }, select: { dosyaYolu: true },
  });
  return f ? dosyayiOku(f.dosyaYolu) : undefined;
}

/** Fotoğrafı siler; günlük yazılabilir durumdayken. */
export async function fotografSil(kullanici: OturumKullanicisi, basvuruId: string, fotoId: string) {
  const db = prismaIstemcisi();
  const f = await db.gunlukFotografi.findFirst({
    where: { id: fotoId, basvuruId, basvuru: { ogrenciId: kullanici.id } },
    select: { id: true, dosyaYolu: true, basvuru: { select: { durum: true } } },
  });
  if (!f) throw new GunlukHatasi("Fotoğraf bulunamadı.", 404);
  if (!gunlukYazilir(f.basvuru.durum)) throw new GunlukHatasi("Bu aşamada günlük değiştirilemez. Sayfayı yenile.", 409);
  await db.gunlukFotografi.delete({ where: { id: f.id } });
  await dosyayiSil(f.dosyaYolu).catch(() => undefined);
}
