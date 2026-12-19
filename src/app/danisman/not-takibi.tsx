"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, ClipboardList, Undo2 } from "lucide-react";
import { Avatar, Buton, Chip, Panel, PanelBaslik, Segment } from "@/components/ui";

export interface NotTakibiSatiri {
  id: string;
  ad: string;
  numara: string;
  firma: string;
  baslangic: string;
  bitis: string;
  donem: string;
}

const KAYIT_ANAHTARI = "staj-takip:danisman-not-takibi";
const tarihBicimi = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const tarihYaz = (iso: string) => tarihBicimi.format(new Date(iso));

function aboneOl(bildir: () => void) {
  window.addEventListener(KAYIT_ANAHTARI, bildir);
  window.addEventListener("storage", bildir);
  return () => {
    window.removeEventListener(KAYIT_ANAHTARI, bildir);
    window.removeEventListener("storage", bildir);
  };
}

function kaydiOku(): string | null {
  try {
    return window.localStorage.getItem(KAYIT_ANAHTARI);
  } catch {
    return null;
  }
}

function isaretlenenIdler(kayit: string | null): Set<string> {
  try {
    const ids: unknown = JSON.parse(kayit ?? "[]");
    if (Array.isArray(ids)) return new Set(ids.filter((id) => typeof id === "string"));
  } catch {
    // Bozulmuş bir demo kaydı listeyi engellemez.
  }
  return new Set();
}

export function NotTakibi({ liste }: { liste: NotTakibiSatiri[] }) {
  const [gorunum, setGorunum] = useState<"bekleyen" | "isaretlenen">("bekleyen");
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState("");
  const isaretler = isaretlenenIdler(useSyncExternalStore(aboneOl, kaydiOku, () => null));
  const isaretliSayisi = liste.filter((b) => isaretler.has(b.id)).length;
  const isaretlenen = gorunum === "isaretlenen";
  const gorunen = liste.filter((b) => isaretler.has(b.id) === isaretlenen);
  const secenekler = [
    { deger: "bekleyen", etiket: `Bekleyen · ${liste.length - isaretliSayisi}` },
    { deger: "isaretlenen", etiket: `İşaretlenen · ${isaretliSayisi}` },
  ] as const;

  function isaretle(b: NotTakibiSatiri, ekle: boolean) {
    const ids = isaretlenenIdler(kaydiOku());
    if (ekle) ids.add(b.id);
    else ids.delete(b.id);

    try {
      window.localStorage.setItem(KAYIT_ANAHTARI, JSON.stringify([...ids]));
      window.dispatchEvent(new Event(KAYIT_ANAHTARI));
      setHata("");
      setMesaj(`${b.ad} ${ekle ? "işaretlendi." : "bekleyen listesine alındı."}`);
    } catch {
      setMesaj("");
      setHata("İşaret tarayıcıya kaydedilemedi. Tekrar dene.");
    }
  }

  return (
    <Panel>
      <PanelBaslik baslik="Öğrenci listesi" sag={`${liste.length} staj`} />
      <div className="px-[22px] pb-5">
        <Segment koyu={false} secenekler={secenekler} deger={gorunum} degistir={setGorunum}
          className="w-fit max-w-full [&>button]:whitespace-nowrap" />
        {hata && <p role="alert" className="mt-3 rounded-xl bg-ember-bg px-3 py-2 text-[13px] text-ember">{hata}</p>}
        <p role="status" className="sr-only">{mesaj}</p>
        {gorunen.length > 0 ? (
          <ul aria-label={isaretlenen ? "İşaretlenen öğrenciler" : "Not girişi bekleyen öğrenciler"} className="mt-4 grid gap-2.5">
            {gorunen.map((b) => (
              <li key={b.id} className="grid min-w-0 gap-3 rounded-[20px] bg-surface p-3.5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.1fr)_minmax(0,1fr)] md:items-start">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar ad={b.ad} boyut={39} />
                  <div className="min-w-0">
                    <h3 className="font-semibold">{b.ad}</h3>
                    <p className="font-mono text-xs text-ink-5">{b.numara}</p>
                  </div>
                </div>
                <dl className="grid min-w-0 gap-1.5 text-[13px]">
                  <div>
                    <dt className="sr-only">Firma</dt>
                    <dd className="font-medium">{b.firma}</dd>
                  </div>
                  <div>
                    <dt className="sr-only">Staj tarihleri</dt>
                    <dd className="text-ink-3">
                      <time dateTime={b.baslangic}>{tarihYaz(b.baslangic)}</time>
                      {" – "}
                      <time dateTime={b.bitis}>{tarihYaz(b.bitis)}</time>
                    </dd>
                  </div>
                  <div>
                    <dt className="sr-only">Dönem</dt>
                    <dd className="text-xs text-ink-5">{b.donem}</dd>
                  </div>
                </dl>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-2.5 md:flex-col md:items-end md:border-0 md:pt-0">
                  <Chip ton={isaretlenen ? "ok" : "amb"} className="px-2 py-0.5 text-xs">
                    {isaretlenen ? "İşaretlendi" : "Not bekleniyor"}
                  </Chip>
                  <Buton type="button" boyut="kucuk" varyant={isaretlenen ? "beyaz" : "ink"}
                    aria-label={`${b.ad} · ${isaretlenen ? "İşareti geri al" : "Notu girildi olarak işaretle"}`}
                    onClick={() => isaretle(b, !isaretlenen)}>
                    {isaretlenen ? <Undo2 className="size-3.5" aria-hidden="true" /> : <Check className="size-3.5" aria-hidden="true" />}
                    {isaretlenen ? "Geri al" : "Notu girildi"}
                  </Buton>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 flex items-center gap-3 rounded-[20px] bg-surface p-4 text-ink-3">
            <ClipboardList className="size-5 shrink-0" aria-hidden="true" />
            <p>{isaretlenen ? "Henüz işaretlenen öğrenci yok." : "Not girişi bekleyen öğrenci yok."}</p>
          </div>
        )}
      </div>
    </Panel>
  );
}
