import { DEMO_BUGUN, aktifOgrenciBasvurusu } from "@/lib/mock-data";
import { BasvuruFormu } from "./basvuru-formu";

export default function BasvuruSayfasi() {
  // Demo: EK-1 ve EK-3 yüklenmiş, ücretli seçilince Ek 2 istenir.
  return (
    <BasvuruFormu
      ogrenci={aktifOgrenciBasvurusu.ogrenci}
      bugun={DEMO_BUGUN}
      ilkDosyalar={{ BASVURU_FORMU: "ek1_elif_kaya.pdf · 1 sayfa · 8 Ara", BASVURU_EXCEL: "ek3_elif_kaya.xlsx · 8 Ara" }}
    />
  );
}
