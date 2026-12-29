import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { CalendarPlus, ChevronRight, LogOut } from "lucide-react";
import { Avatar } from "@/components/ui";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { belgeSonGunu, gunFarki } from "@/lib/domain/kurallar";
import { BELGE_BEKLENEN } from "@/lib/hatirlatma/son-gun";
import { takvimOlaylari } from "@/lib/takvim/ics";
import { listedekiler } from "@/lib/domain/kuyruk";
import { sekmedekiler } from "@/lib/domain/sorular";
import { basvurulariOku, firmaGruplariOku, ogrencininBasvurusu, raporGunu, soruGruplariOku } from "@/lib/veri/okuma";
import { MobilKabuk } from "./mobil-kabuk";
import { AltCubuk, AltCubukStatik, YanMenu, YanMenuStatik, type MenuSayaclari, type PanelRolu } from "./yan-menu";
import { Logo } from "@/components/marka";

/**
 * Kenar menüsünün altındaki kullanıcı kartı: oturumdaki kullanıcı ve çıkış düğmesi. Telefondaki
 * pencerede çıkış, kartın altında yazılı ayrı bir satırdır; profile giderken yanlışlıkla basılmasın.
 */
async function KullaniciKarti({ rol }: { rol: PanelRolu }) {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return <KartIskeleti />;
  return (
    <div className="mt-auto flex items-center gap-2.5 rounded-[18px] bg-surface p-2.5 max-lg:mt-3 max-lg:flex-col max-lg:items-stretch max-lg:gap-2 max-lg:bg-transparent max-lg:p-0">
      <Link href={`/${rol}/hesap`} title="Hesabım" className="-m-1 flex min-w-0 flex-1 items-center gap-2.5 rounded-[14px] p-1 hover:bg-surface-2 max-lg:m-0 max-lg:rounded-[18px] max-lg:bg-surface max-lg:p-2.5">
        <Avatar ad={kullanici.ad} />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="line-clamp-2 font-semibold">{kullanici.ad}</span>
          <span className={kullanici.rol === "OGRENCI" ? "block font-mono text-xs text-ink-5" : "block text-xs text-ink-5"}>{kullanici.alt}</span>
        </span>
        <span className="sr-only max-lg:hidden">Hesabım</span>
        <span className="flex shrink-0 items-center gap-1 text-[13px] text-ink-5 lg:hidden">
          Profili gör <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      </Link>
      {/* Düz form: çıkışta sayfa baştan yüklenir, önceki kullanıcının ekranı bellekte kalmaz. */}
      <form action="/cikis" method="post">
        <button type="submit" title="Çıkış yap" aria-label="Çıkış yap" className="flex items-center justify-center gap-2 p-1 text-ink-5 hover:text-ink max-lg:min-h-12 max-lg:w-full max-lg:rounded-[18px] max-lg:bg-surface max-lg:font-semibold max-lg:text-ink max-lg:hover:bg-surface-2">
          <LogOut className="size-4" aria-hidden="true" />
          <span className="lg:hidden">Çıkış yap</span>
        </button>
      </form>
    </div>
  );
}

function KartIskeleti() {
  return <div aria-hidden="true" className="mt-auto h-[58px] rounded-[18px] bg-surface" />;
}

/** Komisyon menüsünün sayaçları (önbellekli ortak veriden). */
async function komisyonSayaclari(): Promise<MenuSayaclari> {
  const [basvurular, soruGruplari, firmalar] = await Promise.all([basvurulariOku(), soruGruplariOku(), firmaGruplariOku()]);
  return {
    "/komisyon": { n: listedekiler(basvurular, "inceleme").length, renk: "mavi" },
    "/komisyon/duzeltme": { n: listedekiler(basvurular, "duzeltme").length, renk: "turuncu" },
    "/komisyon/staj-sonu": { n: listedekiler(basvurular, "stajsonu").length, renk: "mavi" },
    "/komisyon/sigorta": { n: basvurular.filter((b) => b.durum === "ONAYLANDI").length, renk: "kirmizi" },
    "/komisyon/sorular": { n: sekmedekiler(soruGruplari, "aktarilan").length, renk: "mavi" },
    "/komisyon/firmalar": { n: firmalar.length },
  };
}

const ROL_ADI: Record<PanelRolu, string> = {
  ogrenci: "Öğrenci paneli", komisyon: "Staj komisyonu", danisman: "Danışman paneli",
};

const ONCESI = new Set(["TASLAK", "GONDERILDI", "INCELENIYOR", "DUZELTME_BEKLIYOR", "ONAYLANDI", "BUROYA_ILETILDI"]);

/**
 * Menünün altındaki staj tarihi: staj başlamadıysa başlangıç, stajdaysa bitiş. Sonrasında
 * ya da başvuru yokken gösterilmez. Belge yüklemesi sürüyorsa altında md. 21'in son günü yazar.
 */
