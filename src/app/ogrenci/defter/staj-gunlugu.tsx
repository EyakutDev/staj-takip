"use client";

import { useEffect, useRef, useState } from "react";
import { clsx } from "clsx";
import { Check, ChevronLeft, ChevronRight, CloudOff, Download, ListPlus, LoaderCircle, Lock } from "lucide-react";
import { type Foto, GunlukFotograflari } from "./gunluk-fotograflari";
import { acilisGunu, GUNLUK_EN_FAZLA, GUNLUK_SABLONU as SABLON, haftalaraAyir, notDolu } from "@/lib/gunluk/plan";

type Durum = "bos" | "kaydediliyor" | "kaydedildi" | "hata";

const BEKLEME_MS = 900;

const yaz = (iso: string, secenek: Intl.DateTimeFormatOptions) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { ...secenek, timeZone: "UTC" });
/** Hafta başlığı: "7–11 Aralık", ay değişiyorsa "28 Aralık – 1 Ocak". */
function araligi(gunler: string[]) {
  const [ilk, son] = [gunler[0], gunler.at(-1)!];
  if (ilk === son) return yaz(ilk, { day: "numeric", month: "long" });
  return ilk.slice(5, 7) === son.slice(5, 7)
    ? `${Number(ilk.slice(8))}–${yaz(son, { day: "numeric", month: "long" })}`
    : `${yaz(ilk, { day: "numeric", month: "long" })} – ${yaz(son, { day: "numeric", month: "long" })}`;
}

/** Listede notun ilk satırı görünür; yalnızca boş şablonsa not yok sayılır. */
const onizleme = (metin: string) => notDolu(metin) ? metin.split("\n").map((s) => s.replace(/^-\s*/, "").trim()).find(Boolean) : undefined;

/**
 * Notion düzeninde staj günlüğü: solda (dar ekranda üstte) stajın iş günleri, sağda çerçevesiz
 * yazı sayfası. Kaydet düğmesi yoktur; yazma durunca, gün değişince ve sayfadan çıkarken kaydeder.
 * Kaydedilemeyen not ekranda kalır ve yeniden denenir.
 */
