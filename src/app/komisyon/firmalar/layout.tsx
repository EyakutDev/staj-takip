import { Suspense, type ReactNode } from "react";
import { DEMO_DONEM } from "@/lib/mock-data";
import { FirmaListesi } from "./firma-listesi";
import { firmaGruplariOku } from "@/lib/veri/okuma";
import { firmaListesi } from "./firma-verisi";

export default async function FirmalarYerlesimi({ children }: { children: ReactNode }) {
  const firmalar = firmaListesi(await firmaGruplariOku());
  return (
    <Suspense fallback={<div className="min-h-80 animate-pulse rounded-pane bg-card" />}>
      <FirmaListesi firmalar={firmalar} donem={DEMO_DONEM}>{children}</FirmaListesi>
    </Suspense>
  );
}
