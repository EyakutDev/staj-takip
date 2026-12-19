"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSoruGruplari } from "@/lib/asistan/soru-kaydi";
import { sekmedekiler } from "@/lib/domain/sorular";
import type { SoruGrubu } from "@/lib/domain/types";
import {
  BookOpen,
  Building2,
  ClipboardList,
  FileText,
  House,
  Inbox,
  MessageCircle,
  RotateCcw,
  Send,
  Settings,
} from "lucide-react";

export type PanelRolu = "ogrenci" | "komisyon" | "danisman";

/** Menü sayacı: `bekliyor` ise işlem bekleyen sayaç mavi gösterilir. */
export type MenuSayaclari = Partial<Record<string, { n: number; bekliyor?: boolean }>>;

const MENULER: Record<PanelRolu, { href: string; etiket: string; ikon: typeof Inbox }[]> = {
  ogrenci: [
    { href: "/ogrenci", etiket: "Ana sayfa", ikon: House },
    { href: "/ogrenci/basvuru", etiket: "Başvurum", ikon: FileText },
    { href: "/ogrenci/defter", etiket: "Staj defteri", ikon: BookOpen },
    { href: "/ogrenci/asistan", etiket: "Asistan", ikon: MessageCircle },
  ],
  komisyon: [
    { href: "/komisyon", etiket: "İncelenecek", ikon: Inbox },
    { href: "/komisyon/duzeltme", etiket: "Düzeltmede", ikon: RotateCcw },
    { href: "/komisyon/sigorta", etiket: "Sigorta", ikon: Send },
    { href: "/komisyon/sorular", etiket: "Sorular", ikon: MessageCircle },
    { href: "/komisyon/firmalar", etiket: "Firmalar", ikon: Building2 },
    { href: "/komisyon/staj-sonu", etiket: "Staj sonu", ikon: BookOpen },
    { href: "/komisyon/ayarlar", etiket: "Ayarlar", ikon: Settings },
  ],
  danisman: [{ href: "/danisman", etiket: "Not bekleyenler", ikon: ClipboardList }],
};

/** Aktif sayfayı vurgulayan menü (URL'ye bağlı olduğu için Suspense içinde render edilir). */
export function YanMenu({ rol, sayaclar, ilkSorular }: { rol: PanelRolu; sayaclar: MenuSayaclari; ilkSorular: SoruGrubu[] }) {
  const gruplar = useSoruGruplari(ilkSorular);
  const canli = rol === "komisyon"
    ? { ...sayaclar, "/komisyon/sorular": { n: sekmedekiler(gruplar, "aktarilan").length, bekliyor: true } }
    : sayaclar;
  return <MenuListesi rol={rol} sayaclar={canli} yol={usePathname()} />;
}

/** Ön-render sırasında gösterilen, vurgusuz menü. */
export function YanMenuStatik({ rol, sayaclar }: { rol: PanelRolu; sayaclar: MenuSayaclari }) {
  return <MenuListesi rol={rol} sayaclar={sayaclar} yol="" />;
}

function MenuListesi({ rol, sayaclar, yol }: { rol: PanelRolu; sayaclar: MenuSayaclari; yol: string }) {
  return (
    <nav className="flex flex-col gap-[3px]">
      {MENULER[rol].map(({ href, etiket, ikon: Ikon }) => {
        const aktif = href === `/${rol}` ? yol === href || yol.startsWith(`${href}/basvuru/`) : yol.startsWith(href);
        const sayac = sayaclar[href];
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktif ? "page" : undefined}
            className={clsx(
              "flex items-center gap-[11px] rounded-full px-3 py-[9px] font-medium transition",
              aktif
                ? "bg-card text-ink shadow-[0_0_0_1px_var(--edge),0_2px_6px_-3px_rgba(23,24,26,.12)]"
                : "text-ink-3 hover:bg-card/60 hover:text-ink",
            )}
          >
            <Ikon className="size-[18px]" strokeWidth={1.8} />
            {etiket}
            {sayac && sayac.n > 0 && (
              <b
                className={clsx(
                  "ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-semibold",
                  sayac.bekliyor ? "bg-signal text-white" : "bg-surface-2 text-ink-3",
                )}
              >
                {sayac.n}
              </b>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
