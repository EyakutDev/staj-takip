import { Suspense } from "react";
import { yeniBasvuruAcilabilir } from "@/lib/basvuru/taslak-plani";
import type { Basvuru } from "@/lib/domain/types";
import { DEMO_BUGUN, DEMO_DONEM } from "@/lib/mock-data";
import { ogrencininBasvurulari } from "@/lib/veri/okuma";
import { notFound } from "next/navigation";
import { BasvuruFormu } from "./basvuru-formu";

/** Henüz kaydedilmemiş yeni başvurunun formu: öğrenci bilgileri son başvurudan, gerisi boş. */
const yeniBasvuru = (onceki: Basvuru): Basvuru => ({
  id: "", ogrenci: onceki.ogrenci, firma: "", firmaSehir: "", donem: DEMO_DONEM,
  baslangic: "", bitis: "", ucretli: false, durum: "TASLAK", belgeler: [], gecmis: [], guncellenme: DEMO_BUGUN,
});

/** Asistanın tarih ayarlayıcısı tarihleri adres satırıyla aktarır: ?baslangic=2027-08-09&cumartesi=H */
async function AktarilanTarihlerle({ searchParams }: { searchParams: PageProps<"/ogrenci/basvuru">["searchParams"] }) {
  const [p, basvurular] = await Promise.all([searchParams, ogrencininBasvurulari()]);
  const son = basvurular.at(-1);
  if (!son) notFound();
  const canli = Boolean(process.env.DATABASE_URL);
  // Önceki stajları tamamlanmış öğrenci yeni dönem için başvuru açar (veritabanıyla).
  const yeni = canli && yeniBasvuruAcilabilir(basvurular.map((b) => b.durum));
  const b = yeni ? yeniBasvuru(son) : son;
  const baslangic = typeof p.baslangic === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.baslangic) ? p.baslangic : undefined;
  const cumartesi = p.cumartesi === "E" ? "E" : p.cumartesi === "H" ? "H" : undefined;
  return <BasvuruFormu basvuru={b} yeni={yeni} bugun={DEMO_BUGUN} ilkBaslangic={baslangic ?? b.baslangic}
    ilkCumartesi={cumartesi ?? (b.cumartesi ?? b.ek1?.cumartesi === "E" ? "E" : "H")} dosyaYuklemeAcik={canli} canli={canli} />;
}

export default function BasvuruSayfasi(props: PageProps<"/ogrenci/basvuru">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <AktarilanTarihlerle searchParams={props.searchParams} />
    </Suspense>
  );
}
