import { Suspense } from "react";
import { ClipboardCheck } from "lucide-react";
import { Panel, SayfaBasligi } from "@/components/ui";
import { basvurulariOku } from "@/lib/veri/okuma";
import { rolGerekli } from "@/lib/oturum/sunucu";
import { NotTakibi, type NotTakibiSatiri } from "./not-takibi";

/** Danışmanın kendi öğrencilerinin tamamlanan stajları (ortak önbellekten, oturuma göre süzülür). */
async function notListesi(danismanId: string): Promise<NotTakibiSatiri[]> {
  return (await basvurulariOku())
    .filter((b) => b.durum === "TAMAMLANDI" && b.ogrenci.danismanId === danismanId)
    .map((b) => ({
      id: b.id,
      ad: `${b.ogrenci.ad} ${b.ogrenci.soyad}`,
      numara: b.ogrenci.numara,
      firma: b.firma,
      baslangic: b.baslangic,
      bitis: b.bitis,
      donem: b.donem,
      notGirildi: b.notGirildi,
    }));
}

async function Liste() {
  const { id } = await rolGerekli("DANISMAN");
  return <NotTakibi liste={await notListesi(id)} />;
}

export default function DanismanSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="Not girişi takibi" aciklama="Öğrencilerinin tamamlanan stajları" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <Suspense fallback={<div className="h-64 animate-pulse rounded-pane bg-card" />}>
          <Liste />
        </Suspense>
        <Panel className="p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-signal-bg text-signal">
              <ClipboardCheck className="size-[18px]" aria-hidden="true" />
            </span>
            <h2 className="text-[15px] font-semibold">OBS’de not girişi</h2>
          </div>
          <ol className="ml-5 list-decimal space-y-2 text-[13px] text-ink-3">
            <li>Öğrencinin staj notunu OBS’ye gir.</li>
            <li>Öğrenciyi bu listede “Notu girildi” olarak işaretle.</li>
          </ol>
          <p className="mt-4 border-t border-edge pt-3 text-[13px] text-ink-3">
            İşaretler sistemde saklanır; komisyon da işlem geçmişinde görür. Not OBS&apos;ye ayrıca girilir.
          </p>
        </Panel>
      </div>
    </>
  );
}
