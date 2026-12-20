"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { MesajListesi, Oneriler, SoruKutusu, useSohbet } from "@/components/asistan/sohbet";
import { Chip, Panel, PanelBaslik, Segment, type ChipTonu } from "@/components/ui";
import type { AsistanYaniti, SoruBaglami } from "@/lib/asistan/yanitlayici";
import { tatilTakvimi } from "@/lib/config/staj-kurallari";
import { YANIT_DURUMU, type OgrencininSorusu } from "@/lib/domain/sorular";
import { bitisTarihiBul } from "@/lib/domain/tarih-ayarlayici";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const tarihYaz = (iso: string, secenek: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { ...secenek, timeZone: "UTC" });

/** Öğrenci asistan sayfası (UYGULAMA_PLANI 3.6): sohbet, tarih ayarlayıcı ve Sorularım. */
export function AsistanEkrani({
  baglam, oneriler, sorularim,
}: {
  baglam: SoruBaglami;
  oneriler: string[];
  sorularim: OgrencininSorusu[];
}) {
  const { mesajlar, bekliyor, sor: gonder } = useSohbet();
  // Tarih ayarlayıcı son hesap sorusunun tarihleriyle açılır; yeni hesap gelince onu gösterir.
  const sonHesap = [...mesajlar].reverse().find((m) => m.kimden === "asistan" && m.yanit.tur === "YANIT" && m.yanit.hesap);
  const ilkHesap = sonHesap?.kimden === "asistan" && sonHesap.yanit.tur === "YANIT" ? sonHesap.yanit.hesap : undefined;
  const [baslangic, setBaslangic] = useState(ilkHesap?.baslangic ?? baglam.baslangic ?? "");
  const [cumartesi, setCumartesi] = useState<"H" | "E">(ilkHesap?.cumartesi ? "E" : "H");
  const yanitGelince = (yanit: AsistanYaniti) => {
    if (yanit.tur === "YANIT" && yanit.hesap) {
      setBaslangic(yanit.hesap.baslangic);
      setCumartesi(yanit.hesap.cumartesi ? "E" : "H");
    }
  };
  const sor = (soru: string) => gonder(soru, yanitGelince);

  return (
    <div className="grid gap-4 xl:h-[calc(100dvh-104px)] xl:min-h-[680px] xl:grid-cols-[minmax(0,1fr)_380px]">
      <Panel className="flex min-h-[560px] flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto max-xl:max-h-[65dvh] px-7 pb-4 pt-6">
          <MesajListesi mesajlar={mesajlar} bekliyor={bekliyor} genis />
        </div>
        <div className="flex flex-col gap-3 px-6 pb-5 pt-2">
          <Oneriler sorular={oneriler} sor={sor} />
          <SoruKutusu sor={sor} bekliyor={bekliyor} ipucu="Stajla ilgili bir soru yaz" />
        </div>
      </Panel>

      <div className="flex min-h-0 flex-col gap-4">
        <TarihAyarlayici baslangic={baslangic} setBaslangic={setBaslangic} cumartesi={cumartesi} setCumartesi={setCumartesi} />
        <Sorularim sorular={sorularim} />
      </div>
    </div>
  );
}

