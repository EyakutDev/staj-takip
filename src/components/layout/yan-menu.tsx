"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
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
  const gruplar = ilkSorular;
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
    <nav className="flex flex-col gap-1">
      {MENULER[rol].map(({ href, etiket, ikon: Ikon }) => {
        const aktif = href === `/${rol}` ? yol === href || yol.startsWith(`${href}/basvuru/`) : yol.startsWith(href);
        const sayac = sayaclar[href];
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktif ? "page" : undefined}
            className={clsx(
              "group flex items-center gap-2.5 rounded-[14px] p-1.5 pr-2.5 text-[14px] font-medium transition",
              aktif ? "bg-signal-bg text-signal" : "text-ink-3 hover:bg-surface hover:text-ink",
            )}
          >
            <span className={clsx(
              "grid size-8 shrink-0 place-items-center rounded-[10px] transition",
              aktif ? "bg-signal text-white shadow-[0_4px_10px_-4px_rgba(34,49,221,.7)]" : "bg-surface text-ink-3 group-hover:bg-card group-hover:text-ink",
            )}>
              <Ikon className="size-[17px]" strokeWidth={1.9} />
            </span>
            {etiket}
            {sayac && sayac.n > 0 && (
              <b
                className={clsx(
                  "ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs font-semibold",
                  sayac.bekliyor ? "bg-signal text-white" : aktif ? "bg-card text-signal" : "bg-surface-2 text-ink-3",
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
