"use client";

import { AsistanIsareti } from "@/components/marka";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "./sohbet";
import { DonenKart, SorularDugmesi, SorularYuzu, useKartYuzu } from "./sorulmus-sorular";

/**
 * Ana sayfadaki asistan: geniş ekranda sağ sütunda ekran boyunca uzanır ve yapışkan kalır,
 * konuşma ortada kayar. Telefonda gösterilmez (bkz. StajAsistani). "Sorulmuş Sorular" kartı
 * yerinde döndürür; eski konuşma asistan sayfasında.
 */
export function AsistanKarti({ oneriler }: { oneriler: string[] }) {
  const { mesajlar, bekliyor, sor } = useSohbet();
  const { arkada, cevir, acDugmesi, geriDugmesi } = useKartYuzu();

  return (
    <DonenKart arkada={arkada} yuz="shadow-edge" className="sticky top-3 h-[calc(100dvh-5.5rem)] rounded-pane"
      arka={<SorularYuzu geriDugmesi={geriDugmesi} don={() => cevir(false)} />}
      on={<>
        <div className="flex items-center gap-3 border-b border-edge px-4 py-3.5 xl:px-5">
          <AsistanIsareti className="size-9" />
          <div className="min-w-0 flex-1 leading-tight">
            <h3 className="truncate text-[15px] font-semibold">Staj asistanı</h3>
            <p className="truncate text-[12px] text-ink-5 max-xl:hidden">Yönergeden yanıtlar</p>
          </div>
          <SorularDugmesi ref={acDugmesi} onClick={() => cevir(true)} />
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
      </>}
    />
  );
}
