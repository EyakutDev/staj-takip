"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { ORNEK_SORULAR } from "@/lib/asistan/yanitlayici";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";
import { AsistanIsareti } from "@/components/marka";


/** Ana sayfa dışındaki öğrenci sayfalarında sağ altta duran küçük sohbet penceresi. Telefonda yok: asistan alt çubukta. */
export function StajAsistani() {
  const yol = usePathname();
  const [acik, setAcik] = useState(false);
  const { mesajlar, bekliyor, sor } = useSohbet();

  // Ana sayfada asistan kartı, asistan sayfasında sohbetin kendisi var.
  if (yol === "/ogrenci" || yol === "/ogrenci/asistan") return null;

  return (
    <div className="max-lg:hidden">
      {acik && (
        <div className="fixed bottom-24 right-6 z-30 flex h-[520px] max-h-[calc(100dvh-7rem)] w-[min(380px,calc(100vw-3rem))] flex-col overflow-hidden rounded-pane bg-card shadow-[0_0_0_1px_var(--edge),0_16px_32px_-16px_rgba(23,24,26,.35)]">
          <div className="flex items-center gap-2.5 px-[22px] pb-2.5 pt-[18px]">
            <AsistanIsareti className="size-[30px]" />
            <h3 className="text-[15px] font-semibold">Staj asistanı</h3>
            <span className="ml-auto text-[13px] text-ink-5">yönergeden yanıtlar</span>
            <button onClick={() => setAcik(false)} aria-label="Kapat" className="rounded-full p-1 text-ink-5 hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-[18px]">
            <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
          </div>
          <div className="flex flex-col gap-3 p-3.5">
            {mesajlar.length === 0 && <Oneriler sorular={ORNEK_SORULAR} sor={sor} />}
            <SoruKutusu sor={sor} bekliyor={bekliyor} />
          </div>
        </div>
      )}

      <button
        onClick={() => setAcik((a) => !a)}
        className="fixed bottom-6 right-6 z-30 rounded-full shadow-[0_10px_24px_-8px_rgba(34,49,221,.6)] transition hover:scale-105"
        aria-label={acik ? "Staj asistanını kapat" : "Staj asistanını aç"}
      >
        {acik ? (
          <span className="grid size-14 place-items-center rounded-full bg-ink text-white"><X className="size-5" /></span>
        ) : (
          <AsistanIsareti className="size-14" />
        )}
      </button>
    </div>
  );
}
