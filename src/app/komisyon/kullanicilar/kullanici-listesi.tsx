"use client";

import clsx from "clsx";
import { useMemo, useState } from "react";
import { ChevronRight, FileSpreadsheet, Search, TriangleAlert, UserPlus } from "lucide-react";
import { Avatar, Buton, Chip, Panel, SayfaBasligi, Segment, type ChipTonu } from "@/components/ui";
import { Toast, type ToastIcerik } from "@/components/ui/etkilesim";
import { ROL_ETIKETI, sade, type HesapRolu } from "@/lib/kullanici/girdi";
import type { HesapDurumu, KullaniciSatiri } from "@/lib/kullanici/yonetim";
import { ExcelPenceresi, KisiPenceresi } from "./kisi-pencereleri";

export const DURUM: Record<HesapDurumu, { etiket: string; ton: ChipTonu }> = {
  ETKIN: { etiket: "Etkin", ton: "ok" },
  DAVETLI: { etiket: "Davet edildi", ton: "sig" },
  DAVETSIZ: { etiket: "Şifresi yok", ton: "amb" },
  KAPALI: { etiket: "Kapalı", ton: "n" },
};

const girisYaz = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Istanbul" }) : "Hiç girmedi";

type Suzgec = "HEPSI" | HesapRolu;

