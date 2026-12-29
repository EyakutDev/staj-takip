import "server-only";
import { stajDonemi } from "../domain/basvuru-donemi";
import { komisyonaBildir } from "../komisyon/bildirim";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel, zamanaCevir } from "../veri/zaman";
import { GonderimHatasi, gonderimPlani, type GonderimGirdisi } from "./gonderim-plani";

/**
 * Öğrencinin başvurusunu komisyona gönderir. Satır kilitlenir ve güncel hali okunur; aynı anda
 * iki gönderimde ikincisi 409 alır. Tarihler, ücret, cumartesi ve açıklama durumla birlikte
 * tek işlemde yazılır: komisyon öğrencinin ekranda gördüğünü inceler.
 */
export async function basvuruyuGonder(kullanici: OturumKullanicisi, basvuruId: string, girdi: GonderimGirdisi, bugun: string) {
  const db = prismaIstemcisi();
  return db.$transaction(async (tx) => {
    const kilit = await tx.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "Basvuru" WHERE "id" = ${basvuruId} AND "ogrenciId" = ${kullanici.id} FOR UPDATE
    `;
    if (!kilit.length) throw new GonderimHatasi("Başvuru bulunamadı.", 404);
    const once = await tx.basvuru.findUniqueOrThrow({
      where: { id: basvuruId },
      select: { bolumId: true, durum: true, belgeler: { select: { tur: true, durum: true, surumler: { select: { id: true }, take: 1 } } } },
    });
    const plan = gonderimPlani(once, girdi, bugun);
    const tarih = simdiYerel();
    await tx.basvuru.update({
      where: { id: basvuruId },
      data: {
        durum: plan.hedef, donem: stajDonemi(plan.baslangic), baslangic: zamanaCevir(plan.baslangic), bitis: zamanaCevir(plan.bitis),
        cumartesi: plan.cumartesi, ucretli: plan.ucretli, ogrenciAciklamasi: plan.ogrenciAciklamasi,
      },
    });
    await tx.islemKaydi.create({
      data: { basvuruId, kullaniciId: kullanici.id, yapan: kullanici.ad, islem: plan.islem, detay: plan.detay, tarih },
    });
    await komisyonaBildir(tx, once.bolumId, kullanici.ad, tarih, {
      tur: "basvuru", basvuruId, duzeltme: once.durum === "DUZELTME_BEKLIYOR",
    });
    return { durum: plan.hedef };
  });
}
