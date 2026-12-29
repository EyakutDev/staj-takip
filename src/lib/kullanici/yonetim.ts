import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { uygulamaAdresi } from "../eposta/bildirim-epostasi";
import { baglantiUret } from "../oturum/baglanti";
import { tamAd } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { danismanBul, HESAP_ROLLERI, kisiAyikla, kisiSorunlari, KullaniciHatasi, tekrarlar, type HesapRolu, type KisiGirdisi } from "./girdi";

export type HesapDurumu = "ETKIN" | "DAVETLI" | "DAVETSIZ" | "KAPALI";

export interface KullaniciSatiri {
  id: string;
  rol: HesapRolu;
  unvan: string;
  ad: string;
  soyad: string;
  tamAd: string;
  eposta: string;
  numara: string;
  danismanId: string;
  danisman: string;
  durum: HesapDurumu;
  /** ISO, UTC. */
  sonGiris: string | null;
}

const ROL_KOSULU = { in: [...HESAP_ROLLERI] };
const buYil = () => new Date().getUTCFullYear();

/** İşlemi yapanın bölümü. Hesabın hâlâ etkin bir komisyon hesabı olduğu yeniden okunur. */
async function bolumuBul(db: Pick<Prisma.TransactionClient, "kullanici">, komisyonId: string) {
  const k = await db.kullanici.findUnique({ where: { id: komisyonId }, select: { bolumId: true, rol: true, etkin: true } });
  if (!k || k.rol !== "KOMISYON" || !k.etkin) throw new KullaniciHatasi("Bu işlem komisyon hesabı gerektirir.", 403);
  return k.bolumId;
}

/** Bölümün hesapları. Şifre özeti ve bağlantı değeri hiçbir zaman dışarı verilmez. */
export async function kullanicilariOku(komisyonId: string): Promise<KullaniciSatiri[]> {
  const db = prismaIstemcisi();
  const bolumId = await bolumuBul(db, komisyonId);
  const satirlar = await db.kullanici.findMany({
    where: { bolumId, rol: ROL_KOSULU },
    include: { danisman: true, sifreBaglantisi: { select: { bitis: true } } },
    orderBy: [{ ad: "asc" }, { soyad: "asc" }],
  });
  const simdi = new Date();
  return satirlar.map((k) => ({
    id: k.id, rol: k.rol as HesapRolu, unvan: k.unvan ?? "", ad: k.ad, soyad: k.soyad, tamAd: tamAd(k), eposta: k.eposta, numara: k.numara ?? "",
    danismanId: k.danismanId ?? "", danisman: k.danisman ? tamAd(k.danisman) : "",
    durum: !k.etkin ? "KAPALI" : k.sifreOzeti ? "ETKIN" : k.sifreBaglantisi && k.sifreBaglantisi.bitis > simdi ? "DAVETLI" : "DAVETSIZ",
    sonGiris: k.sonGiris?.toISOString() ?? null,
  }));
}

type Db = Prisma.TransactionClient;

/** Kayıtlı kişilerle çakışma: e-posta (harf büyüklüğüne bakılmaz) ya da numara başkasında mı? */
async function cakismalar(db: Db, kisiler: KisiGirdisi[], haric?: string) {
  const numaralar = kisiler.map((k) => k.numara).filter(Boolean);
  const kayitli = await db.kullanici.findMany({
    where: { OR: [{ eposta: { in: kisiler.map((k) => k.eposta), mode: "insensitive" } }, { numara: { in: numaralar } }], ...(haric ? { id: { not: haric } } : {}) },
    select: { eposta: true, numara: true },
  });
  const epostalar = new Set(kayitli.map((k) => k.eposta.toLowerCase()));
  const nolar = new Set(kayitli.map((k) => k.numara));
  return kisiler.map((k) => (epostalar.has(k.eposta) ? "Bu e-postayla bir hesap var." : k.numara && nolar.has(k.numara) ? "Bu numarayla bir hesap var." : undefined));
}

