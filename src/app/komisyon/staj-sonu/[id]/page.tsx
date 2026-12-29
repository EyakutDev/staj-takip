import { BasvuruDetayi } from "../../basvuru-detayi";

export default function StajSonundakiBasvuru(girdi: PageProps<"/komisyon/staj-sonu/[id]">) {
  return <BasvuruDetayi yol="stajsonu" {...girdi} />;
}
