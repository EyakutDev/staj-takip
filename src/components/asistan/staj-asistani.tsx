"use client";

import clsx from "clsx";
import { useContext, useEffect, useRef, useState, type RefObject } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { ALT_PENCERE, ALT_PENCERE_GOLGESI, MenuDenetimi } from "@/components/layout/menu-denetimi";
import { ORNEK_SORULAR } from "@/lib/asistan/yanitlayici";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";
import { DonenKart, SorularDugmesi, SorularYuzu, useKartYuzu } from "./sorulmus-sorular";
import { AsistanIsareti } from "@/components/marka";

/**
 * Öğrenci sayfalarındaki sohbet penceresi. Geniş ekranda sağ alttaki yuvarlak düğmeyle, telefonda
 * alt çubuktaki "Asistan" düğmesiyle açılıp kapanır. Asistan sayfasında sohbetin kendisi vardır;
 * geniş ekranda ana sayfada da sağ sütundaki kart bulunur.
 */
export function StajAsistani() {
  const yol = usePathname();
  const [acik, setAcik] = useState(false);
  const { panel, kapat } = useContext(MenuDenetimi);

  if (yol === "/ogrenci/asistan") return null;

  return (
    <>
      {panel === "asistan" && (
        <Pencere kapat={kapat} odaklan golge={ALT_PENCERE_GOLGESI}
          className={clsx(ALT_PENCERE, "h-[min(620px,calc(100dvh-150px))] lg:hidden")} />
      )}
      {yol !== "/ogrenci" && (
        <div className="max-lg:hidden">
          {acik && (
            <Pencere kapat={() => setAcik(false)} golge="shadow-[0_0_0_1px_var(--edge),0_16px_32px_-16px_rgba(23,24,26,.35)]"
              className="fixed bottom-24 right-6 z-30 h-[520px] max-h-[calc(100dvh-7rem)] w-[380px] rounded-pane" />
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
      )}
    </>
  );
}

function Pencere({ kapat, odaklan, golge, className }: { kapat: () => void; odaklan?: boolean; golge: string; className: string }) {
  const { mesajlar, bekliyor, sor } = useSohbet();
  const { arkada, cevir, acDugmesi, geriDugmesi } = useKartYuzu();
  const kapatDugmesi = useRef<HTMLButtonElement>(null);
  // Yazma kutusuna değil kapat düğmesine odaklanır: telefonda klavye kendiliğinden açılmasın.
  useEffect(() => {
    if (odaklan) kapatDugmesi.current?.focus({ preventScroll: true });
  }, [odaklan]);

  return (
    <DonenKart role="dialog" aria-label="Staj asistanı" arkada={arkada} yuz={golge} className={className}
      arka={<SorularYuzu geriDugmesi={geriDugmesi} don={() => cevir(false)} sag={<KapatDugmesi kapat={kapat} />} />}
      on={<>
        <div className="flex items-center gap-2.5 border-b border-edge py-2.5 pl-4 pr-2.5">
          <AsistanIsareti className="size-[30px]" />
          <h3 className="mr-auto min-w-0 truncate text-[15px] font-semibold">Staj asistanı</h3>
          <SorularDugmesi ref={acDugmesi} onClick={() => cevir(true)} />
          <KapatDugmesi ref={kapatDugmesi} kapat={kapat} />
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5">
          <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
        </div>
        <div className="flex flex-col gap-3 p-3">
          {mesajlar.length === 0 && <Oneriler sorular={ORNEK_SORULAR} sor={sor} />}
          <SoruKutusu sor={sor} bekliyor={bekliyor} />
        </div>
      </>}
    />
  );
}

function KapatDugmesi({ ref, kapat }: { ref?: RefObject<HTMLButtonElement | null>; kapat: () => void }) {
  return (
    <button ref={ref} type="button" onClick={kapat} aria-label="Asistanı kapat"
      className="grid size-10 shrink-0 place-items-center rounded-full text-ink-5 hover:bg-surface hover:text-ink">
      <X className="size-[18px]" />
    </button>
  );
}