async function danismanAdaylari(db: Db, bolumId: string) {
  const d = await db.kullanici.findMany({ where: { bolumId, rol: "DANISMAN", etkin: true }, select: { id: true, unvan: true, ad: true, soyad: true, eposta: true } });
  return d.map((k) => ({ id: k.id, ad: tamAd(k), unvansiz: `${k.ad} ${k.soyad}`, eposta: k.eposta }));
}

export interface DenetlenmisKisi { kisi: KisiGirdisi; sorunlar: string[]; danismanAdi: string }

/** Ekleme öncesi denetim: alanlar, liste içi tekrar, kayıtlılarla çakışma, danışman. Hiçbir şey yazmaz. */
async function denetle(db: Db, bolumId: string, kisiler: KisiGirdisi[]): Promise<DenetlenmisKisi[]> {
  const [cakisan, kayitliDanismanlar] = [await cakismalar(db, kisiler), await danismanAdaylari(db, bolumId)];
  const tekrar = tekrarlar(kisiler);
  // Aynı listede eklenen danışman, listedeki öğrencilere atanabilir.
  const adaylar = [
    ...kayitliDanismanlar,
    ...kisiler.filter((k) => k.rol === "DANISMAN").map((k) => ({ id: k.eposta, ad: tamAd({ ...k, unvan: k.unvan || null }), unvansiz: `${k.ad} ${k.soyad}`, eposta: k.eposta })),
  ];
  return kisiler.map((kisi, i) => {
    const danisman = kisi.danisman ? danismanBul(kisi.danisman, adaylar) : undefined;
    const sorunlar = [...kisiSorunlari(kisi, buYil()), ...[tekrar.get(i), cakisan[i]].filter((x) => x !== undefined)];
    if (kisi.danisman && !danisman) sorunlar.push(`Danışman bulunamadı: ${kisi.danisman.slice(0, 60)}`);
    return { kisi: { ...kisi, danisman: danisman?.eposta ?? kisi.danisman }, sorunlar, danismanAdi: danisman?.ad ?? "" };
  });
}

export async function listeyiDenetle(komisyonId: string, kisiler: KisiGirdisi[]) {
  const db = prismaIstemcisi();
  return denetle(db, await bolumuBul(db, komisyonId), kisiler);
}

export interface Davet { id: string; tamAd: string; ad: string; soyad: string; eposta: string; baglanti: string }

/** Kişileri ekler ve her birine şifre bağlantısı üretir. Birinde sorun varsa hiçbiri eklenmez. */
export async function kisileriEkle(komisyonId: string, kisiler: KisiGirdisi[]): Promise<Davet[]> {
  const db = prismaIstemcisi();
  const adres = uygulamaAdresi();
  return db.$transaction(async (tx) => {
    const bolumId = await bolumuBul(tx, komisyonId);
    const denetim = await denetle(tx, bolumId, kisiler);
    const ilk = denetim.findIndex((d) => d.sorunlar.length);
    if (ilk >= 0) throw new KullaniciHatasi(kisiler.length > 1 ? `${ilk + 1}. kişi: ${denetim[ilk].sorunlar[0]}` : denetim[ilk].sorunlar[0], 409);

    const davetler: Davet[] = [];
    // Danışmanlar önce: aynı listedeki öğrenciler onlara bağlanabilsin.
    const sirali = denetim.map((d) => d.kisi).sort((a, b) => Number(a.rol === "OGRENCI") - Number(b.rol === "OGRENCI"));
    const danismanlar = new Map((await danismanAdaylari(tx, bolumId)).map((d) => [d.eposta.toLowerCase(), d.id]));
    for (const k of sirali) {
      const yeni = await tx.kullanici.create({
        data: {
          bolumId, rol: k.rol, unvan: k.unvan || null, ad: k.ad, soyad: k.soyad, eposta: k.eposta, numara: k.numara || null,
          danismanId: k.danisman ? danismanlar.get(k.danisman.toLowerCase()) ?? null : null,
        },
      });
      if (k.rol === "DANISMAN") danismanlar.set(k.eposta, yeni.id);
      davetler.push({ id: yeni.id, tamAd: tamAd(yeni), ad: yeni.ad, soyad: yeni.soyad, eposta: yeni.eposta, baglanti: await baglantiUret(tx, yeni.id, "davet", adres) });
    }
    return davetler;
  }, { timeout: 60_000 });
}

