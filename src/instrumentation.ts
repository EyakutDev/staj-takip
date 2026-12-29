/** Next.js sunucusu açılırken bir kez çalışır: veritabanı varsa hazır sayfaları tazeler, hatırlatma zamanlayıcısını kurar. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { hazirSayfalariEskit } = await import("./lib/veri/acilis");
  hazirSayfalariEskit();
  const { hatirlatmalariBaslat } = await import("./lib/hatirlatma/zamanlayici");
  hatirlatmalariBaslat();
}
