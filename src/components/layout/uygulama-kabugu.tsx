import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Avatar } from "@/components/ui";
import { listedekiler } from "@/lib/domain/kuyruk";
import { sekmedekiler } from "@/lib/domain/sorular";
import { basvurular, demoFirmaGruplari, soruGruplari } from "@/lib/mock-data";
import { YanMenu, YanMenuStatik, type MenuSayaclari, type PanelRolu } from "./yan-menu";

const KULLANICI: Record<PanelRolu, { ad: string; alt: string; mono?: boolean }> = {
  ogrenci: { ad: "Elif Kaya", alt: "202313709012", mono: true },
  komisyon: { ad: "Doç. Dr. H. Güneş", alt: "Staj komisyonu" },
  danisman: { ad: "Dr. Öğr. Üyesi A. Demir", alt: "Danışman" },
};

/** Menü sayaçları sahte veriden; veritabanı gelince sorguya dönüşecek. */
function sayaclar(rol: PanelRolu): MenuSayaclari {
  if (rol === "komisyon") {
    return {
      "/komisyon": { n: listedekiler(basvurular, "inceleme").length, bekliyor: true },
      "/komisyon/duzeltme": { n: listedekiler(basvurular, "duzeltme").length },
      "/komisyon/staj-sonu": { n: listedekiler(basvurular, "stajsonu").length, bekliyor: true },
      "/komisyon/sigorta": { n: basvurular.filter((b) => b.durum === "ONAYLANDI").length },
      "/komisyon/sorular": { n: sekmedekiler(soruGruplari, "aktarilan").length, bekliyor: true },
      "/komisyon/firmalar": { n: demoFirmaGruplari.length },
    };
  }
  if (rol === "ogrenci") {
    const b = basvurular[0];
    return { "/ogrenci/basvuru": { n: b.belgeler.length } };
  }
  return {};
}

/** K yerleşimi: 240px kenar menüsü (logo, menü, altta kullanıcı kartı) ve sağda ana alan. */
export function UygulamaKabugu({ rol, children }: { rol: PanelRolu; children: ReactNode }) {
  const kullanici = KULLANICI[rol];
  const s = sayaclar(rol);

  return (
    <div className="grid min-h-screen grid-cols-1 bg-board lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-[3px] px-3.5 py-[22px] lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-6 pt-0.5 text-base font-bold tracking-[-0.01em]">
          <i className="k-logo size-7 rounded-[9px]" />
          Staj Takip
        </Link>

        <Suspense fallback={<YanMenuStatik rol={rol} sayaclar={s} />}>
          <YanMenu rol={rol} sayaclar={s} ilkSorular={rol === "komisyon" ? soruGruplari : []} />
        </Suspense>

        <div className="mt-auto flex items-center gap-2.5 rounded-[18px] bg-card p-2.5 shadow-edge">
          <Avatar ad={kullanici.ad} />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="truncate font-semibold">{kullanici.ad}</p>
            <p className={kullanici.mono ? "font-mono text-xs text-ink-5" : "text-xs text-ink-5"}>{kullanici.alt}</p>
          </div>
          <Link href="/" title="Rol değiştir" aria-label="Rol değiştir" className="p-1 text-ink-5 hover:text-ink">
            <LogOut className="size-4" />
          </Link>
        </div>
      </aside>

      <main className="flex min-w-0 flex-col gap-4 px-4 pb-6 pt-4 lg:pl-0 lg:pr-6">{children}</main>
    </div>
  );
}
