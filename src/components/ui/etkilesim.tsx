"use client";

import clsx from "clsx";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRight, Check, TriangleAlert } from "lucide-react";

/**
 * Kaydırarak onayla: geri alınamayan işlemler için (UYGULAMA_PLANI 1, "Bileşenler").
 * Tutamaç sona kadar sürüklenince `onayla` çağrılır; yarıda bırakılırsa geri döner.
 * Klavye: tutamaç odaktayken Enter ya da sağ ok (bilerek yapılan tek tuş).
 */
export function KaydirarakOnayla({
  etiket,
  onayla,
  devreDisi,
}: {
  etiket: ReactNode;
  onayla: () => void;
  devreDisi?: boolean;
}) {
  const ray = useRef<HTMLDivElement>(null);
  const tutamac = useRef<HTMLButtonElement>(null);
  /** Sürükleme başlangıcı; olay işleyicilerinde okunur (çizimde değil). */
  const surukleme = useRef<{ x: number; konum: number; sinir: number; son: number } | null>(null);
  const [konum, setKonum] = useState(0);
  const [bitti, setBitti] = useState(false);
  const [surukleniyor, setSurukleniyor] = useState(false);
  const [sinir, setSinir] = useState(1);
  const TUTAMAC = 52;

  const enCok = () => Math.max(1, (ray.current?.clientWidth ?? 0) - TUTAMAC - 8);

  function tamamla() {
    const s = enCok();
    setSinir(s);
    setKonum(s);
    setBitti(true);
    onayla();
  }

  return (
    <div
      ref={ray}
      className={clsx(
        "relative h-[62px] touch-none select-none overflow-hidden rounded-full bg-surface shadow-edge-in",
        devreDisi && "opacity-50",
      )}
      // Basış rayda yakalanır: tutamaç geri dönerken bile (geçiş sürerken) tutulabilsin.
      onPointerDown={(e) => {
        if (devreDisi || bitti || !ray.current || !tutamac.current) return;
        const r = ray.current.getBoundingClientRect();
        const t = tutamac.current.getBoundingClientRect();
        if (e.clientX > t.right + 12) return;
        const gorunen = Math.max(0, t.left - r.left - 4);
        e.currentTarget.setPointerCapture(e.pointerId);
        surukleme.current = { x: e.clientX, konum: gorunen, sinir: enCok(), son: gorunen };
        setSinir(surukleme.current.sinir);
        setKonum(gorunen);
        setSurukleniyor(true);
      }}
      onPointerMove={(e) => {
        const s = surukleme.current;
        if (!s) return;
        s.son = Math.min(s.sinir, Math.max(0, s.konum + e.clientX - s.x));
        setKonum(s.son);
      }}
      onPointerUp={() => {
        const s = surukleme.current;
        if (!s) return;
        surukleme.current = null;
        setSurukleniyor(false);
        if (s.son >= s.sinir - 6) tamamla();
        else setKonum(0);
      }}
      onPointerCancel={() => {
        surukleme.current = null;
        setSurukleniyor(false);
        setKonum(0);
      }}
    >
      <div
        className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-transparent to-signal-bg"
        style={{ width: konum + TUTAMAC + 4 }}
      />
      <div className="absolute inset-0 grid place-items-center pl-16 pr-4 text-center text-[13px] leading-tight sm:text-[14px] font-semibold text-ink-3">
        {bitti ? "Gönderildi" : etiket}
      </div>
      <button
        ref={tutamac}
        type="button"
        role="slider"
        aria-label="Kaydırarak onayla"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((konum / sinir) * 100)}
        disabled={devreDisi || bitti}
        className={clsx(
          "absolute left-1 top-[5px] grid size-[52px] place-items-center rounded-full text-white shadow-sig",
          bitti ? "bg-ok" : "bg-signal",
          !surukleniyor && "transition-transform duration-300",
          !devreDisi && !bitti && "cursor-grab active:cursor-grabbing",
        )}
        style={{ transform: `translateX(${konum}px)` }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === "ArrowRight") {
            e.preventDefault();
            tamamla();
          }
        }}
      >
        {bitti ? <Check className="size-5" /> : <ArrowRight className="size-5" />}
      </button>
    </div>
  );
}

export interface ToastIcerik {
  baslik: string;
  alt?: string;
  /** İşlem başarısız oldu: onay işareti yerine uyarı gösterilir. */
  hata?: boolean;
}

/** Sağ altta kısa bildirim; birkaç saniye sonra kendiliğinden kapanır. */
export function Toast({ icerik, kapat, sure = 4500 }: { icerik: ToastIcerik | null; kapat: () => void; sure?: number }) {
  useEffect(() => {
    if (!icerik) return;
    const t = setTimeout(kapat, sure);
    return () => clearTimeout(t);
  }, [icerik, kapat, sure]);

  if (!icerik) return null;
  return (
    <div
      role={icerik.hata ? "alert" : "status"}
      className="fixed bottom-6 right-4 z-50 max-lg:bottom-[calc(max(10px,env(safe-area-inset-bottom))+84px)] flex w-[min(340px,calc(100vw-2rem))] sm:right-6 items-start gap-3 rounded-[22px] bg-card px-4 py-3.5 shadow-[0_0_0_1px_var(--edge),0_18px_40px_-18px_rgba(23,24,26,.35)]"
    >
      <span className={clsx("grid size-8 shrink-0 place-items-center rounded-full", icerik.hata ? "bg-ember-bg text-ember" : "bg-ok-bg text-ok")}>
        {icerik.hata ? <TriangleAlert className="size-4" strokeWidth={2.4} /> : <Check className="size-4" strokeWidth={2.6} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{icerik.baslik}</p>
        {icerik.alt && <p className="text-[13px] text-ink-5">{icerik.alt}</p>}
      </div>
      <span className="text-xs text-ink-5">şimdi</span>
    </div>
  );
}

/** Açma/kapama anahtarı; etiket ve isteğe bağlı küçük açıklamayla. */
export function Anahtar({
  acik,
  degistir,
  etiket,
  aciklama,
}: {
  acik: boolean;
  degistir: (acik: boolean) => void;
  etiket: ReactNode;
  aciklama?: ReactNode;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={acik}
        onClick={() => degistir(!acik)}
        className={clsx("relative mt-px h-5 w-[34px] shrink-0 rounded-full transition", acik ? "bg-ok" : "bg-ink/15")}
      >
        <span
          className={clsx(
            "absolute top-[3px] size-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,.25)] transition-all",
            acik ? "left-[17px]" : "left-[3px]",
          )}
        />
      </button>
      <span className="min-w-0">
        <span className="block text-sm">{etiket}</span>
        {aciklama && <span className="mt-0.5 block text-xs text-ink-5">{aciklama}</span>}
      </span>
    </label>
  );
}
