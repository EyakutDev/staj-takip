"use client";

import { ArrowRight, MessagesSquare, Sparkles } from "lucide-react";
import Link from "next/link";
import { Panel } from "@/components/ui";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";

/**
 * Ana sayfadaki geniş asistan kartı. Yüksekliği içeriğe göre: sohbet yokken başlık, öneriler ve
 * yazma kutusu; sohbet varsa son soru-yanıt çifti. Eski konuşma ve Sorularım asistan sayfasında.
 */
export function AsistanKarti({ oneriler, soruSayisi }: { oneriler: string[]; soruSayisi: number }) {
  const { mesajlar, bekliyor, sor } = useSohbet();
  const gorunen = mesajlar.slice(bekliyor ? -1 : -2);

  return (
    <Panel>
      <div className="flex items-center gap-3 px-[22px] pb-3 pt-[18px]">
        <span className="hidden size-9 shrink-0 place-items-center rounded-full bg-signal-bg text-signal sm:grid">
          <Sparkles className="size-[17px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold">Staj asistanı</h3>
          <p className="text-[12.5px] text-ink-5">Fakülte yönergesi ve bölüm belgelerinden yanıtlar</p>
        </div>
        <Link
          href="/ogrenci/asistan#sorularim"
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full px-3.5 text-[13px] font-medium shadow-edge hover:bg-surface"
        >
          <MessagesSquare className="size-[15px]" aria-hidden="true" />
          Sorularım
          {soruSayisi > 0 && (
            <span className="rounded-full bg-surface px-1.5 text-[11.5px] font-semibold text-ink-3">{soruSayisi}</span>
          )}
          <ArrowRight className="size-3.5 text-ink-5" aria-hidden="true" />
        </Link>
      </div>

      {gorunen.length > 0 && (
        <div className="max-h-[340px] overflow-y-auto border-t border-edge px-[22px] py-4">
          <MesajListesi mesajlar={gorunen} bekliyor={bekliyor} />
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-edge px-[22px] pb-[18px] pt-4">
        {gorunen.length === 0 && (
          <p className="text-[13.5px] text-ink-3">Stajınla ilgili bir soru yaz ya da bir öneriye dokun. Hesap soruları anında yanıtlanır.</p>
        )}
        <Oneriler sorular={oneriler} sor={sor} />
        <SoruKutusu sor={sor} bekliyor={bekliyor} ipucu="Örn. 12 Temmuz'da başlarsam ne zaman biter?" />
      </div>
    </Panel>
  );
}
