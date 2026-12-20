import "server-only";
import { cacheLife, cacheTag, io } from "next/cache";
import { firmaGruplari, type FirmaGrubu, type FirmaKaydi } from "../domain/firmalar";
import type { Basvuru } from "../domain/types";
import { rolGerekli } from "../oturum/sunucu";
import { veriDeposu } from ".";
import { DEMO_BUGUN } from "../mock-data";
import { gunYaz, simdiYerel } from "./zaman";

/** Sayaçların referans günü ön üretimde sabitlenmesin. */
export async function raporGunu() {
  if (!process.env.DATABASE_URL) return DEMO_BUGUN;
  await io();
  return gunYaz(simdiYerel());
}

/**
 * Ekranların okuduğu veri. Ortak veriler önbellekli (`use cache`): sayfalar statik iskeletle
 * çizilir, veritabanı her istekte sorgulanmaz. Veri değiştiren işlemler (iş 8c) ilgili etiketi
 * `updateTag` ile tazeler. Etiketler: "basvurular", "sorular", "sigorta", "firmalar".
 */
export const VERI_ETIKETLERI = { basvurular: "basvurular", sorular: "sorular", sigorta: "sigorta", firmalar: "firmalar" } as const;

/** Taslaklar dahil bütün başvurular: yalnızca öğrencinin kendi ekranları için. */
async function tumBasvurulariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return veriDeposu().basvurular();
}

/** Taslak, öğrenci gönderene kadar yalnızca öğrencinindir: komisyon ve danışman görmez. */
const gonderilmis = (b: Basvuru) => b.durum !== "TASLAK";

/** Gönderilmiş başvurular (komisyon, danışman, sigorta, firma ekranları). */
export async function basvurulariOku() {
  return (await tumBasvurulariOku()).filter(gonderilmis);
}

export async function basvuruOku(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  const b = await veriDeposu().basvuru(id);
  return b && gonderilmis(b) ? b : undefined;
}

export async function firmaGruplariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return firmaGruplari((await veriDeposu().basvurular()).filter(gonderilmis));
}

export async function eskiKararlariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return veriDeposu().eskiKararlar();
}

export async function soruGruplariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.sorular);
  return veriDeposu().soruGruplari();
}

export async function sigortaGecmisiOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.sigorta);
  return veriDeposu().sigortaGecmisi();
}

/** Oturumdaki öğrenci ve başvuruları (taslaklar dahil), eskiden yeniye. */
export async function ogrenciPaneliniOku() {
  const kullanici = await rolGerekli("OGRENCI");
  const basvurular = await kullanicininBasvurulari(kullanici.id);
  return { kullanici, basvurular, son: basvurular.at(-1) };
}

/** Verilen öğrencinin başvuruları (taslaklar dahil); oturum denetimini çağıran yapar. */
export async function kullanicininBasvurulari(ogrenciId: string) {
  return (await tumBasvurulariOku()).filter((b) => b.ogrenci.id === ogrenciId);
}

/**
 * Oturumdaki öğrencinin en son başvurusu veya başvuru yoksa undefined.
 * Oturum çalışma anı verisidir: çağıran bileşen `<Suspense>` içinde olmalı.
 */
export async function ogrencininBasvurusu() {
  return (await ogrenciPaneliniOku()).son;
}

/** Asistanın kişisel hesaplarda kullandığı bağlam: öğrencinin staj başlangıcı ve cumartesi seçimi. */
export const asistanBaglami = (b: Basvuru) => ({ baslangic: b.baslangic, cumartesi: b.cumartesi ?? b.ek1?.cumartesi === "E" });

/** Asistanın benzer sorulara verdiği onaylı yanıtlar. */
export async function yanitArsiviOku() {
  return (await soruGruplariOku()).filter((g) => g.yanit?.arsivde);
}

const BOS_FIRMA_KAYDI: FirmaKaydi = { notlar: [], onaylar: {} };

/** Firma grubunun notları ve onaylı alanları. Veritabanı yoksa boş (demo tarayıcıda tutar). */
export async function firmaKaydiOku(grup: Pick<FirmaGrubu, "basvurular"> | undefined): Promise<FirmaKaydi> {
  if (!grup) return BOS_FIRMA_KAYDI;
  return firmaKaydiAdlarla([...new Set(grup.basvurular.map((b) => b.firma))].sort());
}

async function firmaKaydiAdlarla(adlar: string[]) {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.firmalar);
  return veriDeposu().firmaKaydi(adlar);
}
