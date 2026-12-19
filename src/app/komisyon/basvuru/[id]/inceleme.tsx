"use client";

import clsx from "clsx";
import { useState } from "react";
import { Bot, CheckCircle2, Cog, History, MessageSquareQuote, RotateCcw, User } from "lucide-react";
import { Buton, Kart, KartBaslik, Rozet, SONUC_GORUNUM, SonucIkonu, tarihYaz } from "@/components/ui";
import { DurumRozeti } from "@/components/ui/durum-rozeti";
import { BELGE_ETIKETLERI } from "@/lib/config/staj-kurallari";
import { DURUM_BILGISI, GECISLER, gecisYap } from "@/lib/domain/durum";
import type { Basvuru, BasvuruDurumu, KontrolMaddesi } from "@/lib/domain/types";

const KAYNAK_IKON = { KURAL: Cog, YAPAY_ZEKA: Bot, INSAN: User } as const;
const KAYNAK_ETIKET = { KURAL: "Kural", YAPAY_ZEKA: "Yapay zekâ", INSAN: "İnsan" } as const;

export function Inceleme({ basvuru }: { basvuru: Basvuru }) {
  const [belgeId, setBelgeId] = useState(basvuru.belgeler[0]?.id);
  const [seciliKontrol, setSeciliKontrol] = useState<string | null>(null);
  const [durum, setDurum] = useState<BasvuruDurumu>(basvuru.durum);
  const [not, setNot] = useState("");
  const [karar, setKarar] = useState<string | null>(null);

  const belge = basvuru.belgeler.find((d) => d.id === belgeId) ?? basvuru.belgeler[0];
  const gecisler = GECISLER[durum].filter((g) => g.roller.includes("KOMISYON"));

  function uygula(hedef: BasvuruDurumu, eylem: string) {
    setDurum(gecisYap(durum, hedef, "KOMISYON"));
    setKarar(eylem);
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      {/* Sol: belge görüntüleyici */}
      <Kart className="overflow-hidden">
        <div className="flex gap-1 overflow-x-auto border-b border-cizgi px-3 py-2">
          {basvuru.belgeler.map((d) => {
            const sorun = d.kontroller.some((k) => k.sonuc !== "TAMAM");
            return (
              <button
                key={d.id}
                onClick={() => {
                  setBelgeId(d.id);
                  setSeciliKontrol(null);
                }}
                className={clsx(
                  "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm",
                  d.id === belge?.id ? "bg-vurgu-50 font-medium text-vurgu-700" : "text-soluk hover:bg-zemin",
                )}
              >
                {sorun && <span className="size-1.5 rounded-full bg-orange-500" />}
                {BELGE_ETIKETLERI[d.tur]}
                <span className="text-xs opacity-60">v{d.surumler.length}</span>
              </button>
            );
          })}
        </div>
        <div className="bg-slate-100 p-6">
          <SahteBelge basvuru={basvuru} vurgulu={seciliKontrol} tur={belge?.tur} />
        </div>
      </Kart>

      {/* Sağ: kontrol listesi ve karar */}
      <div className="space-y-6">
        {karar && (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-medium">“{karar}” uygulandı</p>
              <p className="mt-0.5 text-xs">
                Yeni durum: <DurumRozeti durum={durum} /> · Öğrenciye bildirim gönderildi (demo).
              </p>
              <p className="mt-1 text-xs opacity-80">Öğrencinin göreceği mesaj: “{DURUM_BILGISI[durum].ogrenciMesaji}”</p>
            </div>
          </div>
        )}

        {basvuru.ogrenciAciklamasi && (
          <Kart className="border-violet-200 bg-violet-50/50 p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-violet-800">
              <MessageSquareQuote className="size-4" /> Öğrenci “yine de gönder” dedi
            </p>
            <p className="mt-1.5 text-sm text-violet-900">“{basvuru.ogrenciAciklamasi}”</p>
          </Kart>
        )}

        <Kart>
          <KartBaslik
            baslik="Kontrol listesi"
            aciklama="Bir maddeye tıkla, belgedeki ilgili alan vurgulanır"
            sag={<Ozet kontroller={belge?.kontroller ?? []} />}
          />
          <ul className="max-h-[360px] divide-y divide-cizgi overflow-y-auto">
            {belge?.kontroller.map((k) => {
              const KaynakIkon = KAYNAK_IKON[k.kaynak];
              return (
                <li key={k.id}>
                  <button
                    onClick={() => setSeciliKontrol(k.id === seciliKontrol ? null : k.id)}
                    className={clsx(
                      "flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-zemin",
                      seciliKontrol === k.id && "bg-vurgu-50/60",
                    )}
                  >
                    <SonucIkonu sonuc={k.sonuc} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{k.baslik}</p>
                      {k.aciklama && <p className="mt-0.5 text-xs text-soluk">{k.aciklama}</p>}
                    </div>
                    <span title={KAYNAK_ETIKET[k.kaynak]} className="mt-0.5 text-soluk">
                      <KaynakIkon className="size-3.5" />
                    </span>
                  </button>
                </li>
              );
            })}
            {belge?.kontroller.length === 0 && (
              <li className="px-5 py-6 text-center text-xs text-soluk">Bu belge için kontrol yok.</li>
            )}
          </ul>
        </Kart>

        <Kart>
          <KartBaslik baslik="Karar" />
          <div className="space-y-3 p-5">
            <textarea
              rows={3}
              value={not}
              onChange={(e) => setNot(e.target.value)}
              placeholder="Düzeltme gerekçesi (öğrenci bu metni görür)"
              className="w-full rounded-lg border border-cizgi p-2.5 text-sm outline-none focus:border-vurgu-500"
            />
            <div className="flex flex-wrap gap-2">
              {gecisler.map((g) => {
                const duzeltme = g.hedef.includes("DUZELTME");
                return (
                  <Buton
                    key={g.hedef}
                    varyant={duzeltme ? "tehlike" : "birincil"}
                    disabled={duzeltme && not.trim().length < 5}
                    onClick={() => uygula(g.hedef, g.eylem)}
                    className="flex-1"
                  >
                    {duzeltme ? <RotateCcw className="size-4" /> : <CheckCircle2 className="size-4" />}
                    {g.eylem}
                  </Buton>
                );
              })}
              {gecisler.length === 0 && <p className="text-xs text-soluk">Bu durumda komisyonun yapacağı bir işlem yok.</p>}
            </div>
          </div>
        </Kart>

        <Kart>
          <KartBaslik baslik="İşlem geçmişi" aciklama="Yıllar sonra da erişilebilir kayıt" sag={<History className="size-4 text-soluk" />} />
          <ol className="space-y-3 p-5">
            {basvuru.gecmis.map((g, i) => (
              <li key={i} className="flex gap-3 text-xs">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-slate-300" />
                <div>
                  <p>
                    <span className="font-medium">{g.islem}</span>
                    {g.detay && <span className="text-soluk"> · {g.detay}</span>}
                  </p>
                  <p className="text-soluk">
                    {g.kullanici} · {tarihYaz(g.tarih, true)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Kart>
      </div>
    </div>
  );
}

function Ozet({ kontroller }: { kontroller: KontrolMaddesi[] }) {
  const sayilar = (["EKSIK", "OKUNAMADI", "UYARI"] as const)
    .map((s) => ({ s, n: kontroller.filter((k) => k.sonuc === s).length }))
    .filter((x) => x.n > 0);
  if (sayilar.length === 0) return <Rozet ton="yesil">Tümü tamam</Rozet>;
  return (
    <div className="flex gap-1">
      {sayilar.map(({ s, n }) => (
        <Rozet key={s} ton={SONUC_GORUNUM[s].ton}>
          {n} {SONUC_GORUNUM[s].etiket.toLowerCase()}
        </Rozet>
      ))}
    </div>
  );
}

/** Gerçek PDF görüntüleyici gelene kadar formun basit bir canlandırması. */
function SahteBelge({ basvuru, vurgulu, tur }: { basvuru: Basvuru; vurgulu: string | null; tur?: string }) {
  const v = (...id: string[]) =>
    vurgulu && id.includes(vurgulu) ? "ring-2 ring-vurgu-500 ring-offset-2 bg-vurgu-50" : "";
  const o = basvuru.ogrenci;
  return (
    <div className="kagit mx-auto aspect-[1/1.414] max-w-xl rounded-sm bg-white p-10 text-[11px] text-slate-700 shadow-md">
      <p className="text-center text-xs font-semibold uppercase tracking-wide">
        {tur ? BELGE_ETIKETLERI[tur as keyof typeof BELGE_ETIKETLERI] : "Belge"}
      </p>
      <p className={clsx("mt-1 text-center text-[10px] text-slate-400 rounded", v("md-25"))}>KDYS.FR.0296 · Rev 01</p>
      <div className={clsx("mt-6 grid grid-cols-2 gap-x-6 gap-y-2 rounded p-1", v("md-1", "md-2", "md-3", "md-4"))}>
        <span>Ad Soyad: <b>{o.ad} {o.soyad}</b></span>
        <span>No: <b>{o.numara}</b></span>
        <span>T.C.: <b>100•••••146</b></span>
        <span>Tel: <b>{o.telefon}</b></span>
      </div>
      <div className={clsx("mt-4 grid grid-cols-2 gap-x-6 gap-y-2 rounded p-1", v("md-5", "md-6", "md-7", "md-8", "md-12", "md-26"))}>
        <span>Firma: <b>{basvuru.firma}</b></span>
        <span>Şehir: <b>{basvuru.firmaSehir}</b></span>
        <span>Başlangıç: <b>{tarihYaz(basvuru.baslangic)}</b></span>
        <span>Bitiş: <b>{tarihYaz(basvuru.bitis)}</b></span>
      </div>
      <div className="mt-6 space-y-1.5">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-1.5 rounded bg-slate-100" style={{ width: `${70 + ((i * 13) % 30)}%` }} />
        ))}
      </div>
      <div className={clsx("mt-12 grid grid-cols-2 gap-8 rounded p-1", v("md-0"))}>
        <div className={clsx("rounded border border-dashed border-slate-200 p-3 text-center", v("md-21", "md-22"))}>
          <p className="font-serif text-lg italic text-slate-500">{o.ad[0]}. {o.soyad}</p>
          <p className="mt-1 text-[10px] text-slate-400">Öğrenci imzası</p>
        </div>
        <div className={clsx("relative rounded border border-dashed border-slate-200 p-3 text-center", v("md-15", "md-16", "md-17", "md-18", "md-19", "md-20"))}>
          <span className="absolute left-1/2 top-1 grid size-14 -translate-x-1/2 place-items-center rounded-full border-2 border-blue-300/60 text-[7px] text-blue-400/70">
            {basvuru.firma.split(" ")[0].toLocaleUpperCase("tr-TR")}
          </span>
          <p className="font-serif text-lg italic text-slate-400/60">~ ~</p>
          <p className="mt-1 text-[10px] text-slate-400">Firma yetkilisi imza / kaşe</p>
        </div>
      </div>
    </div>
  );
}
