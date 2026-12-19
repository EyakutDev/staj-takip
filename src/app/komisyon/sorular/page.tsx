import { DEMO_BUGUN } from "@/lib/mock-data";
import { soruGruplariOku } from "@/lib/veri/okuma";
import { SoruEkrani } from "./soru-ekrani";

export default async function SorularSayfasi() {
  return (
    <SoruEkrani ilkGruplar={await soruGruplariOku()} yetkili="Doç. Dr. H. Güneş" bugun={DEMO_BUGUN} />
  );
}
