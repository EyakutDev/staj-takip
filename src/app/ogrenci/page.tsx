import clsx from "clsx";
import { ArrowRight, Check, ChevronRight, Clock3, Plus } from "lucide-react";
import Link from "next/link";
import { AsistanKarti } from "@/components/asistan/asistan-karti";
import { Chip, Panel, PanelBaslik, SayfaBasligi, tarihYaz, type ChipTonu } from "@/components/ui";
import { BELGE_CHIP } from "@/components/ui/durum-rozeti";
import { ORNEK_SORULAR } from "@/lib/asistan/yanitlayici";
import { belgeCapasi, belgeDosyaYolu } from "@/lib/belgeler/dosya";
import { BELGE_ETIKETLERI } from "@/lib/config/staj-kurallari";
import { ANA_ASAMALAR, DURUM_BILGISI, OGRENCI_HERO, asamaIndeksi } from "@/lib/domain/durum";
import { ogrenciGecmisi, type GecmisOlayi } from "@/lib/domain/ogrenci-gecmisi";
import type { Basvuru, BasvuruDurumu, Belge } from "@/lib/domain/types";
import { Suspense } from "react";
import { DEMO_DONEM } from "@/lib/mock-data";
import { ogrenciPaneliniOku, raporGunu } from "@/lib/veri/okuma";
import { yeniBasvuruAcilabilir } from "@/lib/basvuru/taslak-plani";
import { sorularimiOku } from "@/lib/asistan/sohbet-okuma";

/** Öğrencinin defter sayfasında yapacağı adım (staj başlatma, defter teslimi). */
const DEFTER_EYLEMI: Partial<Record<BasvuruDurumu, string>> = {
  BUROYA_ILETILDI: "Staja başladığında işaretle",
  STAJDA: "Defterini yükle ve teslim et",
  STAJ_SONU_DUZELTME: "Defter düzeltmesini yükle",
};

/** Sırası öğrencide olan başvurunun formdaki adımı; düzeltmede ilk işaretli belgeye gider. */
function basvuruEylemi(b: Basvuru): { href: string; metin: string } | undefined {
  if (b.durum === "TASLAK") return { href: "/ogrenci/basvuru", metin: "Başvuruya devam et" };
  if (b.durum !== "DUZELTME_BEKLIYOR") return undefined;
  const ilk = b.belgeler.find((d) => d.durum === "DUZELTME");
  return { href: ilk ? `/ogrenci/basvuru#${belgeCapasi(ilk.tur)}` : "/ogrenci/basvuru", metin: "Düzeltmeye başla" };
}

/** Öğrencinin aşama çizgisi: sigortayı büro yaptığı için gösterilmez (kullanıcı kararı). */
const OGRENCI_ASAMALARI = ANA_ASAMALAR.map((a, i) => ({ a, i })).filter(({ a }) => a.kisa !== "Sigorta");

const uzunTarih = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  const gunAy = d.toLocaleDateString("tr-TR", { day: "numeric", month: "long", timeZone: "UTC" });
  return `${gunAy}, ${d.toLocaleDateString("tr-TR", { weekday: "long", timeZone: "UTC" })}`;
};

export default function OgrenciAnaSayfa() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <AnaSayfaIcerigi />
    </Suspense>
  );
}

