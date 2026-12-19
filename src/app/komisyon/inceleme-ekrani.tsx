import { notFound } from "next/navigation";
import { Panel, SayfaBasligi } from "@/components/ui";
import { KUYRUK_LISTELERI, kuyrukListesiBul, listedekiler, type KuyrukListesi } from "@/lib/domain/kuyruk";
import { basvuruBul, basvurular } from "@/lib/mock-data";
import { Inceleme } from "./basvuru/[id]/inceleme";
import { Kuyruk } from "./kuyruk";

/**
 * Komisyon inceleme ekranı (UYGULAMA_PLANI 3.3): solda kuyruk, ortada belge, sağda karar.
 * `seciliId` verilmezse listenin ilk başvurusu açılır.
 */
export function IncelemeEkrani({ liste, seciliId }: { liste?: KuyrukListesi; seciliId?: string }) {
  const secili = seciliId ? basvuruBul(seciliId) : undefined;
  if (seciliId && !secili) notFound();

  const listeAdi = liste ?? (secili && kuyrukListesiBul(secili.durum)) ?? "inceleme";
  const sira = listedekiler(basvurular, listeAdi);
  const basvuru = secili ?? sira[0];
  const i = basvuru ? sira.findIndex((b) => b.id === basvuru.id) : -1;
  const firmaFormlari = basvuru
    ? basvurular.filter((b) => b.id !== basvuru.id && b.firma === basvuru.firma && b.ek1).map((b) => b.ek1!)
    : [];

  return (
    <>
      <SayfaBasligi baslik={KUYRUK_LISTELERI[listeAdi].baslik} aciklama={`${sira.length} başvuru`} />
      <div className="grid gap-4 xl:h-[calc(100dvh-104px)] xl:min-h-[640px] xl:grid-cols-[260px_minmax(0,1fr)_380px]">
        <Panel className="flex min-h-0 flex-col">
          <Kuyruk liste={sira} tumu={basvurular} seciliId={basvuru?.id} />
        </Panel>
        {basvuru ? (
          <Inceleme
            key={basvuru.id}
            basvuru={basvuru}
            firmaFormlari={firmaFormlari}
            onceki={i > 0 ? sira[i - 1].id : undefined}
            sonraki={i >= 0 && i < sira.length - 1 ? sira[i + 1].id : undefined}
          />
        ) : (
          <Panel className="grid place-items-center p-10 text-ink-5 xl:col-span-2">Bu listede başvuru yok.</Panel>
        )}
      </div>
    </>
  );
}
