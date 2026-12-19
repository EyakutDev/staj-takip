"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Palette } from "lucide-react";

export const TEMALAR = [
  { id: "deniz", ad: "Deniz", aciklama: "Açık, ferah, deniz mavisi", renkler: ["#f6f7f9", "#ffffff", "#088ab2"] },
  { id: "gece", ad: "Gece", aciklama: "Koyu mod, camgöbeği vurgu", renkler: ["#0a0f1c", "#111827", "#22d3ee"] },
  { id: "kurumsal", ad: "Kurumsal", aciklama: "Lacivert menü, keskin köşe, serif başlık", renkler: ["#0f2147", "#ffffff", "#1f3f7a"] },
  { id: "kum", ad: "Kum", aciklama: "Sıcak tonlar, yeşil vurgu, yumuşak köşe", renkler: ["#f7f3ec", "#fffdf9", "#237a48"] },
] as const;

export type TemaId = (typeof TEMALAR)[number]["id"];
export const TEMA_ANAHTARI = "staj-tema";

// Tema <html data-tema> üzerinde tutulur; bileşenler onu dış bir kaynak gibi okur.
function temaUygula(id: TemaId) {
  document.documentElement.dataset.tema = id;
  localStorage.setItem(TEMA_ANAHTARI, id);
  window.dispatchEvent(new Event("tema-degisti"));
}

function temaAboneOl(geriCagir: () => void) {
  window.addEventListener("tema-degisti", geriCagir);
  return () => window.removeEventListener("tema-degisti", geriCagir);
}

const mevcutTema = () => (document.documentElement.dataset.tema as TemaId) || "deniz";

export function TemaSecici() {
  const [acik, setAcik] = useState(false);
  const tema = useSyncExternalStore(temaAboneOl, mevcutTema, () => "deniz" as TemaId);
  const kutu = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const kapat = (e: MouseEvent) => {
      if (!kutu.current?.contains(e.target as Node)) setAcik(false);
    };
    document.addEventListener("mousedown", kapat);
    return () => document.removeEventListener("mousedown", kapat);
  }, []);

  const aktif = TEMALAR.find((t) => t.id === tema)!;

  return (
    <div ref={kutu} className="relative">
      <button
        onClick={() => setAcik((a) => !a)}
        className="flex h-9 items-center gap-2 rounded-lg border border-cizgi bg-yuzey px-2.5 text-xs font-medium text-soluk hover:text-metin"
        aria-expanded={acik}
        aria-label="Tema seç"
      >
        <Palette className="size-4" />
        <span className="hidden sm:inline">{aktif.ad}</span>
        <Renkler renkler={aktif.renkler} />
      </button>

      {acik && (
        <div className="absolute right-0 top-11 z-40 w-72 rounded-2xl border border-cizgi bg-yuzey p-2 shadow-xl shadow-black/10">
          <p className="px-2 pb-2 pt-1 text-[11px] font-medium uppercase tracking-wide text-soluk">Tasarım varyasyonu</p>
          {TEMALAR.map((t) => (
            <button
              key={t.id}
              onClick={() => temaUygula(t.id)}
              className={clsx(
                "flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left hover:bg-zemin",
                t.id === tema && "bg-zemin",
              )}
            >
              <Renkler renkler={t.renkler} buyuk />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-metin">{t.ad}</span>
                <span className="block truncate text-xs text-soluk">{t.aciklama}</span>
              </span>
              {t.id === tema && <Check className="size-4 text-vurgu-600" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Renkler({ renkler, buyuk }: { renkler: readonly string[]; buyuk?: boolean }) {
  return (
    <span className="flex -space-x-1">
      {renkler.map((r, i) => (
        <span
          key={i}
          className={clsx("rounded-full ring-1 ring-black/10", buyuk ? "size-5" : "size-3")}
          style={{ background: r }}
        />
      ))}
    </span>
  );
}
