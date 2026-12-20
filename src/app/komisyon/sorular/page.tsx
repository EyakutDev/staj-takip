import { Suspense } from "react";
import { haftaOzeti, yediGunBaslangici } from "@/lib/domain/sorular";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";
import { zamanaCevir } from "@/lib/veri/zaman";
import { raporGunu, soruGruplariOku } from "@/lib/veri/okuma";
import { SoruEkrani } from "./soru-ekrani";

type Sayfa = PageProps<"/komisyon/sorular">;

export default function SorularSayfasi({ searchParams }: Sayfa) {
  return (
    <Suspense fallback={<div className="h-[640px] animate-pulse rounded-[26px] bg-card" />}>
      <Sorular searchParams={searchParams} />
    </Suspense>
  );
}

/** Özel mesajları okumadan, yalnızca staj sorularını ve asistanın verdiği yanıtları say. */
async function sohbetOzeti(bugun: string) {
  const baslangic = zamanaCevir(yediGunBaslangici(bugun));
  const bitis = zamanaCevir(bugun);
  bitis.setUTCDate(bitis.getUTCDate() + 1);
  const [ozet] = await prismaIstemcisi().$queryRaw<{ soru: number; asistan: number }[]>`
    SELECT count(*)::int AS soru, (count(*) FILTER (WHERE yanit->>'tur' = 'YANIT'))::int AS asistan
    FROM "SohbetKaydi"
    WHERE tarih >= ${baslangic} AND tarih < ${bitis}
      AND yanit->>'tur' IN ('YANIT', 'YETKILIYE_AKTARILDI')
  `;
  return ozet;
}

async function Sorular({ searchParams }: Pick<Sayfa, "searchParams">) {
  const [{ grup }, gruplar, bugun] = await Promise.all([searchParams, soruGruplariOku(), raporGunu()]);
  const hafta = process.env.DATABASE_URL ? await sohbetOzeti(bugun) : haftaOzeti(gruplar, bugun);
  const hedef = gruplar.find((g) => g.id === grup);
  return (
    <SoruEkrani key={hedef?.id} ilkGrup={hedef} ilkGruplar={gruplar} yetkili="Doç. Dr. H. Güneş" bugun={bugun} hafta={hafta} />
  );
}
