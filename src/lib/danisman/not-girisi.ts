import "server-only";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel, zamanYaz } from "../veri/zaman";
import { NotHatasi, notIsaretiPlani } from "./not-plani";

/**
 * Danışmanın "notu girildi" işareti ya da geri alması. Satır kilitlenir; işlem kaydı yazılır.
 * Yalnızca danışmanı olduğu öğrencinin başvurusu: başkasınınki "bulunamadı" (404) sayılır.
 * Sonuçta işaretin tarihi (geri alındıysa `null`) döner.
 */
export async function notIsaretiniKaydet(kullanici: OturumKullanicisi, basvuruId: string, girildi: boolean) {
  return prismaIstemcisi().$transaction(async (tx) => {
    const kilit = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "Basvuru" WHERE "id" = ${basvuruId} FOR UPDATE`;
    if (!kilit.length) throw new NotHatasi("Başvuru bulunamadı.", 404);
    const once = await tx.basvuru.findUniqueOrThrow({ where: { id: basvuruId }, select: { durum: true, notGirildi: true, ogrenci: { select: { danismanId: true } } } });
    if (once.ogrenci.danismanId !== kullanici.id) throw new NotHatasi("Başvuru bulunamadı.", 404);
    const plan = notIsaretiPlani({ durum: once.durum, isaretli: Boolean(once.notGirildi) }, girildi);
    if (!plan.degisti) return { notGirildi: once.notGirildi && zamanYaz(once.notGirildi) };
    const simdi = simdiYerel();
    await tx.basvuru.update({ where: { id: basvuruId }, data: { notGirildi: girildi ? simdi : null } });
    await tx.islemKaydi.create({ data: { basvuruId, kullaniciId: kullanici.id, yapan: kullanici.ad, islem: plan.islem, tarih: simdi } });
    return { notGirildi: girildi ? zamanYaz(simdi) : null };
  });
}
