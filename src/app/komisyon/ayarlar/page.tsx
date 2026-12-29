import { Suspense } from "react";
import { Building2 } from "lucide-react";
import { Chip, Panel, PanelBaslik, SayfaBasligi } from "@/components/ui";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { basvuruYili } from "@/lib/domain/basvuru-donemi";
import { raporGunu } from "@/lib/veri/okuma";
import { TakvimPaneli } from "./takvim-paneli";

async function BuYilinTakvimi() {
  return <TakvimPaneli ilkYil={basvuruYili(await raporGunu())} />;
}

export default function AyarlarSayfasi() {
  const kurallar = STAJ_KURALLARI;

  return (
    <>
      <SayfaBasligi baslik="Ayarlar" aciklama="Bölüm kuralları ve takvim" />

      <Panel className="flex flex-wrap items-center gap-3.5 px-[22px] py-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-signal-bg text-signal">
          <Building2 className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-[650] tracking-tight">{kurallar.bolum}</h2>
          <p className="text-[13px] text-ink-5">{kurallar.fakulte}</p>
        </div>
        <Chip>Salt okunur</Chip>
      </Panel>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="grid gap-4">
          <Panel>
            <PanelBaslik baslik="Staj kuralları" sag="EK-1 denetim kuralları" />
            <dl className="grid gap-2 px-[22px] pb-5 sm:grid-cols-2">
              <div className="rounded-[20px] bg-surface px-4 py-3">
                <dt className="text-[13px] font-medium text-ink-5">Yaz stajı süresi</dt>
                <dd className="mt-1 text-[23px] font-[650] tracking-tight">{kurallar.isGunuSayisi} iş günü</dd>
                <dd className="mt-1 text-[13px] text-ink-3">Cumartesi, işletme çalışıyorsa iş günü sayılır.</dd>
              </div>
              <div className="rounded-[20px] bg-surface px-4 py-3">
                <dt className="text-[13px] font-medium text-ink-5">Başvuru belgesi teslimi</dt>
                <dd className="mt-1 text-[23px] font-[650] tracking-tight">En az {kurallar.basvuruEnGecGunOnce} gün önce</dd>
                <dd className="mt-1 text-[13px] text-ink-3">Staj başlangıcına göre hesaplanır.</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="sr-only">Teslim süresi varsayımı</dt>
                <dd className="flex flex-wrap items-center gap-2 px-1 py-1 text-[13px] text-ink-3">
                  <Chip ton="amb" className="px-2 py-0.5 text-xs">Varsayım</Chip>
                  Teslim süresi takvim günü olarak hesaplanıyor.
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-t border-edge px-1 pt-3 sm:col-span-2">
                <dt className="text-ink-3">Staj bürosu e-postası</dt>
                <dd className="flex flex-wrap items-center gap-2 font-medium wrap-anywhere">
                  {kurallar.stajBurosuEposta}
                  <Chip className="px-2 py-0.5 text-xs">Demo adresi</Chip>
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel>
            <PanelBaslik baslik="EK-1 form sürümleri" sag="Md. 25" />
            <ul className="grid gap-2 px-[22px] pb-5">
              {kurallar.formSurumleri.toReversed().map((form) => {
                const guncel = form.ad === kurallar.guncelFormSurumu;
                return (
                  <li key={form.revizyonNo} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] bg-surface px-4 py-2.5">
                    <span className="font-semibold">{form.ad}</span>
                    <span className="font-mono text-xs text-ink-3">{form.dokumanNo}</span>
                    <span className="text-[13px] text-ink-5">
                      {form.revizyonTarihi ? `Revizyon ${form.revizyonTarihi}` : `İlk yayın ${form.ilkYayinTarihi}`}
                    </span>
                    <Chip ton={guncel ? "sig" : "ok"} className="ml-auto px-2 py-0.5 text-xs">
                      {guncel ? "Güncel" : "Geçerli"}
                    </Chip>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>

        <Suspense fallback={<div className="h-96 animate-pulse rounded-pane bg-card" />}><BuYilinTakvimi /></Suspense>
      </div>
    </>
  );
}
