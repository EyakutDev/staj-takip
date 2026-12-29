"use client";

import clsx from "clsx";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { flushSync } from "react-dom";
import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import { Chip, type ChipTonu } from "@/components/ui";
import { YANIT_DURUMU, type OgrencininSorusu } from "@/lib/domain/sorular";
import { useSohbet } from "./sohbet";

const DURUM_CHIP: Record<OgrencininSorusu["durum"], { etiket: string; ton: ChipTonu }> = {
  KOMISYONDA: { etiket: "Komisyonda", ton: "sig" },
  OTOMATIK: { etiket: YANIT_DURUMU.OTOMATIK, ton: "n" },
  YETKILI_INCELEDI: { etiket: YANIT_DURUMU.YETKILI_INCELEDI, ton: "ok" },
  YETKILI_DUZELTTI: { etiket: YANIT_DURUMU.YETKILI_DUZELTTI, ton: "amb" },
  KOMISYON_ONAYLI: { etiket: YANIT_DURUMU.KOMISYON_ONAYLI, ton: "ok" },
};

/** Öğrencinin sorduğu sorular ve durumları; yanıtı gelen soru dokununca açılır. */
export function SoruListesi({ sorular }: { sorular: OgrencininSorusu[] }) {
  const [acik, setAcik] = useState<string>();
  if (sorular.length === 0) return <p className="py-6 text-center text-[13px] text-ink-5">Henüz soru sormadın.</p>;
  return sorular.map(({ soru, durum, yanit }) => {
    const chip = DURUM_CHIP[durum];
    const ac = acik === soru.id;
    return (
      <div key={soru.id} className="border-b border-edge last:border-0">
        <button
          type="button"
          onClick={() => setAcik(ac ? undefined : soru.id)}
          aria-expanded={yanit ? ac : undefined}
          disabled={!yanit}
          className="flex w-full items-center gap-2 py-2.5 text-left text-[13.5px] disabled:cursor-default"
        >
          <span className="min-w-0 flex-1 wrap-anywhere">{soru.metin}</span>
          <Chip ton={chip.ton} className="!px-2 !py-0.5 !text-xs">
            {durum === "KOMISYON_ONAYLI" && <Check className="size-3" strokeWidth={2.6} />}
            {chip.etiket}
          </Chip>
          {yanit && <ChevronDown className={clsx("size-4 shrink-0 text-ink-5 transition", ac && "rotate-180")} />}
        </button>
        {ac && yanit && (
          <div className="mb-3 rounded-[16px] bg-surface px-3.5 py-2.5 text-[13px] wrap-anywhere">
            <p>{yanit.metin}</p>
            {yanit.kaynaklar.length > 0 && <p className="mt-1.5 text-xs text-ink-5">{yanit.kaynaklar.join(" · ")}</p>}
          </div>
        )}
      </div>
    );
  });
}

/** Sohbet kartının ön ve arka yüzü arasında geçiş; odak görünen yüzdeki düğmeye taşınır. */
export function useKartYuzu() {
  const [arkada, setArkada] = useState<boolean>();
  const acDugmesi = useRef<HTMLButtonElement>(null);
  const geriDugmesi = useRef<HTMLButtonElement>(null);
  const cevir = (arka: boolean) => {
    flushSync(() => setArkada(arka));
    (arka ? geriDugmesi : acDugmesi).current?.focus({ preventScroll: true });
  };
  return { arkada, cevir, acDugmesi, geriDugmesi };
}

/**
 * Yerinde dönen kart. Yeri ve boyutu `className` ile dıştan verilir, zemin ve gölge (`yuz`) yüzlerdedir.
 * Dönüş yalnızca çevirme anında çalışan animasyondur (globals.css, `.kart-yuzu`): dururken dönüşüm kalmaz,
 * yazı net olur. Görünmeyen yüz `inert` olur: tıklanmaz, klavyeyle gezilmez.
 */
export function DonenKart({ arkada, on, arka, yuz, className, ...p }: {
  /** Hiç çevrilmediyse tanımsızdır; ilk açılışta animasyon çalışmaz. */
  arkada?: boolean; on: ReactNode; arka: ReactNode; yuz?: string; className?: string; role?: string; "aria-label"?: string;
}) {
  const hareket = (gorunen: boolean) => clsx(
    "kart-yuzu absolute inset-0 flex flex-col overflow-hidden rounded-[inherit] bg-card", yuz,
    !gorunen && "invisible", arkada !== undefined && (gorunen ? "kart-gelen" : "kart-giden"),
  );
  return (
    <section className={className} {...p}>
      <div inert={arkada === true} className={hareket(!arkada)}>{on}</div>
      <div inert={!arkada} className={clsx(hareket(arkada === true), "kart-arka")}>{arka}</div>
    </section>
  );
}

/** Sohbet başlığındaki düğme: kartı sorulmuş sorulara çevirir. Sayı dar yerlerde (xl altı) başlığa yer bırakır. */
export function SorularDugmesi({ ref, onClick }: { ref: RefObject<HTMLButtonElement | null>; onClick: () => void }) {
  const { sorular } = useSohbet();
  return (
    <button ref={ref} type="button" onClick={onClick}
      className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-[13px] font-medium shadow-edge hover:bg-surface">
      Sorulmuş Sorular
      {sorular.length > 0 && (
        <span className="rounded-full bg-surface px-1.5 text-[11.5px] max-xl:hidden font-semibold text-ink-3">{sorular.length}</span>
      )}
    </button>
  );
}

/** Kartın arka yüzü: sorulmuş sorular ve sohbete dönüş. `sag`: pencerelerde kapat düğmesi. */
export function SorularYuzu({ geriDugmesi, don, sag }: {
  geriDugmesi: RefObject<HTMLButtonElement | null>; don: () => void; sag?: ReactNode;
}) {
  const { sorular } = useSohbet();
  return (
    <>
      <div className={clsx("flex items-center gap-2 border-b border-edge pl-3", sag ? "py-2.5 pr-2.5" : "min-h-[65px] pr-5")}>
        <button ref={geriDugmesi} type="button" onClick={don} aria-label="Sohbete dön"
          className="grid size-10 shrink-0 place-items-center rounded-full text-ink-3 hover:bg-surface hover:text-ink">
          <ArrowLeft className="size-[18px]" aria-hidden="true" />
        </button>
        <h3 className="mr-auto text-[15px] font-semibold">Sorulmuş Sorular</h3>
        <span className="text-[13px] text-ink-5">{sorular.length} soru</span>
        {sag}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">
        <SoruListesi sorular={sorular} />
      </div>
    </>
  );
}
