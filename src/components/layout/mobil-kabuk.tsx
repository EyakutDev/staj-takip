"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { AramaRolu } from "@/components/arama/arama-baglami";
import { Logo } from "@/components/marka";
import { MENU_DUGMESI, MenuDenetimi } from "./menu-denetimi";
import type { PanelRolu } from "./yan-menu";

const MENU_KIMLIGI = "kenar-menusu";

/**
 * Kenar menüsünü küçük ekranda soldan açılan çekmeceye çevirir. Menü tek kopyadır: geniş ekranda
 * (lg) 240px yapışkan kenar, dar ekranda gizli; alttaki cam çubuğun "Menü" düğmesiyle açılır.
 * Telefonda sık kullanılan sayfalar o çubuktadır (`alt`, bkz. AltCubuk). Menü, çubuk ve kullanıcı
 * kartı sunucuda çizilip gelir; burada yalnızca açık/kapalı durumu tutulur.
 * URL'ye (usePathname) bakılmaz: bağlantıya tıklanınca çekmece kendini kapatır.
 */
export function MobilKabuk({ rol, kenar, alt, children }: { rol: PanelRolu; kenar: ReactNode; alt: ReactNode; children: ReactNode }) {
  const [acik, setAcik] = useState(false);
  const kapatDugmesi = useRef<HTMLButtonElement>(null);

  /** Kapatır ve odağı alt çubuktaki menü düğmesine geri verir (çubuk önce inert'ten çıkmalı: flushSync). */
  const kapat = useCallback(() => {
    flushSync(() => setAcik(false));
    document.getElementById(MENU_DUGMESI)?.focus();
  }, []);

  useEffect(() => {
    if (!acik) return;
    kapatDugmesi.current?.focus();
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapat();
    };
    // Açıkken ekran genişlerse (döndürme) çekmece kapanır; aksi halde ana alan inert kalırdı.
    const genis = window.matchMedia("(min-width: 1024px)");
    const boyut = () => {
      if (genis.matches) setAcik(false);
    };
    const kok = document.documentElement;
    kok.style.overflow = "hidden";
    document.addEventListener("keydown", tus);
    genis.addEventListener("change", boyut);
    return () => {
      kok.style.overflow = "";
      document.removeEventListener("keydown", tus);
      genis.removeEventListener("change", boyut);
    };
  }, [acik, kapat]);

  const denetim = useMemo(() => ({ ac: () => setAcik(true), acik }), [acik]);

  /** Menüdeki bir bağlantıya tıklanınca (gezinme) çekmece kapanır. Çıkış düz formdur, sayfa yenilenir. */
  const kenardaTik = (e: MouseEvent<HTMLElement>) => {
    if (acik && (e.target as Element).closest("a")) setAcik(false);
  };

  return (
    <MenuDenetimi.Provider value={denetim}>
    <div className="grid min-h-screen grid-cols-1 bg-board max-lg:grid-rows-[auto_1fr] lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside
        id={MENU_KIMLIGI}
        aria-label="Ana menü"
        onClick={kenardaTik}
        className={clsx(
          "sticky top-0 h-screen flex-col p-3 lg:flex lg:pr-0",
          acik
            ? "flex max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-50 max-lg:h-dvh max-lg:w-[min(280px,85vw)] max-lg:overflow-y-auto max-lg:bg-board max-lg:p-2 max-lg:shadow-[0_16px_40px_-12px_rgba(23,24,26,.35)]"
            : "hidden",
        )}
      >
        {acik && (
          <button
            ref={kapatDugmesi}
            type="button"
            onClick={kapat}
            aria-label="Menüyü kapat"
            className="absolute right-3 top-[18px] grid size-9 place-items-center rounded-full text-ink-3 hover:bg-card hover:text-ink lg:hidden"
          >
            <X className="size-5" />
          </button>
        )}
        {kenar}
      </aside>

      {acik && (
        <div aria-hidden="true" onClick={kapat} className="fixed inset-0 z-40 bg-[rgba(23,24,26,.35)] lg:hidden" />
      )}

      <header
        inert={acik}
        className="sticky top-0 z-20 flex items-center gap-2 bg-board/90 px-4 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur-xl lg:hidden"
      >
        <Link href="/" className="flex min-h-10 items-center gap-2.5 text-base font-bold tracking-[-0.01em]">
          <Logo className="size-7" />
          Staj Takip
        </Link>
      </header>

      <main inert={acik} className="flex min-w-0 flex-col gap-4 px-4 pb-6 pt-4 max-lg:pb-[calc(env(safe-area-inset-bottom)+104px)] max-lg:pt-1 lg:pl-4 lg:pr-6">
        <AramaRolu.Provider value={rol}>{children}</AramaRolu.Provider>
      </main>

      {/* Telefonda altta yüzen cam çubuk; mevcut renkler, yarı saydam kart zemini ve bulanıklık. */}
      <div
        inert={acik}
        className="fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto max-w-[480px] rounded-[28px] bg-card/75 p-1.5 shadow-[0_0_0_1px_var(--edge),0_12px_32px_-12px_rgba(23,24,26,.28)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
      >
        {alt}
      </div>
    </div>
    </MenuDenetimi.Provider>
  );
}
