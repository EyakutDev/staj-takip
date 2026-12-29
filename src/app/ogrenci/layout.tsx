import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";
import { SohbetSaglayici } from "@/components/asistan/sohbet";
import { sohbetOku, sorularimiOku } from "@/lib/asistan/sohbet-okuma";
import { rolGerekli } from "@/lib/oturum/sunucu";

async function OgrenciSohbeti({ children }: { children: React.ReactNode }) {
  const { id } = await rolGerekli("OGRENCI");
  const [ilk, sorular] = await Promise.all([sohbetOku(id), sorularimiOku(id)]);
  return (
    <SohbetSaglayici key={id} hesap={id} ilk={ilk} sorular={sorular} kalici={Boolean(process.env.DATABASE_URL)}>
      {children}
      <StajAsistani />
    </SohbetSaglayici>
  );
}

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="ogrenci">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-pane bg-card" />}>
        <OgrenciSohbeti>{children}</OgrenciSohbeti>
      </Suspense>
    </UygulamaKabugu>
  );
}
