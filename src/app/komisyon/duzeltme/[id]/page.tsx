import { BasvuruDetayi } from "../../basvuru-detayi";

export default function DuzeltmedekiBasvuru(girdi: PageProps<"/komisyon/duzeltme/[id]">) {
  return <BasvuruDetayi yol="duzeltme" {...girdi} />;
}
