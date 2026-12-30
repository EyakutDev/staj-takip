import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BookOpen, Building2, CalendarDays, Check, FileText, Lock } from "lucide-react";
import { Chip, Panel, PanelBaslik, SayfaBasligi, tarihYaz } from "@/components/ui";
import { BELGE_CHIP, DurumRozeti } from "@/components/ui/durum-rozeti";
import { BELGE_ETIKETLERI } from "@/lib/config/staj-kurallari";
import { DURUM_BILGISI, OGRENCI_HERO } from "@/lib/domain/durum";
import type { Belge } from "@/lib/domain/types";
import { Suspense } from "react";
import { asistanBaglami, ogrencininBasvurusu, raporGunu } from "@/lib/veri/okuma";
import { BelgeYukle } from "@/components/belgeler/belge-yukle";
import { BelgeSurumleri } from "@/components/belgeler/belge-surumleri";
import { belgeYuklenebilirMi } from "@/lib/belgeler/dosya";
import { defterTeslimEngeli } from "@/lib/basvuru/staj-asamasi-plani";
import { fotograflariOku, gunluguOku } from "@/lib/gunluk/kayit";
import { gunlukGunleri, gunlukOkunur, gunlukYazilir } from "@/lib/gunluk/plan";
import { StajAdimDugmesi } from "./staj-adimi";
import { StajGunlugu } from "./staj-gunlugu";

const TESLIM_BELGELERI = [
  { tur: "STAJ_DEFTERI", ikon: BookOpen, aciklama: "İmzalı ve kaşeli sayfaları tek PDF olarak ya da sayfa sayfa fotoğrafını çekerek yükle." },
  { tur: "SICIL_FISI", ikon: FileText, aciklama: "İşyerinin doldurduğu sicil fişini kapalı zarfla teslim et." },
] as const;

const HAZIRLIK_LISTESI = [
  "Günlükten \"Defteri indir\" ile defterini bölüm şablonunda al; boş günleri tamamla.",
  "Her sayfayı yazdır, işyeri sorumlusuna imzalat ve kaşelet.",
  "İmzalı sayfaları tara ya da fotoğrafını çek; fotoğrafları uygulama tek PDF yapar. Sonra komisyona teslim et.",
  "Son sayfaya staj videosunun bağlantısını ve karekodunu ekle.",
  "Defterini ve sicil fişini güz yarıyılı başladıktan sonraki 30 gün içinde teslim et.",
];

export default function DefterSayfasi() {
  return (
    <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <DefterIcerigi />
    </Suspense>
  );
}

