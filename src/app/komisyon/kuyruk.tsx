"use client";

import clsx from "clsx";
import Link from "next/link";
import { useState } from "react";
import { Check } from "lucide-react";
import { Avatar, Buton, Chip, MaddeCubugu, Segment, tarihYaz } from "@/components/ui";
import { kuyrukGruplari, type KuyrukGorunumu } from "@/lib/domain/kuyruk";
import { basvuruYolu, firmaYolu, type FirmaGrubu } from "@/lib/domain/firmalar";
import type { Basvuru } from "@/lib/domain/types";

const GORUNUMLER = [
  { deger: "tumu", etiket: "Tümü" },
  { deger: "firmaya", etiket: "Firmaya" },
  { deger: "sorunlu", etiket: "Sorunlu" },
] as const;

/** Sol panel: komisyon kuyruğu. Firma sırası açıldığında bağlantılar o sırada kalır. */
export function Kuyruk({ liste, firmalar, seciliId, firmaId }: {
  liste: Basvuru[];
  firmalar?: FirmaGrubu[];
  seciliId?: string;
  firmaId?: string;
}) {
  const [gorunum, setGorunum] = useState<KuyrukGorunumu>("tumu");
  const [topluOnaylanan, setTopluOnaylanan] = useState<Set<string>>(new Set());
  const gruplar = kuyrukGruplari(liste, gorunum, firmalar);

  return (
    <div className="flex min-h-0 flex-col gap-3 p-3">
      <Segment koyu={false} secenekler={GORUNUMLER} deger={gorunum} degistir={setGorunum} />
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto px-1">
        {gruplar.map((g) => (
          <div key={g.anahtar} className="flex flex-col gap-1">
            {g.baslik && (
              <div className="flex items-center gap-2 px-2 pb-1 pt-2.5 text-[13px] font-semibold">
                <span className="truncate">{g.baslik}</span>
                <span className="rounded-full bg-surface px-1.5 text-xs text-ink-3">{g.basvurular.length}</span>
                {g.ilkKez && <Chip ton="amb" className="ml-auto">ilk kez</Chip>}
                {g.firmaId && <Link href={firmaYolu(g.firmaId)} className="shrink-0 text-signal hover:underline" aria-label={`${g.baslik} firma detayları`}>Firma →</Link>}
                {g.hazir && (
                  <Buton
                    boyut="kucuk"
                    varyant="ink"
                    className="ml-auto h-7"
                    disabled={g.basvurular.every((b) => topluOnaylanan.has(b.id))}
                    onClick={() => setTopluOnaylanan(new Set([...topluOnaylanan, ...g.basvurular.map((b) => b.id)]))}
                  >
                    Hepsini onayla
                  </Buton>
                )}
              </div>
            )}
            {g.basvurular.map((b) => (
              <KuyrukSatiri key={b.id} b={b} href={basvuruYolu(b.id, firmaId)} secili={b.id === seciliId} onaylandi={topluOnaylanan.has(b.id)} />
            ))}
            {g.basvurular.length === 0 && <p className="px-3 py-8 text-center text-[13px] text-ink-5">Bu görünümde başvuru yok.</p>}
          </div>
        ))}
      </div>
    </div>
  );
}

function KuyrukSatiri({ b, href, secili, onaylandi }: { b: Basvuru; href: string; secili: boolean; onaylandi: boolean }) {
  const ek1 = b.belgeler.find((d) => d.tur === "BASVURU_FORMU") ?? b.belgeler[0];
  const surum = ek1?.surumler.length ?? 1;
  return (
    <Link
      href={href}
      aria-current={secili ? "true" : undefined}
      className={clsx(
        "flex items-start gap-3 rounded-[20px] px-3 py-2.5 transition",
        secili ? "bg-surface shadow-[0_0_0_1px_var(--edge)]" : "hover:bg-surface/60",
      )}
    >
      <Avatar ad={`${b.ogrenci.ad} ${b.ogrenci.soyad}`} boyut={36} />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold">
            {b.ogrenci.ad} {b.ogrenci.soyad}
          </span>
          {onaylandi ? (
            <Chip ton="ok" className="ml-auto">
              <Check className="size-3" /> Onaylandı
            </Chip>
          ) : (
            surum > 1 && (
              <Chip ton="sig" className="ml-auto">
                v{surum}
              </Chip>
            )
          )}
        </div>
        <p className="text-[13px] text-ink-5">
          {tarihYaz(b.baslangic).replace(/ \d{4}$/, "")} – {tarihYaz(b.bitis).replace(/ \d{4}$/, "")}
        </p>
        {ek1 && ek1.kontroller.length > 0 && <MaddeCubugu className="mt-2" sonuclar={ek1.kontroller.map((k) => k.sonuc)} />}
      </div>
    </Link>
  );
}
