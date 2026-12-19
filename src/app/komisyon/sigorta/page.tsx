import { SayfaBasligi } from "@/components/ui";
import { basvurular, sigortaGecmisi } from "@/lib/mock-data";
import { STAJ_KURALLARI } from "@/lib/config/staj-kurallari";
import { TopluGonderim } from "./toplu-gonderim";

export default function SigortaSayfasi() {
  const hazir = basvurular.filter((b) => b.durum === "ONAYLANDI");
  return (
    <>
      <SayfaBasligi
        baslik="Sigorta için toplu gönderim"
        aciklama="Onaylanan öğrencileri seç, Excel'i önizle ve fakülte staj bürosuna tek işlemle gönder."
      />
      <TopluGonderim hazir={hazir} gecmis={sigortaGecmisi} varsayilanAlici={STAJ_KURALLARI.stajBurosuEposta} />
    </>
  );
}