async function hedefiKilitle(tx: Db, bolumId: string, id: string) {
  await tx.$queryRaw`SELECT "id" FROM "Kullanici" WHERE "id" = ${id} FOR UPDATE`;
  const k = await tx.kullanici.findFirst({ where: { id, bolumId, rol: ROL_KOSULU } });
  if (!k) throw new KullaniciHatasi("Kişi bulunamadı.", 404);
  return k;
}

/** Kişinin bilgilerini değiştirir. Görev değişmez; e-posta değişirse eski adrese giden bağlantı iptal olur. */
export async function kisiyiDuzenle(komisyonId: string, id: string, ham: unknown) {
  return prismaIstemcisi().$transaction(async (tx) => {
    const bolumId = await bolumuBul(tx, komisyonId);
    const once = await hedefiKilitle(tx, bolumId, id);
    const k = kisiAyikla({ ...(ham as object), rol: once.rol });
    const danisman = k.danisman ? danismanBul(k.danisman, await danismanAdaylari(tx, bolumId)) : undefined;
    // Danışmanı sonradan kapatılmış öğrenci, danışmanı değişmeden de düzenlenebilir.
    const ayniDanisman = Boolean(k.danisman) && k.danisman === once.danismanId;
    const sorun = kisiSorunlari(k, buYil())[0] ?? (await cakismalar(tx, [k], id))[0] ?? (k.danisman && !danisman && !ayniDanisman ? "Danışman bulunamadı." : undefined);
    if (sorun) throw new KullaniciHatasi(sorun, 409);
    if (k.eposta !== once.eposta.toLowerCase()) await tx.sifreBaglantisi.deleteMany({ where: { kullaniciId: id } });
    await tx.kullanici.update({
      where: { id },
      data: { unvan: k.unvan || null, ad: k.ad, soyad: k.soyad, eposta: k.eposta, numara: k.numara || null, ...(once.rol === "OGRENCI" ? { danismanId: ayniDanisman ? once.danismanId : danisman?.id ?? null } : {}) },
    });
  });
}

/** Hesabı kapatır ya da yeniden açar. Kapanınca açık oturumları düşer, bekleyen bağlantısı silinir; kayıtları kalır. */
export async function etkinligiDegistir(komisyonId: string, id: string, etkin: boolean) {
  if (komisyonId === id) throw new KullaniciHatasi("Kendi hesabını kapatamazsın.", 409);
  await prismaIstemcisi().$transaction(async (tx) => {
    const once = await hedefiKilitle(tx, await bolumuBul(tx, komisyonId), id);
    if (once.etkin === etkin) return;
    await tx.kullanici.update({ where: { id }, data: { etkin, ...(etkin ? {} : { oturumSurumu: { increment: 1 } }) } });
    if (!etkin) await tx.sifreBaglantisi.deleteMany({ where: { kullaniciId: id } });
  });
}

/** Kişiye yeni şifre bağlantısı üretir; öncekiler geçersiz olur. Mevcut şifre, yenisi belirlenene kadar çalışır. */
export async function yeniBaglanti(komisyonId: string, id: string): Promise<Davet> {
  return prismaIstemcisi().$transaction(async (tx) => {
    const k = await hedefiKilitle(tx, await bolumuBul(tx, komisyonId), id);
    if (!k.etkin) throw new KullaniciHatasi("Kapalı hesaba bağlantı verilmez. Önce hesabı aç.", 409);
    return { id, tamAd: tamAd(k), ad: k.ad, soyad: k.soyad, eposta: k.eposta, baglanti: await baglantiUret(tx, id, "davet", uygulamaAdresi()) };
  });
}
