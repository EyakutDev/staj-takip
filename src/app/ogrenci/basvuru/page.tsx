import { Suspense } from "react";
import { DEMO_BUGUN, aktifOgrenciBasvurusu } from "@/lib/mock-data";
import { BasvuruFormu } from "./basvuru-formu";

// Demo: EK-1 ve EK-3 yüklenmiş, ücretli seçilince Ek 2 istenir.
const ORTAK = {
  ogrenci: aktifOgrenciBasvurusu.ogrenci,
  bugun: DEMO_BUGUN,
  ilkDosyalar: { BASVURU_FORMU: "ek1_elif_kaya.pdf · 1 sayfa · 8 Ara", BASVURU_EXCEL: "ek3_elif_kaya.xlsx · 8 Ara" },
};

/** Asistanın tarih ayarlayıcısı tarihleri adres satırıyla aktarır: ?baslangic=2027-08-09&cumartesi=H */
async function AktarilanTarihlerle({ searchParams }: { searchParams: PageProps<"/ogrenci/basvuru">["searchParams"] }) {
  const p = await searchParams;
  const baslangic = typeof p.baslangic === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.baslangic) ? p.baslangic : undefined;
  const cumartesi = p.cumartesi === "E" ? "E" : p.cumartesi === "H" ? "H" : undefined;
  return <BasvuruFormu {...ORTAK} ilkBaslangic={baslangic} ilkCumartesi={cumartesi} />;
}

export default function BasvuruSayfasi(props: PageProps<"/ogrenci/basvuru">) {
  return (
    <Suspense fallback={<BasvuruFormu {...ORTAK} />}>
      <AktarilanTarihlerle searchParams={props.searchParams} />
    </Suspense>
  );
}
