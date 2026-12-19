import clsx from "clsx";
import Link from "next/link";
import { ArrowRight, Building2, CalendarRange, Check, FileText, Wallet } from "lucide-react";
import { Kart, KartBaslik, Rozet, SayfaBasligi, SonucIkonu, tarihYaz } from "@/components/ui";
import { DurumRozeti } from "@/components/ui/durum-rozeti";
import { ANA_ASAMALAR, DURUM_BILGISI, asamaIndeksi } from "@/lib/domain/durum";
import { BELGE_ETIKETLERI } from "@/lib/config/staj-kurallari";
import { aktifOgrenciBasvurusu as b, ogrenciBildirimleri } from "@/lib/mock-data";

const BELGE_DURUM = {
  YUKLENMEDI: { etiket: "Yüklenmedi", ton: "gri" },
  INCELEMEDE: { etiket: "İncelemede", ton: "mavi" },
  KABUL: { etiket: "Kabul", ton: "yesil" },
  DUZELTME: { etiket: "Düzeltme istendi", ton: "turuncu" },
} as const;

export default function OgrenciGenelBakis() {
  const aktifAsama = asamaIndeksi(b.durum);

  return (
    <>
      <SayfaBasligi
        baslik={`Merhaba ${b.ogrenci.ad}`}
        aciklama="Staj sürecinin her adımını buradan takip edebilirsin."
      />

      {/* Durum ve zaman çizelgesi */}
      <Kart className="mb-6 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 bg-gradient-to-r from-vurgu-50 to-transparent px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-soluk">Başvuru {b.id}</span>
              <DurumRozeti durum={b.durum} />
            </div>
            <p className="mt-2 max-w-xl text-sm">{DURUM_BILGISI[b.durum].ogrenciMesaji}</p>
          </div>
          <div className="grid grid-cols-3 gap-6 text-sm">
            <Bilgi ikon={Building2} etiket="Firma" deger={b.firma} />
            <Bilgi ikon={CalendarRange} etiket="Tarih" deger={`${tarihYaz(b.baslangic)} – ${tarihYaz(b.bitis)}`} />
            <Bilgi ikon={Wallet} etiket="Ücret" deger={b.ucretli ? "Ücretli" : "Ücretsiz"} />
          </div>
        </div>

        <ol className="grid grid-cols-6 gap-2 px-6 py-5">
          {ANA_ASAMALAR.map((a, i) => {
            const bitti = i < aktifAsama;
            const simdi = i === aktifAsama;
            return (
              <li key={a.etiket} className="flex flex-col gap-2">
                <div className={clsx("h-1.5 rounded-full", bitti ? "bg-vurgu-600" : simdi ? "bg-vurgu-500/50" : "bg-slate-200")} />
                <div className="flex items-center gap-1.5 text-xs">
                  {bitti && <Check className="size-3.5 text-vurgu-600" />}
                  <span className={clsx(simdi ? "font-semibold text-metin" : "text-soluk")}>{a.etiket}</span>
                </div>
              </li>
            );
          })}
        </ol>
      </Kart>

      <div className="grid gap-6 lg:grid-cols-3">
        <Kart className="lg:col-span-2">
          <KartBaslik
            baslik="Belgelerim"
            aciklama="Sistem ön kontrol sonuçları ve komisyon kararları"
            sag={
              <Link href="/ogrenci/basvuru" className="inline-flex items-center gap-1 text-xs font-medium text-vurgu-700">
                Başvuruyu aç <ArrowRight className="size-3.5" />
              </Link>
            }
          />
          <ul className="divide-y divide-cizgi">
            {b.belgeler.map((d) => {
              const sorunlu = d.kontroller.filter((k) => k.sonuc !== "TAMAM");
              const durum = BELGE_DURUM[d.durum];
              return (
                <li key={d.id} className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <FileText className="size-4 text-soluk" />
                    <span className="flex-1 text-sm font-medium">{BELGE_ETIKETLERI[d.tur]}</span>
                    <span className="text-xs text-soluk">v{d.surumler.length}</span>
                    <Rozet ton={durum.ton}>{durum.etiket}</Rozet>
                  </div>
                  {sorunlu.length > 0 && (
                    <ul className="ml-7 mt-2 space-y-1">
                      {sorunlu.map((k) => (
                        <li key={k.id} className="flex items-start gap-2 text-xs text-soluk">
                          <SonucIkonu sonuc={k.sonuc} className="mt-px size-3.5" />
                          <span>
                            <span className="font-medium text-metin">{k.baslik}:</span> {k.aciklama}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {b.ogrenciAciklamasi && (
            <div className="m-5 mt-0 rounded-xl bg-zemin p-4 text-xs">
              <p className="font-medium">Komisyona yazdığın açıklama</p>
              <p className="mt-1 text-soluk">“{b.ogrenciAciklamasi}”</p>
            </div>
          )}
        </Kart>

        <Kart>
          <KartBaslik baslik="Bildirimler" />
          <ul className="divide-y divide-cizgi">
            {ogrenciBildirimleri.map((n) => (
              <li key={n.id} className="flex gap-3 px-5 py-4">
                <span className={clsx("mt-1.5 size-2 shrink-0 rounded-full", n.okundu ? "bg-slate-200" : "bg-vurgu-500")} />
                <div>
                  <p className="text-sm font-medium">{n.baslik}</p>
                  <p className="mt-0.5 text-xs text-soluk">{n.metin}</p>
                  <p className="mt-1 text-[11px] text-soluk">{tarihYaz(n.tarih, true)}</p>
                </div>
              </li>
            ))}
          </ul>
        </Kart>
      </div>
    </>
  );
}

function Bilgi({ ikon: Ikon, etiket, deger }: { ikon: typeof Building2; etiket: string; deger: string }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-xs text-soluk">
        <Ikon className="size-3.5" /> {etiket}
      </p>
      <p className="mt-0.5 font-medium">{deger}</p>
    </div>
  );
}
