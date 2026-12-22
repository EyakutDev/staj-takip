import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import { CheckCircle2, CircleAlert, CircleHelp, CircleX, Search } from "lucide-react";
import { BildirimZili } from "@/components/bildirim/bildirim-zili";
import type { Ton } from "@/lib/domain/durum";
import type { KontrolSonucu } from "@/lib/domain/types";

/*
 * K · Canlı ortak bileşenleri (docs/UYGULAMA_PLANI.md → 1, "Bileşenler").
 * Gölge yok; ayrım 1px edge çerçevesiyle. Buton, rozet ve menü öğeleri tam yuvarlak.
 */

/** Pane: beyaz, 26px köşe, 1px edge. */
export function Panel({ className, ...p }: ComponentProps<"section">) {
  return <section className={clsx("min-h-0 overflow-hidden rounded-pane bg-card shadow-edge", className)} {...p} />;
}

/** Panel başlığı: solda başlık, sağda gri not ya da eylem. */
export function PanelBaslik({ baslik, sag, className }: { baslik: ReactNode; sag?: ReactNode; className?: string }) {
  return (
    <div className={clsx("flex items-center gap-2.5 px-[22px] pb-2.5 pt-[18px]", className)}>
      <h3 className="text-[15px] font-semibold">{baslik}</h3>
      {sag && <div className="ml-auto text-[13px] text-ink-5">{sag}</div>}
    </div>
  );
}

/** Geriye dönük: eski ekranlar Kart/KartBaslik kullanıyor. */
export function Kart({ className, ...p }: ComponentProps<"div">) {
  return <div className={clsx("overflow-hidden rounded-pane bg-card shadow-edge", className)} {...p} />;
}

export function KartBaslik({ baslik, aciklama, sag }: { baslik: string; aciklama?: string; sag?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 px-[22px] pb-2.5 pt-[18px]">
      <div>
        <h2 className="text-[15px] font-semibold">{baslik}</h2>
        {aciklama && <p className="mt-0.5 text-[13px] text-ink-5">{aciklama}</p>}
      </div>
      {sag}
    </div>
  );
}

export type ChipTonu = "ok" | "amb" | "emb" | "sig" | "n";

const CHIP_SINIF: Record<ChipTonu, string> = {
  ok: "bg-ok-bg text-ok",
  amb: "bg-amber-bg text-amber",
  emb: "bg-ember-bg text-ember",
  sig: "bg-signal-bg text-signal",
  n: "bg-surface text-ink-3",
};

/** Chip / rozet: c-ok, c-amb, c-emb, c-sig, c-n. */
export function Chip({ ton = "n", className, children }: { ton?: ChipTonu; className?: string; children: ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-[11px] py-1 text-[12.5px] font-medium",
        CHIP_SINIF[ton],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Durum makinesindeki tonların K karşılığı. Okunamadı (mor) mavi gösterilir: eksikten ayrı (KARARLAR 3). */
export const TON_CHIP: Record<Ton, ChipTonu> = {
  gri: "n",
  mavi: "sig",
  turuncu: "amb",
  yesil: "ok",
  mor: "sig",
  kirmizi: "emb",
};

/** Geriye dönük: Ton ile çalışan rozet. */
export function Rozet({ ton = "gri", children }: { ton?: Ton; children: ReactNode; nokta?: boolean }) {
  return <Chip ton={TON_CHIP[ton]}>{children}</Chip>;
}

type Varyant = "ink" | "sig" | "beyaz" | "hayalet" | "tehlike" | "birincil" | "ikincil";

const BUTON_SINIF: Record<Varyant, string> = {
  ink: "bg-ink text-white hover:bg-ink-2",
  sig: "bg-signal text-white shadow-sig hover:brightness-110",
  beyaz: "bg-card text-ink shadow-edge-in hover:bg-surface",
  hayalet: "text-ink-3 hover:bg-surface hover:text-ink",
  tehlike: "bg-ember-bg text-ember hover:brightness-95",
  // Eski adlar
  birincil: "bg-ink text-white hover:bg-ink-2",
  ikincil: "bg-card text-ink shadow-edge-in hover:bg-surface",
};

/** Buton: ink (siyah, birincil), sig (mavi), beyaz (varsayılan). */
export function Buton({
  varyant = "beyaz",
  boyut = "orta",
  className,
  ...p
}: ComponentProps<"button"> & { varyant?: Varyant; boyut?: "kucuk" | "orta" }) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-50",
        boyut === "kucuk" ? "h-8 px-3.5 text-[13px]" : "h-[42px] px-[18px] text-sm",
        BUTON_SINIF[varyant],
        className,
      )}
      {...p}
    />
  );
}

