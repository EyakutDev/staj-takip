import { Suspense } from "react";
import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { StajAsistani } from "@/components/asistan/staj-asistani";
import { asistanBaglami, ogrenciPaneliniOku, yanitArsiviOku } from "@/lib/veri/okuma";

/** Yüzen asistan penceresi: oturumdaki öğrencinin adı ve staj tarihleriyle. */
async function Asistan() {
  const [{ kullanici, son }, arsiv] = await Promise.all([ogrenciPaneliniOku(), yanitArsiviOku()]);
  return <StajAsistani ogrenci={kullanici.ad} arsiv={arsiv} baglam={son ? asistanBaglami(son) : {}} />;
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
