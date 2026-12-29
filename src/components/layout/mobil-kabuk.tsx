"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { X } from "lucide-react";
import { AramaRolu } from "@/components/arama/arama-baglami";
import { Logo } from "@/components/marka";
import { ALT_PENCERE, ALT_PENCERE_GOLGESI, MenuDenetimi, PANEL_DUGMESI, type AltPanel } from "./menu-denetimi";
import type { PanelRolu } from "./yan-menu";

/**
 * Uygulamanın kabuğu. Geniş ekranda (lg) menü 240px yapışkan kenardır. Telefonda gezinme alttaki
 * cam çubuktadır (`alt`); çubuktaki "Asistan" ve "Hesabım"/"Diğer" düğmeleri çubuğun üstünde bir
 * pencere açar, aynı düğme kapatır. Kenar tek kopyadır: telefonda bu pencerenin içeriği olur ve
 * çubukta zaten duran sayfaları tekrar göstermez (bkz. YanMenu). Asistan penceresini StajAsistani çizer.
 * URL'ye (usePathname) bakılmaz: bağlantıya tıklanınca pencere kapanır.
 */
export function MobilKabuk({ rol, kenar, alt, children }: { rol: PanelRolu; kenar: ReactNode; alt: ReactNode; children: ReactNode }) {
  const [panel, setPanel] = useState<AltPanel | null>(null);
  const kapatDugmesi = useRef<HTMLButtonElement>(null);
  const menuAcik = panel === "menu";

  /** Kapatır ve odağı pencereyi açan düğmeye geri verir. */
  const kapat = useCallback(() => {
    if (!panel) return;
    flushSync(() => setPanel(null));
    document.getElementById(PANEL_DUGMESI[panel])?.focus({ preventScroll: true });
  }, [panel]);

  useEffect(() => {
    if (!panel) return;
    if (panel === "menu") kapatDugmesi.current?.focus({ preventScroll: true });
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") kapat();
    };
    // Açıkken ekran genişlerse (döndürme) pencere kapanır; aksi halde ana alan inert kalırdı.
    const genis = window.matchMedia("(min-width: 1024px)");
    const boyut = () => {
      if (genis.matches) setPanel(null);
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
  }, [panel, kapat]);

  const denetim = useMemo(
    () => ({ panel, degistir: (p: AltPanel) => setPanel((o) => (o === p ? null : p)), kapat }),
    [panel, kapat],
  );

  /** Bir bağlantıya tıklanınca (gezinme) pencere kapanır. Çıkış düz formdur, sayfa yenilenir. */
  const baglantiTik = (e: MouseEvent<HTMLElement>) => {
    if (panel && (e.target as Element).closest("a")) setPanel(null);
  };

  return (
    <MenuDenetimi.Provider value={denetim}>
    <div className="grid min-h-screen grid-cols-1 max-lg:grid-rows-[auto_1fr] lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside
        id="kenar-menusu"
        aria-label={rol === "komisyon" ? "Diğer sayfalar ve hesap" : "Menü ve hesap"}
        onClick={baglantiTik}
        className={clsx(
          "sticky top-0 h-screen flex-col p-3 lg:flex lg:pr-0",
          menuAcik ? clsx("flex max-lg:h-auto max-lg:max-h-[calc(100dvh-150px)] max-lg:overflow-y-auto max-lg:bg-card max-lg:p-0", ALT_PENCERE, ALT_PENCERE_GOLGESI) : "hidden",
        )}
      >
        {menuAcik && (
          <button
            ref={kapatDugmesi}
            type="button"
            onClick={kapat}
            aria-label="Pencereyi kapat"
            className="absolute right-2.5 top-2.5 grid size-10 place-items-center rounded-full text-ink-5 hover:bg-surface hover:text-ink lg:hidden"
          >
            <X className="size-[18px]" />
          </button>
        )}
        {kenar}
      </aside>

      {panel && (
        <div aria-hidden="true" onClick={kapat} className="fixed inset-0 z-[25] bg-[rgba(23,24,26,.35)] lg:hidden" />
      )}

      <header
        inert={Boolean(panel)}
        className="sticky top-0 z-20 flex items-center gap-2 bg-board/90 px-4 pb-2.5 pt-[max(10px,env(safe-area-inset-top))] backdrop-blur-xl lg:hidden"
      >
        <Link href="/" className="flex min-h-10 items-center gap-2.5 text-base font-bold tracking-[-0.01em]">
          <Logo className="size-7" />
          Staj Takip
        </Link>
      </header>

      <main inert={menuAcik} className="flex min-w-0 flex-col gap-4 px-4 pb-6 pt-4 max-lg:pb-[calc(env(safe-area-inset-bottom)+104px)] max-lg:pt-1 lg:pl-4 lg:pr-6">
        <AramaRolu.Provider value={rol}>{children}</AramaRolu.Provider>
      </main>

      {/* Telefonda altta yüzen cam çubuk; mevcut renkler, yarı saydam kart zemini ve bulanıklık. */}
      <div
        onClick={baglantiTik}
        className="fixed inset-x-3 bottom-[max(10px,env(safe-area-inset-bottom))] z-30 mx-auto max-w-[480px] rounded-[28px] bg-card/75 p-1.5 shadow-[0_0_0_1px_var(--edge),0_12px_32px_-12px_rgba(23,24,26,.28)] backdrop-blur-xl backdrop-saturate-150 lg:hidden"
      >
        {alt}
      </div>
    </div>
    </MenuDenetimi.Provider>
  );
}
