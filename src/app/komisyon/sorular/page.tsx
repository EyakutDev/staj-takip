import { DEMO_BUGUN, soruGruplari } from "@/lib/mock-data";
import { SoruEkrani } from "./soru-ekrani";

export default function SorularSayfasi() {
  return (
    <SoruEkrani ilkGruplar={soruGruplari} yetkili="Doç. Dr. H. Güneş" bugun={DEMO_BUGUN} />
  );
}
