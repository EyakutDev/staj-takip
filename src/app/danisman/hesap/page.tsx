import type { Metadata } from "next";
import { HesapSayfasi } from "@/components/hesap/hesap-sayfasi";

export const metadata: Metadata = { title: "Hesabım · Staj Takip" };

export default function Sayfa() {
  return <HesapSayfasi rol="DANISMAN" />;
}
