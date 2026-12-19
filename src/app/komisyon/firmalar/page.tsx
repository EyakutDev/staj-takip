import { Panel } from "@/components/ui";
import { demoFirmaGruplari } from "@/lib/mock-data";
import { FirmaDetayi } from "./firma-detayi";
import { firmaListesi } from "./firma-verisi";

export default function FirmalarSayfasi() {
  const firma = demoFirmaGruplari.find((f) => f.id === firmaListesi[0]?.id);
  return firma ? <FirmaDetayi firma={firma} /> : <Panel className="p-6 text-ink-5">Henüz firma kaydı yok.</Panel>;
}
