import { Suspense } from "react";
import { Panel } from "@/components/ui";
import { FirmaDetayi } from "./firma-detayi";
import { firmalariOku, firmaListesi } from "./firma-verisi";

export default function FirmalarSayfasi() {
  return <Suspense fallback={<div className="min-h-80 animate-pulse rounded-pane bg-card" />}><IlkFirma /></Suspense>;
}

async function IlkFirma() {
  const { gruplar, donem } = await firmalariOku();
  const ilk = firmaListesi(gruplar, donem)[0];
  const firma = gruplar.find((f) => f.id === ilk?.id);
  return firma ? <FirmaDetayi firma={firma} donem={donem} /> : <Panel className="p-6 text-ink-5">Henüz firma kaydı yok.</Panel>;
}
