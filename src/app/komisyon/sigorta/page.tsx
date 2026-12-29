import { Suspense } from "react";
import { SayfaBasligi } from "@/components/ui";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { siradakiDonem } from "@/lib/domain/basvuru-donemi";
import { aylikKararlar, donemOzeti, guncelDonem, haftalikKararlar } from "@/lib/domain/istatistik";
import { basvurulariOku, raporGunu, sigortaGecmisiOku } from "@/lib/veri/okuma";
import { DonemPaneli } from "./donem-paneli";
import { TopluGonderim } from "./toplu-gonderim";

export default function SigortaSayfasi() {
  return <Suspense fallback={<div className="h-96 animate-pulse rounded-pane bg-card" />}><Sigorta /></Suspense>;
}

async function Sigorta() {
  const [basvurular, sigortaGecmisi, bugun] = await Promise.all([basvurulariOku(), sigortaGecmisiOku(), raporGunu()]);
  const hazir = basvurular.filter((b) => b.durum === "ONAYLANDI");
  // Sol liste tüm bekleyenleri, sağ panel güncel dönemi gösterir.
  const donem = guncelDonem(basvurular, bugun) ?? siradakiDonem(bugun);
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
