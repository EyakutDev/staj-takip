import { Suspense } from "react";
import { SayfaBasligi } from "@/components/ui";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { aylikKararlar, donemOzeti, haftalikKararlar } from "@/lib/domain/istatistik";
import { DEMO_DONEM } from "@/lib/mock-data";
import { basvurulariOku, raporGunu, sigortaGecmisiOku } from "@/lib/veri/okuma";
import { DonemPaneli } from "./donem-paneli";
import { TopluGonderim } from "./toplu-gonderim";

export default function SigortaSayfasi() {
  return <Suspense fallback={<div className="h-96 animate-pulse rounded-pane bg-card" />}><Sigorta /></Suspense>;
}

async function Sigorta() {
  const [basvurular, sigortaGecmisi, bugun] = await Promise.all([basvurulariOku(), sigortaGecmisiOku(), raporGunu()]);
  const hazir = basvurular.filter((b) => b.durum === "ONAYLANDI");
  // Depo oluşturma sırasıyla döner. Sol liste tüm bekleyenleri, sağ panel son başvurunun dönemini gösterir.
  const donem = basvurular.at(-1)?.donem ?? DEMO_DONEM;
  const kararlar = basvurular.filter((b) => b.donem === donem).flatMap((b) => b.gecmis);

  return (
    <>
      <SayfaBasligi baslik="Sigorta gönderimi" aciklama="onaylanan ve büroya iletilmeyenler" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <TopluGonderim hazir={hazir} gecmis={sigortaGecmisi} alici={STAJ_KURALLARI.stajBurosuEposta} bugun={bugun} canli={Boolean(process.env.DATABASE_URL)} />
        <DonemPaneli
          donem={donem}
          ozet={donemOzeti(basvurular, donem)}
          haftalar={haftalikKararlar(kararlar, bugun, 8)}
          aylar={aylikKararlar(kararlar, bugun, 8)}
          gecmis={sigortaGecmisi}
        />
      </div>
    </>
  );
}
