import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { Bell, GraduationCap, LogOut, Waves } from "lucide-react";
import { YanMenu, YanMenuStatik, type PanelRolu } from "./yan-menu";
import { TemaSecici } from "./tema-secici";

const KULLANICI: Record<PanelRolu, { ad: string; rol: string }> = {
  ogrenci: { ad: "Elif Kaya", rol: "Öğrenci · 202313709012" },
  komisyon: { ad: "Doç. Dr. H. Güneş", rol: "Staj komisyonu" },
  danisman: { ad: "Dr. Öğr. Üyesi A. Demir", rol: "Danışman" },
};

export function UygulamaKabugu({ rol, children }: { rol: PanelRolu; children: ReactNode }) {
  const kullanici = KULLANICI[rol];

  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-kenar-cizgi bg-kenar text-kenar-metin lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid size-9 place-items-center rounded-xl bg-vurgu-600 text-white">
            <Waves className="size-5" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">Staj Takip</span>
            <span className="block text-xs text-kenar-soluk">Bilgisayar Mühendisliği</span>
          </span>
        </Link>

        <Suspense fallback={<YanMenuStatik rol={rol} />}>
          <YanMenu rol={rol} />
        </Suspense>

        <div className="border-t border-kenar-cizgi p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <span className="grid size-8 place-items-center rounded-full bg-kenar-hover text-xs font-semibold text-kenar-metin">
              {kullanici.ad.split(" ").slice(-2).map((p) => p[0]).join("")}
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="truncate text-sm font-medium">{kullanici.ad}</p>
              <p className="truncate text-xs text-kenar-soluk">{kullanici.rol}</p>
            </div>
            <Link href="/" title="Rol değiştir" className="text-kenar-soluk hover:text-kenar-metin">
              <LogOut className="size-4" />
            </Link>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between border-b border-cizgi bg-yuzey/80 px-6 backdrop-blur">
          <div className="flex items-center gap-2 text-sm text-soluk lg:hidden">
            <GraduationCap className="size-4" /> Staj Takip
          </div>
          <p className="hidden text-xs text-soluk lg:block">2027 Yaz dönemi · Demo veri</p>
          <div className="flex items-center gap-2">
          <TemaSecici />
          <button className="relative rounded-lg p-2 text-soluk hover:bg-zemin hover:text-metin" aria-label="Bildirimler">
            <Bell className="size-4" />
            <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-vurgu-500" />
          </button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
