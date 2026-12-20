"use client";

import { Panel, PanelBaslik } from "@/components/ui";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";

export function AsistanKarti({ oneriler }: { oneriler: string[] }) {
  const { mesajlar, bekliyor, sor } = useSohbet();

  return (
    <Panel className="flex flex-col">
      <PanelBaslik baslik="Staj asistanı" sag="yönergeden yanıtlar" />
      <div className="max-h-[360px] min-h-0 flex-1 overflow-y-auto px-[18px] pt-1">
        <MesajListesi mesajlar={mesajlar.slice(bekliyor ? -1 : -2)} bekliyor={bekliyor} />
      </div>
      <div className="flex flex-col gap-3 p-3.5">
        {mesajlar.length <= 2 && <Oneriler sorular={oneriler} sor={sor} />}
        <SoruKutusu sor={sor} bekliyor={bekliyor} />
      </div>
    </Panel>
  );
}
