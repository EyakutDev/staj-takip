"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useContext } from "react";
import { MenuDenetimi, PANEL_DUGMESI } from "./menu-denetimi";
import { sekmedekiler } from "@/lib/domain/sorular";
import type { SoruGrubu } from "@/lib/domain/types";
import {
  BookOpen,
  Building2,
  ClipboardList,
  FileText,
  House,
  Inbox,
  LayoutGrid,
  MessageCircle,
  RotateCcw,
  Send,
  Settings,
  UserRound,
  UsersRound,
  X,
} from "lucide-react";

export type PanelRolu = "ogrenci" | "komisyon" | "danisman";

/** Menü sayacının rengi: mavi komisyonun işi, turuncu öğrenciden beklenen düzeltme, kırmızı büroya iletilecek sigorta. */
const SAYAC_RENGI = { mavi: "bg-signal text-white", turuncu: "bg-amber text-white", kirmizi: "bg-[#e5202e] text-white" };

/** `renk` verilmeyen sayaç yalnızca bilgi verir, gri görünür. */
export type MenuSayaclari = Partial<Record<string, { n: number; renk?: keyof typeof SAYAC_RENGI }>>;

/** `alt`: telefonda alttaki çubuktadır (`kisa` oradaki etiket); ötekiler oradaki "Diğer" düğmesindedir. */
type MenuOgesi = { href: string; etiket: string; ikon: typeof Inbox; alt?: true; kisa?: string };

export const MENULER: Record<PanelRolu, MenuOgesi[]> = {
  ogrenci: [
    { href: "/ogrenci", etiket: "Ana sayfa", ikon: House, alt: true },
    { href: "/ogrenci/basvuru", etiket: "Başvurum", ikon: FileText, alt: true },
    { href: "/ogrenci/defter", etiket: "Staj defteri", ikon: BookOpen, alt: true, kisa: "Defter" },
    { href: "/ogrenci/asistan", etiket: "Asistan", ikon: MessageCircle, alt: true },
  ],
  komisyon: [
    { href: "/komisyon", etiket: "İncelenecek", ikon: Inbox, alt: true },
    { href: "/komisyon/duzeltme", etiket: "Düzeltmede", ikon: RotateCcw, alt: true },
    { href: "/komisyon/sigorta", etiket: "Sigorta", ikon: Send },
    { href: "/komisyon/sorular", etiket: "Sorular", ikon: MessageCircle, alt: true },
    { href: "/komisyon/firmalar", etiket: "Firmalar", ikon: Building2 },
    { href: "/komisyon/staj-sonu", etiket: "Staj sonu", ikon: BookOpen, alt: true },
    { href: "/komisyon/kullanicilar", etiket: "Kullanıcılar", ikon: UsersRound },
    { href: "/komisyon/ayarlar", etiket: "Ayarlar", ikon: Settings },
  ],
  danisman: [{ href: "/danisman", etiket: "Not bekleyenler", ikon: ClipboardList, alt: true, kisa: "Notlar" }],
};

/** Çubuğa sığmayan sayfası olan rolde son düğme "Diğer", ötekilerde yalnızca "Hesabım"dır. */
const digerSayfaVar = (rol: PanelRolu) => MENULER[rol].some((o) => !o.alt);

/** Rolün kök sayfası yalnızca kendisi ve başvuru ayrıntısıyla seçili olur; ötekiler alt adresleriyle. */
function aktifMi(rol: PanelRolu, href: string, yol: string) {
  return href === `/${rol}` ? yol === href || yol.startsWith(`${href}/basvuru/`) : yol.startsWith(href);
}

