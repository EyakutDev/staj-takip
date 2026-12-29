import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { stajDonemi } from "../domain/basvuru-donemi";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel, zamanaCevir } from "../veri/zaman";
import { FIRMA_SEHRI, TaslakHatasi, kayitliFirmayiBul, yeniBasvuruAcilabilir, type TaslakGirdisi } from "./taslak-plani";

type Islem = Prisma.TransactionClient;

/** Kayıtlı firmayı bulur, yoksa (şehriyle) oluşturur. Aynı adı aynı anda yazan iki istek tek kayıtta buluşur. */
async function firmaKimligi(tx: Islem, girdi: TaslakGirdisi): Promise<string> {
  const kayitli = kayitliFirmayiBul(await tx.firma.findMany({ select: { id: true, ad: true } }), girdi.firma);
  if (kayitli) return kayitli.id;
  if (!girdi.firmaSehir || girdi.firmaSehir.length < FIRMA_SEHRI.enAz) throw new TaslakHatasi("Firma kayıtlı değil: şehrini de yaz.", 400);
  const firma = await tx.firma.upsert({
    where: { ad: girdi.firma }, create: { ad: girdi.firma, sehir: girdi.firmaSehir }, update: {}, select: { id: true },
  });
  return firma.id;
}

const basvuruAlanlari = (girdi: TaslakGirdisi, firmaId: string) => ({
  firmaId, donem: stajDonemi(girdi.baslangic), baslangic: zamanaCevir(girdi.baslangic), bitis: zamanaCevir(girdi.bitis),
  cumartesi: girdi.cumartesi, ucretli: girdi.ucretli,
});

/** Yeni dönem için taslak başvuru açar. Öğrencinin satırı kilitlenir: çift tıklama iki taslak açmaz. */
export async function taslakOlustur(kullanici: OturumKullanicisi, girdi: TaslakGirdisi) {
  return prismaIstemcisi().$transaction(async (tx) => {
    const ogrenci = await tx.$queryRaw<{ bolumId: string }[]>`
      SELECT "bolumId" FROM "Kullanici" WHERE "id" = ${kullanici.id} AND "rol" = 'OGRENCI' FOR UPDATE
    `;
    if (!ogrenci.length) throw new TaslakHatasi("Öğrenci bulunamadı.", 404);
    const onceki = await tx.basvuru.findMany({ where: { ogrenciId: kullanici.id }, select: { durum: true } });
    if (!yeniBasvuruAcilabilir(onceki.map((b) => b.durum))) throw new TaslakHatasi("Sürmekte olan bir başvurun var. Sayfayı yenile.", 409);
    const basvuru = await tx.basvuru.create({
      data: {
        ogrenciId: kullanici.id, bolumId: ogrenci[0].bolumId, durum: "TASLAK",
        ...basvuruAlanlari(girdi, await firmaKimligi(tx, girdi)),
      },
      select: { id: true },
    });
    await tx.islemKaydi.create({
      data: { basvuruId: basvuru.id, kullaniciId: kullanici.id, yapan: kullanici.ad, islem: "Başvuru oluşturuldu", tarih: simdiYerel() },
    });
    return basvuru;
  });
}

/** Taslağı günceller. Firma değişirse eski firma kaydı başka hiçbir yerde kullanılmıyorsa silinir. */
export async function taslagiKaydet(kullanici: OturumKullanicisi, basvuruId: string, girdi: TaslakGirdisi) {
  return prismaIstemcisi().$transaction(async (tx) => {
    const kilit = await tx.$queryRaw<{ durum: string; firmaId: string }[]>`
      SELECT "durum"::text AS "durum", "firmaId" FROM "Basvuru" WHERE "id" = ${basvuruId} AND "ogrenciId" = ${kullanici.id} FOR UPDATE
    `;
    if (!kilit.length) throw new TaslakHatasi("Başvuru bulunamadı.", 404);
    if (kilit[0].durum !== "TASLAK") throw new TaslakHatasi("Gönderilmiş başvuru taslak olarak kaydedilemez. Sayfayı yenile.", 409);
    const firmaId = await firmaKimligi(tx, girdi);
    await tx.basvuru.update({ where: { id: basvuruId }, data: basvuruAlanlari(girdi, firmaId) });
    const eski = kilit[0].firmaId;
    if (eski !== firmaId) {
      const kullanim = await tx.firma.findUnique({
        where: { id: eski }, select: { _count: { select: { basvurular: true, notlar: true, onaylar: true } } },
      });
      if (kullanim && !kullanim._count.basvurular && !kullanim._count.notlar && !kullanim._count.onaylar) {
        await tx.firma.delete({ where: { id: eski } });
      }
    }
    return { id: basvuruId };
  });
}
