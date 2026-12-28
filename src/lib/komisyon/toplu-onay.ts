import { KARAR_DURUMLARI } from "../domain/durum";
import type { Basvuru } from "../domain/types";

/** Toplu onayın sonucu: kaydedilenler ve kaydedilemeyenlerin nedeni. */
export interface TopluOnaySonucu {
  onaylanan: string[];
  hatalar: { id: string; mesaj: string }[];
}

/** "Hazır" grubunda şu an komisyon kararı verilebilen başvurular (düzeltmede bekleyenler onaylanmaz). */
export const topluOnaylanabilir = (basvurular: Basvuru[]) => basvurular.filter((b) => KARAR_DURUMLARI.includes(b.durum));

/**
 * Başvuruları tek tek onayın geçtiği kapıdan (`/api/basvurular/[id]/karar`) sırayla onaylar: kural
 * denetimi, işlem kaydı ve bildirim aynıdır. Biri kaydedilemezse kalanlar sürer.
 */
export async function topluOnayla(idler: string[], istek: typeof fetch = fetch): Promise<TopluOnaySonucu> {
  const sonuc: TopluOnaySonucu = { onaylanan: [], hatalar: [] };
  for (const id of idler) {
    try {
      const yanit = await istek(`/api/basvurular/${encodeURIComponent(id)}/karar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tur: "onay", kararlar: {} }),
      });
      const veri = (await yanit.json().catch(() => ({}))) as { durum?: string; hata?: string };
      if (yanit.ok && veri.durum) sonuc.onaylanan.push(id);
      else sonuc.hatalar.push({ id, mesaj: veri.hata ?? "Karar kaydedilemedi. Tekrar dene." });
    } catch {
      sonuc.hatalar.push({ id, mesaj: "Sunucuya ulaşılamadı. Tekrar dene." });
    }
  }
  return sonuc;
}
