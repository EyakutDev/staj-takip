"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { ORNEK_SORULAR, type SoruBaglami } from "@/lib/asistan/yanitlayici";
import type { SoruGrubu } from "@/lib/domain/types";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";


/** Ana sayfa dışındaki öğrenci sayfalarında sağ altta duran küçük sohbet penceresi. */
export function StajAsistani({ ogrenci, arsiv, baglam }: { ogrenci: string; arsiv: SoruGrubu[]; baglam: SoruBaglami }) {
  const yol = usePathname();
  const [acik, setAcik] = useState(false);
  const { mesajlar, bekliyor, sor } = useSohbet([], { ogrenci, arsiv, baglam });

  // Ana sayfada asistan kartı, asistan sayfasında sohbetin kendisi var.
  if (yol === "/ogrenci" || yol === "/ogrenci/asistan") return null;

  return (
    <>
      {acik && (
        <div className="fixed bottom-24 right-6 z-30 flex h-[520px] max-h-[calc(100dvh-7rem)] w-[min(380px,calc(100vw-3rem))] flex-col overflow-hidden rounded-pane bg-card shadow-[0_0_0_1px_var(--edge),0_16px_32px_-16px_rgba(23,24,26,.35)]">
          <div className="flex items-center gap-2.5 px-[22px] pb-2.5 pt-[18px]">
            <i className="k-logo size-[30px] rounded-[10px]" />
            <h3 className="text-[15px] font-semibold">Staj asistanı</h3>
            <span className="ml-auto text-[13px] text-ink-5">yönergeden yanıtlar</span>
            <button onClick={() => setAcik(false)} aria-label="Kapat" className="rounded-full p-1 text-ink-5 hover:text-ink">
              <X className="size-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto px-[18px]">
            {mesajlar.length === 0 && (
              <p className="mb-3 text-[13.5px] text-ink-3">
                Staj süreciyle ilgili sorularını bölümün kaynaklarından yanıtlarım. Kaynak bulamazsam tahmin
                etmem, soruyu komisyona aktarırım.
              </p>
            )}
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
        className="k-logo fixed bottom-6 right-6 z-30 size-14 rounded-full transition hover:scale-105"
        aria-label={acik ? "Staj asistanını kapat" : "Staj asistanını aç"}
      />
    </>
  );
}
