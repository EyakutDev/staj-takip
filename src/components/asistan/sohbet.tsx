"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, BadgeCheck, FileText, Forward } from "lucide-react";
import { sahteYanitlayici, type AsistanYaniti } from "@/lib/asistan/yanitlayici";

/*
 * Staj asistanı sohbetinin ortak parçaları (K · Canlı). Ana sayfa kartı, sağ alttaki küçük
 * pencere ve ileride asistan sayfası aynı parçaları kullanır.
 */

export type Mesaj = { kimden: "ogrenci"; metin: string } | { kimden: "asistan"; yanit: AsistanYaniti };

export function useSohbet(baslangic: Mesaj[] = []) {
  const [mesajlar, setMesajlar] = useState<Mesaj[]>(baslangic);
  const [bekliyor, setBekliyor] = useState(false);

  async function sor(soru: string) {
    if (!soru.trim() || bekliyor) return;
    setMesajlar((m) => [...m, { kimden: "ogrenci", metin: soru }]);
    setBekliyor(true);
    const yanit = await sahteYanitlayici.yanitla(soru);
    setMesajlar((m) => [...m, { kimden: "asistan", yanit }]);
    setBekliyor(false);
  }

  return { mesajlar, bekliyor, sor };
}

/** Mesajlar; yeni mesajda en alta kayar. */
export function MesajListesi({ mesajlar, bekliyor, className }: { mesajlar: Mesaj[]; bekliyor: boolean; className?: string }) {
  const altRef = useRef<HTMLDivElement>(null);
  const ilk = useRef(true);
  useEffect(() => {
    // İlk çizimde sayfayı kaydırma; yalnızca yeni mesajda.
    if (ilk.current) {
      ilk.current = false;
      return;
    }
    altRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [mesajlar, bekliyor]);

  return (
    <div className={clsx("flex flex-col gap-2", className)}>
      {mesajlar.map((m, i) =>
        m.kimden === "ogrenci" ? (
          <div
            key={i}
            className="max-w-[88%] self-end rounded-[20px] rounded-br-md bg-ink px-3.5 py-2.5 text-[13.5px] text-white"
          >
            {m.metin}
          </div>
        ) : (
          <AsistanBalonu key={i} yanit={m.yanit} />
        ),
      )}
      {bekliyor && (
        <div className="flex w-16 gap-1 rounded-[20px] rounded-bl-md bg-surface px-3.5 py-3" aria-label="Yanıt yazılıyor">
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 animate-bounce rounded-full bg-ink-5" style={{ animationDelay: `${i * 120}ms` }} />
          ))}
        </div>
      )}
      <div ref={altRef} />
    </div>
  );
}

export function AsistanBalonu({ yanit }: { yanit: AsistanYaniti }) {
  const aktarildi = yanit.tur === "YETKILIYE_AKTARILDI";
  return (
    <div
      className={clsx(
        "max-w-[88%] rounded-[20px] rounded-bl-md px-3.5 py-2.5 text-[13.5px]",
        aktarildi ? "bg-amber-bg text-ink-2" : "bg-surface",
      )}
    >
      {aktarildi && (
        <p className="mb-1 flex items-center gap-1 text-xs font-semibold text-amber">
          <Forward className="size-3.5" /> Komisyona aktarıldı
        </p>
      )}
      <p>{yanit.metin}</p>
      {yanit.tur === "YANIT" && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {yanit.kaynaklar.map((k, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 rounded-full bg-card px-2 py-0.5 text-[11.5px] text-signal shadow-edge"
            >
              <FileText className="size-3" />
              {k.baslik}
              {k.madde && ` · ${k.madde}`}
            </span>
          ))}
          {yanit.dogrulandi && (
            <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ok">
              <BadgeCheck className="size-3" /> Komisyon onaylı
            </span>
          )}
        </div>
      )}
    </div>
  );
}

/** Öneri soruları. */
export function Oneriler({ sorular, sor }: { sorular: string[]; sor: (s: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {sorular.map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => sor(s)}
          className="rounded-full px-3 py-1 text-[12.5px] text-ink-3 shadow-edge-in hover:bg-surface hover:text-ink"
        >
          {s}
        </button>
      ))}
    </div>
  );
}

/** Yazma kutusu: yuvarlak, sağda siyah gönder düğmesi. */
export function SoruKutusu({ sor, bekliyor }: { sor: (s: string) => void; bekliyor: boolean }) {
  const [girdi, setGirdi] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        sor(girdi);
        setGirdi("");
      }}
      className="flex h-[50px] items-center rounded-full bg-surface pl-[18px] pr-1.5 focus-within:shadow-[inset_0_0_0_2px_var(--ink)]"
    >
      <input
        value={girdi}
        onChange={(e) => setGirdi(e.target.value)}
        placeholder="Bir şey sor…"
        aria-label="Asistana sor"
        className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-ink-5"
      />
      <button
        disabled={!girdi.trim() || bekliyor}
        className="grid size-[38px] place-items-center rounded-full bg-ink text-white disabled:opacity-40"
        aria-label="Gönder"
      >
        <ArrowUp className="size-4" />
      </button>
    </form>
  );
}