function TarihAyarlayici({
  baslangic,
  setBaslangic,
  cumartesi,
  setCumartesi,
}: {
  baslangic: string;
  setBaslangic: (s: string) => void;
  cumartesi: "H" | "E";
  setCumartesi: (c: "H" | "E") => void;
}) {
  const cmt = cumartesi === "E";
  const gecerli = ISO.test(baslangic) && !Number.isNaN(Date.parse(baslangic));
  const sonuc = useMemo(() => (gecerli ? bitisTarihiBul(baslangic, { cumartesi: cmt }) : null), [baslangic, cmt, gecerli]);
  const yil = gecerli ? Number(baslangic.slice(0, 4)) : null;

  // O yaz (Temmuz–Eylül) sayılan güne denk gelen tatiller.
  const tatiller = useMemo(() => {
    if (!yil) return [];
    return [...tatilTakvimi(yil)]
      .filter(([iso]) => iso >= `${yil}-07-01` && iso <= `${yil}-09-30`)
      .filter(([iso]) => {
        const g = new Date(`${iso}T00:00:00Z`).getUTCDay();
        return g !== 0 && (g !== 6 || cmt);
      })
      .map(([iso, ad]) => ({ iso, ad, dusuldu: !!sonuc?.atlananTatiller.some((t) => t.tarih === iso) }));
  }, [yil, cmt, sonuc]);

  return (
    <Panel className="shrink-0 pb-4">
      <PanelBaslik baslik="Tarih ayarlayıcı" sag={yil && <Chip>{yil} yaz</Chip>} />
      <div className="flex flex-col gap-3 px-[18px]">
        <div className="grid grid-cols-2 gap-2.5">
          <label className="rounded-[18px] bg-surface px-3.5 py-2.5 focus-within:shadow-[inset_0_0_0_2px_var(--ink)]">
            <span className="block text-xs text-ink-5">Başlangıç</span>
            <input
              type="date"
              value={baslangic}
              onChange={(e) => setBaslangic(e.target.value)}
              className="w-full bg-transparent font-mono text-[14px] outline-none"
            />
          </label>
          <div className="rounded-[18px] bg-surface px-3.5 py-2.5">
            <span className="block text-xs text-ink-5">Cumartesi</span>
            <Segment
              className="mt-1 !bg-transparent !p-0"
              secenekler={[
                { deger: "H", etiket: "Hayır" },
                { deger: "E", etiket: "Evet" },
              ]}
              deger={cumartesi}
              degistir={setCumartesi}
            />
          </div>
        </div>

        {sonuc ? (
          <div className="flex items-end justify-between gap-3 rounded-[22px] bg-signal px-4 py-3.5 text-white shadow-sig">
            <div>
              <p className="text-xs text-white/70">Bitiş</p>
              <p className="text-[24px] font-[650] leading-tight tracking-[-0.03em]">
                {tarihYaz(sonuc.bitis, { day: "numeric", month: "long", year: "numeric" })}
              </p>
            </div>
            <p className="text-right text-[13px] text-white/85">
              {tarihYaz(sonuc.bitis, { weekday: "long" })}
              <br />
              tam {sonuc.isGunu} iş günü
            </p>
          </div>
        ) : (
          <p className="rounded-[22px] bg-surface px-4 py-5 text-center text-[13px] text-ink-5">Bir başlangıç tarihi seç.</p>
        )}
        {sonuc && !sonuc.pazartesi && (
          <p className="text-xs text-amber">Özel bir durum yoksa staj pazartesi başlar (el kitabı).</p>
        )}
        {sonuc && !sonuc.tatilTakvimiTam && (
          <p className="text-xs text-amber">Bu yılın bayram tarihleri tanımlı değil; sonuç eksik olabilir.</p>
        )}

        {tatiller.length > 0 && (
          <div>
            <p className="mb-1 text-xs text-ink-5">Bu yaz {cmt ? "iş günlerine" : "hafta içine"} denk gelen tatiller</p>
            {tatiller.map((t) => (
              <div key={t.iso} className="flex items-center gap-3 border-b border-edge py-2 last:border-0">
                <span
                  className={clsx(
                    "shrink-0 rounded-full px-2.5 py-0.5 text-[12.5px]",
                    t.dusuldu ? "bg-ember-bg text-ember" : "bg-surface text-ink-3",
                  )}
                >
                  {tarihYaz(t.iso, { day: "numeric", month: "short" })} {tarihYaz(t.iso, { weekday: "short" })}
                </span>
                <span className="min-w-0 flex-1 text-[13.5px]">{t.ad}</span>
                <span className={clsx("shrink-0 text-xs", t.dusuldu ? "rounded-full bg-ember-bg px-2 py-0.5 text-ember" : "text-ink-5")}>
                  {t.dusuldu ? "düşüldü" : "aralık dışı"}
                </span>
              </div>
            ))}
          </div>
        )}

        <Link
          href={sonuc ? `/ogrenci/basvuru?baslangic=${baslangic}&cumartesi=${cumartesi}` : "#"}
          aria-disabled={!sonuc}
          className={clsx(
            "inline-flex h-[42px] items-center justify-center rounded-full bg-ink text-sm font-semibold text-white transition hover:bg-ink-2",
            !sonuc && "pointer-events-none opacity-50",
          )}
        >
          Bu tarihleri başvuruma aktar
        </Link>
      </div>
    </Panel>
  );
}

const DURUM_CHIP: Record<OgrencininSorusu["durum"], { etiket: string; ton: ChipTonu }> = {
  KOMISYONDA: { etiket: "Komisyonda", ton: "sig" },
  OTOMATIK: { etiket: YANIT_DURUMU.OTOMATIK, ton: "n" },
  YETKILI_INCELEDI: { etiket: YANIT_DURUMU.YETKILI_INCELEDI, ton: "ok" },
  YETKILI_DUZELTTI: { etiket: YANIT_DURUMU.YETKILI_DUZELTTI, ton: "amb" },
  KOMISYON_ONAYLI: { etiket: YANIT_DURUMU.KOMISYON_ONAYLI, ton: "ok" },
};

function Sorularim({ sorular }: { sorular: OgrencininSorusu[] }) {
  const [acik, setAcik] = useState<string>();
  const kutu = useRef<HTMLElement>(null);
  useEffect(() => {
    // Ana sayfadaki "Sorularım" bağlantısı: bölüm sonradan yüklendiği için tarayıcı kendisi kaymaz.
    if (location.hash === "#sorularim") kutu.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <Panel ref={kutu} id="sorularim" className="flex min-h-[200px] flex-1 scroll-mt-6 flex-col target:shadow-[0_0_0_2px_var(--signal)]">
      <PanelBaslik baslik="Sorularım" sag={`${sorular.length} soru`} />
      <div className="min-h-0 flex-1 overflow-y-auto px-[18px] pb-3">
        {sorular.length === 0 && <p className="py-6 text-center text-[13px] text-ink-5">Henüz soru sormadın.</p>}
        {sorular.map(({ soru, durum, yanit }) => {
          const chip = DURUM_CHIP[durum];
          const ac = acik === soru.id;
          return (
            <div key={soru.id} className="border-b border-edge last:border-0">
              <button
                type="button"
                onClick={() => setAcik(ac ? undefined : soru.id)}
                aria-expanded={yanit ? ac : undefined}
                disabled={!yanit}
                className="flex w-full items-center gap-2 py-2.5 text-left text-[13.5px] disabled:cursor-default"
              >
                <span className="min-w-0 flex-1">{soru.metin}</span>
                <Chip ton={chip.ton} className="!px-2 !py-0.5 !text-xs">
                  {durum === "KOMISYON_ONAYLI" && <Check className="size-3" strokeWidth={2.6} />}
                  {chip.etiket}
                </Chip>
                {yanit && <ChevronDown className={clsx("size-4 shrink-0 text-ink-5 transition", ac && "rotate-180")} />}
              </button>
              {ac && yanit && (
                <div className="mb-3 rounded-[16px] bg-surface px-3.5 py-2.5 text-[13px]">
                  <p>{yanit.metin}</p>
                  {yanit.kaynaklar.length > 0 && <p className="mt-1.5 text-xs text-ink-5">{yanit.kaynaklar.join(" · ")}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
