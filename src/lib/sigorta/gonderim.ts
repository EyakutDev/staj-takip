import "server-only";
import { STAJ_KURALLARI } from "../config/staj-kurallari";
import { dosyayiSakla } from "../belgeler/dosya-deposu";
import { bildirimEpostalariniPlanla } from "../eposta/bildirim-gonderici";
import { epostaGonder, type EpostaTasiyici } from "../eposta/gonderici";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { prismaIstemcisi } from "../veri/prisma-istemcisi";
import { gunYaz, simdiYerel } from "../veri/zaman";
import { XLSX_MIME } from "../belgeler/dosya";
import { sigortaDosyaAdi, sigortaListesiExcel, type SigortaSatiri } from "./excel";

export class GonderimHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
  }
}

/** Yolda kalmış (sunucu çökmüş) bir gönderim bu süreden sonra yeniden denenebilir. */
export const YARIM_GONDERIM_SURESI_MS = 10 * 60 * 1000;
const EN_FAZLA = 500;
/** E-postasız gönderimde alıcı yerine yazılır. */
const ELDEN = "Komisyon kendisi iletti";
const KIMLIK = /^[a-z0-9-]{1,64}$/iu;

/** Komisyonun bölümü ve büro adresi (bölüm ayarlarından; yoksa varsayılan). */
async function komisyonBolumu(kullanici: OturumKullanicisi) {
  const k = await prismaIstemcisi().kullanici.findUnique({
    where: { id: kullanici.id }, select: { rol: true, bolumId: true, bolum: { select: { kurallar: true } } },
  });
  if (!k || k.rol !== "KOMISYON") throw new GonderimHatasi("Bu işlem komisyon hesabı gerektirir.", 403);
  const kurallar = k.bolum.kurallar as { stajBurosuEposta?: unknown } | null;
  const alici = typeof kurallar?.stajBurosuEposta === "string" ? kurallar.stajBurosuEposta : STAJ_KURALLARI.stajBurosuEposta;
  return { bolumId: k.bolumId, alici };
}

export function kimlikleriAyikla(girdi: unknown): string[] {
  if (!Array.isArray(girdi) || !girdi.every((x) => typeof x === "string" && KIMLIK.test(x))) {
    throw new GonderimHatasi("Geçerli bir öğrenci listesi gönder.", 400);
  }
  const tekil = [...new Set(girdi as string[])];
  if (!tekil.length) throw new GonderimHatasi("Gönderilecek öğrenci seçilmedi.", 400);
  if (tekil.length > EN_FAZLA) throw new GonderimHatasi(`Bir gönderimde en fazla ${EN_FAZLA} öğrenci olabilir.`, 400);
  return tekil;
}

const SATIR_SECIMI = {
  id: true, ogrenciId: true, baslangic: true, bitis: true, ucretli: true, donem: true,
  firma: { select: { ad: true } },
  ogrenci: { select: { numara: true, ad: true, soyad: true } },
} as const;

type SatirKaydi = {
  baslangic: Date; bitis: Date; ucretli: boolean; donem: string;
  firma: { ad: string }; ogrenci: { numara: string | null; ad: string; soyad: string };
};

const satiraCevir = (b: SatirKaydi): SigortaSatiri => ({
  baslangic: gunYaz(b.baslangic), bitis: gunYaz(b.bitis), ucretli: b.ucretli, donem: b.donem, firma: b.firma.ad,
  ogrenci: { numara: b.ogrenci.numara ?? "", ad: b.ogrenci.ad, soyad: b.ogrenci.soyad },
});

/** Gönderilebilir başvuru: onaylı, komisyonun bölümünde, başka bir gönderimde (yolda ya da iletilmiş) değil. */
const gonderilebilir = (bolumId: string, simdi: Date) => ({
  durum: "ONAYLANDI" as const,
  bolumId,
  OR: [
    { sigortaGonderimId: null },
    { sigortaGonderimi: { durum: "HATA" as const } },
    { sigortaGonderimi: { durum: "GONDERILIYOR" as const, tarih: { lt: new Date(simdi.getTime() - YARIM_GONDERIM_SURESI_MS) } } },
  ],
});

/** Önizleme: seçili öğrencilerin Excel'i, kayıt ve gönderim olmadan. */
export async function sigortaOnizlemesi(kullanici: OturumKullanicisi, idler: string[]) {
  const { bolumId } = await komisyonBolumu(kullanici);
  const simdi = simdiYerel();
  const kayitlar = await prismaIstemcisi().basvuru.findMany({ where: { id: { in: idler }, ...gonderilebilir(bolumId, simdi) }, select: SATIR_SECIMI });
  if (kayitlar.length !== idler.length) throw new GonderimHatasi("Listedeki bazı öğrenciler artık gönderilemez. Sayfayı yenile.", 409);
  const sira = new Map(idler.map((id, i) => [id, i]));
  kayitlar.sort((a, b) => sira.get(a.id)! - sira.get(b.id)!);
  const gun = gunYaz(simdi);
  return { ad: sigortaDosyaAdi(gun), icerik: await sigortaListesiExcel(kayitlar.map(satiraCevir), kullanici.ad, gun) };
}

