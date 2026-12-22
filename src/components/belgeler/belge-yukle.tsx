"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { belgeBicimi, type YuklenebilenBelgeTuru } from "@/lib/belgeler/dosya";

export function BelgeYukle({ basvuruId, tur, ad }: { basvuruId: string; tur: YuklenebilenBelgeTuru; ad: string }) {
  const router = useRouter();
  const [bekliyor, setBekliyor] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState("");
  const { mime, uzanti, sinirMb } = belgeBicimi(tur);

  async function yukle(dosya: File) {
    setHata("");
    setMesaj("");
    if (dosya.size > sinirMb * 1024 * 1024) {
      setHata(`Dosya en fazla ${sinirMb} MB olabilir.`);
      return;
    }
    setBekliyor(true);
    try {
      const yanit = await fetch(`/api/belgeler?${new URLSearchParams({ basvuru: basvuruId, tur })}`, {
        method: "POST",
        headers: { "Content-Type": mime, "X-Dosya-Adi": encodeURIComponent(dosya.name) },
        body: dosya,
      });
      const sonuc = await yanit.json();
      if (!yanit.ok) {
        setHata(sonuc.hata ?? "Dosya kaydedilemedi.");
        return;
      }
      setMesaj(`Sürüm ${sonuc.surum} kaydedildi.`);
      router.refresh();
    } catch {
      setHata("Dosya yüklenemedi. Bağlantını kontrol edip tekrar dene.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <div aria-busy={bekliyor} className="mt-2">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-signal shadow-edge-in focus-within:ring-2 focus-within:ring-signal has-disabled:cursor-wait">
        <Upload className="size-3.5" aria-hidden="true" /> {bekliyor ? "Yükleniyor…" : "Dosya seç"}
        <input type="file" aria-label={`${ad} yükle`} accept={`${uzanti},${mime}`} className="sr-only" disabled={bekliyor}
          onChange={(e) => {
            const dosya = e.currentTarget.files?.[0];
            e.currentTarget.value = "";
            if (dosya) void yukle(dosya);
          }} />
      </label>
      <span className="ml-2 inline-block text-xs text-ink-5">{uzanti.slice(1).toUpperCase()} · en fazla {sinirMb} MB</span>
      {hata && <p role="alert" className="mt-1 text-[13px] text-ember">{hata}</p>}
      {mesaj && <p role="status" className="mt-1 text-[13px] text-ok">{mesaj}</p>}
    </div>
  );
}
