import clsx from "clsx";
import { Suspense } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Istatistik, Kart, SayfaBasligi, SonucIkonu, tarihYaz } from "@/components/ui";
import { DurumRozeti } from "@/components/ui/durum-rozeti";
import { basvurular } from "@/lib/mock-data";
import type { BasvuruDurumu } from "@/lib/domain/types";

const FILTRELER: { anahtar: string; etiket: string; durumlar: BasvuruDurumu[] }[] = [
  { anahtar: "inceleme", etiket: "İnceleme bekliyor", durumlar: ["GONDERILDI", "INCELENIYOR"] },
  { anahtar: "duzeltme", etiket: "Düzeltme bekliyor", durumlar: ["DUZELTME_BEKLIYOR", "STAJ_SONU_DUZELTME"] },
  { anahtar: "buro", etiket: "Büroya gönderime hazır", durumlar: ["ONAYLANDI"] },
  { anahtar: "stajsonu", etiket: "Staj sonu", durumlar: ["STAJ_SONU_INCELEME"] },
  { anahtar: "tumu", etiket: "Tümü", durumlar: [] },
];

export default function KomisyonSayfasi({ searchParams }: PageProps<"/komisyon">) {
  return (
    <>
      <SayfaBasligi baslik="Gelen kutusu" aciklama="Karar bekleyen başvurular ve staj sonu belgeleri" />
      <Suspense fallback={<Kart className="h-96 animate-pulse" />}>
        <GelenKutusu searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function GelenKutusu({ searchParams }: Pick<PageProps<"/komisyon">, "searchParams">) {
  const { filtre = "inceleme" } = await searchParams;
  const secili = FILTRELER.find((f) => f.anahtar === filtre) ?? FILTRELER[0];
  const liste = secili.durumlar.length
    ? basvurular.filter((b) => secili.durumlar.includes(b.durum))
    : basvurular;

  const say = (d: BasvuruDurumu[]) => basvurular.filter((b) => d.includes(b.durum)).length;

  return (
    <>
      <div className="mb-6 grid gap-4 sm:grid-cols-4">
        <Istatistik etiket="İnceleme bekliyor" deger={say(FILTRELER[0].durumlar)} />
        <Istatistik etiket="Düzeltme bekliyor" deger={say(FILTRELER[1].durumlar)} alt="Öğrencide" />
        <Istatistik etiket="Büroya hazır" deger={say(FILTRELER[2].durumlar)} alt="Toplu gönderilebilir" />
        <Istatistik etiket="Ort. inceleme süresi" deger="4 dk" alt="Pilot ölçütü (örnek)" />
      </div>

      <Kart>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cizgi px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {FILTRELER.map((f) => (
              <Link
                key={f.anahtar}
                href={`/komisyon?filtre=${f.anahtar}`}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-sm",
                  f.anahtar === secili.anahtar ? "bg-vurgu-50 font-medium text-vurgu-700" : "text-soluk hover:bg-zemin",
                )}
              >
                {f.etiket}
                {f.durumlar.length > 0 && <span className="ml-1.5 text-xs opacity-70">{say(f.durumlar)}</span>}
              </Link>
            ))}
          </div>
          <label className="flex h-9 items-center gap-2 rounded-lg border border-cizgi px-3 text-sm text-soluk">
            <Search className="size-4" />
            <input placeholder="Numara, ad veya firma" className="w-48 bg-transparent outline-none" />
          </label>
        </div>

        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-soluk">
              <th className="px-5 py-3 font-medium">Öğrenci</th>
              <th className="px-5 py-3 font-medium">Firma</th>
              <th className="px-5 py-3 font-medium">Ön kontrol</th>
              <th className="px-5 py-3 font-medium">Durum</th>
              <th className="px-5 py-3 font-medium">Güncelleme</th>
              <th />
            </tr>
          </thead>
          <tbody className="divide-y divide-cizgi">
            {liste.map((b) => {
              const tumKontroller = b.belgeler.flatMap((d) => d.kontroller);
              const sorunlu = tumKontroller.filter((k) => k.sonuc !== "TAMAM");
              return (
                <tr key={b.id} className="group hover:bg-zemin/60">
                  <td className="px-5 py-3.5">
                    <p className="font-medium">
                      {b.ogrenci.ad} {b.ogrenci.soyad}
                    </p>
                    <p className="text-xs text-soluk">{b.ogrenci.numara}</p>
                  </td>
                  <td className="px-5 py-3.5">
                    <p>{b.firma}</p>
                    <p className="text-xs text-soluk">
                      {b.firmaSehir} · {b.ucretli ? "Ücretli" : "Ücretsiz"}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    {sorunlu.length === 0 ? (
                      <span className="flex items-center gap-1.5 text-xs text-soluk">
                        <SonucIkonu sonuc="TAMAM" /> Sorun yok
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs">
                        <SonucIkonu sonuc={sorunlu.some((k) => k.sonuc === "EKSIK") ? "EKSIK" : sorunlu[0].sonuc} />
                        {sorunlu.length} madde
                        {b.ogrenciAciklamasi && <span className="text-soluk">· açıklama var</span>}
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5">
                    <DurumRozeti durum={b.durum} />
                  </td>
                  <td className="px-5 py-3.5 text-xs text-soluk">{tarihYaz(b.guncellenme, true)}</td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/komisyon/basvuru/${b.id}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-vurgu-700 opacity-70 group-hover:opacity-100"
                    >
                      Aç <ChevronRight className="size-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
            {liste.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-sm text-soluk">
                  Bu filtrede başvuru yok.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Kart>
    </>
  );
}
