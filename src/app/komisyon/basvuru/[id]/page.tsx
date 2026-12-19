import { Suspense } from "react";
import { basvurulariOku } from "@/lib/veri/okuma";
import { IncelemeEkrani } from "../../inceleme-ekrani";

/** Bilinen başvuruların sayfaları derlemede üretilir; sonradan gelenler istek anında çizilir. */
export async function generateStaticParams() {
  return (await basvurulariOku()).map((b) => ({ id: b.id }));
}

export default function BasvuruDetaySayfasi({ params, searchParams }: PageProps<"/komisyon/basvuru/[id]">) {
  return (
    <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <Detay params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Detay({ params, searchParams }: PageProps<"/komisyon/basvuru/[id]">) {
  const [{ id }, { firma }] = await Promise.all([params, searchParams]);
  return <IncelemeEkrani seciliId={id} firmaSirasi={typeof firma === "string" ? firma : undefined} />;
}
