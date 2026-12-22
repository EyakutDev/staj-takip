"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { belgeBicimi, type YuklenebilenBelgeTuru } from "@/lib/belgeler/dosya";
import { SayfaDuzeni } from "./sayfa-duzeni";

/**
 * Belge yükleme. `fotograflar` açıksa (staj defteri) sayfa fotoğrafları da seçilebilir: sıraya
 * konur, telefonda tek PDF yapılır ve PDF olarak yüklenir.
 */
export function BelgeYukle({ basvuruId, tur, ad, fotograflar }: {
  basvuruId: string;
  tur: YuklenebilenBelgeTuru;
  ad: string;
  fotograflar?: boolean;
}) {
  const router = useRouter();
  const [bekliyor, setBekliyor] = useState(false);
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState("");
  const [sayfalar, setSayfalar] = useState<File[] | null>(null);
  const { mime, uzanti, sinirMb } = belgeBicimi(tur);

  async function yukle(dosya: File): Promise<boolean> {
    setHata("");
    setMesaj("");
    if (dosya.size > sinirMb * 1024 * 1024) {
      setHata(`Dosya en fazla ${sinirMb} MB olabilir.`);
      return false;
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
        return false;
      }
      setMesaj(`Sürüm ${sonuc.surum} kaydedildi.`);
      router.refresh();
      return true;
    } catch {
      setHata("Dosya yüklenemedi. Bağlantını kontrol edip tekrar dene.");
      return false;
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <div aria-busy={bekliyor} className="mt-2">
      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-signal shadow-edge-in focus-within:ring-2 focus-within:ring-signal has-disabled:cursor-wait">
        <Upload className="size-3.5" aria-hidden="true" /> {bekliyor ? "Yükleniyor…" : fotograflar ? "PDF ya da fotoğraf seç" : "Dosya seç"}
        <input type="file" aria-label={`${ad} yükle`} accept={fotograflar ? `${uzanti},${mime},image/*` : `${uzanti},${mime}`}
          multiple={fotograflar} className="sr-only" disabled={bekliyor || Boolean(sayfalar)}
          onChange={(e) => {
            const secilen = [...(e.currentTarget.files ?? [])];
            e.currentTarget.value = "";
            setHata("");
            setMesaj("");
            if (!secilen.length) return;
            const resimler = secilen.filter((f) => f.type.startsWith("image/"));
            if (fotograflar && resimler.length === secilen.length) setSayfalar(resimler);
            else if (secilen.length === 1) void yukle(secilen[0]);
            else setHata(fotograflar ? "Ya tek bir PDF ya da yalnızca sayfa fotoğrafları seç." : "Tek bir dosya seç.");
          }} />
      </label>
      <span className="ml-2 inline-block text-xs text-ink-5">
        {fotograflar ? "Tek PDF ya da sayfaların fotoğrafları" : uzanti.slice(1).toUpperCase()} · en fazla {sinirMb} MB
      </span>
      {sayfalar && <SayfaDuzeni ilk={sayfalar} sinirBayt={sinirMb * 1024 * 1024} yukle={yukle} kapat={() => setSayfalar(null)} />}
      {hata && <p role="alert" className="mt-1 text-[13px] text-ember">{hata}</p>}
      {mesaj && <p role="status" className="mt-1 text-[13px] text-ok">{mesaj}</p>}
    </div>
  );
}
