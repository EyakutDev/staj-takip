import { DURUM_BILGISI } from "@/lib/domain/durum";
import type { BasvuruDurumu, Belge } from "@/lib/domain/types";
import { Rozet, type ChipTonu } from ".";

export const BELGE_CHIP: Record<Belge["durum"], { ton: ChipTonu; metin: string }> = {
  YUKLENMEDI: { ton: "n", metin: "Yüklenmedi" },
  INCELEMEDE: { ton: "sig", metin: "İncelemede" },
  KABUL: { ton: "ok", metin: "Tamam" },
  DUZELTME: { ton: "emb", metin: "Düzeltilecek" },
};

export function DurumRozeti({ durum }: { durum: BasvuruDurumu }) {
  const b = DURUM_BILGISI[durum];
  return <Rozet ton={b.ton}>{b.etiket}</Rozet>;
}