/** Klavye kısayolu etiketi. */
export function Kbd({ children, koyu }: { children: ReactNode; koyu?: boolean }) {
  return (
    <kbd
      className={clsx(
        "rounded-md px-1.5 py-px font-mono text-[11px] font-medium",
        koyu ? "bg-white/15 text-white/75" : "bg-surface text-ink-3",
      )}
    >
      {children}
    </kbd>
  );
}

/** Segment seçici: Ücretli/Ücretsiz, Hafta/Ay, filtreler. */
export function Segment<T extends string>({
  secenekler,
  deger,
  degistir,
  koyu = true,
  className,
}: {
  secenekler: readonly { deger: T; etiket: ReactNode }[];
  deger: T;
  degistir: (d: T) => void;
  /** Seçili segment siyah (varsayılan) ya da beyaz. */
  koyu?: boolean;
  className?: string;
}) {
  return (
    <div role="radiogroup" className={clsx("flex gap-1 rounded-full bg-surface p-1", className)}>
      {secenekler.map((s) => {
        const secili = s.deger === deger;
        return (
          <button
            key={s.deger}
            type="button"
            role="radio"
            aria-checked={secili}
            onClick={() => degistir(s.deger)}
            className={clsx(
              "flex-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition",
              secili
                ? koyu
                  ? "bg-ink text-white shadow-[0_6px_14px_-8px_rgba(23,24,26,.6)]"
                  : "bg-card text-ink shadow-edge"
                : "text-ink-3 hover:text-ink",
            )}
          >
            {s.etiket}
          </button>
        );
      })}
    </div>
  );
}

/** Etiketli girdi: etiket üstte küçük; odakta 2px siyah çerçeve. */
export function EtiketliGirdi({
  etiket,
  dogru,
  className,
  ...p
}: ComponentProps<"input"> & { etiket: string; dogru?: boolean }) {
  return (
    <label
      className={clsx(
        "group relative block h-14 rounded-[18px] bg-card px-4 pt-6 shadow-edge-in focus-within:shadow-[inset_0_0_0_2px_var(--ink)]",
        className,
      )}
    >
      <span className="absolute left-4 top-2 text-xs font-medium text-ink-5 group-focus-within:text-ink">{etiket}</span>
      <input className="w-full bg-transparent text-[15px] outline-none" {...p} />
      {dogru && (
        <span className="absolute right-3.5 top-[18px] grid size-5 place-items-center rounded-full bg-ok text-white">
          <svg viewBox="0 0 24 24" className="size-[11px]" fill="none" stroke="currentColor" strokeWidth={3}>
            <path d="M5 12l5 5 9-10" />
          </svg>
        </span>
      )}
    </label>
  );
}

const SONUC_RENK: Record<KontrolSonucu, string> = {
  TAMAM: "bg-ok",
  UYARI: "bg-amber",
  OKUNAMADI: "bg-signal",
  EKSIK: "bg-ember",
};

/** Madde çubuğu (meter): her madde bir parça; yeşil doğru, sarı belirsiz, kırmızı yanlış. */
export function MaddeCubugu({
  sonuclar,
  kalin = false,
  className,
}: {
  sonuclar: KontrolSonucu[];
  kalin?: boolean;
  className?: string;
}) {
  return (
    <div
      className={clsx("flex overflow-hidden", kalin ? "h-3 gap-[3px] rounded-md" : "h-1.5 gap-0.5 rounded-sm", className)}
      aria-label={`${sonuclar.filter((s) => s === "TAMAM").length} / ${sonuclar.length} madde doğru`}
    >
      {sonuclar.map((s, i) => (
        <i key={i} className={clsx("block h-full flex-1", kalin && "rounded-[3px]", SONUC_RENK[s])} />
      ))}
    </div>
  );
}

