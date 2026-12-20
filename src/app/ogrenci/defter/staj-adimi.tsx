"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Buton } from "@/components/ui";
import type { StajAdimi } from "@/lib/basvuru/staj-asamasi-plani";

const ETIKET: Record<StajAdimi, { dugme: string; suruyor: string }> = {
  "staj-baslat": { dugme: "Staja başladım", suruyor: "Kaydediliyor…" },
  "defter-teslim": { dugme: "Defteri komisyona teslim et", suruyor: "Teslim ediliyor…" },
};

/**
 * Staj aşaması düğmesi. Sunucu kuralı yeniden denetler; 409'da (başka sekmede değişmiş) sayfa
 * yenilenir. `engel` varsa düğme kapalıdır ve nedeni yazılır; `uyari` engellemez.
 */
export function StajAdimDugmesi({ basvuruId, adim, engel, uyari }: {
  basvuruId: string;
  adim: StajAdimi;
  engel?: string | null;
  uyari?: string | null;
}) {
  const router = useRouter();
  const [suruyor, setSuruyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  async function uygula() {
    setSuruyor(true);
    setHata(null);
    try {
      const yanit = await fetch(`/api/basvurular/${encodeURIComponent(basvuruId)}/staj`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adim }),
      });
      if (yanit.ok || yanit.status === 409) {
        router.refresh();
        if (yanit.ok) return;
      }
      const govde: unknown = await yanit.json().catch(() => null);
      const mesaj = govde && typeof govde === "object" && "hata" in govde && typeof govde.hata === "string" ? govde.hata : null;
      setHata(mesaj ?? "İşlem yapılamadı. Tekrar dene.");
    } catch {
      setHata("Bağlantı kurulamadı. Tekrar dene.");
    } finally {
      setSuruyor(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {uyari && <p className="rounded-xl bg-amber-bg px-3 py-2 text-[13px] text-amber">{uyari}</p>}
      <Buton varyant="sig" onClick={uygula} disabled={suruyor || Boolean(engel)} className="w-fit">
        {suruyor ? ETIKET[adim].suruyor : ETIKET[adim].dugme} <ArrowRight className="size-4" aria-hidden="true" />
      </Buton>
      {engel && <p className="text-[13px] text-ink-5">{engel}</p>}
      {hata && <p role="alert" className="text-[13px] text-ember">{hata}</p>}
    </div>
  );
}
