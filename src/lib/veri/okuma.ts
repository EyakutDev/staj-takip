import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { firmaGruplari, type FirmaGrubu, type FirmaKaydi } from "../domain/firmalar";
import type { Basvuru } from "../domain/types";
import { notFound } from "next/navigation";
import { rolGerekli } from "../oturum/sunucu";
import { veriDeposu } from ".";

/**
 * Ekranların okuduğu veri. Ortak veriler önbellekli (`use cache`): sayfalar statik iskeletle
 * çizilir, veritabanı her istekte sorgulanmaz. Veri değiştiren işlemler (iş 8c) ilgili etiketi
 * `updateTag` ile tazeler. Etiketler: "basvurular", "sorular", "sigorta", "firmalar".
 */
export const VERI_ETIKETLERI = { basvurular: "basvurular", sorular: "sorular", sigorta: "sigorta", firmalar: "firmalar" } as const;

export async function basvurulariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return veriDeposu().basvurular();
}

export async function basvuruOku(id: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return veriDeposu().basvuru(id);
}

export async function firmaGruplariOku() {
  "use cache";
  cacheLife("minutes");
  cacheTag(VERI_ETIKETLERI.basvurular);
  return firmaGruplari(await veriDeposu().basvurular());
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

/**
 * Oturumdaki öğrencinin en son başvurusu. Oturum çalışma anı verisidir: çağıran bileşen
 * `<Suspense>` içinde olmalı. Öğrenci oturumu yoksa girişe gönderir (proxy zaten engeller);
 * başvurusu yoksa 404. VARSAYIM: başvurusu olmayan öğrenci ekranı henüz yok.
 */
export async function ogrencininBasvurusu() {
  const kullanici = await rolGerekli("OGRENCI");
  const basvuru = (await basvurulariOku()).filter((b) => b.ogrenci.id === kullanici.id).at(-1);
  if (!basvuru) notFound();
  return basvuru;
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
