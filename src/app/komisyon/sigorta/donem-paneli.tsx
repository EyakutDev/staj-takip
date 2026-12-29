"use client";

import clsx from "clsx";
import { useState } from "react";
import { Chip, Panel, PanelBaslik, Segment } from "@/components/ui";
import type { DonemOzeti, KararDilimi } from "@/lib/domain/istatistik";
import type { SigortaGonderimi } from "@/lib/domain/types";

const kisaGun = (iso: string) =>
  new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
const ayAdi = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { month: "short", timeZone: "UTC" });
const ondalik = (n: number) => n.toLocaleString("tr-TR", { maximumFractionDigits: 1 });

/** Sağ panel: dönem sayıları, haftalık/aylık yığılmış karar grafiği ve son gönderimler. */
export function DonemPaneli({
  donem,
  ozet,
  haftalar,
  aylar,
  gecmis,
}: {
  donem: string;
  ozet: DonemOzeti;
  haftalar: KararDilimi[];
  aylar: KararDilimi[];
  gecmis: SigortaGonderimi[];
}) {
  const [olcek, setOlcek] = useState<"hafta" | "ay">("hafta");
  const [secili, setSecili] = useState<number | null>(null);
  const dilimler = olcek === "hafta" ? haftalar : aylar;
  const enBuyuk = Math.max(1, ...dilimler.map((d) => d.onay + d.duzeltme));
  const vurgulu = secili ?? dilimler.reduce((en, d, i) => (d.onay + d.duzeltme > dilimler[en].onay + dilimler[en].duzeltme ? i : en), 0);
  const v = dilimler[vurgulu];
  const kararVar = dilimler.some((d) => d.onay + d.duzeltme > 0);

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <PanelBaslik
          baslik={donem}
          sag={
            <Segment
              className="w-[120px]"
              deger={olcek}
              degistir={(d) => {
                setOlcek(d);
                setSecili(null);
              }}
              secenekler={[
                { deger: "hafta", etiket: "Hafta" },
                { deger: "ay", etiket: "Ay" },
              ]}
            />
          }
        />
        <div className="flex flex-wrap gap-3 px-4 pt-1 sm:gap-7 sm:px-[22px]">
          <Sayi deger={String(ozet.basvuru)} alt="başvuru" />
          <Sayi deger={ozet.kurallaGecenYuzde === null ? "—" : `%${ozet.kurallaGecenYuzde}`} alt="madde kuralla geçti" />
          <Sayi deger={ozet.ortalamaKararGunu === null ? "—" : ondalik(ozet.ortalamaKararGunu)} birim={ozet.ortalamaKararGunu === null ? undefined : "gün"} alt="ortalama karar" />
        </div>

        <p className="mt-4 px-[22px] text-xs text-ink-5">{kararVar ? "Son 8 haftanın başvuru kararları" : "Son 8 haftada başvuru kararı yok"}</p>
        <div className="relative px-[22px] pb-4 pt-[62px]">
          {v && kararVar && (
            <div
              className="pointer-events-none absolute top-3 z-10 -translate-x-1/2 whitespace-nowrap rounded-xl bg-ink px-2.5 py-1.5 text-[11px] text-white/70"
              style={{ left: `clamp(80px, 22px + (100% - 44px) * ${(vurgulu + 0.5) / dilimler.length}, 100% - 80px)` }}
            >
              {olcek === "hafta" ? `${kisaGun(v.baslangic)} haftası` : ayAdi(v.baslangic)}
              <b className="block text-[13px] text-white">
                {v.onay} onay · {v.duzeltme} düzeltme
              </b>
            </div>
          )}
          <div className="flex h-[130px] items-end gap-2" role="img" aria-label="Kararlar: onay ve düzeltme sayıları">
            {dilimler.map((d, i) => {
              const toplam = d.onay + d.duzeltme;
              return (
                <button
                  key={d.baslangic}
                  type="button"
                  onMouseEnter={() => setSecili(i)}
                  onFocus={() => setSecili(i)}
                  aria-label={`${d.baslangic}: ${d.onay} onay, ${d.duzeltme} düzeltme`}
                  className={clsx(
                    "flex h-full flex-1 flex-col justify-end gap-[3px] rounded-[10px] p-[3px]",
                    kararVar && i === vurgulu && "shadow-[0_0_0_1.5px_var(--ink)]",
                  )}
                >
                  {toplam === 0 ? (
                    <i className="block h-1 rounded-full bg-surface-2" />
                  ) : (
                    <span className="flex flex-col gap-[3px]" style={{ height: `${(toplam / enBuyuk) * 100}%` }}>
                      {d.onay > 0 && <i className="block min-h-1.5 rounded-[6px] bg-ok" style={{ flex: d.onay }} />}
                      {d.duzeltme > 0 && <i className="block min-h-1.5 rounded-[6px] bg-amber" style={{ flex: d.duzeltme }} />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {olcek === "ay" && (
            <div className="mt-1.5 flex gap-2 text-center text-[11px] text-ink-5">
              {dilimler.map((d) => (
                <span key={d.baslangic} className="flex-1">
                  {ayAdi(d.baslangic)}
                </span>
              ))}
            </div>
          )}
          <div className="mt-2 flex justify-between text-[11px] text-ink-5">
            <span>{olcek === "hafta" ? ayAdi(dilimler[0].baslangic) : ""}</span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <i className="size-2 rounded-sm bg-ok" /> onay
              </span>
              <span className="flex items-center gap-1">
                <i className="size-2 rounded-sm bg-amber" /> düzeltme
              </span>
            </span>
            <span>bugün</span>
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelBaslik baslik="Son gönderimler" />
        {!gecmis.length && <p className="px-[22px] pb-5 text-[13px] text-ink-5">Büroya henüz liste gönderilmedi.</p>}
        <ul className="flex flex-col gap-1 px-3 pb-3 empty:hidden">
          {gecmis.map((g) => (
            <li key={g.id} className="flex items-center gap-3 rounded-2xl px-3 py-2 text-[13px] odd:bg-surface sm:rounded-full">
              <span className="w-12 font-mono text-ink-5">{kisaGun(g.tarih)}</span>
              <span className="min-w-0 flex-1 wrap-anywhere sm:truncate">
                {g.ogrenciSayisi} öğrenci<span className="max-sm:hidden"> · </span><span className="text-ink-5 max-sm:block">{g.alici}</span>
              </span>
              <Chip ton={g.durum === "GONDERILDI" ? "ok" : "emb"}>{g.durum === "GONDERILDI" ? "İletildi" : "Hata"}</Chip>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function Sayi({ deger, birim, alt }: { deger: string; birim?: string; alt: string }) {
  return (
    <div>
      <div className="text-[30px] font-[650] leading-none tracking-[-0.04em]">
        {deger}
        {birim && <span className="ml-0.5 text-[15px] tracking-normal">{birim}</span>}
      </div>
      <div className="mt-1.5 text-[12.5px] text-ink-5">{alt}</div>
    </div>
  );
}
