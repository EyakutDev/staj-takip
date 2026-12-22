"use client";

import { createContext } from "react";

/** Alt çubuktaki "Menü" düğmesinin kenar çekmecesini açması için (MobilKabuk sağlar). */
export const MenuDenetimi = createContext<{ ac: () => void; acik: boolean }>({ ac: () => undefined, acik: false });

/** Alt çubuktaki menü düğmesinin kimliği: çekmece kapanınca odak buraya döner. */
export const MENU_DUGMESI = "menu-dugmesi";
