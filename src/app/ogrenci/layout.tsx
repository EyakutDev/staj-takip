import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="ogrenci">
      {children}
      {/* Pencere hangi sayfada olduğuna bakar (usePathname); Suspense içinde çizilir. */}
      <Suspense>
        <StajAsistani />
      </Suspense>
    </UygulamaKabugu>
  );
}
