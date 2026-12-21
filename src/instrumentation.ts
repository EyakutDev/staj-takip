/** Next.js sunucusu açılırken bir kez çalışır: veritabanı varsa hatırlatma zamanlayıcısını kurar. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.DATABASE_URL) return;
  const { hatirlatmalariBaslat } = await import("./lib/hatirlatma/zamanlayici");
  hatirlatmalariBaslat();
}
