"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
  /** İşaretlendiği an; yoksa not bekleniyor. */
  notGirildi?: string;
}

const tarihBicimi = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const tarihYaz = (iso: string) => tarihBicimi.format(new Date(iso));

export function NotTakibi({ liste }: { liste: NotTakibiSatiri[] }) {
  const [gorunum, setGorunum] = useState<"bekleyen" | "isaretlenen">("bekleyen");
  const [mesaj, setMesaj] = useState("");
  const [hata, setHata] = useState("");
  const router = useRouter();
  // Sunucu yanıt verene kadar ekranda hemen gösterilen işaretler (id → işaretli mi).
  const [bekleyen, setBekleyen] = useState<Map<string, boolean>>(new Map());
  const isaretler = new Set(liste.filter((b) => bekleyen.get(b.id) ?? Boolean(b.notGirildi)).map((b) => b.id));
  const isaretliSayisi = liste.filter((b) => isaretler.has(b.id)).length;
  const isaretlenen = gorunum === "isaretlenen";
  const gorunen = liste.filter((b) => isaretler.has(b.id) === isaretlenen);
  const secenekler = [
    { deger: "bekleyen", etiket: `Bekleyen · ${liste.length - isaretliSayisi}` },
    { deger: "isaretlenen", etiket: `İşaretlenen · ${isaretliSayisi}` },
  ] as const;

  async function isaretle(b: NotTakibiSatiri, ekle: boolean) {
    setBekleyen((m) => new Map(m).set(b.id, ekle));
    setHata("");
    try {
      const yanit = await fetch(`/api/basvurular/${encodeURIComponent(b.id)}/not`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ girildi: ekle }),
      });
      if (!yanit.ok) {
        const veri: unknown = await yanit.json().catch(() => null);
        throw new Error(veri && typeof veri === "object" && "hata" in veri && typeof veri.hata === "string" ? veri.hata : "Kaydedilemedi. Tekrar dene.");
      }
      setMesaj(`${b.ad} ${ekle ? "işaretlendi." : "bekleyen listesine alındı."}`);
      router.refresh();
    } catch (e) {
      setBekleyen((m) => { const y = new Map(m); y.delete(b.id); return y; });
      setMesaj("");
      setHata(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Bağlantı kurulamadı. Tekrar dene.");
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
