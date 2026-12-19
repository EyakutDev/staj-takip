"use client";

import { useState } from "react";
import { CalendarDays, CircleAlert } from "lucide-react";
import { Chip, Panel, PanelBaslik } from "@/components/ui";
import { YAZ_STAJ_PENCERELERI } from "@/lib/config/akademik-takvim";
import { tatilTakvimi } from "@/lib/config/staj-kurallari";

const YILLAR = Object.keys(YAZ_STAJ_PENCERELERI).map(Number).sort((a, b) => b - a);
const tarihBicimi = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
const tarihYaz = (iso: string) => tarihBicimi.format(new Date(iso));

export function TakvimPaneli({ ilkYil }: { ilkYil: number }) {
  const [yil, setYil] = useState(YILLAR.includes(ilkYil) ? ilkYil : YILLAR[0]);
  const pencere = YAZ_STAJ_PENCERELERI[yil];
  const tatiller = [...tatilTakvimi(yil)];

  return (
    <Panel>
      <PanelBaslik
        baslik="Yaz stajı takvimi"
        sag={
          <label className="inline-flex items-center gap-2">
            <span>Yıl</span>
            <select className="rounded-full bg-surface px-2.5 py-1.5 font-medium text-ink" value={yil}
              onChange={(e) => setYil(Number(e.target.value))}>
              {YILLAR.map((secilen) => <option key={secilen} value={secilen}>{secilen}</option>)}
            </select>
          </label>
        }
      />
      <div className="px-[22px] pb-5">
        <dl className="grid gap-2 min-[490px]:grid-cols-2">
          <div className="rounded-[18px] bg-surface px-3.5 py-2.5">
            <dt className="text-[13px] text-ink-5">En erken başlangıç</dt>
            <dd className="mt-0.5 font-semibold">
              <time dateTime={pencere.enErkenBaslangic}>{tarihYaz(pencere.enErkenBaslangic)}</time>
            </dd>
          </div>
          <div className="rounded-[18px] bg-surface px-3.5 py-2.5">
            <dt className="text-[13px] text-ink-5">En geç bitiş</dt>
            <dd className="mt-0.5 font-semibold">
              {pencere.enGecBitis ? <time dateTime={pencere.enGecBitis}>{tarihYaz(pencere.enGecBitis)}</time> : <span className="text-amber">Belirlenmedi</span>}
            </dd>
          </div>
        </dl>
        {pencere.enGecBitis === null && (
          <p className="mt-2.5 flex items-start gap-2 rounded-xl bg-amber-bg px-3 py-2 text-[13px] text-amber">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Bu yıl için güz yarıyılı başlangıcı takvime girilmemiş.
          </p>
        )}

        <div className="mb-2 mt-5 flex flex-wrap items-center gap-2 border-t border-edge pt-4">
          <CalendarDays className="size-4 text-ink-3" aria-hidden="true" />
          <h4 className="font-semibold">Resmî ve dinî tatiller</h4>
          <Chip className="ml-auto px-2 py-0.5 text-xs">{tatiller.length} gün</Chip>
        </div>
        <ul aria-label={`${yil} tatil günleri`} tabIndex={0}
          className="max-h-[326px] divide-y divide-edge overflow-y-auto rounded-[18px] bg-surface px-3.5">
          {tatiller.map(([iso, ad]) => (
            <li key={iso} className="grid grid-cols-[minmax(76px,0.32fr)_minmax(0,1fr)] items-baseline gap-x-3 py-2.5 text-[13px]">
              <time dateTime={iso} className="font-mono font-medium text-ink-3">{tarihYaz(iso)}</time>
              <span>{ad}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[13px] text-ink-3">
          Hesaplamada bayram arifeleri ve 28 Ekim tam gün tatil sayılıyor.
          {yil === 2027 && " 2027 Ramazan Bayramı tarihleri doğrulama bekliyor."}
        </p>
      </div>
    </Panel>
  );
}
