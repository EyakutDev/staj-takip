import { Suspense } from "react";
import { notFound } from "next/navigation";
import { firmaGruplariOku } from "@/lib/veri/okuma";
import { FirmaDetayi } from "../firma-detayi";
import { firmalariOku } from "../firma-verisi";

export async function generateStaticParams() {
  return (await firmaGruplariOku()).map(({ id }) => ({ id }));
}

export default function FirmaSayfasi({ params }: PageProps<"/komisyon/firmalar/[id]">) {
  return (
    <Suspense fallback={<div className="min-h-80 animate-pulse rounded-pane bg-card" />}>
      <Detay params={params} />
    </Suspense>
  );
}

async function Detay({ params }: Pick<PageProps<"/komisyon/firmalar/[id]">, "params">) {
  const { id } = await params;
  const { gruplar, donem } = await firmalariOku();
  const firma = gruplar.find((f) => f.id === id);
  if (!firma) notFound();
  return <FirmaDetayi firma={firma} donem={donem} />;
}
