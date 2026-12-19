import { ClipboardCheck } from "lucide-react";
import { Chip, Panel, SayfaBasligi } from "@/components/ui";
import { basvurulariOku } from "@/lib/veri/okuma";
import { NotTakibi, type NotTakibiSatiri } from "./not-takibi";

async function notListesi(): Promise<NotTakibiSatiri[]> {
  return (await basvurulariOku())
    .filter((b) => b.durum === "TAMAMLANDI")
    .map((b) => ({
      id: b.id,
      ad: `${b.ogrenci.ad} ${b.ogrenci.soyad}`,
      numara: b.ogrenci.numara,
      firma: b.firma,
      baslangic: b.baslangic,
      bitis: b.bitis,
      donem: b.donem,
    }));
}

export default async function DanismanSayfasi() {
  const liste = await notListesi();
  return (
    <>
      <SayfaBasligi baslik="Not girişi takibi" aciklama="Komisyonun tamamladığı stajlar" />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <NotTakibi liste={liste} />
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
            <Chip className="mb-1.5 px-2 py-0.5 text-xs">Demo</Chip>
            <span className="block">İşaretler yalnızca bu tarayıcıda saklanır.</span>
          </p>
        </Panel>
      </div>
    </>
  );
}
