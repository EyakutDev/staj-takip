"use client";

import { Panel, PanelBaslik } from "@/components/ui";
import type { AsistanYaniti, SoruBaglami } from "@/lib/asistan/yanitlayici";
import type { SoruGrubu } from "@/lib/domain/types";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";

/** Öğrenci ana sayfasındaki asistan kartı: son soru ve kaynaklı yanıtı, öneriler, yazma kutusu. */
export function AsistanKarti({
  sonSoru,
  sonYanit,
  oneriler,
  ogrenci,
  arsiv,
  baglam,
}: {
  sonSoru: string;
  sonYanit: AsistanYaniti;
  oneriler: string[];
  ogrenci: string;
  arsiv: SoruGrubu[];
  baglam: SoruBaglami;
}) {
  const { mesajlar, bekliyor, sor } = useSohbet([
    { kimden: "ogrenci", metin: sonSoru },
    { kimden: "asistan", yanit: sonYanit },
  ], { ogrenci, arsiv, baglam });

  return (
    <Panel className="flex flex-col">
      <PanelBaslik baslik="Staj asistanı" sag="yönergeden yanıtlar" />
      <div className="max-h-[360px] min-h-0 flex-1 overflow-y-auto px-[18px] pt-1">
        <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
      </div>
      <div className="flex flex-col gap-3 p-3.5">
        {mesajlar.length <= 2 && <Oneriler sorular={oneriler} sor={sor} />}
        <SoruKutusu sor={sor} bekliyor={bekliyor} />
      </div>
    </Panel>
  );
}
