"use client";

import { MessagesSquare } from "lucide-react";
import Link from "next/link";
import { AsistanIsareti } from "@/components/marka";
import { Panel } from "@/components/ui";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";

/**
 * Ana sayfadaki asistan: geniş ekranda sağ sütunda ekran boyunca uzanır ve yapışkan kalır,
 * konuşma ortada kayar. Telefonda gösterilmez (bkz. StajAsistani). Eski konuşma ve Sorularım asistan
 * sayfasında.
 */
export function AsistanKarti({ oneriler, soruSayisi }: { oneriler: string[]; soruSayisi: number }) {
  const { mesajlar, bekliyor, sor } = useSohbet();

  return (
    <Panel className="flex flex-col sticky top-3 h-[calc(100dvh-5.5rem)]">
      <div className="flex items-center gap-3 border-b border-edge px-5 py-3.5">
        <AsistanIsareti className="size-9" />
        <div className="min-w-0 flex-1 leading-tight">
          <h3 className="text-[15px] font-semibold">Staj asistanı</h3>
          <p className="truncate text-[12px] text-ink-5 max-xl:hidden">Yönergeden yanıtlar</p>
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
        </Link>
      </div>

      {mesajlar.length > 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} />
        </div>
      ) : (
        <div className="flex flex-col gap-3 min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <p className="text-[13px] leading-relaxed text-ink-3">
            Staj tarihleri, belgeler, sigorta ya da defterle ilgili sor. Yanıt yönergeden gelir;
            bulunamazsa soru komisyona iletilir.
          </p>
          <Oneriler sorular={oneriler} sor={sor} dikey />
        </div>
      )}

      <div className="border-t border-edge px-5 pb-4 pt-3.5">
        <SoruKutusu sor={sor} bekliyor={bekliyor} ipucu="Staj hakkında bir şey sor…" />
      </div>
    </Panel>
  );
}
