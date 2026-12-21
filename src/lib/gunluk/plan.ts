import { aralikTatilleri, haftaGunu, isGunleri } from "../domain/kurallar";
import type { Basvuru, BasvuruDurumu } from "../domain/types";

/** Bir günün notu en fazla bu kadar karakter olabilir (yaklaşık dört sayfa). */
export const GUNLUK_EN_FAZLA = 10_000;

/** Staj sürerken ve staj sonu incelemesi bitene kadar yazılır; staj onaylanınca yalnızca okunur. */
const YAZILIR = new Set<BasvuruDurumu>(["STAJDA", "STAJ_SONU_INCELEME", "STAJ_SONU_DUZELTME"]);

export const gunlukYazilir = (durum: BasvuruDurumu) => YAZILIR.has(durum);
export const gunlukOkunur = (durum: BasvuruDurumu) => gunlukYazilir(durum) || durum === "TAMAMLANDI";

/** "Başlıklarla başla" düğmesinin yazdığı boş şablon. */
export const GUNLUK_SABLONU = "Bugün yaptıklarım\n- \n\nÖğrendiklerim\n- \n\nKarşılaştığım sorunlar ve çözümü\n- ";
const SABLON_SATIRLARI = new Set(GUNLUK_SABLONU.split("\n").map((s) => s.trim()));

/** Notun kendisi: şablonun boş kalmış başlıkları ve maddeleri sayılmaz. */
export const notDolu = (metin = "") => metin.split("\n").some((s) => !SABLON_SATIRLARI.has(s.trim()));

type GunlukBasvurusu = Pick<Basvuru, "baslangic" | "bitis"> & { cumartesi: boolean };

/** Stajın iş günleri: tatiller ve seçilmediyse cumartesiler yok. */
export function gunlukGunleri({ baslangic, bitis, cumartesi }: GunlukBasvurusu): string[] {
  return isGunleri(baslangic, bitis, aralikTatilleri(baslangic, bitis), { cumartesi });
}

/** Günleri takvim haftalarına (pazartesiden başlayarak) ayırır; numara stajın kaçıncı haftası. */
export function haftalaraAyir(gunler: string[]): { no: number; gunler: string[] }[] {
  const haftalar = new Map<string, string[]>();
  for (const gun of gunler) {
    const pazartesi = new Date(`${gun}T00:00:00Z`);
    pazartesi.setUTCDate(pazartesi.getUTCDate() - ((haftaGunu(gun) + 6) % 7));
    const anahtar = pazartesi.toISOString().slice(0, 10);
    haftalar.set(anahtar, [...(haftalar.get(anahtar) ?? []), gun]);
  }
  return [...haftalar.values()].map((g, i) => ({ no: i + 1, gunler: g }));
}

/** Sayfa açılınca gösterilecek gün: bugün, değilse geçmişteki son iş günü, o da yoksa ilk gün. */
export function acilisGunu(gunler: string[], bugun: string): string {
  return gunler.findLast((g) => g <= bugun) ?? gunler[0];
}

export class GunlukHatasi extends Error {
  constructor(message: string, readonly durum: number) {
    super(message);
    this.name = "GunlukHatasi";
  }
}

export interface GunlukGirdisi {
  gun: string;
  metin: string;
}

export function gunlukAyikla(govde: unknown): GunlukGirdisi {
  const g = govde as Partial<GunlukGirdisi> | null;
  if (!g || typeof g !== "object" || typeof g.gun !== "string" || typeof g.metin !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(g.gun)) {
    throw new GunlukHatasi("Gün ve not gerekli.", 400);
  }
  if (g.metin.length > GUNLUK_EN_FAZLA) throw new GunlukHatasi(`Not en fazla ${GUNLUK_EN_FAZLA.toLocaleString("tr-TR")} karakter olabilir.`, 400);
  // PostgreSQL metinde NUL karakterini kabul etmez.
  return { gun: g.gun, metin: g.metin.replaceAll("\u0000", "") };
}

/** Not bu başvuruya ve bu güne yazılabilir mi? Yazılamazsa `GunlukHatasi` fırlatır. */
export function gunlukDenetle(b: GunlukBasvurusu & { durum: BasvuruDurumu }, gun: string, bugun: string) {
  if (!gunlukYazilir(b.durum)) throw new GunlukHatasi("Bu aşamada günlüğe yazılamaz. Sayfayı yenile.", 409);
  if (!gunlukGunleri(b).includes(gun)) throw new GunlukHatasi("Bu gün stajının iş günlerinden değil.", 400);
  if (gun > bugun) throw new GunlukHatasi("Gelecek bir güne not yazılamaz.", 400);
}

const uzun = (iso: string) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" });

/**
 * Bütün günlük tek metin dosyası: öğrenci defterini bunlara bakarak yazar. Windows Not
 * Defteri'nin Türkçe harfleri doğru açması için UTF-8 imiyle (BOM) ve CRLF satır sonuyla.
 */
export function gunlukMetni({ ad, firma, gunler, notlar }: { ad: string; firma: string; gunler: string[]; notlar: Record<string, string> }) {
  const yazilan = gunler.filter((g) => notDolu(notlar[g])).length;
  const satirlar = [
    "STAJ GÜNLÜĞÜ", `${ad} · ${firma}`,
    `${uzun(gunler[0])} – ${uzun(gunler.at(-1)!)} · ${gunler.length} iş günü, ${yazilan} günü yazıldı`,
    ...gunler.flatMap((g, i) => {
      const baslik = `${i + 1}. gün · ${uzun(g)}`;
      return ["", "", baslik, "─".repeat(baslik.length), notDolu(notlar[g]) ? notlar[g].trim() : "(not yazılmamış)"];
    }),
  ];
  return `\uFEFF${satirlar.join("\n").replace(/\r?\n/gu, "\r\n")}\r\n`;
}
