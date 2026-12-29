import "server-only";
import { createHash } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { BELGE_ETIKETLERI } from "../config/staj-kurallari";
import { EK1_KOD_DESENI, type Ek1Degerleri, type Ek1Karsilastirma } from "../ek1-pdf/alanlar";
import { ek1AlanlariniKarsilastir } from "../ek1-pdf/karsilastirma";
import { ek1TaramasiniOku, type Ek1Tarama } from "../ek1-pdf/tarama";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel } from "../veri/zaman";
import { belgeYuklenebilirMi, type YuklenebilenBelgeTuru } from "./dosya";
import { BelgeHatasi } from "./dogrulama";
import { dosyayiSakla, dosyayiSil } from "./dosya-deposu";

async function taramayiKarsilastir(
  tx: Prisma.TransactionClient, tarama: Ek1Tarama, ogrenciId: string, basvuruId: string, donem: string,
): Promise<Ek1Karsilastirma> {
  if (tarama.durum !== "OKUNDU") return { durum: tarama.durum };
  const id = EK1_KOD_DESENI.exec(tarama.kod)?.[1];
  if (!id) return { durum: "KOD_YOK" };
  const asil = await tx.ek1Cikti.findFirst({
    where: { id, ogrenciId, OR: [{ basvuruId: null, donem }, { basvuruId }] },
    select: { alanlar: true, basvuruId: true },
  });
  if (!asil) return { durum: "KAYIT_YOK" };
  if (!asil.basvuruId) {
    const bag = await tx.ek1Cikti.updateMany({ where: { id, basvuruId: null }, data: { basvuruId } });
    if (bag.count !== 1) return { durum: "KAYIT_YOK" };
  }
  return ek1AlanlariniKarsilastir(asil.alanlar as Ek1Degerleri, tarama.okumalar);
}

export async function belgeyiKaydet(
  kullanici: OturumKullanicisi,
  basvuruId: string,
  tur: YuklenebilenBelgeTuru,
  dosyaAdi: string,
  dosya: Buffer,
  sayfaSayisi: number,
) {
  const db = prismaIstemcisi();
  const tarama = tur === "BASVURU_FORMU" ? await ek1TaramasiniOku(dosya, sayfaSayisi) : null;
  const anahtar = await dosyayiSakla(dosya);
  try {
    return await db.$transaction(async (tx) => {
      // Aynı başvuruya paralel yüklemeler belge sırasını ve sürüm numarasını paylaşır.
      const kilit = await tx.$queryRaw<{ id: string }[]>`
        SELECT "id" FROM "Basvuru" WHERE "id" = ${basvuruId} AND "ogrenciId" = ${kullanici.id} FOR UPDATE
      `;
      if (!kilit.length) throw new BelgeHatasi("Başvuru bulunamadı.", 404);
      const basvuru = await tx.basvuru.findUniqueOrThrow({
        where: { id: basvuruId },
        select: { durum: true, donem: true, belgeler: { orderBy: { sira: "asc" }, include: { surumler: { orderBy: { surum: "desc" }, take: 1 } } } },
      });
      if (!belgeYuklenebilirMi(basvuru.durum, tur)) throw new BelgeHatasi("Bu aşamada bu belge yüklenemez.", 409);
      const onceki = basvuru.belgeler.find((b) => b.tur === tur);
      const belge = onceki ?? await tx.belge.create({
        data: { basvuruId, tur, sira: (basvuru.belgeler.at(-1)?.sira ?? -1) + 1 },
      });
      const surum = (onceki?.surumler[0]?.surum ?? 0) + 1;
      const tarih = simdiYerel();
      const karsilastirma = tarama
        ? await taramayiKarsilastir(tx, tarama, kullanici.id, basvuruId, basvuru.donem)
        : undefined;
      await tx.belgeSurumu.create({
        data: {
          belgeId: belge.id, surum, dosyaAdi, dosyaYolu: anahtar,
          sha256: createHash("sha256").update(dosya).digest("hex"),
          sayfaSayisi, yuklenme: tarih, reddedilenSayfalar: [], ek1Karsilastirma: karsilastirma,
        },
      });
      await tx.belge.update({
        where: { id: belge.id },
        data: {
          durum: "INCELEMEDE",
          degisiklikler: Prisma.DbNull,
          kontroller: {
            deleteMany: {},
            create: { sira: 0, kod: "yeni-dosya", baslik: "Yüklenen belgeyi incele",
              sonuc: "UYARI", kaynak: "INSAN", aciklama: "Yeni sürüm komisyon incelemesini bekliyor." },
          },
        },
      });
      await tx.basvuru.update({
        where: { id: basvuruId },
        data: { guncellenme: tarih, ...(tur === "BASVURU_FORMU" ? { ek1: Prisma.DbNull } : {}) },
      });
      await tx.islemKaydi.create({
        data: { basvuruId, kullaniciId: kullanici.id, yapan: kullanici.ad,
          islem: `${BELGE_ETIKETLERI[tur]} yüklendi`, detay: `v${surum} · ${dosyaAdi}`, tarih },
      });
      return { belgeId: belge.id, surum, dosyaAdi, sayfaSayisi };
    });
  } catch (e) {
    // Bağlantı koparsa işlem tamamlanmış olabilir. Referans olmadığını doğrulamadıkça dosyayı silme.
    const kayit = await db.belgeSurumu.findFirst({ where: { dosyaYolu: anahtar }, select: { id: true } }).catch(() => undefined);
    if (kayit === null) await dosyayiSil(anahtar).catch(() => undefined);
    throw e;
  }
}

export async function yetkiliSurumuBul(kullanici: OturumKullanicisi, belgeId: string, surum: number) {
  const kapsam: Prisma.BasvuruWhereInput = kullanici.rol === "OGRENCI"
    ? { ogrenciId: kullanici.id }
    : { durum: { not: "TASLAK" }, bolum: { kullanicilar: { some: { id: kullanici.id, rol: "KOMISYON" } } } };
  return prismaIstemcisi().belgeSurumu.findFirst({
    where: { belgeId, surum, dosyaYolu: { not: null }, belge: { basvuru: kapsam } },
    select: { dosyaAdi: true, dosyaYolu: true, belge: { select: { tur: true } } },
  });
}
