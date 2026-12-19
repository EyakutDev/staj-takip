import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";
import { asistanBaglami, ogrencininBasvurusu, yanitArsiviOku } from "@/lib/veri/okuma";

/** Yüzen asistan penceresi: oturumdaki öğrencinin adı ve staj tarihleriyle. */
async function Asistan() {
  const [b, arsiv] = await Promise.all([ogrencininBasvurusu(), yanitArsiviOku()]);
  return <StajAsistani ogrenci={`${b.ogrenci.ad} ${b.ogrenci.soyad}`} arsiv={arsiv} baglam={asistanBaglami(b)} />;
}

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="ogrenci">
      {children}
      {/* Pencere hangi sayfada olduğuna (usePathname) ve oturuma bakar; Suspense içinde çizilir. */}
      <Suspense>
        <Asistan />
      </Suspense>
    </UygulamaKabugu>
  );
}
