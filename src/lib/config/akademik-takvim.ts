/**
 * Md. 26: Yaz stajı bahar bütünleme sınavları bittikten sonra başlar ve sonraki güz yarıyılı
 * başlamadan biter. Pencereler docs/denetim_kurallari.html → "Akademik takvim" tablosundan.
 *
 * Kaynak: Balıkesir Üniversitesi Öğrenci İşleri Daire Başkanlığı akademik takvimleri.
 * Yeni takvim yayımlanınca yalnızca bu tablo güncellenir.
 */
export interface YazStajPenceresi {
  /** Bahar bütünlemesinden sonraki ilk gün (ISO). */
  enErkenBaslangic: string;
  /** Sonraki güz yarıyılı başlangıcından önceki son gün (ISO). Takvim yayımlanmadıysa null. */
  enGecBitis: string | null;
  /** Sonraki güz yarıyılının ilk günü (ISO), gerekçede gösterilir. */
  guzBaslangici: string | null;
}

export const YAZ_STAJ_PENCERELERI: Record<number, YazStajPenceresi> = {
  2023: { enErkenBaslangic: "2023-07-08", enGecBitis: "2023-10-01", guzBaslangici: "2023-10-02" },
  2024: { enErkenBaslangic: "2024-06-15", enGecBitis: "2024-09-08", guzBaslangici: "2024-09-09" },
  2025: { enErkenBaslangic: "2025-06-21", enGecBitis: "2025-09-21", guzBaslangici: "2025-09-22" },
  2026: { enErkenBaslangic: "2026-07-15", enGecBitis: "2026-09-13", guzBaslangici: "2026-09-14" },
  // 2027-28 akademik takvimi henüz yayımlanmadı.
  2027: { enErkenBaslangic: "2027-07-03", enGecBitis: null, guzBaslangici: null },
};
