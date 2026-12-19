import { SayfaBasligi } from "@/components/ui";
import { haftaOzeti, iyelikEki } from "@/lib/domain/sorular";
import { DEMO_BUGUN, soruGruplari } from "@/lib/mock-data";
import { SoruEkrani } from "./soru-ekrani";

export default function SorularSayfasi() {
  const hafta = haftaOzeti(soruGruplari, DEMO_BUGUN);
  return (
    <>
      <SayfaBasligi
        baslik="Sorular"
        aciklama={`bu hafta ${hafta.soru} soru · ${iyelikEki(hafta.asistan)} asistan yanıtladı`}
      />
      <SoruEkrani ilkGruplar={soruGruplari} yetkili="Doç. Dr. H. Güneş" bugun={DEMO_BUGUN} />
    </>
  );
}