export function KullaniciListesi({ kisiler, benimId, denemeAcik }: { kisiler: KullaniciSatiri[]; benimId: string; denemeAcik: boolean }) {
  const [suzgec, setSuzgec] = useState<Suzgec>("HEPSI");
  const [arama, setArama] = useState("");
  const [pencere, setPencere] = useState<{ tur: "yeni" } | { tur: "excel" } | { tur: "kisi"; id: string } | null>(null);
  const [toast, setToast] = useState<ToastIcerik | null>(null);

  const gorunen = useMemo(() => {
    const a = sade(arama);
    return kisiler
      .filter((k) => (suzgec === "HEPSI" || k.rol === suzgec) && (!a || [k.tamAd, k.eposta, k.numara, k.danisman].some((d) => sade(d).includes(a))))
      .sort((x, y) => Number(x.durum === "KAPALI") - Number(y.durum === "KAPALI") || x.tamAd.localeCompare(y.tamAd, "tr"));
  }, [kisiler, suzgec, arama]);
  const say = (r: Suzgec) => (r === "HEPSI" ? kisiler.length : kisiler.filter((k) => k.rol === r).length);
  const danismanlar = kisiler.filter((k) => k.rol === "DANISMAN" && k.durum !== "KAPALI");
  const secili = pencere?.tur === "kisi" ? kisiler.find((k) => k.id === pencere.id) : undefined;

  return (
    <>
      <SayfaBasligi baslik="Kullanıcılar" aciklama="Hesaplar, danışmanlar ve davetler" sag={
        <>
          <Buton onClick={() => setPencere({ tur: "excel" })} className="max-sm:flex-1"><FileSpreadsheet className="size-4" aria-hidden="true" /> Excel’den ekle</Buton>
          <Buton varyant="sig" onClick={() => setPencere({ tur: "yeni" })} className="max-sm:flex-1"><UserPlus className="size-4" aria-hidden="true" /> Kişi ekle</Buton>
        </>
      } />

      {denemeAcik && (
        <p className="flex items-start gap-2.5 rounded-[20px] bg-amber-bg px-4 py-3 text-[13px] text-amber">
          <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden="true" />
          <span>Deneme hesapları açık: giriş ekranındaki sekmelerden herkes şifresiz girebilir. Gerçek kişileri eklemeden önce sunucuda <code className="font-mono">DEMO_GIRIS=kapali</code> yapılmalı.</span>
        </p>
      )}

      <Panel className="pb-2">
        <div className="flex flex-wrap items-center gap-2.5 px-4 pb-3 pt-4 sm:px-[22px]">
          <label className="flex h-[42px] min-w-0 flex-1 basis-56 items-center gap-2 rounded-full bg-surface px-4 focus-within:shadow-[inset_0_0_0_2px_var(--ink)]">
            <Search className="size-4 shrink-0 text-ink-5" aria-hidden="true" />
            <input type="search" value={arama} onChange={(e) => setArama(e.target.value)} placeholder="Ad, numara ya da e-posta" aria-label="Kişi ara"
              className="min-w-0 flex-1 bg-transparent text-base outline-none! sm:text-sm" />
          </label>
          <Segment<Suzgec> deger={suzgec} degistir={setSuzgec} koyu={false} className="max-sm:w-full"
            secenekler={(["HEPSI", "OGRENCI", "DANISMAN", "KOMISYON"] as const).map((r) => ({
              deger: r, etiket: <span className="whitespace-nowrap">{r === "HEPSI" ? "Hepsi" : ROL_ETIKETI[r]} <span className="font-normal text-ink-5 max-sm:hidden">{say(r)}</span></span>,
            }))} />
        </div>

        <div aria-hidden="true" className={clsx(SUTUNLAR, "hidden border-t border-edge px-[22px] py-2 text-xs font-medium text-ink-5 xl:grid")}>
          <span>Kişi</span><span>Numara</span><span>Danışman</span><span>Son giriş</span><span>Hesap</span><span />
        </div>
        <ul>
          {gorunen.map((k) => (
            <li key={k.id} className="border-t border-edge">
              <button type="button" onClick={() => setPencere({ tur: "kisi", id: k.id })} aria-label={`${k.tamAd}, ${DURUM[k.durum].etiket}`}
                className={clsx(SUTUNLAR, "grid w-full items-center gap-x-3 px-4 py-2.5 text-left transition hover:bg-surface sm:px-[22px]", k.durum === "KAPALI" && "opacity-65")}>
                <span className="flex min-w-0 items-center gap-3">
                  <Avatar ad={k.tamAd} />
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-semibold">{k.tamAd}{k.id === benimId && <span className="font-normal text-ink-5"> (sen)</span>}</span>
                    <span className="block truncate text-[13px] text-ink-5">{k.eposta}</span>
                  </span>
                </span>
                <span className={clsx("text-[13px] text-ink-3 max-xl:hidden", k.numara && "font-mono")}>{k.numara || ROL_ETIKETI[k.rol]}</span>
                <span className="truncate text-[13px] text-ink-3 max-xl:hidden">{k.rol === "OGRENCI" ? k.danisman || "Atanmadı" : ""}</span>
                <span className="text-[13px] text-ink-5 max-xl:hidden">{girisYaz(k.sonGiris)}</span>
                <span><Chip ton={DURUM[k.durum].ton}>{DURUM[k.durum].etiket}</Chip></span>
                <ChevronRight className="size-4 text-ink-5 max-sm:hidden" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        {!gorunen.length && (
          <p className="border-t border-edge px-[22px] py-8 text-center text-ink-5">
            {arama ? "Aramana uyan kişi yok." : "Bu görevde kişi yok. “Kişi ekle” ile başla."}
          </p>
        )}
      </Panel>

      {(pencere?.tur === "yeni" || secili) && (
        <KisiPenceresi key={secili?.id ?? "yeni"} kisi={secili} benimHesabim={secili?.id === benimId} danismanlar={danismanlar}
          ogrenciSayisi={secili ? kisiler.filter((k) => k.danismanId === secili.id && k.durum !== "KAPALI").length : 0}
          kapat={() => setPencere(null)} bildir={setToast} />
      )}
      {pencere?.tur === "excel" && <ExcelPenceresi kapat={() => setPencere(null)} />}
      <Toast icerik={toast} kapat={() => setToast(null)} />
    </>
  );
}

const SUTUNLAR = "grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_auto_16px] xl:grid-cols-[minmax(0,1.5fr)_130px_minmax(0,1fr)_110px_120px_16px]";
