import { Suspense } from "react";
import { notFound } from "next/navigation";
import { demoFirmaGruplari } from "@/lib/mock-data";
import { FirmaDetayi } from "../firma-detayi";

export function generateStaticParams() {
  return demoFirmaGruplari.map(({ id }) => ({ id }));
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
  const firma = demoFirmaGruplari.find((f) => f.id === id);
  if (!firma) notFound();
  return <FirmaDetayi firma={firma} />;
}