async function StajTarihiKarti() {
  const b = await ogrencininBasvurusu();
  if (!b || !/^\d{4}-\d{2}-\d{2}$/.test(b.baslangic)) return null;
  const stajda = b.durum === "STAJDA";
  if (!stajda && !ONCESI.has(b.durum)) return null;
  const tarih = stajda ? b.bitis : b.baslangic;
  const bugun = await raporGunu();
  const kalan = gunFarki(bugun, tarih);
  const sonGun = BELGE_BEKLENEN.some((d) => d === b.durum) ? belgeSonGunu(b.baslangic) : undefined;
  const sonGunKalan = sonGun ? gunFarki(bugun, sonGun) : 0;
  const takvimVar = takvimOlaylari(b, bugun).length > 0;
  const d = new Date(`${tarih}T00:00:00Z`);
  const gun = d.toLocaleDateString("tr-TR", { day: "numeric", timeZone: "UTC" });
  const ay = d.toLocaleDateString("tr-TR", { month: "short", timeZone: "UTC" });
  const yil = `${d.toLocaleDateString("tr-TR", { weekday: "long", timeZone: "UTC" })} · ${d.getUTCFullYear()}`;
  return (
    <div className="mt-4 rounded-[20px] bg-signal-bg max-lg:mt-0">
    <Link href="/ogrenci/defter" className="flex items-center gap-3 rounded-[20px] p-3 hover:shadow-[inset_0_0_0_1.5px_var(--signal)]">
      <span className="grid w-12 shrink-0 overflow-hidden rounded-xl bg-card text-center shadow-edge">
        <span className="bg-signal py-0.5 text-[10px] font-semibold uppercase text-white">{ay}</span>
        <span className="py-1 text-[20px] font-[650] leading-none tracking-[-0.03em]">{gun}</span>
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block text-[11.5px] font-medium text-signal">{stajda ? "Staj bitişi" : "Staj başlangıcı"}</span>
        <span className="block truncate text-[13px] font-semibold">{yil}</span>
        <span className="block text-[12px] text-ink-3">{kalan > 0 ? `${kalan} gün kaldı` : kalan === 0 ? "Bugün" : `${-kalan} gün önce`}</span>
      </span>
    </Link>
    {sonGun && (
      <Link href="/ogrenci/basvuru" className="mx-1.5 mb-1.5 block rounded-[14px] bg-card px-3 py-2 leading-tight hover:shadow-[inset_0_0_0_1.5px_var(--signal)]">
        <span className="block text-[11.5px] text-ink-5">Belgeler için son gün</span>
        <span className="block text-[13px] font-semibold">
          {new Date(`${sonGun}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
        </span>
        <span className={sonGunKalan < 0 ? "block text-[12px] font-medium text-ember" : "block text-[12px] text-ink-3"}>
          {sonGunKalan > 0 ? `${sonGunKalan} gün kaldı` : sonGunKalan === 0 ? "Son gün bugün" : `${-sonGunKalan} gün geçti`}
        </span>
      </Link>
    )}
    {takvimVar && (
      // eslint-disable-next-line @next/next/no-html-link-for-pages -- sayfa değil, .ics dosyası veren adres
      <a href="/api/basvurular/takvim"
        className="mx-1.5 mb-1.5 flex min-h-9 items-center justify-center gap-1.5 rounded-[14px] text-[12.5px] font-semibold text-signal hover:bg-card">
        <CalendarPlus className="size-3.5" aria-hidden="true" /> Takvimime ekle
      </a>
    )}
    </div>
  );
}

/** Öğrenci menüsü: başvuru sayacı oturumdaki öğrencinin belgelerinden gelir (istek anında). */
async function OgrenciMenusu() {
  const b = await ogrencininBasvurusu();
  return <YanMenu rol="ogrenci" sayaclar={b ? { "/ogrenci/basvuru": { n: b.belgeler.length } } : {}} ilkSorular={[]} />;
}

/**
 * K yerleşimi: 240px kenar menüsü (logo, menü, altta kullanıcı kartı) ve sağda ana alan.
 * Dar ekranda (lg altı) sayfalar alttaki çubukta; çubuğa sığmayanlar, staj tarihi ve hesap oradaki
 * "Diğer"/"Hesabım" düğmesiyle açılan penceredir (bkz. MobilKabuk).
 */
export async function UygulamaKabugu({ rol, children }: { rol: PanelRolu; children: ReactNode }) {
  const s = rol === "komisyon" ? await komisyonSayaclari() : {};
  const ilkSorular = rol === "komisyon" ? await soruGruplariOku() : [];

  // Kenar içeriği sunucuda çizilir; dar ekranda çekmeceye çeviren kabuk istemcidedir.
  const kenar = (
    <div className="flex min-h-full flex-1 flex-col gap-1 rounded-[26px] bg-card p-3 lg:shadow-edge">
      <p className="px-1.5 pb-3 pt-1.5 text-[17px] font-semibold lg:hidden">{rol === "komisyon" ? "Diğer" : "Hesabım"}</p>
      <Link href="/" className="flex items-center gap-2.5 max-lg:hidden rounded-[18px] px-1.5 pb-4 pt-1">
        <Logo className="size-9" />
        <span className="leading-tight">
          <span className="block text-[15px] font-bold tracking-[-0.01em]">Staj Takip</span>
          <span className="block text-[11.5px] text-ink-5">{ROL_ADI[rol]}</span>
        </span>
      </Link>

      <p className="px-2 pb-1 max-lg:hidden text-[10.5px] font-semibold uppercase tracking-[0.08em] text-ink-5">Menü</p>
      <Suspense fallback={<YanMenuStatik rol={rol} sayaclar={s} />}>
        {rol === "ogrenci" ? <OgrenciMenusu /> : <YanMenu rol={rol} sayaclar={s} ilkSorular={ilkSorular} />}
      </Suspense>

      {rol === "ogrenci" && (
        <Suspense fallback={null}>
          <StajTarihiKarti />
        </Suspense>
      )}

      <Suspense fallback={<KartIskeleti />}>
        <KullaniciKarti rol={rol} />
      </Suspense>
    </div>
  );

  const alt = (
    <Suspense fallback={<AltCubukStatik rol={rol} sayaclar={s} />}>
      <AltCubuk rol={rol} sayaclar={s} ilkSorular={ilkSorular} />
    </Suspense>
  );

  return <MobilKabuk rol={rol} kenar={kenar} alt={alt}>{children}</MobilKabuk>;
}
