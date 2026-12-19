"use client";

import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { belgeBicimi, belgeDosyaYolu, PDF_MIME } from "@/lib/belgeler/dosya";
import type { Belge } from "@/lib/domain/types";

export function BelgeGoruntuleyici({ belge }: { belge: Belge }) {
  const surumler = belge.surumler.filter((s) => s.dosyaVarMi);
  const [surumNo, setSurumNo] = useState<number>();
  const surum = surumler.find((s) => s.surum === surumNo) ?? surumler.at(-1);
  if (!surum) return null;

  const yol = belgeDosyaYolu(belge.id, surum.surum);
  const pdf = belgeBicimi(belge.tur).mime === PDF_MIME;
  return (
    <section className="rounded-[20px] bg-card p-3 shadow-edge">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 text-[13px] font-semibold wrap-anywhere">{surum.dosyaAdi}</div>
        <div className="flex flex-wrap items-center gap-2">
          {surumler.length > 1 && (
            <label className="flex items-center gap-1.5 text-[13px]">
              Sürüm
              <select value={surum.surum} onChange={(e) => setSurumNo(Number(e.target.value))}
                className="rounded-full bg-surface px-2 py-1">
                {surumler.toReversed().map((s) => <option key={s.surum} value={s.surum}>v{s.surum}</option>)}
              </select>
            </label>
          )}
          <a href={yol} target={pdf ? "_blank" : undefined} rel={pdf ? "noreferrer" : undefined}
            className="inline-flex items-center gap-1 rounded-full bg-signal-bg px-2.5 py-1 text-[13px] font-semibold text-signal hover:underline">
            {pdf ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            {pdf ? "PDF’yi aç" : "Excel’i indir"}
          </a>
        </div>
      </div>
      {pdf && <iframe key={yol} src={yol} title={`PDF önizleme · ${surum.dosyaAdi}`}
        className="h-[65vh] min-h-[360px] w-full rounded-xl border border-edge bg-surface" />}
    </section>
  );
}
