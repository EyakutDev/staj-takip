import { FileText } from "lucide-react";
import { SayfaBasligi } from "@/components/ui";
import { sorularimiOku } from "@/lib/asistan/sohbet-okuma";
import { KAYNAK_OZETI } from "@/lib/asistan/yanitlayici";
import { KAYNAK_SAYISI } from "@/lib/asistan/kaynaklar";
import { Suspense } from "react";
import { asistanBaglami, ogrenciPaneliniOku } from "@/lib/veri/okuma";
import { AsistanEkrani } from "./asistan-ekrani";

const ONERILER = ["Son yükleme günüm ne?", "Cumartesi çalışırsam ne değişir?", "Sigorta girişini ne zaman kontrol etmeliyim?"];
const ILK_BASVURU_ONERILERI = ["Staj başvurusu için hangi belgeler gerekli?", "Yaz stajı kaç iş günü?"];

/** Oturumdaki öğrencinin sohbeti ve soruları istek anında okunur. */
async function AsistanIcerigi() {
  const { kullanici, son } = await ogrenciPaneliniOku();
  return <AsistanEkrani baglam={son ? asistanBaglami(son) : {}} oneriler={son ? ONERILER : ILK_BASVURU_ONERILERI}
    sorularim={await sorularimiOku(kullanici.id)} />;
}

export default function AsistanSayfasi() {
  const [gun, ay, yil] = KAYNAK_OZETI.guncelleme.split("-").reverse();

  return (
    <>
      <SayfaBasligi
        baslik="Staj asistanı"
        aciklama="Mühendislik Fakültesi belgelerinden yanıtlar"
        sag={
          <span className="hidden h-10 items-center gap-2 rounded-full bg-card px-4 text-[13px] text-ink-5 shadow-edge md:flex">
            <FileText className="size-3.5" />
            {KAYNAK_SAYISI} kaynak · güncelleme {gun}.{ay}.{yil}
          </span>
        }
      />
      <Suspense fallback={<div aria-hidden="true" className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
        <AsistanIcerigi />
      </Suspense>
    </>
  );
}
