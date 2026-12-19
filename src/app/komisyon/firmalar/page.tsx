import { Panel } from "@/components/ui";
import { firmaGruplariOku } from "@/lib/veri/okuma";
import { FirmaDetayi } from "./firma-detayi";
import { firmaListesi } from "./firma-verisi";

export default async function FirmalarSayfasi() {
  const gruplar = await firmaGruplariOku();
  const ilk = firmaListesi(gruplar)[0];
  const firma = gruplar.find((f) => f.id === ilk?.id);
  return firma ? <FirmaDetayi firma={firma} /> : <Panel className="p-6 text-ink-5">Henüz firma kaydı yok.</Panel>;
}
