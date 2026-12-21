"use client";

import { ArrowRight, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { AsistanIsareti } from "@/components/marka";
import { Panel } from "@/components/ui";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";

/**
 * Ana sayfadaki asistan: geniş ekranda sağ sütunda ekran boyunca uzanır ve yapışkan kalır,
 * konuşma ortada kayar. Dar ekranda içeriğe göre uzar. Eski konuşma ve Sorularım asistan
 * sayfasında.
 */
export function AsistanKarti({ oneriler, soruSayisi }: { oneriler: string[]; soruSayisi: number }) {
  const { mesajlar, bekliyor, sor } = useSohbet();

  return (
    <Panel className="flex flex-col xl:sticky xl:top-3 xl:h-[calc(100dvh-5.5rem)]">
      <div className="flex items-center gap-3 border-b border-edge px-5 pb-3.5 pt-[18px]">
        <AsistanIsareti className="size-9" />
        <div className="min-w-0 flex-1 leading-tight">
          <h3 className="text-[15px] font-semibold">Staj asistanı</h3>
          <p className="truncate text-[12px] text-ink-5">Yönerge ve bölüm belgelerinden</p>
        </div>
        <Link
          href="/ogrenci/asistan#sorularim"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium shadow-edge hover:bg-surface"
        >
          <MessagesSquare className="size-[15px]" aria-hidden="true" />
          Sorularım
          {soruSayisi > 0 && (
            <span className="rounded-full bg-surface px-1.5 text-[11.5px] font-semibold text-ink-3">{soruSayisi}</span>
          )}
          <ArrowRight className="size-3.5 text-ink-5" aria-hidden="true" />
        </Link>
      </div>

      <div className="max-h-[360px] min-h-0 overflow-y-auto px-5 py-4 xl:max-h-none xl:flex-1">
        <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
      </div>

      <div className="flex flex-col gap-3 border-t border-edge px-5 pb-5 pt-4">
        <Oneriler sorular={oneriler} sor={sor} />
        <SoruKutusu sor={sor} bekliyor={bekliyor} ipucu="Örn. 12 Temmuz'da başlarsam ne zaman biter?" />
      </div>
    </Panel>
  );
}
