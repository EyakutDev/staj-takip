import { FileText } from "lucide-react";
import { SayfaBasligi } from "@/components/ui";
import type { Mesaj } from "@/components/asistan/sohbet";
import { KAYNAK_OZETI, yanitUret } from "@/lib/asistan/yanitlayici";
import { KAYNAK_SAYISI } from "@/lib/asistan/kaynaklar";
import { aktifOgrenciBasvurusu as b, demoAsistanBaglami as baglam, soruGruplari } from "@/lib/mock-data";
import { AsistanEkrani } from "./asistan-ekrani";

const ONERILER = ["Son yükleme günüm ne?", "Cumartesi çalışırsam ne değişir?", "Sigorta girişini ne zaman kontrol etmeliyim?"];

export default function AsistanSayfasi() {
  // Demo: öğrencinin bu sayfadaki önceki konuşması (yanıtlar yanıtlayıcıdan üretilir, elle yazılmaz).
  const sorular = ["9 Ağustos'ta başlarsam stajım ne zaman biter? Cumartesi çalışmayacağım."];
  const gecmis: Mesaj[] = sorular.flatMap((s): Mesaj[] => [
    { kimden: "ogrenci", metin: s },
    { kimden: "asistan", yanit: yanitUret(s, baglam) },
  ]);
  const ad = `${b.ogrenci.ad} ${b.ogrenci.soyad}`;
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
      <AsistanEkrani gecmis={gecmis} baglam={baglam} oneriler={ONERILER} ogrenci={ad} ilkGruplar={soruGruplari} />
    </>
  );
}
