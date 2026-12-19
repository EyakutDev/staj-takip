import { firmaKarsilastirmasi, type FirmaGrubu } from "@/lib/domain/firmalar";
import { DEMO_DONEM } from "@/lib/mock-data";

/** Firma listesi satırları: bu dönemki öğrenci sayısına, sonra ada göre sıralı. */
export function firmaListesi(gruplar: FirmaGrubu[]) {
  return gruplar.map(({ id, ad, sehir, basvurular }) => {
    const buDonem = basvurular.filter((b) => b.donem === DEMO_DONEM);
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