/** Oturumdaki öğrencinin başvurusu istek anında okunur. */
async function DefterIcerigi() {
  const basvuru = await ogrencininBasvurusu();
  if (!basvuru) {
    return (
      <>
        <SayfaBasligi baslik="Staj defteri" aciklama="Defter ve sicil fişi" />
        <Panel className="px-6 py-5">
          <h2 className="text-lg font-semibold">Henüz staj başvurun yok</h2>
          <p className="mt-2 text-ink-3">Staj defterini ve sicil fişini staj sonunda buradan takip edebilirsin.</p>
          <Link href="/ogrenci/basvuru" className="mt-4 inline-flex items-center gap-2 font-semibold text-signal hover:underline">
            Başvuru başlat <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </Panel>
      </>
    );
  }
  const { id, durum, belgeler, firma, baslangic, bitis, donem, notGirildi } = basvuru;
  const defterAsamasi = durum === "STAJDA" || durum === "STAJ_SONU_INCELEME" ||
    durum === "STAJ_SONU_DUZELTME" || durum === "TAMAMLANDI";
  const baslik = durum === "STAJDA" ? "Staj defterini hazırla"
    : defterAsamasi ? OGRENCI_HERO[durum].baslik : "Defter teslimi staj sonunda";
  const aciklama = durum === "STAJDA" ? "Çalışmalarını her iş günü kaydet. Staj sonunda defterini ve sicil fişini teslim için hazırla."
    : durum === "TAMAMLANDI" && notGirildi ? "Danışmanın not girişini işaretledi. Yapman gereken bir şey kalmadı."
    : defterAsamasi ? DURUM_BILGISI[durum].ogrenciMesaji
    : "Teslim aşaması açıldığında defterinin ve sicil fişinin durumunu buradan takip edebilirsin.";
  const canli = Boolean(process.env.DATABASE_URL);
  const stajaBaslayabilir = canli && durum === "BUROYA_ILETILDI";
  const defterTeslimEdilebilir = canli && (durum === "STAJDA" || durum === "STAJ_SONU_DUZELTME");
  const [notlar, fotolar] = canli && gunlukOkunur(durum)
    ? await Promise.all([gunluguOku(basvuru.ogrenci.id, id), fotograflariOku(basvuru.ogrenci.id, id)])
    : [{}, {}];
  const gunler = gunlukOkunur(durum) ? gunlukGunleri({ baslangic, bitis, cumartesi: Boolean(asistanBaglami(basvuru).cumartesi) }) : [];
  const gunlukVar = canli && gunler.length > 0 && (gunlukYazilir(durum) || Object.keys(notlar).length > 0 || Object.keys(fotolar).length > 0);
  // Stajdayken sayfanın işi günlüktür: tanıtım kartının yerini alır.
  const gunlukBasta = gunlukVar && durum === "STAJDA";
  const bilgiler = (
    <Panel className="flex flex-col">
      <PanelBaslik baslik="Staj bilgilerin" sag={donem} />
      <dl className="flex flex-col gap-3 px-[22px] pb-5">
        <div className="flex items-start gap-2.5">
          <Building2 className="mt-0.5 size-4 shrink-0 text-ink-5" aria-hidden="true" />
          <div><dt className="text-xs text-ink-5">Firma</dt><dd className="font-semibold">{firma}</dd></div>
        </div>
        <div className="flex items-start gap-2.5">
          <CalendarDays className="mt-0.5 size-4 shrink-0 text-ink-5" aria-hidden="true" />
          <div><dt className="text-xs text-ink-5">Staj tarihleri</dt><dd className="text-[13px] font-semibold">{tarihYaz(baslangic)} – {tarihYaz(bitis)}</dd></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-edge pt-3">
          <dt className="text-[13px] text-ink-5">Başvuru durumu</dt>
          <dd><DurumRozeti durum={durum} /></dd>
        </div>
      </dl>
    </Panel>
  );
  const gunluk = gunlukVar && (
    <Panel className="overflow-hidden">
      <PanelBaslik baslik="Staj günlüğü" sag={<span className="inline-flex items-center gap-1.5"><Lock className="size-3.5" aria-hidden="true" /> Yalnızca sen görürsün</span>} />
      <StajGunlugu key={id} basvuruId={id} gunler={gunler} bugun={await raporGunu()} ilkNotlar={notlar} ilkFotolar={fotolar} yazilir={gunlukYazilir(durum)} />
    </Panel>
  );

  return (
    <>
      <SayfaBasligi baslik="Staj defteri" aciklama={gunlukBasta ? "Her iş günü kısa bir not yaz, defterini bunlardan hazırla" : "Defter ve sicil fişi"} />

      {!gunlukBasta && <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="k-hero p-6 sm:px-7 sm:py-[26px]">
          <div className="relative z-10">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/15">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <span className="rounded-full bg-white/15 px-3 py-1 text-[13px] font-medium">
                {defterAsamasi ? DURUM_BILGISI[durum].etiket : "Teslim beklemede"}
              </span>
            </div>
            <h2 className="text-[30px] font-[650] leading-tight tracking-[-0.03em] sm:text-[34px]">{baslik}</h2>
            <p className="mt-2 max-w-[58ch] text-[15px] text-white/85">{aciklama}</p>
          </div>
        </section>

        {bilgiler}
      </div>}
      {gunluk}

      {stajaBaslayabilir && (
        <Panel className="flex flex-col gap-3 px-[22px] py-5">
          <div>
            <h2 className="text-lg font-semibold">Stajın başladı mı?</h2>
            <p className="mt-1 text-[13px] text-ink-3">
              Staja başladığında işaretle. Defter yükleme ve teslim adımları böylece açılır.
            </p>
          </div>
          <StajAdimDugmesi basvuruId={id} adim="staj-baslat"
            uyari={(await raporGunu()) < baslangic ? `Başlangıç tarihin ${tarihYaz(baslangic)}. Staja gerçekten başladıysan işaretle.` : null} />
        </Panel>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <Panel>
          <PanelBaslik baslik="Teslim belgeleri" />
          <ul className="flex flex-col gap-2.5 px-[22px] pb-3">
            {TESLIM_BELGELERI.map(({ tur, ikon: Ikon, aciklama }) => {
              const belge = belgeler.find((b) => b.tur === tur);
              return <BelgeSatiri key={tur} ikon={Ikon} belge={belge} baslik={BELGE_ETIKETLERI[tur]} aciklama={aciklama}
                yukleyici={tur === "STAJ_DEFTERI" && process.env.DATABASE_URL && belgeYuklenebilirMi(durum, tur)
                  ? <BelgeYukle basvuruId={id} tur={tur} ad={BELGE_ETIKETLERI[tur]} fotograflar />
                  : undefined} />;
            })}
          </ul>
          {defterTeslimEdilebilir && (
            <div className="border-t border-edge px-[22px] py-4">
              <StajAdimDugmesi basvuruId={id} adim="defter-teslim" engel={defterTeslimEngeli({ belgeler })} />
              <p className="mt-2 text-xs text-ink-5">Sicil fişini işyeri kapalı zarfla teslim eder; teslim için beklenmez.</p>
            </div>
          )}
        </Panel>

        <div className="flex flex-col gap-4">
        {gunlukBasta && bilgiler}
        <Panel>
          <PanelBaslik baslik="Teslime hazırlık" />
          <ul className="space-y-2.5 px-[22px] pb-4 text-[13px] text-ink-3">
            {HAZIRLIK_LISTESI.map((metin) => (
              <li key={metin} className="flex items-start gap-2.5">
                <span className="grid size-[21px] shrink-0 place-items-center rounded-full bg-signal-bg text-signal">
                  <Check className="size-3" aria-hidden="true" />
                </span>
                <span>{metin}</span>
              </li>
            ))}
          </ul>
          <a href="https://ceng.balikesir.edu.tr/staj" className="mx-[22px] mb-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-signal hover:underline">
            Bölümün staj duyuruları <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </Panel>
        </div>
      </div>

      <Link href="/ogrenci" className="inline-flex w-fit items-center gap-2 px-1 py-1 text-[13px] font-medium text-ink-3 hover:text-signal hover:underline">
        <ArrowLeft className="size-4" aria-hidden="true" /> Staj sürecine dön
      </Link>
    </>
  );
}

function BelgeSatiri({ ikon: Ikon, belge, baslik, aciklama, yukleyici }: {
  ikon: typeof BookOpen;
  belge?: Belge;
  baslik: string;
  aciklama: string;
  yukleyici?: React.ReactNode;
}) {
  const surum = belge?.surumler.at(-1);
  const { ton, metin } = BELGE_CHIP[belge?.durum ?? "YUKLENMEDI"];

  return (
    <li className="rounded-[20px] bg-surface p-3.5">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-ink-3 shadow-edge">
          <Ikon className="size-[18px]" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h3 className="font-semibold">{baslik}</h3>
            <Chip ton={ton} className={ton === "n" ? "bg-card" : undefined}>{metin}</Chip>
          </div>
          <p className="mt-0.5 text-[13px] text-ink-3">
            {surum ? <><span className="wrap-anywhere">{surum.dosyaAdi}</span> · {surum.sayfaSayisi} sayfa · v{surum.surum}</> : aciklama}
          </p>
          <BelgeSurumleri belge={belge} />
          {yukleyici}
        </div>
      </div>
      {belge?.komisyonNotu && (
        <p className="mt-3 rounded-xl bg-amber-bg px-3 py-2 text-[13px] text-amber">
          <strong>Komisyon notu</strong><br />{belge.komisyonNotu}
        </p>
      )}
    </li>
  );
}
