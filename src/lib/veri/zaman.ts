/**
 * Uygulama zamanları saat dilimi olmadan yazar ("2026-12-08T10:12:00", "2027-07-05").
 * Veritabanında da saat dilimsiz saklanır: değer UTC gibi okunup yazılır, böylece ekrandaki
 * saat sunucunun saat diliminden bağımsız olarak aynı kalır.
 */
const ISO = /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d(?::\d\d(?:\.\d+)?)?(Z|[+-]\d\d:\d\d)?)?$/;

export function zamanaCevir(metin: string): Date {
  const eslesme = ISO.exec(metin);
  // Yalnızca ISO biçimi: "05.07.2027" gibi değerleri tarayıcıya göre farklı yorumlamasın.
  const tarih = eslesme ? new Date(metin.includes("T") && !eslesme[1] ? `${metin}Z` : metin) : new Date(NaN);
  if (Number.isNaN(tarih.getTime())) throw new Error(`Geçersiz zaman: ${metin}`);
  return tarih;
}

/** "2026-12-08T10:12:00" */
export const zamanYaz = (tarih: Date) => tarih.toISOString().slice(0, 19);

/** "2027-07-05" */
export const gunYaz = (tarih: Date) => tarih.toISOString().slice(0, 10);

/**
 * Şu anki Türkiye saati, saat dilimsiz değer olarak (yukarıdaki sözleşme). Türkiye 2016'dan beri
 * yaz saati uygulamadan UTC+3'tedir.
 */
export const simdiYerel = (simdi = new Date()) => new Date(simdi.getTime() + 3 * 60 * 60 * 1000);