/** Aktif sayfayı vurgulayan menü (URL'ye bağlı olduğu için Suspense içinde render edilir). */
export function YanMenu({ rol, sayaclar, ilkSorular }: { rol: PanelRolu; sayaclar: MenuSayaclari; ilkSorular: SoruGrubu[] }) {
  const gruplar = ilkSorular;
  const canli: MenuSayaclari = rol === "komisyon"
    ? { ...sayaclar, "/komisyon/sorular": { n: sekmedekiler(gruplar, "aktarilan").length, renk: "mavi" } }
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
      {MENULER[rol].map(({ href, etiket, ikon: Ikon, alt }) => {
        const aktif = aktifMi(rol, href, yol);
        const sayac = sayaclar[href];
        return (
          <Link
            key={href}
            href={href}
            aria-current={aktif ? "page" : undefined}
            className={clsx(
              // Çubukta duran sayfa telefondaki pencerede ikinci kez gösterilmez.
              alt && "max-lg:hidden",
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
                  sayac.renk ? SAYAC_RENGI[sayac.renk] : aktif ? "bg-card text-signal" : "bg-surface-2 text-ink-3",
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

/** Telefondaki alt çubuk: sayfalar, asistan penceresi ve "Diğer"/"Hesabım" penceresi. */
export function AltCubuk({ rol, sayaclar, ilkSorular }: { rol: PanelRolu; sayaclar: MenuSayaclari; ilkSorular: SoruGrubu[] }) {
  const canli: MenuSayaclari = rol === "komisyon"
    ? { ...sayaclar, "/komisyon/sorular": { n: sekmedekiler(ilkSorular, "aktarilan").length, renk: "mavi" } }
    : sayaclar;
  return <AltSekmeler rol={rol} sayaclar={canli} yol={usePathname()} />;
}

/** Ön-render sırasında gösterilen, vurgusuz alt çubuk. */
export function AltCubukStatik({ rol, sayaclar }: { rol: PanelRolu; sayaclar: MenuSayaclari }) {
  return <AltSekmeler rol={rol} sayaclar={sayaclar} yol="" />;
}

function AltSekmeler({ rol, sayaclar, yol }: { rol: PanelRolu; sayaclar: MenuSayaclari; yol: string }) {
  const menu = useContext(MenuDenetimi);
  const sekmeler = MENULER[rol].filter((o) => o.alt);
  const diger = digerSayfaVar(rol);
  // Alt çubukta olmayan bir sayfadaysa (Sigorta, Firmalar, Hesabım...) son düğme seçili görünür.
  const menudeki = menu.panel === "menu" || yol !== "" && !sekmeler.some((o) => aktifMi(rol, o.href, yol));
  return (
    <nav aria-label="Alt menü" className="flex items-stretch gap-1">
      {sekmeler.map(({ href, etiket, kisa, ikon: Ikon }) => {
        const buSayfa = aktifMi(rol, href, yol);
        // Pencere açıkken yalnızca onun düğmesi seçili görünür.
        const aktif = buSayfa && !menu.panel;
        const sayac = sayaclar[href];
        // Asistan ayrı sayfaya gitmez, bulunulan sayfanın üstünde açılıp kapanır.
        if (href === "/ogrenci/asistan" && !buSayfa) {
          const acik = menu.panel === "asistan";
          return (
            <button key={href} id={PANEL_DUGMESI.asistan} type="button" onClick={() => menu.degistir("asistan")}
              aria-label={acik ? "Asistanı kapat" : "Asistanı aç"} aria-expanded={acik} className={clsx(SEKME, acik ? "text-signal" : "text-ink-3")}>
              <SekmeIkonu aktif={acik}>{acik ? <X className="size-[19px]" strokeWidth={2.2} /> : <Ikon className="size-[19px]" strokeWidth={1.9} />}</SekmeIkonu>
              <span aria-hidden="true">{etiket}</span>
            </button>
          );
        }
        return (
          <Link key={href} href={href} aria-current={buSayfa ? "page" : undefined} aria-label={etiket}
            className={clsx(SEKME, aktif ? "text-signal" : "text-ink-3")}>
            <SekmeIkonu aktif={aktif}><Ikon className="size-[19px]" strokeWidth={aktif ? 2.2 : 1.9} /></SekmeIkonu>
            {sayac && sayac.n > 0 && (
              <b className={clsx(
                "absolute left-[calc(50%+6px)] top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-semibold ring-2 ring-card",
                sayac.renk ? SAYAC_RENGI[sayac.renk] : "bg-surface-2 text-ink-3",
              )}>{sayac.n}</b>
            )}
            <span aria-hidden="true">{kisa ?? etiket}</span>
          </Link>
        );
      })}
      <button id={PANEL_DUGMESI.menu} type="button" onClick={() => menu.degistir("menu")} aria-expanded={menu.panel === "menu"}
        aria-controls="kenar-menusu" className={clsx(SEKME, menudeki ? "text-signal" : "text-ink-3")}>
        <SekmeIkonu aktif={menudeki}>
          {menu.panel === "menu" ? <X className="size-[19px]" strokeWidth={2.2} />
            : diger ? <LayoutGrid className="size-[19px]" strokeWidth={menudeki ? 2.2 : 1.9} />
              : <UserRound className="size-[19px]" strokeWidth={1.9} />}
        </SekmeIkonu>
        <span>{diger ? "Diğer" : "Hesabım"}</span>
      </button>
    </nav>
  );
}

const SEKME = "relative flex min-h-14 min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] font-medium transition active:scale-95 active:bg-surface/80";

function SekmeIkonu({ aktif, children }: { aktif: boolean; children: React.ReactNode }) {
  return (
    <span className={clsx("grid h-7 w-12 place-items-center rounded-full transition", aktif && "bg-signal-bg")}>
      {children}
    </span>
  );
}
