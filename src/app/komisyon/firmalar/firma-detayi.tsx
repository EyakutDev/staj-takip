import clsx from "clsx";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { Avatar, Chip, Panel, PanelBaslik, TON_CHIP, tarihYaz } from "@/components/ui";
import { DURUM_BILGISI } from "@/lib/domain/durum";
import { basvuruYolu, firmaKarsilastirmasi, type FirmaGrubu } from "@/lib/domain/firmalar";
import { kuyrukYolu } from "@/lib/domain/kuyruk";
import { gunFarki } from "@/lib/domain/kurallar";
import { listedekiler } from "@/lib/domain/kuyruk";
import type { Basvuru } from "@/lib/domain/types";
import { DEMO_DONEM, demoFirmaSorunBildirimleri } from "@/lib/mock-data";
import { firmaKaydiOku } from "@/lib/veri/okuma";
import { FirmaBilgileri, FirmaNotlari } from "./firma-islemleri";

const kisaTarih = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
const zamanEtiketi = (iso: string) => kisaTarih.format(new Date(iso));
const ogrenciAdi = (b: Basvuru) => `${b.ogrenci.ad} ${b.ogrenci.soyad}`;

export async function FirmaDetayi({ firma }: { firma: FirmaGrubu }) {
  // Veritabanı varsa notlar ve onaylar sunucudan; yoksa bileşenler tarayıcı kaydını kullanır.
  const kayit = process.env.DATABASE_URL ? await firmaKaydiOku(firma) : undefined;
  const buDonem = firma.basvurular.filter((b) => b.donem === DEMO_DONEM).sort((a, b) => a.baslangic.localeCompare(b.baslangic));
  const onceki = firma.basvurular.filter((b) => b.donem !== DEMO_DONEM).sort((a, b) => b.baslangic.localeCompare(a.baslangic));
  const yillar = [...new Set(onceki.map((b) => b.baslangic.slice(0, 4)))].sort();
  const formlar = [...buDonem, ...onceki].filter((b) => b.ek1);
  const incelemeSirasi = listedekiler(buDonem, "inceleme");
  const sorunSayisi = demoFirmaSorunBildirimleri.filter((s) => firma.basvurular.some((b) => b.id === s.basvuruId)).length;
  const ilkYil = firma.basvurular.map((b) => b.baslangic.slice(0, 4)).sort()[0];
  const alan = formlar.find((b) => b.ek1?.faaliyetAlani)?.ek1?.faaliyetAlani;

  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-4">
      <Panel className="flex shrink-0 flex-wrap items-center gap-x-5 gap-y-4 px-5 py-4 sm:px-6 sm:py-5">
        <Avatar ad={firma.ad} boyut={52} className="rounded-2xl" />
        <div className="min-w-0 flex-1">
          <h2 className="text-[21px] font-[650] leading-tight tracking-tight">{firma.ad}</h2>
          <p className="mt-1 text-[13px] text-ink-5">{[firma.sehir, alan, `İlk staj yılı ${ilkYil}`].filter(Boolean).join(" · ")}</p>
        </div>
        <dl className="flex w-full flex-wrap gap-x-6 gap-y-2 pl-[72px] sm:w-auto sm:pl-0">
          {[
            { etiket: "bu dönem", deger: new Set(buDonem.map((b) => b.ogrenci.id)).size },
            { etiket: "toplam staj", deger: firma.basvurular.length },
            { etiket: "sorun bildirimi", deger: sorunSayisi },
          ].map(({ etiket, deger }) => (
            <div key={etiket} className="flex flex-col-reverse">
              <dt className="text-xs text-ink-5">{etiket}</dt>
              <dd className="text-[26px] font-[650] leading-none tabular-nums">{deger}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      <div className="grid min-h-0 flex-1 gap-4 min-[900px]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <Panel className="flex min-w-0 flex-col">
          <PanelBaslik baslik="Bu dönemki öğrenciler" sag={DEMO_DONEM} />
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pb-5">
            {buDonem.length > 0 ? <><ZamanCizelgesi basvurular={buDonem} /><OgrenciTablosu basvurular={buDonem} /></> :
              <p className="py-4 text-ink-5">Bu dönem için öğrenci kaydı yok.</p>}
            {onceki.length > 0 && (
              <details className="group rounded-[18px] bg-surface p-3">
                <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-medium [&::-webkit-details-marker]:hidden">
                  <Chip className="bg-card px-2 py-0.5">{onceki.length}</Chip>
                  Önceki yıllar · {yillar.length > 1 ? `${yillar[0]}–${yillar.at(-1)}` : yillar[0]}
                  <ChevronDown className="ml-auto size-4 text-ink-5 group-open:rotate-180" />
                </summary>
                <div className="mt-2"><OgrenciTablosu basvurular={onceki} tarihGoster /></div>
              </details>
            )}
            <div className="mt-auto flex flex-wrap gap-2 pt-3">
              <FirmaNotlari key={firma.id} firmaId={firma.id} kayit={kayit} />
              {incelemeSirasi.length > 0 && (
                <Link href={basvuruYolu(incelemeSirasi[0].id, firma.id)}
                  className="inline-flex h-[42px] items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-white hover:bg-ink-2">
                  {incelemeSirasi.length} başvuruyu sırayla incele <ArrowRight className="size-4" />
                </Link>
              )}
            </div>
          </div>
        </Panel>

        <FirmaBilgileri key={firma.id} firmaId={firma.id} kayit={kayit}
          ogrenciler={formlar.map((b) => ({ id: b.id, ad: ogrenciAdi(b), donem: b.donem }))}
          alanlar={firmaKarsilastirmasi(formlar)} />
      </div>
    </div>
  );
}

function ZamanCizelgesi({ basvurular }: { basvurular: Basvuru[] }) {
  const ilkAy = `${basvurular[0].baslangic.slice(0, 7)}-01`;
  const sonBitis = basvurular.map((b) => b.bitis).sort().at(-1)!;
  const sonGun = new Date(`${sonBitis.slice(0, 7)}-01T00:00:00Z`);
  sonGun.setUTCMonth(sonGun.getUTCMonth() + 1, 0);
  const sonAy = sonGun.toISOString().slice(0, 10);
  const sure = gunFarki(ilkAy, sonAy) + 1;
  const araTarih = new Date(`${ilkAy}T00:00:00Z`);
  araTarih.setUTCDate(araTarih.getUTCDate() + Math.floor(sure / 2));
  const yuzde = (gun: number) => `${gun / sure * 100}%`;

  return (
    <div className="grid grid-cols-[minmax(85px,0.55fr)_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-[13px]" aria-label="Staj tarihleri zaman çizelgesi">
      {basvurular.map((b) => {
        const tarih = `${zamanEtiketi(b.baslangic)} – ${zamanEtiketi(b.bitis)}`;
        const ton = TON_CHIP[DURUM_BILGISI[b.durum].ton];
        return (
          <div key={b.id} className="contents">
            <span className="font-medium">{ogrenciAdi(b)}</span>
            <div className="relative h-7 border-r border-l border-edge bg-surface/50 before:absolute before:inset-y-0 before:left-1/2 before:border-l before:border-edge">
              <span title={tarih} aria-label={tarih} role="img"
                className={clsx("absolute top-1/2 h-3.5 -translate-y-1/2 rounded-full", ton === "ok" ? "bg-ok" : "border border-amber bg-amber-bg")}
                style={{ left: yuzde(gunFarki(ilkAy, b.baslangic)), width: yuzde(gunFarki(b.baslangic, b.bitis) + 1) }} />
            </div>
          </div>
        );
      })}
      <div aria-hidden="true" className="col-start-2 flex justify-between text-[11px] text-ink-5">
        <span>{zamanEtiketi(ilkAy)}</span><span>{kisaTarih.format(araTarih)}</span><span>{zamanEtiketi(sonAy)}</span>
      </div>
    </div>
  );
}

function OgrenciTablosu({ basvurular, tarihGoster }: { basvurular: Basvuru[]; tarihGoster?: boolean }) {
  return (
    <table className="w-full border-separate border-spacing-y-1.5 text-left text-[13px]">
      <thead className="font-medium text-ink-5">
        <tr><th scope="col" className="px-2 font-medium">Öğrenci</th><th scope="col" className="px-2 font-medium">Durum</th><th scope="col" className="px-2 text-right font-medium">Madde</th></tr>
      </thead>
      <tbody>
        {basvurular.map((b) => {
          const durum = DURUM_BILGISI[b.durum];
          const form = b.belgeler.find((d) => d.tur === "BASVURU_FORMU");
          const kontroller = form?.kontroller ?? [];
          const gosterim = kontroller.length ? `${kontroller.filter((m) => m.sonuc === "TAMAM").length}/${kontroller.length}` : "—";
          return (
            <tr key={b.id} className="bg-surface">
              <td className="rounded-l-[16px] px-2.5 py-2">
                <Link href={kuyrukYolu(b)} className="font-semibold hover:text-signal hover:underline">{ogrenciAdi(b)}</Link>
                {tarihGoster && <span className="block text-xs text-ink-5">{tarihYaz(b.baslangic)} – {tarihYaz(b.bitis)}</span>}
              </td>
              <td className="px-1 py-2"><Chip ton={TON_CHIP[durum.ton]} className="px-2 whitespace-normal">{durum.etiket}{(form?.surumler.length ?? 0) > 1 ? ` · v${form?.surumler.length}` : ""}</Chip></td>
              <td className="rounded-r-[16px] px-2.5 py-2 text-right font-mono">{gosterim}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
