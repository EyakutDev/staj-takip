"use client";

import clsx from "clsx";
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Bell } from "lucide-react";
import type { Bildirim } from "@/lib/domain/types";

type Durum = { bildirimler: Bildirim[]; okunmamis: number } | null;

const zamanYaz = (iso: string) =>
  new Date(`${iso}Z`).toLocaleString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" });

/**
 * Başlık çubuğundaki zil. Bildirimler istemcide `/api/bildirimler`'den okunur (zil hem sunucu hem
 * istemci sayfalarında kullanılıyor). Açılınca hepsi okundu yapılır; açıkken okunmamışlar vurgulu
 * kalır. Oturum yoksa yalnızca simge görünür.
 */
export function BildirimZili() {
  const [durum, setDurum] = useState<Durum>(null);
  const [acik, setAcik] = useState(false);
  const [yeniler, setYeniler] = useState<Set<string>>(new Set());
  const kutu = useRef<HTMLDivElement>(null);
  const dugme = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  const yukle = useCallback(async () => {
    try {
      const yanit = await fetch("/api/bildirimler", { cache: "no-store" });
      if (yanit.ok) setDurum(await yanit.json());
    } catch {
      // Ağ hatasında zil sessiz kalır.
    }
  }, []);

  useEffect(() => {
    // Sayfa açılınca ve sekmeye dönülünce güncellenir.
    const ilk = window.setTimeout(yukle, 0);
    const odak = () => { if (document.visibilityState === "visible") void yukle(); };
    document.addEventListener("visibilitychange", odak);
    return () => {
      window.clearTimeout(ilk);
      document.removeEventListener("visibilitychange", odak);
    };
  }, [yukle]);

  useEffect(() => {
    if (!acik) return;
    const disari = (e: PointerEvent) => { if (!kutu.current?.contains(e.target as Node)) setAcik(false); };
    const tus = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setAcik(false); dugme.current?.focus(); }
    };
    document.addEventListener("pointerdown", disari);
    document.addEventListener("keydown", tus);
    return () => {
      document.removeEventListener("pointerdown", disari);
      document.removeEventListener("keydown", tus);
    };
  }, [acik]);

  function ac() {
    if (acik) { setAcik(false); return; }
    setAcik(true);
    if (!durum?.okunmamis) { setYeniler(new Set()); return; }
    setYeniler(new Set(durum.bildirimler.filter((b) => !b.okundu).map((b) => b.id)));
    setDurum({ bildirimler: durum.bildirimler.map((b) => ({ ...b, okundu: true })), okunmamis: 0 });
    void fetch("/api/bildirimler", { method: "POST" }).catch(() => undefined);
  }

  const okunmamis = durum?.okunmamis ?? 0;

  return (
    <div ref={kutu} className="relative">
      <button
        ref={dugme}
        type="button"
        onClick={ac}
        className="relative grid size-10 place-items-center rounded-full bg-card text-ink-3 shadow-edge hover:text-ink"
        aria-label={okunmamis ? `Bildirimler, ${okunmamis} okunmamış` : "Bildirimler"}
        aria-expanded={acik}
        aria-controls={panelId}
      >
        <Bell className="size-[18px]" />
        {okunmamis > 0 && <i className="absolute right-2.5 top-[9px] size-2 rounded-full border-2 border-white bg-ember" />}
      </button>
      {acik && (
        <div id={panelId} role="region" aria-label="Bildirimler"
          className="absolute right-0 top-12 z-30 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[22px] bg-card shadow-[0_0_0_1px_var(--edge),0_18px_40px_-18px_rgba(20,20,40,.35)]">
          <div className="border-b border-edge px-4 py-3 text-sm font-semibold">Bildirimler</div>
          {!durum ? (
            <p className="px-4 py-5 text-[13px] text-ink-5">Bildirimler yüklenemedi.</p>
          ) : durum.bildirimler.length === 0 ? (
            <p className="px-4 py-5 text-[13px] text-ink-5">Henüz bildirimin yok.</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto">
              {durum.bildirimler.map((b) => {
                const icerik = (
                  <>
                    <span className="flex items-start gap-2">
                      {yeniler.has(b.id) && <i className="mt-1.5 size-2 shrink-0 rounded-full bg-signal" aria-label="yeni" />}
                      <span className="font-semibold">{b.baslik}</span>
                    </span>
                    <span className="mt-0.5 block text-[13px] text-ink-3 wrap-anywhere">{b.metin}</span>
                    <span className="mt-1 block font-mono text-[11.5px] text-ink-5">{zamanYaz(b.tarih)}</span>
                  </>
                );
                const sinif = clsx("block px-4 py-3", yeniler.has(b.id) && "bg-signal-bg/50");
                return (
                  <li key={b.id} className="border-b border-edge last:border-0">
                    {b.baglanti
                      ? <Link href={b.baglanti} onClick={() => setAcik(false)} className={clsx(sinif, "hover:bg-surface")}>{icerik}</Link>
                      : <div className={sinif}>{icerik}</div>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
