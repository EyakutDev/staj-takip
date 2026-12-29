import { Suspense, type ReactNode } from "react";
import { FirmaListesi } from "./firma-listesi";
import { firmalariOku, firmaListesi } from "./firma-verisi";

export default function FirmalarYerlesimi({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-80 animate-pulse rounded-pane bg-card" />}>
      <Liste>{children}</Liste>
    </Suspense>
  );
}

async function Liste({ children }: { children: ReactNode }) {
  const { gruplar, donem } = await firmalariOku();
  return <FirmaListesi firmalar={firmaListesi(gruplar, donem)} donem={donem}>{children}</FirmaListesi>;
}
