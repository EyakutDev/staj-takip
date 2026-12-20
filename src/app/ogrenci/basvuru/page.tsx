import { Suspense } from "react";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { ogrencininBasvurusu } from "@/lib/veri/okuma";
import { BasvuruFormu } from "./basvuru-formu";

/** Asistanın tarih ayarlayıcısı tarihleri adres satırıyla aktarır: ?baslangic=2027-08-09&cumartesi=H */
async function AktarilanTarihlerle({ searchParams }: { searchParams: PageProps<"/ogrenci/basvuru">["searchParams"] }) {
  const [p, b] = await Promise.all([searchParams, ogrencininBasvurusu()]);
  const baslangic = typeof p.baslangic === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.baslangic) ? p.baslangic : undefined;
  const cumartesi = p.cumartesi === "E" ? "E" : p.cumartesi === "H" ? "H" : undefined;
  return <BasvuruFormu basvuru={b} bugun={DEMO_BUGUN} ilkBaslangic={baslangic ?? b.baslangic}
    ilkCumartesi={cumartesi ?? (b.cumartesi ?? b.ek1?.cumartesi === "E" ? "E" : "H")} dosyaYuklemeAcik={Boolean(process.env.DATABASE_URL)} canli={Boolean(process.env.DATABASE_URL)} />;
}

export default function BasvuruSayfasi(props: PageProps<"/ogrenci/basvuru">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <AktarilanTarihlerle searchParams={props.searchParams} />
    </Suspense>
  );
}
