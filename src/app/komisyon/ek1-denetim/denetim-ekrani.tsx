"use client";

import { useState } from "react";
import { ArrowUpRight, ClipboardCheck } from "lucide-react";
import { Buton, Chip, Panel, PanelBaslik, Segment, type ChipTonu } from "@/components/ui";
import type { Ek1DenetimSonucu } from "@/lib/denetci/ek1";
import type { denetimOrnekleri } from "@/lib/denetci/ornekler";
import type { Belge, KontrolSonucu } from "@/lib/domain/types";
import { Ek1Belgesi } from "../ek1-belgesi";

const SONUC: Record<KontrolSonucu, { ad: string; ton: ChipTonu }> = {
  TAMAM: { ad: "Doğru", ton: "ok" },
  EKSIK: { ad: "Yanlış", ton: "emb" },
  UYARI: { ad: "Belirsiz", ton: "amb" },
  OKUNAMADI: { ad: "Okunamadı", ton: "sig" },
};
const KARAR_TURU = { KURAL: "Kural", MODEL: "Model", MODEL_PDF: "Model · PDF" };
const GORUNUMLER = [
  { deger: "tum", etiket: "Tümü" },
  { deger: "sorunlu", etiket: "İncelenecek" },
] as const;

type Yontem = "sahte" | "openai";
const SECICI = "mt-1 block w-full rounded-xl bg-surface px-3 py-2 text-ink shadow-edge-in";

export function Ek1DenetimEkrani({ ornekler }: { ornekler: typeof denetimOrnekleri }) {
  const [kod, setKod] = useState(ornekler[0].kod);
  const [yontem, setYontem] = useState<Yontem>("sahte");
  const [sonuc, setSonuc] = useState<Ek1DenetimSonucu>();
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState("");
  const [gorunum, setGorunum] = useState<(typeof GORUNUMLER)[number]["deger"]>("tum");
  const [aktif, setAktif] = useState<string | null>(null);

  const ornek = ornekler.find((o) => o.kod === kod)!;
  const belge: Belge | undefined = sonuc && {
    id: kod, tur: "BASVURU_FORMU", durum: "INCELEMEDE", surumler: [], kontroller: sonuc.kontroller,
  };
  const incelenecek = sonuc?.kontroller.filter((m) => m.sonuc !== "TAMAM").length ?? 0;

  function temizle() {
    setSonuc(undefined);
    setHata("");
    setAktif(null);
    setGorunum("tum");
  }

  async function denetle() {
    temizle();
    setBekliyor(true);
    try {
      const query = new URLSearchParams({ ornek: kod, yontem });
      const istek = await fetch(`/api/ek1-denetim?${query}`, { method: "POST" });
      const veri = await istek.json();
      if (!istek.ok) setHata(typeof veri.hata === "string" ? veri.hata : "Denetim tamamlanamadı.");
      else setSonuc(veri as Ek1DenetimSonucu);
    } catch {
      setHata("Denetçiye ulaşılamadı. Biraz sonra tekrar dene.");
    } finally {
      setBekliyor(false);
    }
  }

  return (
    <>
      <Panel className="px-5 py-4">
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,0.6fr)_auto]">
          <label className="text-[13px] font-medium text-ink-3">
            Sentetik örnek
            <select value={kod} disabled={bekliyor} className={SECICI} onChange={(e) => {
              const secilen = ornekler.find((o) => o.kod === e.target.value)!;
              setKod(secilen.kod);
              if (!secilen.pdf) setYontem("sahte");
              temizle();
            }}>
              {ornekler.map((o) => <option key={o.kod} value={o.kod}>{o.kod} · {o.ad}</option>)}
            </select>
          </label>
          <label className="text-[13px] font-medium text-ink-3">
            Denetçi
            <select value={yontem} disabled={bekliyor} className={SECICI} onChange={(e) => {
              setYontem(e.target.value as Yontem);
              temizle();
            }}>
              <option value="sahte">Sahte denetçi</option>
              <option value="openai" disabled={!ornek.pdf}>OpenAI · Sentetik PDF</option>
            </select>
          </label>
          <Buton varyant="ink" disabled={bekliyor} onClick={denetle}>
            <ClipboardCheck className="size-4" aria-hidden="true" /> {bekliyor ? "Denetleniyor…" : "Denetimi çalıştır"}
          </Buton>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-3">
          <span>{ornek.aciklama}</span>
          {ornek.pdf && <a href={`/sentetik-ek1/${kod}.pdf`} target="_blank" rel="noreferrer"
            className="inline-flex items-center gap-1 font-medium text-signal hover:underline">
            Sentetik PDF&apos;i aç <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>}
        </div>
        {hata && <p role="alert" className="mt-3 rounded-xl bg-ember-bg px-3 py-2 text-[13px] text-ember">{hata}</p>}
      </Panel>
      <p role="status" className="sr-only">
        {bekliyor ? "Denetim çalışıyor." : sonuc ? `${sonuc.kararlar.length} madde, ${incelenecek} inceleme gerekiyor.` : ""}
      </p>
      {sonuc && belge && (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
          <Panel className="min-w-0">
            <PanelBaslik baslik="Okunan EK-1" sag={<Chip>{yontem === "openai" ? "OpenAI" : "Sahte okuma"}</Chip>} />
            {sonuc.kararlar[0].sonuc === "DOGRU" ? (
              <div className="overflow-x-auto px-4 pb-5">
                <div className="kagit min-w-[420px] rounded-[22px] bg-card px-4 py-6">
                  <Ek1Belgesi okuma={sonuc.okuma} belge={belge} secim={{ aktif, sec: setAktif, sorunlu: gorunum === "sorunlu" }} />
                </div>
              </div>
            ) : <p className="px-5 pb-5 text-ink-3">Belge türü doğrulanamadı.</p>}
          </Panel>
          <Panel className="min-w-0">
            <PanelBaslik baslik="Denetim maddeleri" sag={<Chip ton={incelenecek ? "amb" : "ok"}>{incelenecek} inceleme</Chip>} />
            <div className="px-4 pb-4">
              <Segment koyu={false} secenekler={GORUNUMLER} deger={gorunum} degistir={setGorunum} />
              <ul aria-label="EK-1 sonuçları" className="mt-3 flex max-h-[660px] flex-col gap-2 overflow-y-auto p-0.5">
                {sonuc.kararlar.map((karar, i) => {
                  const kontrol = sonuc.kontroller[i];
                  const { ad, ton } = SONUC[kontrol.sonuc];
                  if (gorunum === "sorunlu" && kontrol.sonuc === "TAMAM") return null;
                  return (
                    <li key={kontrol.id}>
                      <button type="button" aria-pressed={aktif === kontrol.id} onClick={() => setAktif(kontrol.id)}
                        className="w-full rounded-[18px] bg-surface px-3.5 py-2.5 text-left hover:bg-surface-2 aria-pressed:shadow-edge-in">
                        <span className="flex flex-wrap items-center gap-1.5">
                          <span className="mr-auto font-medium">{kontrol.baslik}</span>
                          <Chip className="px-2 py-0.5 text-xs">{KARAR_TURU[karar.kararTuru]}</Chip>
                          <Chip ton={ton} className="px-2 py-0.5 text-xs">{ad}</Chip>
                        </span>
                        <span className="mt-1 block text-[13px] text-ink-3">{karar.gerekce}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {gorunum === "sorunlu" && !incelenecek && <p className="px-3 py-4 text-center text-ink-5">İnceleme gerektiren madde yok.</p>}
            </div>
          </Panel>
        </div>
      )}
    </>
  );
}
