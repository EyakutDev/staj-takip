import { GUNLUK_FOTO_KENAR } from "./plan";

/**
 * Tarayıcıda: seçilen fotoğrafı uzun kenarı en fazla 1600 piksel olacak biçimde JPEG'e çevirir.
 * Tuvale çizip yeniden kodlamak EXIF'i (konum dahil) bırakmaz; iPhone'un HEIC fotoğrafı da
 * tarayıcı açabildiği sürece JPEG olur. Yön, tarayıcının `from-image` varsayılanıyla düzelir.
 */
export async function fotografiKucult(dosya: File): Promise<Blob> {
  const adres = URL.createObjectURL(dosya);
  try {
    const resim = new Image();
    resim.src = adres;
    await resim.decode().catch(() => { throw new Error("Bu fotoğraf açılamadı. JPEG ya da PNG bir fotoğraf dene."); });
    const oran = Math.min(1, GUNLUK_FOTO_KENAR / Math.max(resim.naturalWidth, resim.naturalHeight));
    const tuval = document.createElement("canvas");
    tuval.width = Math.max(1, Math.round(resim.naturalWidth * oran));
    tuval.height = Math.max(1, Math.round(resim.naturalHeight * oran));
    const baglam = tuval.getContext("2d");
    if (!baglam) throw new Error("Fotoğraf hazırlanamadı.");
    // Saydam PNG siyah değil beyaz zeminde çıksın.
    baglam.fillStyle = "#fff";
    baglam.fillRect(0, 0, tuval.width, tuval.height);
    baglam.drawImage(resim, 0, 0, tuval.width, tuval.height);
    const blob = await new Promise<Blob | null>((cozum) => tuval.toBlob(cozum, "image/jpeg", 0.82));
    if (!blob) throw new Error("Fotoğraf hazırlanamadı.");
    return blob;
  } finally {
    URL.revokeObjectURL(adres);
  }
}
