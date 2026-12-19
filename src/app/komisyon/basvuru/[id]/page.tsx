import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DurumRozeti } from "@/components/ui/durum-rozeti";
import { basvuruBul } from "@/lib/mock-data";
import { Inceleme } from "./inceleme";

export default function BasvuruDetaySayfasi({ params }: PageProps<"/komisyon/basvuru/[id]">) {
  return (
    <>
      <Link href="/komisyon" className="mb-4 inline-flex items-center gap-1 text-sm text-soluk hover:text-metin">
        <ArrowLeft className="size-4" /> Gelen kutusu
      </Link>
      <Suspense fallback={<div className="h-[600px] animate-pulse rounded-2xl bg-slate-200/50" />}>
        <BasvuruDetay params={params} />
      </Suspense>
    </>
  );
}

async function BasvuruDetay({ params }: Pick<PageProps<"/komisyon/basvuru/[id]">, "params">) {
  const { id } = await params;
  const basvuru = basvuruBul(id);
  if (!basvuru) notFound();

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {basvuru.ogrenci.ad} {basvuru.ogrenci.soyad}
        </h1>
        <DurumRozeti durum={basvuru.durum} />
        <span className="text-sm text-soluk">
          {basvuru.ogrenci.numara} · {basvuru.firma} · {basvuru.donem}
        </span>
      </div>
      <Inceleme basvuru={basvuru} />
    </>
  );
}
