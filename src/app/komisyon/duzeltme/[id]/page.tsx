import { basvurulariOku } from "@/lib/veri/okuma";
import { BasvuruDetayi } from "../../basvuru-detayi";

export async function generateStaticParams() {
  return (await basvurulariOku()).map((b) => ({ id: b.id }));
}

export default function DuzeltmedekiBasvuru(girdi: PageProps<"/komisyon/duzeltme/[id]">) {
  return <BasvuruDetayi yol="duzeltme" {...girdi} />;
}