/** Oturumdaki öğrencinin başvurusu istek anında okunur. */
async function AnaSayfaIcerigi() {
  const { kullanici, basvurular, son: b } = await ogrenciPaneliniOku();
  const bugun = await raporGunu();
  const soruSayisi = (await sorularimiOku(kullanici.id)).length;
  const asistan = <AsistanKarti oneriler={ORNEK_SORULAR.slice(0, 3)} soruSayisi={soruSayisi} />;
  if (!b) {
    return (
      <>
        <SayfaBasligi baslik={`Merhaba ${kullanici.ad}`} aciklama={uzunTarih(bugun)} />
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="k-hero p-6 sm:px-7 sm:py-[26px]">
          <h2 className="text-[30px] font-[650] leading-tight tracking-[-0.03em] sm:text-[34px]">İlk staj başvurunu başlat</h2>
          <p className="mt-2 max-w-[56ch] text-[15px] text-white/85">
            {DEMO_DONEM} dönemi için firma ve staj bilgilerini gir. Taslağı kaydettikten sonra belgelerini yükleyebilirsin.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/ogrenci/basvuru"
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-ink hover:bg-white/90">
              Başvuru başlat <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/ogrenci/asistan"
              className="inline-flex min-h-[42px] items-center rounded-full bg-white/15 px-5 text-sm font-semibold text-white hover:bg-white/25">
              Staj tarihlerini planla
            </Link>
          </div>
        </section>
        <div className="max-lg:hidden">{asistan}</div>
        </div>
      </>
    );
  }
  const yeniAcilabilir = Boolean(process.env.DATABASE_URL) && yeniBasvuruAcilabilir(basvurular.map((x) => x.durum));
  const asama = asamaIndeksi(b.durum);
  const hero = OGRENCI_HERO[b.durum];
  const notGirildi = b.durum === "TAMAMLANDI" && b.notGirildi;
  const ek1 = b.belgeler.find((d) => d.tur === "BASVURU_FORMU");
  const surum = Math.max(0, ...b.belgeler.map((d) => d.surumler.length));
  const eylem = yeniAcilabilir
    ? { href: "/ogrenci/basvuru", metin: `${DEMO_DONEM} stajı için yeni başvuru` }
    : DEFTER_EYLEMI[b.durum] && process.env.DATABASE_URL
      ? { href: "/ogrenci/defter", metin: b.durum === "STAJDA" && bugun <= b.bitis ? "Günlüğünü yaz" : DEFTER_EYLEMI[b.durum]! }
      : basvuruEylemi(b);

  return (
    <>
      <SayfaBasligi baslik={`Merhaba ${b.ogrenci.ad}`} aciklama={uzunTarih(bugun)} />

      {/* Geniş ekranda solda durum ve süreç, sağda boydan boya asistan; telefonda asistan alt çubuktaki düğmeyle açılır. */}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="k-hero px-6 py-5">
          <div className="relative z-[1] flex flex-wrap items-start gap-x-6 gap-y-3">
            <div className="mr-auto min-w-0">
              <div className="flex items-center gap-2 text-[12.5px] text-white/70">
                <span className="size-[7px] rounded-full bg-[#7ef0b0] shadow-[0_0_0_4px_rgba(126,240,176,.2)]" />
                Başvuru · {b.ucretli ? "EK-1, EK-3 ve Ek 2" : "EK-1 ve EK-3"} · {surum ? `${surum}. sürüm` : "belge yüklenmedi"}
              </div>
              <h2 className="mt-1 text-[22px] font-[650] leading-tight tracking-[-0.025em]">{hero.baslik}</h2>
              <p className="mt-0.5 text-[13.5px] text-white/80">
                {notGirildi ? "Staj sürecin tamamlandı. Danışmanın not girişini işaretledi." : DURUM_BILGISI[b.durum].ogrenciMesaji}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
              {(notGirildi ? ["Not girildi"] : hero.notlar).map((n) => (
                <span key={n} className="rounded-full bg-white/12 px-2.5 py-1 text-[12px] backdrop-blur-sm">{n}</span>
              ))}
              {eylem && (
                <Link href={eylem.href}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-semibold text-ink hover:bg-white/90">
                  {eylem.metin} <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>

          <ol className="relative z-[1] mt-4 grid grid-cols-5 gap-1.5" aria-label="Staj aşamaları">
            {OGRENCI_ASAMALARI.map(({ a, i }) => {
              // Son aşama (Not) danışman notu girince yeşile döner.
              const yesil = a.kisa === "Not" && notGirildi;
              return (
                <li key={a.kisa} aria-current={i === asama ? "step" : undefined}
                  className={clsx("text-[11.5px] font-medium", yesil ? "text-[#7ef0b0]" : i <= asama ? "text-white" : "text-white/55")}>
                  <i className="mb-1.5 block h-1 overflow-hidden rounded-[2px] bg-white/20">
                    <i className={clsx("block h-full rounded-[2px]", yesil ? "bg-[#7ef0b0]" : "bg-white")}
                      style={{ width: yesil || i < asama ? "100%" : i === asama ? "60%" : 0 }} />
                  </i>
                  <span className="hidden sm:inline">{a.kisa}</span>
                </li>
              );
            })}
          </ol>
        </section>
        <div className="max-lg:hidden lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-stretch">{asistan}</div>
        <div className="flex min-w-0 flex-col gap-4 lg:col-start-1">
          <SurecListesi basvuru={b} ek1={ek1} />
          <BasvuruGecmisi olaylar={ogrenciGecmisi(b.gecmis)} />
        </div>
      </div>
    </>
  );
}

type Adim = { ad: string; durum: "bitti" | "acik" | "sirada"; chip?: { ton: ChipTonu; metin: string }; aciklama?: string; href?: string; yeniSekme?: boolean };

function ek1Ozeti(ek1: Belge | undefined): Adim["chip"] {
  if (!ek1 || ek1.kontroller.length === 0) return { ton: "n", metin: "Yüklenmedi" };
  const dogru = ek1.kontroller.filter((k) => k.sonuc === "TAMAM").length;
  const kalan = ek1.kontroller.length - dogru;
  if (kalan === 0) return { ton: "ok", metin: `${dogru} / ${ek1.kontroller.length}` };
  return {
    ton: ek1.durum === "DUZELTME" ? "emb" : "sig",
    metin: `${dogru} / ${ek1.kontroller.length} · ${kalan} madde ${ek1.durum === "DUZELTME" ? "düzeltilecek" : "komisyonda"}`,
  };
}

/** Düzeltme istenen belgelerdeki komisyon notları (belge adıyla). */
function duzeltmeNotlari(basvuru: Basvuru): string[] {
  return basvuru.belgeler
    .filter((d) => d.durum === "DUZELTME" && d.komisyonNotu)
    .map((d) => `${BELGE_ETIKETLERI[d.tur]}: ${d.komisyonNotu}`);
}

/** GOV.UK görev listesi düzeninde staj süreci. */
function SurecListesi({ basvuru, ek1 }: { basvuru: Basvuru; ek1: Belge | undefined }) {
  const asama = asamaIndeksi(basvuru.durum);
  const belge = (tur: Belge["tur"]) => basvuru.belgeler.find((d) => d.tur === tur);
  const ek3 = belge("BASVURU_EXCEL");
  const ek2 = belge("EK2_UCRET_FORMU");

  const belgeAdimi = (d?: Belge): Adim["durum"] =>
    asama > 1 || (d?.surumler.length && d.durum !== "YUKLENMEDI" && d.durum !== "DUZELTME") ? "bitti" : "acik";

  /** Sıra öğrencideyse formdaki satırına, değilse yüklenen son dosyaya götürür. */
  const belgeBaglantisi = (tur: Belge["tur"]): Pick<Adim, "href" | "yeniSekme"> => {
    if (basvuruEylemi(basvuru)) return { href: `/ogrenci/basvuru#${belgeCapasi(tur)}` };
    const d = belge(tur);
    const dosya = d?.surumler.findLast((s) => s.dosyaVarMi);
    return d && dosya ? { href: belgeDosyaYolu(d.id, dosya.surum), yeniSekme: true } : {};
  };

  const gruplar: { ad: string; adimlar: Adim[] }[] = [
    {
      ad: "Başvuru",
      adimlar: [
        {
          ad: `Ücret seçimi · ${basvuru.ucretli ? "Ücretli" : "Ücretsiz"}`,
          durum: "bitti",
          chip: { ton: "n", metin: basvuru.ucretli ? "Ek 2 gerekli" : "Ek 2 gerekmez" },
        },
        { ad: "EK-1 staj kabul formu", durum: belgeAdimi(ek1), chip: asama > 1 && !ek1 ? undefined : ek1Ozeti(ek1), ...belgeBaglantisi("BASVURU_FORMU") },
        { ad: "EK-3 başvuru listesi (Excel)", durum: belgeAdimi(ek3), chip: ek3 && BELGE_CHIP[ek3.durum], ...belgeBaglantisi("BASVURU_EXCEL") },
        ...(basvuru.ucretli
          ? [{ ad: "Ek 2 · Ücret formu", durum: belgeAdimi(ek2), chip: ek2 && BELGE_CHIP[ek2.durum], ...belgeBaglantisi("EK2_UCRET_FORMU") } as Adim]
          : []),
      ],
    },
    {
      ad: "Onay",
      adimlar: [
        {
          ad: "Komisyon kararı",
          durum: asama > 1 ? "bitti" : asama === 1 ? "acik" : "sirada",
          chip: { ton: asama > 1 ? "ok" : "sig", metin: asama > 1 ? "Onaylandı" : DURUM_BILGISI[basvuru.durum].etiket },
          aciklama:
            basvuru.durum === "INCELENIYOR"
              ? "Komisyon başvurunu incelemeye aldı. Onaylanınca sigorta girişin için staj bürosuna iletilecek."
              : basvuru.durum === "DUZELTME_BEKLIYOR" && duzeltmeNotlari(basvuru).length
                ? `Komisyon notu: ${duzeltmeNotlari(basvuru).join(" ")}`
                : DURUM_BILGISI[basvuru.durum].ogrenciMesaji,
        },
        {
          ad: "Sigorta girişi · büro yapar",
          durum: asama > 2 ? "bitti" : asama === 2 ? "acik" : "sirada",
          chip: asama > 2 ? { ton: "ok", metin: "İletildi" }
            : basvuru.durum === "BUROYA_ILETILDI" ? { ton: "sig", metin: "Büroda" } : { ton: "n", metin: "Sırada" },
        },
      ],
    },
    {
      ad: "Staj",
      adimlar: [
        { ad: "Staj", durum: asama > 3 ? "bitti" : asama === 3 ? "acik" : "sirada" },
        { ad: "Defter ve sicil fişi", durum: asama > 4 ? "bitti" : asama === 4 ? "acik" : "sirada", href: "/ogrenci/defter" },
      ],
    },
  ];

  const tum = gruplar.flatMap((g) => g.adimlar);
  const biten = tum.filter((a) => a.durum === "bitti").length;

  return (
    <Panel>
      <PanelBaslik baslik="Staj sürecin" sag={`${biten} / ${tum.length} adım tamamlandı`} />
      <div className="flex flex-col gap-2 px-4 pb-4 pt-1">
        {gruplar.map((g) => (
          <div key={g.ad} className="contents">
            <div className="px-2 pt-2 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-ink-5">{g.ad}</div>
            {g.adimlar.map((a) => (
              <AdimSatiri key={a.ad} adim={a} />
            ))}
          </div>
        ))}
      </div>
    </Panel>
  );
}

/** Kapalıyken gösterilen olay sayısı. */
const ILK_OLAYLAR = 3;

/** Başvuruda ne zaman ne oldu: en yeni üstte, eskiler "Tümünü göster" altında. */
function BasvuruGecmisi({ olaylar }: { olaylar: GecmisOlayi[] }) {
  if (!olaylar.length) return null;
  const eskiler = olaylar.slice(ILK_OLAYLAR);
  return (
    <Panel>
      <PanelBaslik baslik="Başvuru geçmişi" sag={`${olaylar.length} olay`} />
      <div className="px-6 pb-5 pt-2">
        <OlayListesi olaylar={olaylar.slice(0, ILK_OLAYLAR)} />
        {eskiler.length > 0 && (
          <details className="group/gecmis mt-3">
            <summary className="cursor-pointer list-none text-[13px] font-semibold text-signal hover:underline [&::-webkit-details-marker]:hidden">
              <span className="group-open/gecmis:hidden">Tümünü göster ({eskiler.length} olay daha)</span>
              <span className="hidden group-open/gecmis:inline">Eskileri gizle</span>
            </summary>
            <div className="mt-3"><OlayListesi olaylar={eskiler} /></div>
          </details>
        )}
      </div>
    </Panel>
  );
}

function OlayListesi({ olaylar }: { olaylar: GecmisOlayi[] }) {
  return (
    <ol className="relative flex flex-col gap-3.5 before:absolute before:bottom-2 before:left-[5px] before:top-2 before:w-px before:bg-edge">
      {olaylar.map((o, i) => (
        <li key={i} className="relative flex gap-3.5 text-[13.5px]">
          <span className="relative z-[1] mt-[5px] size-[11px] shrink-0 rounded-full border-2 border-card bg-signal" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="font-medium">{o.baslik}</span>
              <time dateTime={o.tarih} className="text-[12.5px] text-ink-5">{tarihYaz(o.tarih, true)}</time>
            </div>
            {o.detay && <p className="mt-0.5 text-[13px] text-ink-3 wrap-anywhere">{o.detay}</p>}
            {o.tamNot && (
              <details className="mt-1">
                <summary className="cursor-pointer text-[13px] font-medium text-signal">Notun tamamı</summary>
                <p className="mt-1.5 whitespace-pre-line rounded-xl bg-amber-bg px-3 py-2 text-[13px] text-amber wrap-anywhere">{o.tamNot}</p>
              </details>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function AdimSatiri({ adim }: { adim: Adim }) {
  // Bağlantının tıklama alanı bütün satırı kaplar (after:inset-0).
  const baglanti = "font-medium after:absolute after:inset-0 after:rounded-[22px] group-hover:underline";
  const ad = adim.href
    ? adim.yeniSekme
      ? <a href={adim.href} target="_blank" rel="noreferrer" className={baglanti}>{adim.ad}<span className="sr-only"> (yeni sekmede açılır)</span></a>
      : <Link href={adim.href} className={baglanti}>{adim.ad}</Link>
    : <span className={clsx("font-medium", adim.durum === "sirada" && "text-ink-5")}>{adim.ad}</span>;
  const ok = adim.href && <ChevronRight className="size-4 shrink-0 self-center text-signal" aria-hidden="true" />;
  if (adim.durum === "acik") {
    return (
      <div className="group relative flex items-start gap-3 rounded-[22px] bg-card py-3 pl-2.5 pr-3.5 shadow-[0_0_0_1.5px_var(--signal),0_8px_20px_-12px_rgba(34,49,221,.45)]">
        <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-signal text-white shadow-[0_0_0_4px_var(--signal-bg)]">
          <Clock3 className="size-[15px]" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {ad}
            {adim.chip && (
              <Chip ton={adim.chip.ton} className="ml-auto">
                {adim.chip.metin}
              </Chip>
            )}
          </div>
          {adim.aciklama && <p className="mt-0.5 text-[13px] text-ink-3">{adim.aciklama}</p>}
        </div>
        {ok}
      </div>
    );
  }
  const bitti = adim.durum === "bitti";
  return (
    <div className="group relative flex items-center gap-3 rounded-[22px] bg-surface py-[9px] pl-[9px] pr-3.5">
      <span
        className={clsx(
          "grid size-[30px] shrink-0 place-items-center rounded-full",
          bitti ? "bg-ink text-white" : "bg-card text-ink-5 shadow-edge",
        )}
      >
        {bitti ? <Check className="size-[15px]" strokeWidth={2.4} /> : <Plus className="size-[15px]" />}
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1">
        {ad}
        {adim.chip && (
          <Chip ton={adim.chip.ton} className="ml-auto">
            {adim.chip.metin}
          </Chip>
        )}
      </div>
      {ok}
    </div>
  );
}
