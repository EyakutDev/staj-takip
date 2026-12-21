import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { defterBelgesi } from "../defter/word";
import type { Ek1Okuma } from "../domain/denetim";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { gunYaz, zamanaCevir } from "../veri/zaman";
import { GunlukHatasi, gunlukDenetle, gunlukGunleri, gunlukOkunur, notDolu, type GunlukGirdisi } from "./plan";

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
  const notlar = await gunluguOku(kullanici.id, basvuruId);
  const [kapak, sayfa] = await Promise.all(["kapak", "sayfa"].map((ad) => readFile(path.join(process.cwd(), `src/lib/defter/${ad}.docx`))));
  return defterBelgesi(kapak, sayfa, {
    adSoyad: `${b.ogrenci.ad} ${b.ogrenci.soyad}`, numara: b.ogrenci.numara ?? "",
    stajTuru: /yaz/iu.test(b.donem) ? "Yaz stajı" : "Dönem içi staj", stajYeri: b.firma.ad,
    baslangic: gunler[0], bitis: gunler.at(-1)!,
    gunler: gunler.map((gun) => ({ gun, metin: notDolu(notlar[gun]) ? notlar[gun] : "" })),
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
