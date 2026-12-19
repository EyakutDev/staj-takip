import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";
import type { Ton } from "@/lib/domain/durum";
import type { KontrolSonucu } from "@/lib/domain/types";
import { CheckCircle2, CircleAlert, CircleHelp, CircleX } from "lucide-react";

export function Kart({ className, ...p }: ComponentProps<"div">) {
  return (
    <div
      className={clsx("rounded-2xl border border-cizgi bg-yuzey shadow-[var(--golge)]", className)}
      {...p}
    />
  );
}

export function KartBaslik({ baslik, aciklama, sag }: { baslik: string; aciklama?: string; sag?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-cizgi px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold">{baslik}</h2>
        {aciklama && <p className="mt-0.5 text-xs text-soluk">{aciklama}</p>}
      </div>
      {sag}
    </div>
  );
}

type Varyant = "birincil" | "ikincil" | "hayalet" | "tehlike";

export function Buton({
  varyant = "birincil",
  boyut = "orta",
  className,
  ...p
}: ComponentProps<"button"> & { varyant?: Varyant; boyut?: "kucuk" | "orta" }) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        boyut === "kucuk" ? "h-8 px-3 text-xs" : "h-10 px-4 text-sm",
        {
          birincil: "bg-vurgu-600 text-white hover:bg-vurgu-700",
          ikincil: "border border-cizgi bg-yuzey text-metin hover:bg-zemin",
          hayalet: "text-soluk hover:bg-zemin hover:text-metin",
          tehlike: "border border-orange-200 bg-orange-50 text-orange-800 hover:bg-orange-100",
        }[varyant],
        className,
      )}
      {...p}
    />
  );
}

const TON_SINIF: Record<Ton, string> = {
  gri: "bg-slate-100 text-slate-700 ring-slate-200",
  mavi: "bg-sky-50 text-sky-700 ring-sky-200",
  turuncu: "bg-orange-50 text-orange-700 ring-orange-200",
  yesil: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  mor: "bg-violet-50 text-violet-700 ring-violet-200",
  kirmizi: "bg-red-50 text-red-700 ring-red-200",
};

export function Rozet({ ton = "gri", children, nokta = true }: { ton?: Ton; children: ReactNode; nokta?: boolean }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        TON_SINIF[ton],
      )}
    >
      {nokta && <span className="size-1.5 rounded-full bg-current opacity-70" />}
      {children}
    </span>
  );
}

export const SONUC_GORUNUM: Record<KontrolSonucu, { etiket: string; ton: Ton; ikon: typeof CheckCircle2 }> = {
  TAMAM: { etiket: "Tamam", ton: "yesil", ikon: CheckCircle2 },
  UYARI: { etiket: "Uyarı", ton: "turuncu", ikon: CircleAlert },
  OKUNAMADI: { etiket: "Okunamadı", ton: "mor", ikon: CircleHelp },
  EKSIK: { etiket: "Eksik", ton: "kirmizi", ikon: CircleX },
};

export function SonucIkonu({ sonuc, className }: { sonuc: KontrolSonucu; className?: string }) {
  const { ikon: Ikon, ton } = SONUC_GORUNUM[sonuc];
  const renk = { yesil: "text-emerald-600", turuncu: "text-orange-500", mor: "text-violet-600", kirmizi: "text-red-600", gri: "", mavi: "" }[ton];
  return <Ikon className={clsx("size-4 shrink-0", renk, className)} />;
}

export function SayfaBasligi({ baslik, aciklama, sag }: { baslik: string; aciklama?: string; sag?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{baslik}</h1>
        {aciklama && <p className="mt-1 text-sm text-soluk">{aciklama}</p>}
      </div>
      {sag}
    </div>
  );
}

export function Istatistik({ etiket, deger, alt }: { etiket: string; deger: ReactNode; alt?: string }) {
  return (
    <Kart className="px-5 py-4">
      <p className="text-xs font-medium text-soluk">{etiket}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums">{deger}</p>
      {alt && <p className="mt-0.5 text-xs text-soluk">{alt}</p>}
    </Kart>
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
