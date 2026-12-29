import type { Metadata } from "next";
import { DurumEkrani } from "@/components/durum-ekrani";

export const metadata: Metadata = { title: "Sayfa bulunamadı · Staj Takip" };

export default function Bulunamadi() {
  return <DurumEkrani panel baslik="Böyle bir evrak yok." aciklama="Aradığın sayfa taşınmış, silinmiş ya da adresi yanlış yazılmış olabilir." />;
}
