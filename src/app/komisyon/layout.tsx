import { UygulamaKabugu } from "@/components/layout/uygulama-kabugu";


export default function Yerlesim({ children }: { children: React.ReactNode }) {
  return (
    <UygulamaKabugu rol="komisyon">
      {children}
      
    </UygulamaKabugu>
  );
}
