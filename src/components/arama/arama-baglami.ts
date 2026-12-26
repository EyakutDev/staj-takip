"use client";

import { createContext } from "react";
import type { PanelRolu } from "@/components/layout/yan-menu";

/** Üst çubuktaki aramanın hangi panelde olduğu (MobilKabuk sağlar). */
export const AramaRolu = createContext<PanelRolu | null>(null);

/** Öğrenci aramasındaki "Asistana sor" (SohbetSaglayici sağlar). */
export const AsistanaSor = createContext<{ sor: (soru: string) => void; bekliyor: boolean } | null>(null);