/**
 * Seçili onaylı başvuruları Excel olarak staj bürosuna e-postayla gönderir (UYGULAMA_PLANI 3.5).
 * 1. Başvurular satır kilidiyle bu gönderime ayrılır: aynı öğrenci iki kez gönderilmez.
 * 2. Excel üretilip saklanır, e-posta gider (geliştirmede yalnızca Mailpit).
 * 3. Başarılıysa başvurular "Büroya iletildi" olur, öğrencilere bildirim düşer. E-posta
 *    gidemezse gönderim "Hata" olarak kalır ve öğrenciler yeniden gönderilebilir.
 * `elden`: komisyon Excel'i indirip büroya kendisi iletti; e-posta adımı atlanır, kalanı aynıdır.
 */
export async function sigortaListesiniGonder(
  kullanici: OturumKullanicisi, idler: string[], { elden = false, tasiyici }: { elden?: boolean; tasiyici?: EpostaTasiyici } = {},
) {
  const db = prismaIstemcisi();
  const { bolumId, alici: buro } = await komisyonBolumu(kullanici);
  const alici = elden ? ELDEN : buro;
  const simdi = simdiYerel();
  const gun = gunYaz(simdi);
  const dosyaAdi = sigortaDosyaAdi(gun);

  const { gonderimId, satirlar } = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "Basvuru" WHERE "id" = ANY(${idler}) FOR UPDATE`;
    const kayitlar = await tx.basvuru.findMany({ where: { id: { in: idler }, ...gonderilebilir(bolumId, simdi) }, select: SATIR_SECIMI });
    if (kayitlar.length !== idler.length) {
      throw new GonderimHatasi("Listedeki bazı öğrenciler başka bir gönderimde ya da artık onaylı değil. Sayfayı yenile.", 409);
    }
    const g = await tx.sigortaGonderimi.create({
      data: { alici, gonderen: kullanici.ad, ogrenciSayisi: kayitlar.length, durum: "GONDERILIYOR", tarih: simdi },
    });
    await tx.basvuru.updateMany({ where: { id: { in: idler } }, data: { sigortaGonderimId: g.id } });
    const sira = new Map(idler.map((id, i) => [id, i]));
    kayitlar.sort((a, b) => sira.get(a.id)! - sira.get(b.id)!);
    return { gonderimId: g.id, satirlar: kayitlar };
  });

  try {
    const excel = await sigortaListesiExcel(satirlar.map(satiraCevir), kullanici.ad, gun);
    const dosyaYolu = await dosyayiSakla(excel);
    await db.sigortaGonderimi.update({ where: { id: gonderimId }, data: { dosyaYolu } });
    if (!elden) await epostaGonder({
      alici,
      konu: `Staj sigorta listesi · ${satirlar.length} öğrenci · ${gun.split("-").reverse().join(".")}`,
      metin: [
        "Merhaba,",
        "",
        `Komisyonca onaylanan ${satirlar.length} öğrencinin staj sigortası listesi ektedir (${dosyaAdi}).`,
        "",
        `Gönderen: ${kullanici.ad}, Staj Komisyonu`,
        "Bu e-posta Staj Takip sisteminden gönderildi.",
      ].join("\n"),
      ekler: [{ ad: dosyaAdi, icerik: excel, tur: XLSX_MIME }],
    }, tasiyici);
  } catch (e) {
    await db.sigortaGonderimi.update({ where: { id: gonderimId }, data: { durum: "HATA" } }).catch(() => undefined);
    console.error("Sigorta listesi gönderilemedi:", e);
    throw new GonderimHatasi(elden ? "Liste kaydedilemedi. Tekrar dene."
      : "Öğrenciler listede kaldı. Yeniden dene ya da listeyi büroya kendin ilet.", 502);
  }

  const bildirimler = satirlar.map((b) => ({
    kullaniciId: b.ogrenciId, baglanti: "/ogrenci",
    baslik: "Dosyan staj bürosuna iletildi",
    metin: "Sigorta girişin için listeye eklendin. Staja başlamadan önce işe giriş bildirgeni e-Devlet'ten kontrol et.",
  }));
  await db.$transaction([
    db.sigortaGonderimi.update({ where: { id: gonderimId }, data: { durum: "GONDERILDI" } }),
    db.basvuru.updateMany({ where: { id: { in: idler } }, data: { durum: "BUROYA_ILETILDI" } }),
    db.islemKaydi.createMany({
      data: satirlar.map((b) => ({
        basvuruId: b.id, kullaniciId: kullanici.id, yapan: kullanici.ad,
        islem: "Sigorta için büroya iletildi", detay: `${dosyaAdi} → ${alici}`, tarih: simdi,
      })),
    }),
    db.bildirim.createMany({ data: bildirimler.map((b) => ({ ...b, tarih: simdi })) }),
  ]);
  bildirimEpostalariniPlanla(bildirimler);

  return { gonderimId, ogrenciSayisi: satirlar.length, dosyaAdi, alici };
}
