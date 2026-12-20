import type { Prisma } from "@/generated/prisma/client";

type Olay =
  | { tur: "basvuru" | "defter"; basvuruId: string; duzeltme: boolean }
  | { tur: "soru"; grupId: string };

function icerik(olay: Olay, ogrenci: string) {
  if (olay.tur === "soru") {
    return {
      baslik: "Komisyona soru aktarıldı",
      metin: `${ogrenci} adlı öğrencinin sorusu yanıt bekliyor.`,
      baglanti: `/komisyon/sorular?grup=${encodeURIComponent(olay.grupId)}`,
    };
  }
  const baglanti = `/komisyon/basvuru/${encodeURIComponent(olay.basvuruId)}`;
  if (olay.tur === "defter") {
    return {
      baslik: olay.duzeltme ? "Düzeltilmiş defter teslim edildi" : "Staj defteri teslim edildi",
      metin: `${ogrenci} staj defterini incelemeye gönderdi.`,
      baglanti,
    };
  }
  return {
    baslik: olay.duzeltme ? "Başvuru yeniden gönderildi" : "Yeni staj başvurusu",
    metin: `${ogrenci} staj başvurusunu incelemeye gönderdi.`,
    baglanti,
  };
}

/** Olayla aynı işlemde, bölümdeki her komisyon üyesi için ayrı okunma kaydı. */
export async function komisyonaBildir(
  tx: Prisma.TransactionClient, bolumId: string, ogrenci: string, tarih: Date, olay: Olay,
) {
  const uyeler = await tx.kullanici.findMany({ where: { bolumId, rol: "KOMISYON" }, select: { id: true } });
  if (!uyeler.length) return;
  const bildirim = icerik(olay, ogrenci);
  await tx.bildirim.createMany({
    data: uyeler.map(({ id }) => ({ kullaniciId: id, tarih, ...bildirim })),
  });
}
