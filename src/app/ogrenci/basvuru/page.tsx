import { Suspense } from "react";
import { SayfaBasligi } from "@/components/ui";
import { BasvuruFormu } from "./basvuru-formu";

export default function BasvuruSayfasi() {
  return (
    <>
      <SayfaBasligi
        baslik="Staj başvurusu"
        aciklama="Bilgilerini gir, belgelerini yükle. Sistem göndermeden önce eksikleri kontrol eder."
      />
      {/* Ön kontrol "bugün"ü kullandığı için form istek anında render edilir */}
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-slate-200/50" />}>
        <BasvuruFormu />
      </Suspense>
    </>
  );
}
