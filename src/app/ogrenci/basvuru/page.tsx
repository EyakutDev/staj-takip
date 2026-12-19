import { Suspense } from "react";
import type { Ogrenci } from "@/lib/domain/types";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { ogrencininBasvurusu } from "@/lib/veri/okuma";
import { BasvuruFormu } from "./basvuru-formu";

/** Demo: EK-1 ve EK-3 yüklenmiş, ücretli seçilince Ek 2 istenir. Dosya adları öğrenciden türetilir. */
function ortak(ogrenci: Ogrenci) {
  const ad = `${ogrenci.ad}_${ogrenci.soyad}`.toLocaleLowerCase("tr").replace(/\s+/g, "_");
  return {
    ogrenci,
    bugun: DEMO_BUGUN,
    ilkDosyalar: { BASVURU_FORMU: `ek1_${ad}.pdf · 1 sayfa · 8 Ara`, BASVURU_EXCEL: `ek3_${ad}.xlsx · 8 Ara` },
  };
}

/** Asistanın tarih ayarlayıcısı tarihleri adres satırıyla aktarır: ?baslangic=2027-08-09&cumartesi=H */
async function AktarilanTarihlerle({ searchParams }: { searchParams: PageProps<"/ogrenci/basvuru">["searchParams"] }) {
  const [p, b] = await Promise.all([searchParams, ogrencininBasvurusu()]);
  const baslangic = typeof p.baslangic === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.baslangic) ? p.baslangic : undefined;
  const cumartesi = p.cumartesi === "E" ? "E" : p.cumartesi === "H" ? "H" : undefined;
  return <BasvuruFormu {...ortak(b.ogrenci)} ilkBaslangic={baslangic} ilkCumartesi={cumartesi} />;
}

export default function BasvuruSayfasi(props: PageProps<"/ogrenci/basvuru">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <AktarilanTarihlerle searchParams={props.searchParams} />
    </Suspense>
  );
}
