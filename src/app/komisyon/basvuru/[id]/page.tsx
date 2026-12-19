import { Suspense } from "react";
import { basvurular } from "@/lib/mock-data";
import { IncelemeEkrani } from "../../inceleme-ekrani";

/** Sahte veri sabit olduğu için başvuru sayfaları derlemede üretilir. */
export function generateStaticParams() {
  return basvurular.map((b) => ({ id: b.id }));
}

export default function BasvuruDetaySayfasi({ params }: PageProps<"/komisyon/basvuru/[id]">) {
  return (
    <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <Detay params={params} />
    </Suspense>
  );
}

async function Detay({ params }: Pick<PageProps<"/komisyon/basvuru/[id]">, "params">) {
  const { id } = await params;
  return <IncelemeEkrani seciliId={id} />;
}
