"use client";

import { createContext } from "react";

/** Telefonda alt çubuktan açılan pencereler; aynı anda yalnızca biri açıktır. */
export type AltPanel = "menu" | "asistan";

/** Alt çubuktaki düğmelerin kimlikleri: pencere kapanınca odak buraya döner. */
export const PANEL_DUGMESI: Record<AltPanel, string> = { menu: "menu-dugmesi", asistan: "asistan-dugmesi" };

/** Alt çubuktaki düğmeler ile açtıkları pencereler arasındaki bağ (MobilKabuk sağlar). */
export const MenuDenetimi = createContext<{ panel: AltPanel | null; degistir: (p: AltPanel) => void; kapat: () => void }>({
  panel: null, degistir: () => undefined, kapat: () => undefined,
});

/** Alt çubuğun hemen üstünde, onunla aynı genişlikte duran pencere (lg altı). */
export const ALT_PENCERE =
  "max-lg:fixed max-lg:inset-x-3 max-lg:top-auto max-lg:bottom-[calc(max(10px,env(safe-area-inset-bottom))+76px)] max-lg:z-[28] max-lg:mx-auto max-lg:max-w-[480px] max-lg:rounded-[28px]";
export const ALT_PENCERE_GOLGESI = "max-lg:shadow-[0_0_0_1px_var(--edge),0_16px_40px_-12px_rgba(23,24,26,.4)]";
