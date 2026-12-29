import { Suspense } from "react";
import { yeniBasvuruAcilabilir } from "@/lib/basvuru/taslak-plani";
import { siradakiDonem } from "@/lib/domain/basvuru-donemi";
import type { Basvuru, Ogrenci } from "@/lib/domain/types";
import { veriDeposu } from "@/lib/veri";
import { ogrenciPaneliniOku, raporGunu } from "@/lib/veri/okuma";
import { notFound } from "next/navigation";
import { BasvuruFormu } from "./basvuru-formu";

/** Henüz kaydedilmemiş yeni başvurunun formu: profil dolu, staj bilgileri boş. */
const yeniBasvuru = (ogrenci: Ogrenci, bugun: string): Basvuru => ({
  id: "", ogrenci, firma: "", firmaSehir: "", donem: siradakiDonem(bugun),
  baslangic: "", bitis: "", ucretli: false, durum: "TASLAK", belgeler: [], gecmis: [], guncellenme: bugun,
});

/** Asistanın tarih ayarlayıcısı tarihleri adres satırıyla aktarır: ?baslangic=2027-08-09&cumartesi=H */
async function AktarilanTarihlerle({ searchParams }: { searchParams: PageProps<"/ogrenci/basvuru">["searchParams"] }) {
  const [p, { kullanici, basvurular, son }] = await Promise.all([searchParams, ogrenciPaneliniOku()]);
  // Menüdeki "son gün" kartıyla aynı gün sayılır (veritabanı yoksa demo günü).
  const bugun = await raporGunu();
  const canli = Boolean(process.env.DATABASE_URL);
  const yeni = !son || (canli && yeniBasvuruAcilabilir(basvurular.map((b) => b.durum)));
  const ogrenci = son?.ogrenci ?? await veriDeposu().ogrenci(kullanici.id);
  if (!ogrenci) notFound();
  const b = son && !yeni ? son : yeniBasvuru(ogrenci, bugun);
  const baslangic = typeof p.baslangic === "string" && /^\d{4}-\d{2}-\d{2}$/.test(p.baslangic) ? p.baslangic : undefined;
  const cumartesi = p.cumartesi === "E" ? "E" : p.cumartesi === "H" ? "H" : undefined;
  return <BasvuruFormu basvuru={b} yeni={yeni} bugun={bugun} ilkBaslangic={baslangic ?? b.baslangic}
    ilkCumartesi={cumartesi ?? (b.cumartesi ?? b.ek1?.cumartesi === "E" ? "E" : "H")} dosyaYuklemeAcik={canli} canli={canli} />;
}

export default function BasvuruSayfasi(props: PageProps<"/ogrenci/basvuru">) {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <AktarilanTarihlerle searchParams={props.searchParams} />
    </Suspense>
  );
}
