import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { LogOut } from "lucide-react";
import { Avatar } from "@/components/ui";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { listedekiler } from "@/lib/domain/kuyruk";
import { sekmedekiler } from "@/lib/domain/sorular";
import { basvurulariOku, firmaGruplariOku, ogrencininBasvurusu, soruGruplariOku } from "@/lib/veri/okuma";
import { YanMenu, YanMenuStatik, type MenuSayaclari, type PanelRolu } from "./yan-menu";

/** Kenar menüsünün altındaki kullanıcı kartı: oturumdaki kullanıcı ve çıkış düğmesi. */
async function KullaniciKarti() {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return <KartIskeleti />;
  return (
    <div className="mt-auto flex items-center gap-2.5 rounded-[18px] bg-card p-2.5 shadow-edge">
      <Avatar ad={kullanici.ad} />
      <div className="min-w-0 flex-1 leading-tight">
        <p className="truncate font-semibold">{kullanici.ad}</p>
        <p className={kullanici.rol === "OGRENCI" ? "font-mono text-xs text-ink-5" : "text-xs text-ink-5"}>{kullanici.alt}</p>
      </div>
      {/* Düz form: çıkışta sayfa baştan yüklenir, önceki kullanıcının ekranı bellekte kalmaz. */}
      <form action="/cikis" method="post">
        <button type="submit" title="Çıkış yap" aria-label="Çıkış yap" className="p-1 text-ink-5 hover:text-ink">
          <LogOut className="size-4" />
        </button>
      </form>
    </div>
  );
}

function KartIskeleti() {
  return <div aria-hidden="true" className="mt-auto h-[58px] rounded-[18px] bg-card shadow-edge" />;
}

/** Komisyon menüsünün sayaçları (önbellekli ortak veriden). */
async function komisyonSayaclari(): Promise<MenuSayaclari> {
  const [basvurular, soruGruplari, firmalar] = await Promise.all([basvurulariOku(), soruGruplariOku(), firmaGruplariOku()]);
  return {
    "/komisyon": { n: listedekiler(basvurular, "inceleme").length, bekliyor: true },
    "/komisyon/duzeltme": { n: listedekiler(basvurular, "duzeltme").length },
    "/komisyon/staj-sonu": { n: listedekiler(basvurular, "stajsonu").length, bekliyor: true },
    "/komisyon/sigorta": { n: basvurular.filter((b) => b.durum === "ONAYLANDI").length },
    "/komisyon/sorular": { n: sekmedekiler(soruGruplari, "aktarilan").length, bekliyor: true },
    "/komisyon/firmalar": { n: firmalar.length },
  };
}

/** Öğrenci menüsü: başvuru sayacı oturumdaki öğrencinin belgelerinden gelir (istek anında). */
async function OgrenciMenusu() {
  const b = await ogrencininBasvurusu();
  return <YanMenu rol="ogrenci" sayaclar={b ? { "/ogrenci/basvuru": { n: b.belgeler.length } } : {}} ilkSorular={[]} />;
}

/** K yerleşimi: 240px kenar menüsü (logo, menü, altta kullanıcı kartı) ve sağda ana alan. */
export async function UygulamaKabugu({ rol, children }: { rol: PanelRolu; children: ReactNode }) {
  const s = rol === "komisyon" ? await komisyonSayaclari() : {};
  const ilkSorular = rol === "komisyon" ? await soruGruplariOku() : [];

  return (
    <div className="grid min-h-screen grid-cols-1 bg-board lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen flex-col gap-[3px] px-3.5 py-[22px] lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2.5 pb-6 pt-0.5 text-base font-bold tracking-[-0.01em]">
          <i className="k-logo size-7 rounded-[9px]" />
          Staj Takip
        </Link>

        <Suspense fallback={<YanMenuStatik rol={rol} sayaclar={s} />}>
          {rol === "ogrenci" ? <OgrenciMenusu /> : <YanMenu rol={rol} sayaclar={s} ilkSorular={ilkSorular} />}
        </Suspense>

        <Suspense fallback={<KartIskeleti />}>
          <KullaniciKarti />
        </Suspense>
      </aside>

      <main className="flex min-w-0 flex-col gap-4 px-4 pb-6 pt-4 lg:pl-0 lg:pr-6">{children}</main>
    </div>
  );
}
