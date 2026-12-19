import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { SayfaBasligi } from "@/components/ui";
import { denetimOrnekleri } from "@/lib/denetci/ornekler";
import { Ek1DenetimEkrani } from "./denetim-ekrani";

export default function Ek1DenetimSayfasi() {
  return (
    <>
      <SayfaBasligi baslik="EK-1 denetimi" aciklama="Sentetik başvuru belgeleri"
        sag={<Link href="/komisyon" className="inline-flex items-center gap-2 rounded-full bg-card px-3 py-2 text-[13px] font-medium text-signal shadow-edge">
          <ArrowLeft className="size-4" aria-hidden="true" /> İncelemeye dön
        </Link>} />
      <Ek1DenetimEkrani ornekler={denetimOrnekleri} />
    </>
  );
}
