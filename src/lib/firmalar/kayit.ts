import "server-only";
import {
  FIRMA_DEGERI_EN_FAZLA, FIRMA_NOTU_EN_FAZLA, ONAYLANABILEN_MADDELER, firmaAlanDegeri, type FirmaGrubu, type FirmaOnaylari,
} from "../domain/firmalar";
import { bosMu } from "../domain/bicim";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { firmaGruplariOku } from "../veri/okuma";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel } from "../veri/zaman";

export class FirmaKaydiHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

/**
 * Ekrandaki firma grubu ve ona ait veritabanı firma kayıtları. Grup istemciden gelen kimlikle
 * değil, başvurulardan sunucuda yeniden hesaplanır; yalnızca komisyonun bölümündeki başvuruları
 * olan firmalar döner.
 */
async function komisyonunFirmaGrubu(kullanici: OturumKullanicisi, grupId: string) {
  if (!/^[a-z0-9-]{1,80}$/iu.test(grupId)) throw new FirmaKaydiHatasi("Firma bulunamadı.", 404);
  const grup = (await firmaGruplariOku()).find((g) => g.id === grupId);
  if (!grup) throw new FirmaKaydiHatasi("Firma bulunamadı. Sayfayı yenile.", 404);
  const db = prismaIstemcisi();
  const komisyon = await db.kullanici.findUnique({ where: { id: kullanici.id }, select: { rol: true, bolumId: true } });
  if (komisyon?.rol !== "KOMISYON") throw new FirmaKaydiHatasi("Bu işlem komisyon hesabı gerektirir.", 403);
  const firmalar = await db.firma.findMany({
    where: { ad: { in: [...new Set(grup.basvurular.map((b) => b.firma))] }, basvurular: { some: { bolumId: komisyon.bolumId } } },
    select: { id: true }, orderBy: { id: "asc" },
  });
  if (!firmalar.length) throw new FirmaKaydiHatasi("Firma bulunamadı.", 404);
  return { grup, firmaIdleri: firmalar.map((f) => f.id) };
}

export function notuAyikla(girdi: unknown): string {
  const metin = typeof girdi === "string" ? girdi.trim() : "";
  if (!metin) throw new FirmaKaydiHatasi("Not boş olamaz.", 400);
  if (metin.length > FIRMA_NOTU_EN_FAZLA) throw new FirmaKaydiHatasi(`Not en fazla ${FIRMA_NOTU_EN_FAZLA} karakter olabilir.`, 400);
  return metin;
}

/**
 * Onay isteğini denetler: yalnızca onaylanabilen maddeler ve yalnızca bu firmanın formlarında
 * gerçekten geçen değerler (komisyon formlardaki değerlerden birini seçer).
 */
export function onaylariAyikla(girdi: unknown, grup: Pick<FirmaGrubu, "basvurular">): FirmaOnaylari {
  if (!girdi || typeof girdi !== "object" || Array.isArray(girdi)) throw new FirmaKaydiHatasi("Onaylanacak alan yok.", 400);
  const sonuc: FirmaOnaylari = {};
  for (const [anahtar, deger] of Object.entries(girdi)) {
    const madde = Number(anahtar);
    if (!ONAYLANABILEN_MADDELER.includes(madde) || typeof deger !== "string" || bosMu(deger) || deger.length > FIRMA_DEGERI_EN_FAZLA) {
      throw new FirmaKaydiHatasi("Onaylanacak alanlar geçersiz.", 400);
    }
    const formlardaki = grup.basvurular.flatMap((b) => (b.ek1 ? [firmaAlanDegeri(b.ek1, madde)] : []));
    if (!formlardaki.includes(deger)) throw new FirmaKaydiHatasi("Onaylanan değer bu firmanın formlarında yok. Sayfayı yenile.", 409);
    sonuc[madde] = deger;
  }
  if (!Object.keys(sonuc).length) throw new FirmaKaydiHatasi("Onaylanacak alan yok.", 400);
  return sonuc;
}

export async function firmaNotuEkle(kullanici: OturumKullanicisi, grupId: string, metin: unknown) {
  const not = notuAyikla(metin);
  const { firmaIdleri } = await komisyonunFirmaGrubu(kullanici, grupId);
  // Grubun notları bütün kayıtlarından okunur; not grubun ilk kaydına yazılır.
  await prismaIstemcisi().firmaNotu.create({
    data: { firmaId: firmaIdleri[0], metin: not, yazan: kullanici.ad, kullaniciId: kullanici.id, tarih: simdiYerel() },
  });
}

export async function firmaAlanlariniOnayla(kullanici: OturumKullanicisi, grupId: string, girdi: unknown) {
  const { grup, firmaIdleri } = await komisyonunFirmaGrubu(kullanici, grupId);
  const onaylar = onaylariAyikla(girdi, grup);
  const tarih = simdiYerel();
  const db = prismaIstemcisi();
  // Onay grubun her kaydına yazılır: aynı firma sayılan başka bir kayıttan gelen form da eşleşsin.
  await db.$transaction(firmaIdleri.flatMap((firmaId) => Object.entries(onaylar).map(([madde, deger]) => {
    const veri = { deger: deger!, onaylayan: kullanici.ad, kullaniciId: kullanici.id, tarih };
    return db.firmaOnayi.upsert({
      where: { firmaId_madde: { firmaId, madde: Number(madde) } },
      create: { firmaId, madde: Number(madde), ...veri },
      update: veri,
    });
  })));
  return { onaylar };
}
