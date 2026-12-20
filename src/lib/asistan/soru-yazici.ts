import "server-only";
import { komisyonaBildir } from "../komisyon/bildirim";
import { Prisma } from "@/generated/prisma/client";
import { ilkSoran, komisyonYanitla, otomatikYanitiIncele } from "../domain/sorular";
import type { SoruGrubu } from "../domain/types";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { soruGrubunaCevir } from "../veri/prisma-depo";
import { bildirimEpostalariniPlanla } from "../eposta/bildirim-gonderici";
import type { EpostaBildirimi } from "../eposta/bildirim-epostasi";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { simdiYerel, zamanaCevir, zamanYaz } from "../veri/zaman";
import { komisyonListesineGirer } from "./sohbet";
import { asistanSoruKaydi } from "./soru-plani";
import type { AsistanYaniti } from "./yanitlayici";

type Tx = Prisma.TransactionClient;

export class SoruHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

/** Soru listesine yazan iki isteğin (iki öğrenci, öğrenci ve komisyon) sırayla çalışması için. */
const SORU_KILIDI = 7_310_001;

const SORU_ICERIGI = { sorular: { orderBy: { sira: "asc" } } } as const;

/**
 * Grubu olduğu gibi yazar (yoksa listenin sonuna ekler). Soruların öğrenci bağlantısı korunur;
 * yeni sorunun sahibi `yeniSoruSahibi` ile verilir.
 */
async function grubuYaz(tx: Tx, g: SoruGrubu, yeniSoruSahibi?: { soruId: string; ogrenciId: string }) {
  const onceki = await tx.soruGrubu.findUnique({ where: { id: g.id }, include: { sorular: true } });
  const sahipler = new Map(onceki?.sorular.map((s) => [s.id, s.ogrenciId]) ?? []);
  if (yeniSoruSahibi) sahipler.set(yeniSoruSahibi.soruId, yeniSoruSahibi.ogrenciId);
  const { neden, ...aktarma } = g.aktarma ?? {};
  const { durum, ...yanit } = g.yanit ?? {};
  const ortak = {
    baslik: g.baslik, ogrenciSayisi: g.ogrenciSayisi, kapsam: g.kapsam,
    aktarmaNedeni: neden ?? null, aktarma: g.aktarma ? (aktarma as Prisma.InputJsonValue) : Prisma.DbNull,
    yanitDurumu: durum ?? null, yanit: g.yanit ? (yanit as Prisma.InputJsonValue) : Prisma.DbNull,
  };
  const sorular = g.sorular.map((s, i) => ({
    id: s.id, sira: i, ogrenciAdi: s.ogrenci, ogrenciId: sahipler.get(s.id) ?? null, metin: s.metin, tarih: zamanaCevir(s.tarih),
  }));
  if (onceki) {
    await tx.ogrenciSorusu.deleteMany({ where: { grupId: g.id } });
    await tx.soruGrubu.update({ where: { id: g.id }, data: { ...ortak, sorular: { create: sorular } } });
  } else {
    const { _max } = await tx.soruGrubu.aggregate({ _max: { sira: true } });
    await tx.soruGrubu.create({ data: { id: g.id, sira: (_max.sira ?? -1) + 1, ...ortak, sorular: { create: sorular } } });
  }
}

async function gruplariOku(tx: Tx) {
  const satirlar = await tx.soruGrubu.findMany({ include: SORU_ICERIGI, orderBy: { sira: "asc" } });
  const sahipler = new Map(satirlar.flatMap((g) => g.sorular.map((s) => [s.id, s.ogrenciId] as const)));
  return { gruplar: satirlar.map(soruGrubunaCevir), sahipler };
}

