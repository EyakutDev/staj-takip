import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/marka";
import { newsreader } from "@/components/giris/yazi";

/** Bulunamayan sayfa ve hata ekranı. `panel` açıksa menünün yanındaki alanda, değilse tam sayfa çizilir. */
export function DurumEkrani({ baslik, aciklama, panel, children }: { baslik: string; aciklama: string; panel?: boolean; children?: ReactNode }) {
  const icerik = (
    <div className={`${newsreader.variable} max-w-[34rem]`}>
      {!panel && <Link href="/" className="mb-10 flex items-center gap-2.5 text-[15px] font-bold"><Logo className="size-9" /> Staj Takip</Link>}
      <h1 className="text-[clamp(44px,9vw,76px)] italic leading-[1.05] tracking-[-0.02em]" style={{ fontFamily: "var(--font-newsreader), serif" }}>{baslik}</h1>
      <p className="mt-4 text-[15px] text-ink-3">{aciklama}</p>
      <div className="mt-6 flex flex-wrap gap-2.5">
        {children}
        <Link href="/" className="inline-flex h-[42px] items-center rounded-full bg-card px-5 text-sm font-semibold shadow-edge hover:bg-surface">Ana sayfaya dön</Link>
      </div>
    </div>
  );
  return panel ? <section className="grid min-h-[60vh] items-center px-2 sm:px-8">{icerik}</section>
    : <main className="grid min-h-dvh items-center px-6 py-10 sm:px-[9vw]">{icerik}</main>;
}
