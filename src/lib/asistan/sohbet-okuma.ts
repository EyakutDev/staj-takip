import "server-only";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { soruGrubunaCevir } from "../veri/prisma-depo";
import { ogrencininSorulari } from "../domain/sorular";
import { SAYFA_BOYU, sohbetSayfasi } from "./sohbet";
import type { AsistanYaniti } from "./yanitlayici";

export async function sohbetOku(ogrenciId: string, onceki?: number) {
  if (!process.env.DATABASE_URL) return sohbetSayfasi([]);
  const satirlar = await prismaIstemcisi().sohbetKaydi.findMany({
    where: { ogrenciId, ...(onceki && { id: { lt: onceki } }) },
    select: { id: true, soru: true, yanit: true },
    orderBy: { id: "desc" },
    take: SAYFA_BOYU + 1,
  });
  return sohbetSayfasi(satirlar.map((s) => ({ ...s, yanit: s.yanit as AsistanYaniti })));
}

/** Soru gruplarını istemciye aktarmadan, yalnızca hesabın kendi kayıtlarını döndürür. */
export async function sorularimiOku(ogrenciId: string) {
  if (!process.env.DATABASE_URL) return [];
  const satirlar = await prismaIstemcisi().soruGrubu.findMany({
    where: { sorular: { some: { ogrenciId } } },
    include: { sorular: { orderBy: { sira: "asc" } } },
  });
  const sahipler = new Map(satirlar.flatMap((g) => g.sorular.map((s) => [s.id, s.ogrenciId] as const)));
  return ogrencininSorulari(ogrenciId, satirlar.map(soruGrubunaCevir), (s) => sahipler.get(s.id) ?? null);
}