export function StajGunlugu({ basvuruId, gunler, bugun, ilkNotlar, ilkFotolar, yazilir }: {
  basvuruId: string;
  gunler: string[];
  bugun: string;
  ilkNotlar: Record<string, string>;
  ilkFotolar: Record<string, Foto[]>;
  yazilir: boolean;
}) {
  const [notlar, setNotlar] = useState(ilkNotlar);
  const [fotolar, setFotolar] = useState(ilkFotolar);
  const [gun, setGun] = useState(() => acilisGunu(gunler, bugun));
  const [durum, setDurum] = useState<Durum>("bos");
  const [hata, setHata] = useState("");

  /** Kaydedilmeyi bekleyen günler. İstekler sırayla gider: eski metin yenisinin üstüne yazamaz. */
  const bekleyen = useRef(new Map<string, string>());
  const suruyor = useRef(false);
  const sayac = useRef<ReturnType<typeof setTimeout>>(undefined);
  const metinAlani = useRef<HTMLTextAreaElement>(null);
  const liste = useRef<HTMLDivElement>(null);

  const adres = `/api/basvurular/${encodeURIComponent(basvuruId)}/gunluk`;
  const gonder = (g: string, metin: string, keepalive = false) => fetch(adres, {
    method: "PUT", keepalive, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gun: g, metin }),
  });

  async function kaydet() {
    clearTimeout(sayac.current);
    if (suruyor.current || bekleyen.current.size === 0) return;
    suruyor.current = true;
    setDurum("kaydediliyor");
    try {
      while (bekleyen.current.size > 0) {
        const [g, metin] = bekleyen.current.entries().next().value!;
        const yanit = await gonder(g, metin);
        if (!yanit.ok) {
          const govde = await yanit.json().catch(() => null) as { hata?: string } | null;
          throw new Error(govde?.hata ?? "Kaydedilemedi. Tekrar dene.");
        }
        // Kaydederken yazmaya devam edildiyse yeni metin sırada kalır.
        if (bekleyen.current.get(g) === metin) bekleyen.current.delete(g);
      }
      setDurum("kaydedildi");
    } catch (e) {
      setHata(e instanceof Error && !(e instanceof TypeError) ? e.message : "Bağlantı kurulamadı. Notun bu sayfada duruyor.");
      setDurum("hata");
    } finally {
      suruyor.current = false;
    }
  }

  function degistir(metin: string) {
    setNotlar((n) => ({ ...n, [gun]: metin }));
    bekleyen.current.set(gun, metin);
    setDurum("kaydediliyor");
    clearTimeout(sayac.current);
    sayac.current = setTimeout(kaydet, BEKLEME_MS);
  }

  function gunSec(yeni: string) {
    void kaydet();
    setGun(yeni);
  }

  // Sayfadan çıkarken ya da sekme kapanırken bekleyen notlar tarayıcıya bırakılır.
  useEffect(() => {
    const sira = bekleyen.current;
    const birak = () => {
      clearTimeout(sayac.current);
      for (const [g, metin] of sira) void gonder(g, metin, true).then((y) => { if (y.ok && sira.get(g) === metin) sira.delete(g); }, () => {});
    };
    const uyar = (e: BeforeUnloadEvent) => { if (sira.size > 0) e.preventDefault(); };
    window.addEventListener("pagehide", birak);
    window.addEventListener("beforeunload", uyar);
    return () => {
      window.removeEventListener("pagehide", birak);
      window.removeEventListener("beforeunload", uyar);
      birak();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `gonder` yalnızca başvuruya bağlı
  }, [basvuruId]);

  // Seçili gün listede görünür kalır; sayfanın kendisi kaydırılmaz.
  useEffect(() => {
    const kap = liste.current;
    const oge = kap?.querySelector<HTMLElement>('[aria-current="date"]');
    if (!kap || !oge) return;
    kap.scrollTo({
      left: oge.offsetLeft - (kap.clientWidth - oge.offsetWidth) / 2,
      top: oge.offsetTop - (kap.clientHeight - oge.offsetHeight) / 2,
    });
  }, [gun]);

  const sira = gunler.indexOf(gun);
  const metin = notlar[gun] ?? "";
  const yazilan = gunler.filter((g) => notDolu(notlar[g])).length;
  const onceki = gunler[sira - 1];
  const sonraki = gunler[sira + 1];

  return (
    <div className="grid border-t border-edge lg:grid-cols-[250px_minmax(0,1fr)]">
      <div className="min-w-0 border-edge max-lg:border-b lg:border-r">
        <div className="px-4 pb-1 pt-3.5">
          <div className="flex items-center justify-between gap-2 text-[12.5px] text-ink-5">
            <span>{yazilan} / {gunler.length} gün yazıldı</span>
            {/* Kaydedilmemiş not varsa önce kaydedilir; dosya son hâli içersin. */}
            <a href={adres} download title="Bölüm şablonuyla, her iş günü bir sayfa (Word)" className="-my-1 inline-flex min-h-8 items-center gap-1 rounded-lg px-1.5 font-semibold text-signal hover:bg-signal-bg"
              onClick={async (e) => {
                if (bekleyen.current.size === 0) return;
                e.preventDefault();
                const baglanti = e.currentTarget;
                await kaydet();
                // Sıra boşaldıysa ikinci tıklama doğrudan indirir.
                if (bekleyen.current.size === 0) baglanti.click();
              }}>
              <Download className="size-3.5" aria-hidden="true" /> Defteri indir
            </a>
          </div>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-signal transition-[width]" style={{ width: `${(yazilan / gunler.length) * 100}%` }} />
          </div>
        </div>
        <nav aria-label="Staj günleri">
          <div ref={liste} className="relative flex gap-1.5 overflow-x-auto px-3 [scrollbar-width:none] lg:[scrollbar-width:thin] py-2.5 lg:h-[500px] lg:flex-col lg:gap-0 lg:overflow-y-auto lg:pb-4">
            {haftalaraAyir(gunler).map((h) => (
              <div key={h.no} className="flex gap-1.5 lg:flex-col lg:gap-0.5">
                <p className="px-2 pb-1 pt-2.5 text-[11.5px] text-ink-5 max-lg:hidden"><span className="font-semibold">{h.no}. hafta</span> · {araligi(h.gunler)}</p>
                {h.gunler.map((g) => (
                  <GunDugmesi key={g} gun={g} secili={g === gun} bugun={g === bugun} gelecek={g > bugun}
                    ozet={onizleme(notlar[g] ?? "") ?? (fotolar[g]?.length ? `${fotolar[g].length} fotoğraf` : undefined)} sec={() => gunSec(g)} />
                ))}
              </div>
            ))}
          </div>
        </nav>
      </div>

      <div className="flex min-w-0 flex-col px-5 pb-5 pt-5 sm:px-9 sm:pt-7">
        <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px] text-ink-5">
          <span>{sira + 1}. iş günü{gun === bugun && <span className="font-semibold text-signal"> · Bugün</span>}</span>
          <span role="status" className="flex items-center gap-1.5">
            {durum === "kaydediliyor" && <><LoaderCircle className="size-3.5 animate-spin" aria-hidden="true" /> Kaydediliyor</>}
            {durum === "kaydedildi" && <><Check className="size-3.5 text-ok" aria-hidden="true" /> Kaydedildi</>}
            {durum === "hata" && <span className="flex items-center gap-1.5 text-ember"><CloudOff className="size-3.5" aria-hidden="true" /> Kaydedilemedi</span>}
          </span>
        </div>
        <h3 className="mt-1 text-[26px] font-[650] leading-tight tracking-[-0.03em] sm:text-[30px]">
          {yaz(gun, { day: "numeric", month: "long" })} <span className="font-medium text-ink-5">{yaz(gun, { weekday: "long" })}</span>
        </h3>
        {durum === "hata" && (
          <p role="alert" className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl bg-ember-bg px-3 py-2 text-[13px] text-ember">
            {hata} <button type="button" onClick={kaydet} className="font-semibold underline">Tekrar dene</button>
          </p>
        )}

        {gun > bugun ? (
          <p className="mt-4 flex flex-1 items-start gap-2 text-ink-5"><Lock className="mt-0.5 size-4" aria-hidden="true" /> Bu gün geldiğinde yazabilirsin.</p>
        ) : yazilir ? (
          <>
            <div className="relative flex flex-1 flex-col">
              <textarea ref={metinAlani} value={metin} onChange={(e) => degistir(e.target.value)} onBlur={kaydet}
                maxLength={GUNLUK_EN_FAZLA}
                // Sayfanın kendisi yazı alanıdır; genel odak halkası çerçeve gibi durmasın.
                style={{ outline: "none" }} aria-label={`${yaz(gun, { day: "numeric", month: "long" })} notu`}
                placeholder={gun === bugun ? "Bugün ne yaptın?" : "Bu gün ne yaptın?"}
                className="field-sizing-content mt-4 min-h-[260px] w-full flex-1 resize-none bg-transparent text-[16px] leading-[1.7] text-ink-2 placeholder:text-ink-5 lg:min-h-[330px]" />
              {!metin && (
                <button type="button" className="absolute left-0 top-[46px] inline-flex min-h-9 w-fit items-center gap-2 rounded-xl px-2.5 text-[13px] font-medium text-ink-3 shadow-edge hover:bg-surface"
                  onClick={() => {
                    degistir(SABLON);
                    // İlk maddenin sonuna gelinir; React yeni metni yazdıktan sonra.
                    requestAnimationFrame(() => {
                      const yer = SABLON.indexOf("- ") + 2;
                      metinAlani.current?.focus();
                      metinAlani.current?.setSelectionRange(yer, yer);
                    });
                  }}>
                  <ListPlus className="size-4" aria-hidden="true" /> Başlıklarla başla
                </button>
              )}
            </div>
          </>
        ) : (
          <p className="mt-4 min-h-[200px] flex-1 whitespace-pre-wrap text-[16px] leading-[1.7] text-ink-2 wrap-anywhere">
            {metin || <span className="text-ink-5">Bu güne not yazılmamış.</span>}
          </p>
        )}
        {gun <= bugun && (
          <GunlukFotograflari key={gun} basvuruId={basvuruId} gun={gun} fotolar={fotolar[gun] ?? []} yazilir={yazilir}
            degisti={(liste) => setFotolar((f) => ({ ...f, [gun]: liste }))} />
        )}

        <div className="mt-3 flex flex-wrap gap-x-1 border-t border-edge pt-3 text-[13px] font-medium text-ink-3">
          {onceki && (
            <button type="button" onClick={() => gunSec(onceki)} className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2 hover:bg-surface">
              <ChevronLeft className="size-4" aria-hidden="true" /> {yaz(onceki, { day: "numeric", month: "long" })}
            </button>
          )}
          {sonraki && sonraki <= bugun && (
            <button type="button" onClick={() => gunSec(sonraki)} className="inline-flex min-h-9 items-center gap-1 rounded-xl px-2 hover:bg-surface">
              {yaz(sonraki, { day: "numeric", month: "long" })} <ChevronRight className="size-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/** Dar ekranda küçük takvim karesi, geniş ekranda notun ilk satırını gösteren liste satırı. */
function GunDugmesi({ gun, secili, bugun, gelecek, ozet, sec }: {
  gun: string;
  secili: boolean;
  bugun: boolean;
  gelecek: boolean;
  ozet?: string;
  sec: () => void;
}) {
  const altyazi = ozet ?? (bugun ? "Bugün" : gelecek ? "" : "Boş");
  return (
    <button type="button" onClick={sec} disabled={gelecek} aria-current={secili ? "date" : undefined}
      aria-label={`${yaz(gun, { day: "numeric", month: "long", weekday: "long" })}, ${ozet ? "yazıldı" : gelecek ? "henüz gelmedi" : "boş"}`}
      className={clsx(
        "flex shrink-0 items-center rounded-xl transition max-lg:w-12 max-lg:flex-col max-lg:py-1.5 lg:w-full lg:gap-2.5 lg:px-2 lg:py-1.5 lg:text-left",
        secili ? "bg-signal-bg" : "enabled:hover:bg-surface",
        gelecek && "cursor-default opacity-45",
      )}>
      <span className="text-[11px] text-ink-5 lg:hidden">{yaz(gun, { weekday: "short" })}</span>
      <span className={clsx("grid size-7 shrink-0 place-items-center rounded-lg text-[13.5px] font-semibold",
        bugun ? "bg-signal text-white" : secili ? "text-signal" : "text-ink")}>
        {Number(gun.slice(8))}
      </span>
      <span className="min-w-0 flex-1 leading-tight max-lg:hidden">
        <span className={clsx("block text-[13px] font-medium", secili && "text-signal")}>
          {yaz(gun, { weekday: "long" })}
        </span>
        <span className={clsx("block h-[15px] truncate text-[12px]", ozet ? "text-ink-3" : "text-ink-5")}>{altyazi}</span>
      </span>
      <span aria-hidden="true" className={clsx("size-1.5 shrink-0 rounded-full max-lg:mt-1", ozet ? "bg-signal" : "bg-transparent")} />
    </button>
  );
}
