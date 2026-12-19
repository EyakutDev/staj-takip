import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";
import { aktifOgrenciBasvurusu, demoAsistanBaglami, soruGruplari } from "@/lib/mock-data";

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  const { ad, soyad } = aktifOgrenciBasvurusu.ogrenci;
  return (
    <UygulamaKabugu rol="ogrenci">
      {children}
      {/* Pencere hangi sayfada olduğuna bakar (usePathname); Suspense içinde çizilir. */}
      <Suspense>
        <StajAsistani ogrenci={`${ad} ${soyad}`} arsiv={soruGruplari.filter((g) => g.yanit?.arsivde)} baglam={demoAsistanBaglami} />
      </Suspense>
    </UygulamaKabugu>
  );
}
