import "server-only";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { bildirimEpostalariniPlanla } from "../eposta/bildirim-gonderici";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import type { Ek1Okuma } from "../domain/denetim";
import { firmaKaydiniBirlestir } from "../domain/firmalar";
import { firmaGruplariOku } from "../veri/okuma";
import { simdiYerel, zamanYaz } from "../veri/zaman";
import { KararHatasi, kararPlani, type KararGirdisi } from "./karar-plani";

/**
 * Komisyon kararını kaydeder: başvuru satırı kilitlenir, güncel durum yeniden okunur, plan
 * hesaplanır ve hepsi tek işlemde yazılır (madde kararları, belge durumları, başvuru durumu,
 * işlem kaydı, öğrenci bildirimi). Aynı başvuruya iki komisyon üyesi aynı anda karar verirse
 * ikincisi "artık karar verilemez" (409) alır.
 */
export async function komisyonKarariniKaydet(kullanici: OturumKullanicisi, basvuruId: string, girdi: KararGirdisi) {
  const db = prismaIstemcisi();
  const yapan = `Komisyon · ${kullanici.ad}`;
  const sonuc = await db.$transaction(async (tx) => {
    const kilit = await tx.$queryRaw<{ id: string }[]>`
      SELECT b."id" FROM "Basvuru" b
      JOIN "Kullanici" k ON k."id" = ${kullanici.id} AND k."rol" = 'KOMISYON' AND k."bolumId" = b."bolumId"
      WHERE b."id" = ${basvuruId}
      FOR UPDATE OF b
    `;
    if (!kilit.length) throw new KararHatasi("Başvuru bulunamadı.", 404);

    const once = await tx.basvuru.findUniqueOrThrow({
      where: { id: basvuruId },
      select: {
        durum: true, ogrenciId: true, ek1: true,
        belgeler: { orderBy: { sira: "asc" }, select: { id: true, tur: true, durum: true, kontroller: { select: { kod: true, sonuc: true } } } },
      },
    });
    // Firma onayları: başvurunun firma grubundaki kayıtlardan, kilit altında güncel okunur.
    const grup = (await firmaGruplariOku()).find((g) => g.basvurular.some((b) => b.id === basvuruId));
    const adlar = [...new Set((grup?.basvurular ?? []).map((b) => b.firma))];
    const onaylar = adlar.length ? await tx.firmaOnayi.findMany({ where: { firma: { ad: { in: adlar } } } }) : [];
    const { onaylar: firmaOnaylari } = firmaKaydiniBirlestir([], onaylar.map((o) => ({ madde: o.madde, deger: o.deger, tarih: zamanYaz(o.tarih) })));
    const plan = kararPlani({ ...once, ek1: once.ek1 as Ek1Okuma | null, firmaOnaylari }, girdi);
    const simdi = simdiYerel();

    for (const k of plan.kontroller) {
      await tx.kontrolMaddesi.updateMany({
        where: { belgeId: k.belgeId, kod: k.kod },
        data: { sonuc: k.sonuc, aciklama: k.aciklama, kaynak: "INSAN" },
      });
    }
    for (const b of plan.belgeler) {
      await tx.belge.update({ where: { id: b.belgeId }, data: { durum: b.durum, komisyonNotu: b.komisyonNotu } });
    }
    await tx.basvuru.update({ where: { id: basvuruId }, data: { durum: plan.hedef } });

    const kayitlar = [
      ...(plan.incelemeyeAlindi ? [{ islem: "İncelemeye alındı" }] : []),
      plan.islem,
    ];
    await tx.islemKaydi.createMany({
      // Aynı saniyedeki iki kaydın sırası `sira` ile korunur.
      data: kayitlar.map((k, i) => ({ basvuruId, kullaniciId: kullanici.id, yapan, tarih: simdi, sira: i, ...k })),
    });
    await tx.bildirim.create({ data: { kullaniciId: once.ogrenciId, tarih: simdi, ...plan.bildirim } });
    return { durum: plan.hedef, bildirim: { kullaniciId: once.ogrenciId, ...plan.bildirim } };
  });
  bildirimEpostalariniPlanla([sonuc.bildirim]);
  return { durum: sonuc.durum };
}
