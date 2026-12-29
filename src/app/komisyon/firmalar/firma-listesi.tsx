"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search } from "lucide-react";
import { Avatar, Chip, Kbd, Panel, Segment } from "@/components/ui";
import { firmaYolu } from "@/lib/domain/firmalar";
import { aramaMetni } from "@/lib/domain/metin";

const GORUNUMLER = [
  { deger: "donem", etiket: "Bu dönem" },
  { deger: "tumu", etiket: "Tüm yıllar" },
  { deger: "tutarsiz", etiket: "Tutarsız" },
] as const;

interface FirmaSatiri {
  id: string;
  ad: string;
  sehir: string;
  alan: string;
  donemSayisi: number;
  toplam: number;
  ilkKez: boolean;
  tutarsiz: boolean;
}

const SECICI = "max-w-full rounded-full bg-surface px-2.5 py-1.5 text-[13px] font-medium text-ink-3";

export function FirmaListesi({ firmalar, donem, children }: { firmalar: FirmaSatiri[]; donem: string; children: ReactNode }) {
  const yol = usePathname();
  const seciliId = yol === "/komisyon/firmalar" ? firmalar[0]?.id : yol.split("/").at(-1);
  const secili = firmalar.find((f) => f.id === seciliId);
  const [gorunum, setGorunum] = useState<(typeof GORUNUMLER)[number]["deger"]>(secili && !secili.donemSayisi ? "tumu" : "donem");
  const [sehir, setSehir] = useState("");
  const [sira, setSira] = useState("ogrenci");
  const [arama, setArama] = useState("");
  const girdi = useRef<HTMLInputElement>(null);
  const sehirler = [...new Set(firmalar.map((f) => f.sehir).filter(Boolean))].sort((a, b) => a.localeCompare(b, "tr"));
  const sayi = (firma: FirmaSatiri) => gorunum === "donem" ? firma.donemSayisi : firma.toplam;
  const gorunen = firmalar.filter((f) =>
    (gorunum !== "donem" || f.donemSayisi > 0) &&
    (gorunum !== "tutarsiz" || f.tutarsiz) &&
    (!sehir || f.sehir === sehir) &&
    aramaMetni(`${f.ad} ${f.sehir} ${f.alan}`).includes(aramaMetni(arama)),
  ).sort((a, b) => (sira === "ogrenci" ? sayi(b) - sayi(a) : 0) || a.ad.localeCompare(b.ad, "tr"));

  useEffect(() => {
    function ara(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        girdi.current?.focus();
      }
    }
    window.addEventListener("keydown", ara);
    return () => window.removeEventListener("keydown", ara);
  }, []);

  return (
    <>
      <header className="flex min-h-11 flex-wrap items-center gap-x-2.5 gap-y-3">
        <h1 className="text-[22px] font-[650] tracking-[-0.025em]">Firmalar</h1>
        <span className="text-ink-5">· {donem} dönemi · {firmalar.length} firma</span>
        <label className="flex h-10 w-full items-center gap-2 rounded-full bg-card px-3.5 text-ink-5 shadow-edge focus-within:shadow-[inset_0_0_0_2px_var(--ink)] sm:ml-auto sm:w-72">
          <Search className="size-4 shrink-0" aria-hidden="true" />
          <input ref={girdi} type="search" aria-label="Firma ara" placeholder="Firma adı, şehir, alan" className="min-w-0 flex-1 bg-transparent text-ink outline-none" value={arama} onChange={(e) => setArama(e.target.value)} />
          <span className="hidden sm:block"><Kbd>Ctrl K</Kbd></span>
        </label>
      </header>
      <div className="grid items-stretch gap-4 xl:h-[calc(100dvh-100px)] xl:min-h-[720px] xl:grid-cols-[minmax(240px,27%)_minmax(0,1fr)] 2xl:grid-cols-[300px_minmax(0,1fr)]">
        <Panel aria-label="Firma listesi" className="flex min-w-0 flex-col p-3">
          <Segment koyu={false} secenekler={GORUNUMLER} deger={gorunum} degistir={setGorunum} />
          <div className="my-3 flex flex-wrap gap-2">
            <select className={SECICI} aria-label="Şehre göre filtrele" value={sehir} onChange={(e) => setSehir(e.target.value)}>
              <option value="">Şehir: Tümü</option>
              {sehirler.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select className={SECICI} aria-label="Firmaları sırala" value={sira} onChange={(e) => setSira(e.target.value)}>
              <option value="ogrenci">Sırala: Öğrenci sayısı</option>
              <option value="ad">Sırala: Firma adı</option>
            </select>
          </div>
          <nav aria-label="Firmalar" className="flex max-h-80 min-h-0 flex-col gap-1 overflow-y-auto p-0.5 xl:max-h-none">
            {gorunen.map((f) => {
              const aktif = f.id === seciliId;
              return (
                <Link key={f.id} href={firmaYolu(f.id)} aria-current={aktif ? "page" : undefined}
                  className={clsx("flex items-center gap-2.5 rounded-[20px] px-2.5 py-3 transition", aktif ? "bg-surface shadow-edge" : "hover:bg-surface")}>
                  <Avatar ad={f.ad} className="rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold" title={f.ad}>{f.ad}</span>
                    <span className="block truncate text-xs text-ink-5" title={f.alan}>{[f.sehir, f.alan].filter(Boolean).join(" · ")}</span>
                    {f.ilkKez && <Chip ton="amb" className="mt-1 px-1.5 py-0.5 text-[10px]">ilk kez</Chip>}
                  </span>
                  <span className="text-right"><b className="block text-base leading-none">{sayi(f)}</b><span className="text-xs text-ink-5">öğrenci</span></span>
                </Link>
              );
            })}
            {gorunen.length === 0 && <p className="px-2 py-6 text-center text-ink-5" role="status">Filtrelere uyan firma yok.</p>}
          </nav>
        </Panel>
        {children}
      </div>
    </>
  );
}
