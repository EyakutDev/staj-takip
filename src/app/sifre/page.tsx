import type { Metadata } from "next";
import { Suspense } from "react";
import { BaglantiGecersiz, SifreEkrani } from "@/components/giris/sifre-ekrani";
import { baglantiyiOku } from "@/lib/oturum/baglanti";
import { seslenis } from "@/lib/oturum/giris";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

// Adresteki gizli anahtar başka siteye "yönlendiren" bilgisiyle gitmesin, sayfa aramaya girmesin.
export const metadata: Metadata = { title: "Şifreni belirle · Staj Takip", referrer: "no-referrer", robots: { index: false, follow: false } };

async function Ekran({ arama }: { arama: PageProps<"/sifre">["searchParams"] }) {
  const { k } = await arama;
  const kisi = process.env.DATABASE_URL ? await baglantiyiOku(prismaIstemcisi(), k) : null;
  if (!kisi) return <BaglantiGecersiz />;
  return <SifreEkrani anahtar={k as string} ad={seslenis(kisi)} eposta={kisi.eposta} numara={kisi.numara ?? undefined} yeni={!kisi.sifreOzeti} />;
}

/** E-postadaki tek kullanımlık bağlantı burada açılır. Sayfayı açmak bağlantıyı harcamaz. */
export default function Sifre({ searchParams }: PageProps<"/sifre">) {
  return <Suspense><Ekran arama={searchParams} /></Suspense>;
}
