import { Suspense } from "react";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { soruGruplariOku } from "@/lib/veri/okuma";
import { SoruEkrani } from "./soru-ekrani";

type Sayfa = PageProps<"/komisyon/sorular">;

export default function SorularSayfasi({ searchParams }: Sayfa) {
  return (
    <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <Sorular searchParams={searchParams} />
    </Suspense>
  );
}

async function Sorular({ searchParams }: Pick<Sayfa, "searchParams">) {
  const [{ grup }, gruplar] = await Promise.all([searchParams, soruGruplariOku()]);
  const hedef = gruplar.find((g) => g.id === grup);
  return (
    <SoruEkrani key={hedef?.id} ilkGrup={hedef} ilkGruplar={gruplar} yetkili="Doç. Dr. H. Güneş" bugun={DEMO_BUGUN} />
  );
}
