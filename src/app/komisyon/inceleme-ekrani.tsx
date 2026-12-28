import { notFound } from "next/navigation";
import { Panel, SayfaBasligi } from "@/components/ui";
import Link from "next/link";
import { firmaYolu } from "@/lib/domain/firmalar";
import { KUYRUK_LISTELERI, kuyrukListesiBul, kuyrukYolu, listedekiler, type KuyrukListesi } from "@/lib/domain/kuyruk";
import { DEMO_DONEM } from "@/lib/mock-data";
import { basvurulariOku, firmaGruplariOku, firmaKaydiOku } from "@/lib/veri/okuma";
import { Inceleme } from "./basvuru/[id]/inceleme";
import { Kuyruk } from "./kuyruk";

/**
 * Komisyon inceleme ekranı (UYGULAMA_PLANI 3.3): solda kuyruk, ortada belge, sağda karar.
 * `seciliId` verilmezse listenin ilk başvurusu açılır.
 */
export async function IncelemeEkrani({ liste, seciliId, firmaSirasi }: { liste?: KuyrukListesi; seciliId?: string; firmaSirasi?: string }) {
  const [basvurular, demoFirmaGruplari] = await Promise.all([basvurulariOku(), firmaGruplariOku()]);
  const secili = seciliId ? basvurular.find((b) => b.id === seciliId) : undefined;
  if (seciliId && !secili) notFound();

  const listeAdi = liste ?? (secili && kuyrukListesiBul(secili.durum)) ?? "inceleme";
  const tumSira = listedekiler(basvurular, listeAdi);
  const basvuru = secili ?? tumSira[0];
  const firma = demoFirmaGruplari.find((g) => g.basvurular.some((b) => b.id === basvuru?.id));
  const firmaId = secili && listeAdi === "inceleme" && secili.donem === DEMO_DONEM && firma?.id === firmaSirasi ? firma?.id : undefined;
  const firmaBasvurulari = new Set(firma?.basvurular.map((b) => b.id));
  const sira = firmaId ? tumSira.filter((b) => b.donem === DEMO_DONEM && firmaBasvurulari.has(b.id)) : tumSira;
  const i = basvuru ? sira.findIndex((b) => b.id === basvuru.id) : -1;
  const firmaFormlari = firma?.basvurular.flatMap((b) => b.id !== basvuru?.id && b.ek1 ? [b.ek1] : []) ?? [];

  return (
    <>
      <SayfaBasligi
        baslik={KUYRUK_LISTELERI[listeAdi].baslik}
        aciklama={`${sira.length} başvuru`}
        sag={<>
          {listeAdi === "inceleme" && <Link href="/komisyon/ek1-denetim" className="rounded-full bg-card px-3 py-2 font-medium text-signal shadow-edge">EK-1 denetimi</Link>}
          {firmaId && firma && <Link href={firmaYolu(firmaId)} className="rounded-full bg-card px-3 py-2 font-medium text-signal shadow-edge">← {firma.ad}</Link>}
        </>}
      />
      <div className="grid gap-4 xl:h-[calc(100dvh-104px)] xl:min-h-[640px] xl:grid-cols-[260px_minmax(0,1fr)_380px]">
        <Panel className="flex min-h-0 flex-col">
          <Kuyruk liste={sira} canli={Boolean(process.env.DATABASE_URL)} firmalar={demoFirmaGruplari} seciliId={basvuru?.id} firmaId={firmaId} />
        </Panel>
        {basvuru ? (
          <Inceleme
            key={basvuru.id}
            basvuru={basvuru}
            canli={Boolean(process.env.DATABASE_URL)}
            firmaOnaylari={process.env.DATABASE_URL ? (await firmaKaydiOku(firma)).onaylar : undefined}
            firmaId={firma?.id}
            firmaFormlari={firmaFormlari}
            onceki={i > 0 ? kuyrukYolu(sira[i - 1], firmaId) : undefined}
            sonraki={i >= 0 && i < sira.length - 1 ? kuyrukYolu(sira[i + 1], firmaId) : undefined}
          />
        ) : (
          <Panel className="grid place-items-center p-10 text-ink-5 xl:col-span-2">Bu listede başvuru yok.</Panel>
        )}
      </div>
    </>
  );
}
