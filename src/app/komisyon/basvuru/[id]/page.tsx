import { BasvuruDetayi } from "../../basvuru-detayi";

export default function BasvuruDetaySayfasi(girdi: PageProps<"/komisyon/basvuru/[id]">) {
  return <BasvuruDetayi yol="basvuru" {...girdi} />;
}
