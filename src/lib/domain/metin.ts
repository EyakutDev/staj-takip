/**
 * Karşılaştırma için sadeleştirilmiş metin: küçük harf, Türkçe harfler karşılığına çevrilmiş
 * ("YÜKLEME GÜNÜM" ve "yukleme gunum" aynı olur). Yalnızca eşleştirmede kullanılır, ekranda gösterilmez.
 */
export function aramaMetni(metin: string): string {
  return metin.trim().toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
}
