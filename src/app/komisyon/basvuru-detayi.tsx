import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ayrintiListesi, kuyrukYolu } from "@/lib/domain/kuyruk";
import { basvurulariOku } from "@/lib/veri/okuma";
import { IncelemeEkrani } from "./inceleme-ekrani";

type Yol = ReturnType<typeof ayrintiListesi>;
type Girdi = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

/**
 * Komisyonun başvuru ayrıntısı. Başvuru bulunduğu listenin adresinde açılır (`/komisyon/basvuru`,
 * `/duzeltme`, `/staj-sonu`) ki menü doğru listeyi göstersin; başka bir adresten (bildirim
 * bağlantısı, karar sonrası yenileme) gelinirse doğru adrese yönlendirilir.
 */
export function BasvuruDetayi({ yol, ...girdi }: Girdi & { yol: Yol }) {
  return (
    <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <Detay yol={yol} {...girdi} />
    </Suspense>
  );
}

async function Detay({ yol, params, searchParams }: Girdi & { yol: Yol }) {
  const [{ id }, { firma }] = await Promise.all([params, searchParams]);
  const firmaSirasi = typeof firma === "string" ? firma : undefined;
  const basvuru = (await basvurulariOku()).find((b) => b.id === id);
  if (!basvuru) notFound();
  if (ayrintiListesi(basvuru.durum) !== yol) redirect(kuyrukYolu(basvuru, firmaSirasi));
  return <IncelemeEkrani seciliId={id} firmaSirasi={firmaSirasi} />;
}
