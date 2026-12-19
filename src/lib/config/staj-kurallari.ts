import type { BelgeTuru } from "../domain/types";

/**
 * Bölüme özel kurallar. İleride yönetici panelinden düzenlenecek;
 * böylece sistem başka bölüm ve fakültelere kod değişmeden taşınabilir.
 *
 * ⚠️ VARSAYIM: Aşağıdaki sayılar staj yönergesinden doğrulanmalı.
 * Görüşmede kesin süre ve form sürümü konuşulmadı.
 */
export const STAJ_KURALLARI = {
  bolum: "Su Ürünleri Fakültesi",
  minimumIsGunu: 20, // VARSAYIM – yönergeden kontrol edilecek
  basvuruEnGecGunOnce: 15, // VARSAYIM – başlangıçtan kaç gün önce başvurulmalı
  guncelFormSurumu: "2026-1",
  stajBurosuEposta: "staj-burosu@ornek.edu.tr", // Ayarlardan değiştirilebilir
} as const;

export const BELGE_ETIKETLERI: Record<BelgeTuru, string> = {
  BASVURU_FORMU: "Staj başvuru formu",
  BASVURU_EXCEL: "Başvuru Excel dosyası",
  EK2_UCRET_FORMU: "Ek 2 · Ücret formu",
  KABUL_BELGESI: "Onaylı staj kabul belgesi",
  STAJ_DEFTERI: "Staj defteri",
  SICIL_FISI: "Staj sicil fişi",
};

/** Görüşme: ücretli stajda 3, ücretsiz stajda 2 belge isteniyor. */
export function gerekliBasvuruBelgeleri(ucretli: boolean): BelgeTuru[] {
  const temel: BelgeTuru[] = ["BASVURU_FORMU", "BASVURU_EXCEL"];
  return ucretli ? [...temel, "EK2_UCRET_FORMU"] : temel;
}

/**
 * Resmî tatiller (örnek). Gerçek sistemde yetkili panelinden güncellenir;
 * chatbot'un tarih hesabı da bu listeyi kullanır.
 */
export const RESMI_TATILLER_2027: string[] = [
  "2027-01-01",
  "2027-03-09", // Ramazan Bayramı (örnek tarihler – doğrulanacak)
  "2027-03-10",
  "2027-03-11",
  "2027-04-23",
  "2027-05-01",
  "2027-05-16", // Kurban Bayramı (örnek)
  "2027-05-17",
  "2027-05-18",
  "2027-05-19",
  "2027-07-15",
  "2027-08-30",
  "2027-10-29",
];
