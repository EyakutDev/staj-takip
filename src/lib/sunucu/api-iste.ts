/** Tarayıcıdan uygulamanın kendi API'sine istek. Hata olursa `hata` alanında gösterilecek cümle döner. */
export async function apiIste<T extends object>(adres: string, yontem: "POST" | "PATCH", govde: object | Blob): Promise<Partial<T> & { hata?: string }> {
  const hatali = (hata: string) => ({ hata }) as Partial<T> & { hata: string };
  try {
    const dosya = govde instanceof Blob;
    const y = await fetch(adres, {
      method: yontem, headers: { "Content-Type": dosya ? "application/octet-stream" : "application/json" }, body: dosya ? govde : JSON.stringify(govde),
    });
    const sonuc = await y.json().catch(() => null);
    if (sonuc && (y.ok || sonuc.hata)) return sonuc;
    return hatali("Bir sorun oldu. Yeniden dene.");
  } catch {
    return hatali("Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.");
  }
}
