import { firmaKarsilastirmasi, type FirmaGrubu } from "@/lib/domain/firmalar";
import { siradakiDonem } from "@/lib/domain/basvuru-donemi";
import { guncelDonem } from "@/lib/domain/istatistik";
import { firmaGruplariOku, raporGunu } from "@/lib/veri/okuma";

/** Firma sayfalarının ortak verisi: gruplar ve "bu dönem" (Sigorta ekranıyla aynı dönem). */
export async function firmalariOku() {
  const [gruplar, bugun] = await Promise.all([firmaGruplariOku(), raporGunu()]);
  return { gruplar, donem: guncelDonem(gruplar.flatMap((g) => g.basvurular), bugun) ?? siradakiDonem(bugun) };
}

/** Firma listesi satırları: bu dönemki öğrenci sayısına, sonra ada göre sıralı. */
export function firmaListesi(gruplar: FirmaGrubu[], donem: string) {
  return gruplar.map(({ id, ad, sehir, basvurular }) => {
    const buDonem = basvurular.filter((b) => b.donem === donem);
    const formlar = basvurular.filter((b) => b.ek1);
    return {
      id,
      ad,
      sehir,
      alan: formlar.find((b) => b.ek1?.faaliyetAlani)?.ek1?.faaliyetAlani ?? "",
      donemSayisi: new Set(buDonem.map((b) => b.ogrenci.id)).size,
      toplam: new Set(basvurular.map((b) => b.ogrenci.id)).size,
      ilkKez: buDonem.length === basvurular.length,
      tutarsiz: firmaKarsilastirmasi(formlar).some((alan) => alan.farkli),
    };
  }).sort((a, b) => b.donemSayisi - a.donemSayisi || a.ad.localeCompare(b.ad, "tr"));
}
