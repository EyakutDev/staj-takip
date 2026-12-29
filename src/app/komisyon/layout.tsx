import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";
import { KararBildirimi } from "./karar-bildirimi";

export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="komisyon">
      {children}
      <KararBildirimi />
    </UygulamaKabugu>
  );
}
