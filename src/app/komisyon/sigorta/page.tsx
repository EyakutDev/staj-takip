import { SayfaBasligi } from "@/components/ui";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { aylaraTopla, donemOzeti, haftalikKararlar } from "@/lib/domain/istatistik";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { basvurulariOku, eskiKararlariOku, sigortaGecmisiOku } from "@/lib/veri/okuma";
import { DonemPaneli } from "./donem-paneli";
import { TopluGonderim } from "./toplu-gonderim";

export default async function SigortaSayfasi() {
  const [basvurular, eskiKararlar, sigortaGecmisi] = await Promise.all([basvurulariOku(), eskiKararlariOku(), sigortaGecmisiOku()]);
  // Eski kararlarda her onay bir başvurudur; düzeltilenler sonra onaylananlar arasındadır.
  const eskiBasvuruSayisi = eskiKararlar.filter((k) => k.islem === "Onaylandı").length;
  const hazir = basvurular.filter((b) => b.durum === "ONAYLANDI");
  const ozet = donemOzeti(basvurular, "2027 Yaz");
  const haftalar = haftalikKararlar([...eskiKararlar, ...basvurular.flatMap((b) => b.gecmis)], DEMO_BUGUN, 8);

  return (
    <>
      <SayfaBasligi baslik="Sigorta gönderimi" aciklama="onaylanan ve büroya iletilmeyenler" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_400px]">
        <TopluGonderim hazir={hazir} gecmis={sigortaGecmisi} alici={STAJ_KURALLARI.stajBurosuEposta} bugun={DEMO_BUGUN} canli={Boolean(process.env.DATABASE_URL)} />
        <DonemPaneli
          ozet={{ ...ozet, basvuru: ozet.basvuru + eskiBasvuruSayisi }}
          haftalar={haftalar}
          aylar={aylaraTopla(haftalar)}
          gecmis={sigortaGecmisi}
        />
      </div>
    </>
  );
}
