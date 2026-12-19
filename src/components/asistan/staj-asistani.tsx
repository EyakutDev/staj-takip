"use client";

import clsx from "clsx";
import { useEffect, useRef, useState } from "react";
import { BadgeCheck, BookMarked, Bot, Forward, MessageCircle, Send, X } from "lucide-react";
import { sahteYanitlayici, type AsistanYaniti } from "@/lib/asistan/yanitlayici";

type Mesaj = { kimden: "ogrenci"; metin: string } | { kimden: "asistan"; yanit: AsistanYaniti };

const ORNEKLER = [
  "Ücretli stajda hangi belgeler gerekiyor?",
  "2027-07-05 ile 2027-07-23 arası yeterli gün mü?",
  "Sicil fişini nasıl teslim ederim?",
];

export function StajAsistani() {
  const [acik, setAcik] = useState(false);
  const [mesajlar, setMesajlar] = useState<Mesaj[]>([]);
  const [girdi, setGirdi] = useState("");
  const [bekliyor, setBekliyor] = useState(false);
  const altRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Not: Yeni Chromium sürümlerinde scrollIntoView bir Promise döndürüyor; React bunu
    // temizleme fonksiyonu sanmasın diye gövdeyi süslü parantezle yazıyoruz.
    altRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [mesajlar, bekliyor]);

  async function sor(soru: string) {
    if (!soru.trim() || bekliyor) return;
    setMesajlar((m) => [...m, { kimden: "ogrenci", metin: soru }]);
    setGirdi("");
    setBekliyor(true);
    const yanit = await sahteYanitlayici.yanitla(soru);
    setMesajlar((m) => [...m, { kimden: "asistan", yanit }]);
    setBekliyor(false);
  }

  return (
    <>
      {acik && (
        <div className="fixed bottom-24 right-6 z-30 flex h-[540px] w-[380px] flex-col overflow-hidden rounded-2xl border border-cizgi bg-yuzey shadow-2xl shadow-slate-900/10">
          <div className="flex items-center gap-3 bg-vurgu-900 px-4 py-3 text-white">
            <span className="grid size-8 place-items-center rounded-full bg-white/10">
              <Bot className="size-4" />
            </span>
            <div className="flex-1 leading-tight">
              <p className="text-sm font-semibold">Staj asistanı</p>
              <p className="text-[11px] text-white/70">Yönergeye dayanarak yanıtlar</p>
            </div>
            <button onClick={() => setAcik(false)} aria-label="Kapat" className="rounded p-1 hover:bg-white/10">
              <X className="size-4" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {mesajlar.length === 0 && (
              <div className="space-y-2">
                <p className="text-sm text-soluk">Merhaba! Staj süreciyle ilgili sorularını yanıtlayabilirim. Örneğin:</p>
                {ORNEKLER.map((o) => (
                  <button
                    key={o}
                    onClick={() => sor(o)}
                    className="block w-full rounded-xl border border-cizgi px-3 py-2 text-left text-sm hover:border-vurgu-500 hover:bg-vurgu-50"
                  >
                    {o}
                  </button>
                ))}
              </div>
            )}
            {mesajlar.map((m, i) =>
              m.kimden === "ogrenci" ? (
                <div key={i} className="ml-10 rounded-2xl rounded-br-md bg-vurgu-600 px-3.5 py-2 text-sm text-white">
                  {m.metin}
                </div>
              ) : (
                <AsistanBalonu key={i} yanit={m.yanit} />
              ),
            )}
            {bekliyor && (
              <div className="flex w-16 gap-1 rounded-2xl bg-zemin px-3.5 py-3">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${i * 120}ms` }} />
                ))}
              </div>
            )}
            <div ref={altRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sor(girdi);
            }}
            className="flex gap-2 border-t border-cizgi p-3"
          >
            <input
              value={girdi}
              onChange={(e) => setGirdi(e.target.value)}
              placeholder="Sorunu yaz…"
              className="h-10 flex-1 rounded-lg border border-cizgi px-3 text-sm outline-none focus:border-vurgu-500"
            />
            <button
              disabled={!girdi.trim() || bekliyor}
              className="grid size-10 place-items-center rounded-lg bg-vurgu-600 text-white disabled:opacity-40"
              aria-label="Gönder"
            >
              <Send className="size-4" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setAcik((a) => !a)}
        className="fixed bottom-6 right-6 z-30 grid size-14 place-items-center rounded-full bg-vurgu-600 text-white shadow-lg shadow-vurgu-600/30 transition hover:scale-105 hover:bg-vurgu-700"
        aria-label="Staj asistanını aç"
      >
        {acik ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </>
  );
}

function AsistanBalonu({ yanit }: { yanit: AsistanYaniti }) {
  return (
    <div
      className={clsx(
        "mr-6 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm",
        yanit.tur === "YETKILIYE_AKTARILDI" ? "bg-orange-50 text-orange-900" : "bg-zemin",
      )}
    >
      {yanit.tur === "YETKILIYE_AKTARILDI" && (
        <p className="mb-1 flex items-center gap-1 text-xs font-semibold">
          <Forward className="size-3.5" /> Komisyona iletildi
        </p>
      )}
      <p>{yanit.metin}</p>
      {yanit.tur === "YANIT" && (
        <div className="mt-2 space-y-1 border-t border-cizgi pt-2">
          {yanit.kaynaklar.map((k, i) => (
            <p key={i} className="flex items-center gap-1.5 text-[11px] text-soluk">
              <BookMarked className="size-3" />
              {k.baslik}
              {k.madde && ` · ${k.madde}`} · güncelleme {k.guncelleme}
            </p>
          ))}
          {yanit.dogrulandi && (
            <p className="flex items-center gap-1.5 text-[11px] font-medium text-emerald-700">
              <BadgeCheck className="size-3" /> Yetkili tarafından doğrulanmış yanıt
            </p>
          )}
        </div>
      )}
    </div>
  );
}
