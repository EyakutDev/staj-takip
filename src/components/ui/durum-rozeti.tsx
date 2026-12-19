import { DURUM_BILGISI } from "@/lib/domain/durum";
import type { BasvuruDurumu } from "@/lib/domain/types";
import { Rozet } from ".";

export function DurumRozeti({ durum }: { durum: BasvuruDurumu }) {
  const b = DURUM_BILGISI[durum];
  return <Rozet ton={b.ton}>{b.etiket}</Rozet>;
}
