"use client";

import clsx from "clsx";
import { useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MessagesSquare, X } from "lucide-react";
import { ALT_PENCERE, MenuDenetimi } from "@/components/layout/menu-denetimi";
import { ORNEK_SORULAR } from "@/lib/asistan/yanitlayici";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";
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
        <Pencere kapat={kapat} odaklan className={clsx(ALT_PENCERE, "h-[min(620px,calc(100dvh-150px))] lg:hidden")} />
      )}
      {yol !== "/ogrenci" && (
        <div className="max-lg:hidden">
          {acik && (
            <Pencere kapat={() => setAcik(false)}
              className="fixed bottom-24 right-6 z-30 h-[520px] max-h-[calc(100dvh-7rem)] w-[380px] rounded-pane shadow-[0_0_0_1px_var(--edge),0_16px_32px_-16px_rgba(23,24,26,.35)]" />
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

function Pencere({ kapat, odaklan, className }: { kapat: () => void; odaklan?: boolean; className: string }) {
  const { mesajlar, bekliyor, sor } = useSohbet();
  const kapatDugmesi = useRef<HTMLButtonElement>(null);
  // Yazma kutusuna değil kapat düğmesine odaklanır: telefonda klavye kendiliğinden açılmasın.
  useEffect(() => {
    if (odaklan) kapatDugmesi.current?.focus({ preventScroll: true });
  }, [odaklan]);

  return (
    <section role="dialog" aria-label="Staj asistanı" className={clsx("flex flex-col overflow-hidden bg-card", className)}>
      <div className="flex items-center gap-2.5 border-b border-edge py-2.5 pl-4 pr-2.5">
        <AsistanIsareti className="size-[30px]" />
        <h3 className="mr-auto text-[15px] font-semibold">Staj asistanı</h3>
        <Link href="/ogrenci/asistan#sorularim" onClick={kapat}
          className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium shadow-edge hover:bg-surface">
          <MessagesSquare className="size-[15px]" aria-hidden="true" /> Sorularım
        </Link>
        <button ref={kapatDugmesi} type="button" onClick={kapat} aria-label="Asistanı kapat"
          className="grid size-10 place-items-center rounded-full text-ink-5 hover:bg-surface hover:text-ink">
          <X className="size-[18px]" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3.5">
        <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
      </div>
      <div className="flex flex-col gap-3 p-3">
        {mesajlar.length === 0 && <Oneriler sorular={ORNEK_SORULAR} sor={sor} />}
        <SoruKutusu sor={sor} bekliyor={bekliyor} />
      </div>
    </section>
  );
}
