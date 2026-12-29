import { tagsManifest } from "next/dist/server/lib/incremental-cache/tags-manifest.external";
import { VERI_ETIKETLERI } from "./okuma";

/**
 * Sunucu yeniden başlayınca hazır sayfalar diskten gelir, ama `revalidateTag` ile "eskidi" denen
 * etiketler yalnızca bellekte tutulduğu için unutulur: karar verilmiş bir başvuru listede yeniden
 * bekliyor görünür. Açılışta bütün veri etiketleri eskimiş sayılır; ilk açılan sayfa güncel çizilir.
 * Next'in istek dışında çağrılabilen bir yolu yok, bu yüzden kendi iç kaydına yazılır
 * (Next yükseltilince `acilis.test.ts` bunu denetler).
 */
export function hazirSayfalariEskit() {
  const expired = Date.now();
  for (const etiket of Object.values(VERI_ETIKETLERI)) tagsManifest.set(etiket, { ...tagsManifest.get(etiket), expired });
}
