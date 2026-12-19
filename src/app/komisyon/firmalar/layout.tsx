import { Suspense, type ReactNode } from "react";
import { DEMO_DONEM } from "@/lib/mock-data";
import { FirmaListesi } from "./firma-listesi";
import { firmaListesi } from "./firma-verisi";

export default function FirmalarYerlesimi({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-80 animate-pulse rounded-pane bg-card" />}>
      <FirmaListesi firmalar={firmaListesi} donem={DEMO_DONEM}>{children}</FirmaListesi>
    </Suspense>
  );
}