/** Sohbet ve gerekirse komisyon kaydı aynı işlemde yazılır. Dönüş değeri komisyon listesindeki değişikliktir. */
export async function asistanSorusunuKaydet(kullanici: OturumKullanicisi, soru: string, yanit: AsistanYaniti) {
  if (yanit.tur === "HATA") return false;
  return prismaIstemcisi().$transaction(async (tx) => {
    const simdi = simdiYerel();
    await tx.sohbetKaydi.create({
      data: { ogrenciId: kullanici.id, soru, yanit: yanit as Prisma.InputJsonValue, tarih: simdi },
    });
    if (!komisyonListesineGirer(yanit)) return false;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SORU_KILIDI})`;
    const tarih = zamanYaz(simdi);
    const { gruplar, sahipler } = await gruplariOku(tx);
    const grup = asistanSoruKaydi(gruplar, { soru, ogrenci: kullanici.ad, yanit, tarih, yeniId: crypto.randomUUID() },
      (s) => sahipler.get(s.id) === kullanici.id);
    if (!grup) return false;
    const yeni = grup.sorular.at(-1)!;
    await grubuYaz(tx, grup, { soruId: yeni.id, ogrenciId: kullanici.id });
    if (yanit.tur === "YETKILIYE_AKTARILDI") {
      const { bolumId } = await tx.kullanici.findUniqueOrThrow({ where: { id: kullanici.id }, select: { bolumId: true } });
      await komisyonaBildir(tx, bolumId, kullanici.ad, zamanaCevir(tarih), { tur: "soru", grupId: grup.id });
    }
    return true;
  });
}

export type KomisyonSoruIslemi =
  | { islem: "yanitla"; metin: string; hepsine: boolean; arsive: boolean }
  | { islem: "incele"; metin: string };

export function soruIsleminiAyikla(govde: unknown): KomisyonSoruIslemi {
  const g = (govde && typeof govde === "object" ? govde : {}) as Record<string, unknown>;
  if (typeof g.metin !== "string" || !g.metin.trim()) throw new SoruHatasi("Yanıt boş olamaz.", 400);
  if (g.metin.length > 4000) throw new SoruHatasi("Yanıt en fazla 4000 karakter olabilir.", 400);
  if (g.islem === "incele") return { islem: "incele", metin: g.metin };
  if (g.islem === "yanitla" && typeof g.hepsine === "boolean" && typeof g.arsive === "boolean") {
    return { islem: "yanitla", metin: g.metin, hepsine: g.hepsine, arsive: g.arsive };
  }
  throw new SoruHatasi("Geçersiz işlem.", 400);
}

/**
 * Komisyonun yanıtı ya da otomatik yanıtı incelemesi. Yanıt verilince soran öğrencilere (tek
 * öğrenciye yanıtta ilk sorana) bildirim yazılır.
 */
export async function komisyonSorusunuIsle(kullanici: OturumKullanicisi, grupId: string, girdi: KomisyonSoruIslemi) {
  const { yeni, bildirimler } = await prismaIstemcisi().$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${SORU_KILIDI})`;
    const satir = await tx.soruGrubu.findUnique({ where: { id: grupId }, include: { sorular: { orderBy: { sira: "asc" } } } });
    if (!satir) throw new SoruHatasi("Soru bulunamadı.", 404);
    const g = soruGrubunaCevir(satir);
    const tarih = zamanYaz(simdiYerel());
    let yeni: SoruGrubu;
    try {
      if (girdi.islem === "yanitla") {
        if (g.yanit) throw new SoruHatasi("Bu soru zaten yanıtlanmış. Sayfayı yenile.", 409);
        yeni = komisyonYanitla(g, girdi.metin, girdi, kullanici.ad, tarih);
      } else {
        yeni = otomatikYanitiIncele(g, girdi.metin, kullanici.ad, tarih);
      }
    } catch (e) {
      if (e instanceof SoruHatasi) throw e;
      throw new SoruHatasi("Bu soru artık bu işlemi beklemiyor. Sayfayı yenile.", 409);
    }
    await grubuYaz(tx, yeni);

    const bildirimler: EpostaBildirimi[] = [];
    if (girdi.islem === "yanitla") {
      const ilk = ilkSoran(g, (s) => satir.sorular.find((x) => x.id === s.id)?.ogrenciId ?? null);
      const alicilar = new Set(satir.sorular
        .filter((s) => s.ogrenciId && (girdi.hepsine || s.ogrenciId === ilk))
        .map((s) => s.ogrenciId!));
      const kisa = g.baslik.length > 90 ? `${g.baslik.slice(0, 89)}…` : g.baslik;
      bildirimler.push(...[...alicilar].map((kullaniciId) => ({
        kullaniciId, baslik: "Sorunuz cevaplanmıştır",
        metin: `“${kisa}” sorun yetkili tarafından yanıtlandı.`, baglanti: "/ogrenci/asistan",
      })));
      await tx.bildirim.createMany({ data: bildirimler.map((b) => ({ ...b, tarih: zamanaCevir(tarih) })) });
    }
    return { yeni, bildirimler };
  });
  bildirimEpostalariniPlanla(bildirimler);
  return yeni;
}
