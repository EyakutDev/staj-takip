import type { Metadata } from "next";
import { Suspense } from "react";
import { Panel, SayfaBasligi } from "@/components/ui";
import { kullanicilariOku } from "@/lib/kullanici/yonetim";
import { demoGirisAcik } from "@/lib/oturum/jeton";
import { rolGerekli } from "@/lib/oturum/sunucu";
import { KullaniciListesi } from "./kullanici-listesi";

export const metadata: Metadata = { title: "Kullanıcılar · Staj Takip" };

async function Liste() {
  const { id } = await rolGerekli("KOMISYON");
  if (!process.env.DATABASE_URL) {
    return (
      <>
        <SayfaBasligi baslik="Kullanıcılar" />
        <Panel className="p-6 text-ink-3">Kişi eklemek için uygulamanın PostgreSQL’e bağlı olması gerekir. Bu denemede yalnızca hazır hesaplar var.</Panel>
      </>
    );
  }
  return <KullaniciListesi kisiler={await kullanicilariOku(id)} benimId={id} denemeAcik={demoGirisAcik()} />;
}

/** Komisyonun hesap yönetimi: kişi ekleme, danışman atama, davet ve hesap kapatma. */
export default function KullanicilarSayfasi() {
  return <Suspense fallback={<div className="h-96 animate-pulse rounded-pane bg-card" />}><Liste /></Suspense>;
}
