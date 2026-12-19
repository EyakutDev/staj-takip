import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";
import { aktifOgrenciBasvurusu } from "@/lib/mock-data";

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="ogrenci">
      {children}
      {/* Pencere hangi sayfada olduğuna bakar (usePathname); Suspense içinde çizilir. */}
      <Suspense>
        <StajAsistani baglam={{ baslangic: aktifOgrenciBasvurusu.baslangic }} />
      </Suspense>
    </UygulamaKabugu>
  );
}
