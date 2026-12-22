import { basvurulariOku } from "@/lib/veri/okuma";
import { BasvuruDetayi } from "../../basvuru-detayi";

/** Bilinen başvuruların sayfaları derlemede üretilir; sonradan gelenler istek anında çizilir. */
export async function generateStaticParams() {
  return (await basvurulariOku()).map((b) => ({ id: b.id }));
}

export default function BasvuruDetaySayfasi(girdi: PageProps<"/komisyon/basvuru/[id]">) {
  return <BasvuruDetayi yol="basvuru" {...girdi} />;
}
