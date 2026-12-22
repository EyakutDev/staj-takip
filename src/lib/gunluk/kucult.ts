import { GUNLUK_FOTO_KENAR } from "./plan";

export interface KucukResim {
  blob: Blob;
  en: number;
  boy: number;
}

/**
 * Tarayıcıda: seçilen resmi uzun kenarı en fazla `kenar` piksel olacak biçimde JPEG'e çevirir.
 * Tuvale çizip yeniden kodlamak EXIF'i (konum dahil) bırakmaz; iPhone'un HEIC fotoğrafı da
 * tarayıcı açabildiği sürece JPEG olur. Yön, tarayıcının `from-image` varsayılanıyla düzelir.
 */
export async function resmiKucult(dosya: Blob, { kenar, kalite }: { kenar: number; kalite: number }): Promise<KucukResim> {
  const adres = URL.createObjectURL(dosya);
  try {
    const resim = new Image();
    resim.src = adres;
    await resim.decode().catch(() => { throw new Error("Bu fotoğraf açılamadı. JPEG ya da PNG bir fotoğraf dene."); });
    const oran = Math.min(1, kenar / Math.max(resim.naturalWidth, resim.naturalHeight));
    const tuval = document.createElement("canvas");
    tuval.width = Math.max(1, Math.round(resim.naturalWidth * oran));
    tuval.height = Math.max(1, Math.round(resim.naturalHeight * oran));
    const baglam = tuval.getContext("2d");
    if (!baglam) throw new Error("Fotoğraf hazırlanamadı.");
    // Saydam PNG siyah değil beyaz zeminde çıksın.
    baglam.fillStyle = "#fff";
    baglam.fillRect(0, 0, tuval.width, tuval.height);
    baglam.drawImage(resim, 0, 0, tuval.width, tuval.height);
    const blob = await new Promise<Blob | null>((cozum) => tuval.toBlob(cozum, "image/jpeg", kalite));
    if (!blob) throw new Error("Fotoğraf hazırlanamadı.");
    return { blob, en: tuval.width, boy: tuval.height };
  } finally {
    URL.revokeObjectURL(adres);
  }
}

/** Günlük fotoğrafı: uzun kenar 1600 piksel. */
export async function fotografiKucult(dosya: File): Promise<Blob> {
  return (await resmiKucult(dosya, { kenar: GUNLUK_FOTO_KENAR, kalite: 0.82 })).blob;
}
