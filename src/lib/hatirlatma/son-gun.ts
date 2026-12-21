import type { Prisma } from "@/generated/prisma/client";
import { belgeCapasi } from "../belgeler/dosya";
import { belgeSonGunu, gunFarki } from "../domain/kurallar";
import type { BasvuruDurumu, Belge } from "../domain/types";
import { gunYaz } from "../veri/zaman";

/** Belgeleri henüz öğrencide olan durumlar: son yükleme günü yalnızca bunlarda önemlidir. */
export const BELGE_BEKLENEN = ["TASLAK", "DUZELTME_BEKLIYOR"] as const satisfies readonly BasvuruDurumu[];

/** Son güne kaç gün kala hatırlatılır (küçükten büyüğe). */
const ESIKLER = [1, 7, 14] as const;

/** Sabahın bu saatinden önce (Türkiye saati) hatırlatma gönderilmez. */
const EN_ERKEN_SAAT = 9;

interface HatirlatmaBasvurusu {
  id: string;
  ogrenciId: string;
  durum: BasvuruDurumu;
  /** ISO gün. */
  baslangic: string;
  belgeler: Pick<Belge, "tur" | "durum">[];
}

/**
 * Bugün gönderilecek son gün hatırlatması (md. 21) ya da `undefined`. Uygulama eşik gününde
 * kapalıysa hatırlatma kaybolmaz: 7. gün kaçırıldıysa 6. günde gider, metin gerçek kalan günü
 * yazar. Anahtar başvuru, son gün ve eşikten oluşur; her eşik bir kez gönderilir, staj tarihi
 * değişirse yeni son gün için yeniden hatırlatılır.
 */
export function sonGunHatirlatmasi(b: HatirlatmaBasvurusu, bugun: string) {
  if (!BELGE_BEKLENEN.some((d) => d === b.durum)) return undefined;
  const sonGun = belgeSonGunu(b.baslangic);
  const kalan = gunFarki(bugun, sonGun);
  const esik = ESIKLER.find((e) => kalan <= e);
  if (kalan < 0 || esik === undefined) return undefined;

  const gun = new Date(`${sonGun}T00:00:00Z`).toLocaleDateString("tr-TR", {
    day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC",
  });
  const duzeltme = b.durum === "DUZELTME_BEKLIYOR";
  const ilk = duzeltme ? b.belgeler.find((d) => d.durum === "DUZELTME") : undefined;
  return {
    kullaniciId: b.ogrenciId,
    anahtar: `son-gun:${b.id}:${sonGun}:${esik}`,
    baslik: kalan === 0 ? "Belgeler için son gün bugün" : kalan === 1 ? "Belgeler için son gün yarın" : `Belgeler için ${kalan} gün kaldı`,
    metin: duzeltme
      ? `Komisyonun istediği düzeltmeyi yapıp başvurunu yeniden gönder. Son gün: ${gun}.`
      : `Staj başvurun henüz gönderilmedi. Belgelerini yükleyip komisyona gönder. Son gün: ${gun}.`,
    baglanti: ilk ? `/ogrenci/basvuru#${belgeCapasi(ilk.tur)}` : "/ogrenci/basvuru",
  };
}

/**
 * Zamanı gelen hatırlatmaları bildirim olarak yazar ve yalnızca yeni yazılanları döndürür
 * (e-postası gidecekler). Aynı anahtar veritabanında tekildir: görev tekrar ya da iki süreçte
 * birden çalışsa da öğrenci aynı hatırlatmayı bir kez alır.
 */
export async function sonGunHatirlatmalariniYaz(db: Prisma.TransactionClient, simdi: Date) {
  if (simdi.getUTCHours() < EN_ERKEN_SAAT) return [];
  const bugun = gunYaz(simdi);
  const basvurular = await db.basvuru.findMany({
    where: { durum: { in: [...BELGE_BEKLENEN] } },
    select: {
      id: true, ogrenciId: true, durum: true, baslangic: true,
      belgeler: { orderBy: { sira: "asc" }, select: { tur: true, durum: true } },
    },
  });
  const data = basvurular.flatMap((b) => {
    const h = sonGunHatirlatmasi({ ...b, baslangic: gunYaz(b.baslangic) }, bugun);
    return h ? [{ ...h, tarih: simdi }] : [];
  });
  if (!data.length) return [];
  return db.bildirim.createManyAndReturn({
    data, skipDuplicates: true,
    select: { kullaniciId: true, baslik: true, metin: true, baglanti: true },
  });
}
