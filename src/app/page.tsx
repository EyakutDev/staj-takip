import { io } from "next/cache";
import { Suspense } from "react";
import { GirisEkrani, type DenemeHesabi } from "@/components/giris/giris-ekrani";
import { basvuruPanosu } from "@/lib/domain/basvuru-donemi";
import { GIRIS_HATALARI } from "@/lib/oturum/giris-hatalari";
import { demoGirisAcik, yolunRolu } from "@/lib/oturum/jeton";
import { DENEME_SEKMELERI, demoKullanicilar, DIGER_DENEMELER, tamAd } from "@/lib/veri/demo-kullanicilar";
import { gunYaz, simdiYerel } from "@/lib/veri/zaman";

const kisi = (id: string) => demoKullanicilar.find((k) => k.id === id)!;
const SEKMELER: DenemeHesabi[] = DENEME_SEKMELERI.map((d) => ({ ...d, eposta: kisi(d.id).eposta }));
const OTEKILER: DenemeHesabi[] = DIGER_DENEMELER.map((d) => ({ ...d, etiket: tamAd(kisi(d.id)), eposta: kisi(d.id).eposta }));

/** Adres (`?oturum=`, `?hata=`, `?donus=`), deneme girişi ayarı ve bugünün tarihi istek anında okunur. */
async function Ekran({ arama }: { arama: PageProps<"/">["searchParams"] }) {
  const { oturum, hata, donus } = await arama;
  const demo = demoGirisAcik();
  await io();
  return (
    <GirisEkrani
      pano={basvuruPanosu(gunYaz(simdiYerel()))}
      sekmeler={demo ? SEKMELER : []}
      otekiler={demo ? OTEKILER : []}
      donus={typeof donus === "string" && yolunRolu(donus) ? donus : undefined}
      uyari={typeof hata === "string" && Object.hasOwn(GIRIS_HATALARI, hata) ? GIRIS_HATALARI[hata as keyof typeof GIRIS_HATALARI] : undefined}
      bilgi={oturum === "gerekli" ? "Bu sayfayı görmek için giriş yap." : undefined}
    />
  );
}

/** Giriş. Oturumu açık olanı `src/proxy.ts` kendi paneline geçirir. */
export default function Giris({ searchParams }: PageProps<"/">) {
  return <Suspense><Ekran arama={searchParams} /></Suspense>;
}
