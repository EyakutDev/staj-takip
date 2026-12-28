"use client";

import { useRef, useState } from "react";
import { ImagePlus, LoaderCircle, X } from "lucide-react";
import { fotografiKucult } from "@/lib/gunluk/kucult";
import { GUNLUK_FOTO_SAYISI } from "@/lib/gunluk/plan";

export interface Foto {
  id: string;
  en: number;
  boy: number;
}

/**
 * Bir günün fotoğrafları: küçük resimler, ekleme ve silme. Fotoğraflar telefonda küçültülür,
 * sırayla yüklenir; sınır (gün başına 5) sunucuda da denetlenir.
 */
export function GunlukFotograflari({ basvuruId, gun, fotolar, yazilir, degisti }: {
  basvuruId: string;
  gun: string;
  fotolar: Foto[];
  yazilir: boolean;
  degisti: (fotolar: Foto[]) => void;
}) {
  const girdi = useRef<HTMLInputElement>(null);
  const [yukleniyor, setYukleniyor] = useState(0);
  const [hata, setHata] = useState("");
  const [bilgi, setBilgi] = useState("");
  const [buyuk, setBuyuk] = useState<Foto | null>(null);
  const adres = `/api/basvurular/${encodeURIComponent(basvuruId)}/gunluk/fotograf`;
  const kalan = GUNLUK_FOTO_SAYISI - fotolar.length;

  async function ekle(dosyalar: File[]) {
    setHata("");
    setBilgi("");
    const secilen = dosyalar.slice(0, kalan);
    if (dosyalar.length > kalan) setBilgi(`Bir güne en fazla ${GUNLUK_FOTO_SAYISI} fotoğraf eklenebilir; ilk ${kalan} tanesi ekleniyor.`);
    let liste = fotolar;
    for (const [i, dosya] of secilen.entries()) {
      setYukleniyor(secilen.length - i);
      try {
        const jpeg = await fotografiKucult(dosya);
        const yanit = await fetch(`${adres}?gun=${gun}`, { method: "POST", headers: { "Content-Type": "image/jpeg" }, body: jpeg });
        const govde = await yanit.json().catch(() => null) as (Foto & { hata?: string }) | null;
        if (!yanit.ok || !govde?.id) throw new Error(govde?.hata ?? "Fotoğraf eklenemedi. Tekrar dene.");
        liste = [...liste, { id: govde.id, en: govde.en, boy: govde.boy }];
        degisti(liste);
      } catch (e) {
        setHata(e instanceof TypeError ? "Bağlantı kurulamadı. Tekrar dene." : e instanceof Error ? e.message : "Fotoğraf eklenemedi.");
        break;
      }
    }
    setYukleniyor(0);
  }

  async function sil(f: Foto) {
    setHata("");
    const once = fotolar;
    degisti(fotolar.filter((x) => x.id !== f.id));
    try {
      const yanit = await fetch(`${adres}/${f.id}`, { method: "DELETE" });
      if (!yanit.ok) throw new Error(((await yanit.json().catch(() => null)) as { hata?: string } | null)?.hata ?? "Silinemedi.");
    } catch (e) {
      degisti(once);
      setHata(e instanceof TypeError ? "Bağlantı kurulamadı. Tekrar dene." : e instanceof Error ? e.message : "Silinemedi.");
    }
  }

  if (!yazilir && fotolar.length === 0) return null;
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {fotolar.map((f) => (
          <div key={f.id} className="relative">
            <button type="button" onClick={() => setBuyuk(f)} aria-label="Fotoğrafı büyüt"
              className="block size-[76px] overflow-hidden rounded-xl bg-surface shadow-edge sm:size-[88px]">
              {/* eslint-disable-next-line @next/next/no-img-element -- oturumlu, önbelleğe alınmayan kişisel dosya */}
              <img src={`${adres}/${f.id}`} alt="" loading="lazy" className="size-full object-cover" />
            </button>
            {yazilir && (
              <button type="button" onClick={() => sil(f)} aria-label="Fotoğrafı sil"
                className="absolute -right-1.5 -top-1.5 grid size-7 place-items-center rounded-full bg-ink text-white shadow-edge">
                <X className="size-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        ))}
        {yazilir && kalan > 0 && (
          <button type="button" onClick={() => girdi.current?.click()} disabled={yukleniyor > 0}
            className="grid size-[76px] place-items-center rounded-xl text-[12px] font-medium text-ink-3 shadow-edge hover:bg-surface disabled:cursor-wait sm:size-[88px]">
            <span className="flex flex-col items-center gap-1">
              {yukleniyor > 0
                ? <><LoaderCircle className="size-5 animate-spin" aria-hidden="true" /> Ekleniyor</>
                : <><ImagePlus className="size-5" aria-hidden="true" /> Fotoğraf</>}
            </span>
          </button>
        )}
      </div>
      {yazilir && (
        <input ref={girdi} type="file" accept="image/*" multiple hidden
          onChange={(e) => { const d = [...(e.target.files ?? [])]; e.target.value = ""; if (d.length) void ekle(d); }} />
      )}
      {yazilir && fotolar.length === 0 && !hata && !bilgi && (
        <p className="mt-1.5 text-[12px] text-ink-5">İş yerinin izin verdiği fotoğrafları ekle. Konum bilgisi silinir.</p>
      )}
      {bilgi && !hata && <p role="status" className="mt-1.5 text-[13px] text-ink-3">{bilgi}</p>}
      {hata && <p role="alert" className="mt-1.5 text-[13px] text-ember">{hata}</p>}

      {buyuk && (
        <div role="dialog" aria-label="Fotoğraf" onClick={() => setBuyuk(null)}
          className="fixed inset-0 z-50 grid place-items-center bg-ink/80 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- oturumlu kişisel dosya */}
          <img src={`${adres}/${buyuk.id}`} alt="" className="max-h-[calc(100dvh-2rem)] max-w-full rounded-xl object-contain" />
          <button type="button" aria-label="Kapat" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-card text-ink">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