const AVATAR_RENK = ["#dfe3ff", "#fde2d4", "#d9f0e1", "#fbefc8", "#e6e5e1", "#d6ecf5"];

/** Baş harfli yuvarlak avatar; renk addan türetilir. */
export function Avatar({ ad, boyut = 34, className }: { ad: string; boyut?: number; className?: string }) {
  const harf = ad
    .split(" ")
    .filter((p) => !p.endsWith("."))
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toLocaleUpperCase("tr-TR");
  const renk = AVATAR_RENK[[...ad].reduce((t, c) => t + c.charCodeAt(0), 0) % AVATAR_RENK.length];
  return (
    <span
      className={clsx("grid shrink-0 place-items-center rounded-full font-semibold text-ink", className)}
      style={{ width: boyut, height: boyut, background: renk, fontSize: boyut * 0.35 }}
    >
      {harf}
    </span>
  );
}

export const SONUC_GORUNUM: Record<KontrolSonucu, { etiket: string; ton: Ton; ikon: typeof CheckCircle2 }> = {
  TAMAM: { etiket: "Doğru", ton: "yesil", ikon: CheckCircle2 },
  UYARI: { etiket: "Belirsiz", ton: "turuncu", ikon: CircleAlert },
  OKUNAMADI: { etiket: "Okunamadı", ton: "mor", ikon: CircleHelp },
  EKSIK: { etiket: "Yanlış", ton: "kirmizi", ikon: CircleX },
};

export function SonucIkonu({ sonuc, className }: { sonuc: KontrolSonucu; className?: string }) {
  const { ikon: Ikon } = SONUC_GORUNUM[sonuc];
  const renk = { TAMAM: "text-ok", UYARI: "text-amber", OKUNAMADI: "text-signal", EKSIK: "text-ember" }[sonuc];
  return <Ikon className={clsx("size-4 shrink-0", renk, className)} />;
}

/**
 * Üst çubuk: başlık, gri alt başlık, sağda eylemler, ⌘K arama ve bildirim.
 * Her ekran kendi başlığını bununla verir.
 */
export function SayfaBasligi({ baslik, aciklama, sag }: { baslik: ReactNode; aciklama?: ReactNode; sag?: ReactNode }) {
  return (
    <div className="grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-1 sm:flex sm:flex-wrap sm:gap-y-2.5">
      <h1 className="text-[22px] font-[650] tracking-[-0.025em] max-sm:text-[28px] max-sm:leading-tight">{baslik}</h1>
      {aciklama && <span className="text-ink-5 max-sm:col-start-1"><span className="max-sm:hidden">· </span>{aciklama}</span>}
      <div className="contents sm:ml-auto sm:flex sm:items-center sm:gap-2">
        {sag && <div className="col-span-2 flex flex-wrap items-center gap-2 empty:hidden max-sm:mt-2 sm:contents">{sag}</div>}
        <div className="hidden h-10 w-[280px] items-center gap-2 rounded-full bg-card pl-3.5 pr-2 text-ink-5 shadow-edge xl:flex">
          <Search className="size-4" />
          Ara ya da sor
          <span className="ml-auto">
            <Kbd>⌘K</Kbd>
          </span>
        </div>
        <div className="col-start-2 row-start-1 row-span-2 sm:contents"><BildirimZili /></div>
      </div>
    </div>
  );
}

export function Istatistik({ etiket, deger, alt }: { etiket: string; deger: ReactNode; alt?: string }) {
  return (
    <Panel className="px-[22px] py-[18px]">
      <p className="text-xs font-medium text-ink-5">{etiket}</p>
      <p className="mt-1 font-mono text-[26px] font-[650] tracking-[-0.04em]">{deger}</p>
      {alt && <p className="mt-0.5 text-xs text-ink-5">{alt}</p>}
    </Panel>
  );
}

export function tarihYaz(iso: string, saatli = false): string {
  const d = new Date(iso);
  return d.toLocaleDateString("tr-TR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(saatli ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}
