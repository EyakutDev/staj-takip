import { belgeDosyaYolu } from "@/lib/belgeler/dosya";
import type { Belge } from "@/lib/domain/types";

export function BelgeSurumleri({ belge }: { belge?: Belge }) {
  const dosyalar = belge?.surumler.filter((s) => s.dosyaVarMi) ?? [];
  if (!belge || !dosyalar.length) return null;
  return (
    <ul aria-label="Dosya sürümleri" className="mt-1.5 flex flex-wrap gap-2">
      {dosyalar.toReversed().map((s) => (
        <li key={s.surum}>
          <a href={belgeDosyaYolu(belge.id, s.surum)} target="_blank" rel="noreferrer"
            className="text-[13px] font-semibold text-signal hover:underline">
            Sürüm {s.surum}
          </a>
        </li>
      ))}
    </ul>
  );
}
