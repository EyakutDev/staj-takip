"use client";

import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { belgeBicimi, belgeDosyaYolu, PDF_MIME } from "@/lib/belgeler/dosya";
import type { Belge } from "@/lib/domain/types";
import { EK1_ALANLARI, type Ek1Karsilastirma } from "@/lib/ek1-pdf/alanlar";

const TARAMA_MESAJI = {
  KOD_YOK: "Form kodu okunamadı. Kendi doldurulan, eski veya kodu görünmeyen EK-1’ler elle incelenir.",
  KAYIT_YOK: "Bu başvuru için forma ait sistem kaydı bulunamadı. Belgeyi elle incele.",
  OKUNAMADI: "Tarama otomatik karşılaştırılamadı. Belgeyi elle incele.",
};

function Ek1KarsilastirmaOzeti({ sonuc }: { sonuc: Ek1Karsilastirma }) {
  if (sonuc.durum !== "TAMAMLANDI") {
    return <p className="mb-3 rounded-xl bg-surface p-3 text-[13px]">{TARAMA_MESAJI[sonuc.durum]}</p>;
  }
  const farkli = sonuc.alanlar.filter((a) => a.durum === "FARKLI").length;
  const okunamadi = sonuc.alanlar.filter((a) => a.durum === "OKUNAMADI").length;
  const eslesti = sonuc.alanlar.length - farkli - okunamadi;
  return (
    <details className="mb-3 rounded-xl bg-surface px-3 py-2.5 text-[13px]" open={farkli + okunamadi > 0}>
      <summary className="cursor-pointer font-semibold">
        Sistem alanları · {eslesti} eşleşti · {farkli} farklı · {okunamadi} okunamadı
      </summary>
      <p className="mt-2 text-ink-3">İmza, kaşe ve elle doldurulan alanları PDF üzerinden incele.</p>
      <dl className="mt-2 divide-y divide-edge">
        {sonuc.alanlar.map((a) => (
          <div key={a.alan} className="grid gap-1 py-2 sm:grid-cols-[minmax(8rem,1fr)_2fr]">
            <dt className="font-medium">{EK1_ALANLARI[a.alan].ad}</dt>
            <dd className="min-w-0 wrap-anywhere">
              {a.durum === "ESLESTI" && <span className="text-ok">Eşleşti</span>}
              {a.durum === "OKUNAMADI" && <span className="text-ink-3">Okunamadı · elle doğrula</span>}
              {a.durum === "FARKLI" && <span className="text-ember">Farklı · taramadan doğrula</span>}
              {a.durum !== "ESLESTI" && <div>Sistemin yazdığı: {a.beklenen}</div>}
              {a.durum === "FARKLI" && <div>Taramada okunan: {a.okunan}</div>}
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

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
      {surum.ek1Karsilastirma && <Ek1KarsilastirmaOzeti key={surum.surum} sonuc={surum.ek1Karsilastirma} />}
      {pdf && <iframe key={yol} src={yol} title={`PDF önizleme · ${surum.dosyaAdi}`}
        className="h-[65vh] min-h-[360px] w-full rounded-xl border border-edge bg-surface" />}
    </section>
  );
}
