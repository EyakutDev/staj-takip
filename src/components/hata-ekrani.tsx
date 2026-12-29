"use client";

import { useEffect } from "react";
import { Buton } from "@/components/ui";
import { DurumEkrani } from "./durum-ekrani";

/** Beklenmeyen hata: teknik ayrıntı göstermez, yeniden denetir. */
export function HataEkrani({ error, retry, panel }: { error: unknown; retry: () => void; panel?: boolean }) {
  useEffect(() => console.error(error), [error]);
  return (
    <DurumEkrani panel={panel} baslik="Bir şey ters gitti." aciklama="Sayfa açılamadı. Kaydettiklerin yerinde duruyor; yeniden dene, düzelmezse biraz sonra tekrar gel.">
      <Buton varyant="sig" onClick={() => retry()}>Yeniden dene</Buton>
    </DurumEkrani>
  );
}

export function PanelHatasi(p: { error: unknown; retry: () => void }) {
  return <HataEkrani {...p} panel />;
}
