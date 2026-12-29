/** Şifre kuralı: ekran ve sunucu aynı kuralı kullanır. Saf fonksiyon. */
export const EN_AZ_SIFRE = 10;
export const EN_COK_SIFRE = 200;

const KOLAY = ["1234567890", "0123456789", "12345678910", "123456789a", "qwertyuiop", "sifre12345", "şifre12345", "password12", "password123", "stajtakip1", "balikesir10", "asdfghjklş"];

/** Uygunsa `null`, değilse kişiye gösterilecek cümle. `kisisel`: şifrede kullanılmaması gereken değerler (e-posta, numara). */
export function sifreHatasi(sifre: string, kisisel: (string | null | undefined)[] = []): string | null {
  if (sifre.length < EN_AZ_SIFRE) return `Şifre en az ${EN_AZ_SIFRE} karakter olmalı.`;
  if (sifre.length > EN_COK_SIFRE) return `Şifre en fazla ${EN_COK_SIFRE} karakter olabilir.`;
  const kucuk = sifre.toLowerCase();
  if (KOLAY.includes(kucuk) || new Set(kucuk).size < 4) return "Bu şifre kolay tahmin edilir. Başka bir şifre seç.";
  if (kisisel.some((d) => d && (kucuk === d.toLowerCase() || kucuk === d.toLowerCase().split("@")[0]))) {
    return "Şifre, e-postan ya da numaranla aynı olamaz.";
  }
  return null;
}
