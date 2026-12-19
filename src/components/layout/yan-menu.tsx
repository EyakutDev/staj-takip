"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenCheck,
  ClipboardList,
  FilePlus2,
  Inbox,
  LayoutDashboard,
  MessagesSquare,
  Send,
  Settings,
} from "lucide-react";

export type PanelRolu = "ogrenci" | "komisyon" | "danisman";

const MENULER: Record<PanelRolu, { href: string; etiket: string; ikon: typeof Inbox }[]> = {
  ogrenci: [
    { href: "/ogrenci", etiket: "Genel bakış", ikon: LayoutDashboard },
    { href: "/ogrenci/basvuru", etiket: "Başvuru", ikon: FilePlus2 },
    { href: "/ogrenci/defter", etiket: "Staj defteri", ikon: BookOpenCheck },
  ],
  komisyon: [
    { href: "/komisyon", etiket: "Gelen kutusu", ikon: Inbox },
    { href: "/komisyon/sigorta", etiket: "Sigorta gönderimi", ikon: Send },
    { href: "/komisyon/sorular", etiket: "Öğrenci soruları", ikon: MessagesSquare },
    { href: "/komisyon/ayarlar", etiket: "Ayarlar", ikon: Settings },
  ],
  danisman: [{ href: "/danisman", etiket: "Not bekleyenler", ikon: ClipboardList }],
};


/** Aktif sayfayı vurgulayan menü (URL'ye bağlı olduğu için Suspense içinde render edilir). */
export function YanMenu({ rol }: { rol: PanelRolu }) {
  return <MenuListesi rol={rol} yol={usePathname()} />;
}

/** Ön-render sırasında gösterilen, vurgusuz menü. */
export function YanMenuStatik({ rol }: { rol: PanelRolu }) {
  return <MenuListesi rol={rol} yol="" />;
}

function MenuListesi({ rol, yol }: { rol: PanelRolu; yol: string }) {
  return (
    <nav className="flex-1 space-y-0.5 px-3 py-2">
      {MENULER[rol].map(({ href, etiket, ikon: Ikon }) => {
        const aktif = href === `/${rol}` ? yol === href : yol.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            className={clsx(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
              aktif
                ? "bg-kenar-aktif font-medium text-kenar-aktif-metin shadow-[var(--golge)]"
                : "text-kenar-soluk hover:bg-kenar-hover hover:text-kenar-metin",
            )}
          >
            <Ikon className="size-4" />
            {etiket}
          </Link>
        );
      })}
    </nav>
  );
}
