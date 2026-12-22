import { basvurulariOku } from "@/lib/veri/okuma";
import { BasvuruDetayi } from "../../basvuru-detayi";

export async function generateStaticParams() {
  return (await basvurulariOku()).map((b) => ({ id: b.id }));
}

export default function StajSonundakiBasvuru(girdi: PageProps<"/komisyon/staj-sonu/[id]">) {
  return <BasvuruDetayi yol="stajsonu" {...girdi} />;
}
