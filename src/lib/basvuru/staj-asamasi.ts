import "server-only";
import { komisyonaBildir } from "../komisyon/bildirim";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { gunYaz, simdiYerel } from "../veri/zaman";
import { StajAsamasiHatasi, stajAsamasiPlani, type StajAdimi } from "./staj-asamasi-plani";

/**
 * Öğrencinin staj aşaması adımları ("Staja başladım", "Defteri teslim et"). Satır öğrenciye ait
 * olarak kilitlenir ve güncel hali planlanır; aynı anda iki istekte ikincisi 409 alır.
 */
export async function stajAdiminiUygula(kullanici: OturumKullanicisi, basvuruId: string, adim: StajAdimi, bugun: string) {
  const db = prismaIstemcisi();
  return db.$transaction(async (tx) => {
    const kilit = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Basvuru" WHERE "id" = ${basvuruId} AND "ogrenciId" = ${kullanici.id} FOR UPDATE
    `;
    if (!kilit.length) throw new StajAsamasiHatasi("Başvuru bulunamadı.", 404);
    const once = await tx.basvuru.findUniqueOrThrow({
      where: { id: basvuruId },
      select: {
        bolumId: true, durum: true, baslangic: true,
        belgeler: { select: { tur: true, durum: true, surumler: { select: { id: true }, take: 1 } } },
      },
    });
    const plan = stajAsamasiPlani(adim, { ...once, baslangic: gunYaz(once.baslangic) }, bugun);
    await tx.basvuru.update({ where: { id: basvuruId }, data: { durum: plan.hedef } });
    const tarih = simdiYerel();
    await tx.islemKaydi.create({
      data: { basvuruId, kullaniciId: kullanici.id, yapan: kullanici.ad, islem: plan.islem, detay: plan.detay, tarih },
    });
    if (plan.hedef === "STAJ_SONU_INCELEME") {
      await komisyonaBildir(tx, once.bolumId, kullanici.ad, tarih, {
        tur: "defter", basvuruId, duzeltme: once.durum === "STAJ_SONU_DUZELTME",
      });
    }
    return { durum: plan.hedef };
  });
}
