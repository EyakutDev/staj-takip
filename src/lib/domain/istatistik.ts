/**
 * Sigorta ekranındaki dönem istatistikleri (UYGULAMA_PLANI 3.5): başvuru sayısı, kuralla geçen
 * madde oranı, ortalama karar süresi ve haftalık/aylık karar grafiği.
 */
import type { Basvuru, IslemKaydi } from "./types";

/** Geçmişte komisyon kararı sayılan işlemler. */
const KARAR_ISLEMLERI = ["Onaylandı", "Düzeltmeye gönderildi"];

export interface DonemOzeti {
  basvuru: number;
  /** EK-1'de kural motorunun karar verdiği maddelerden doğru çıkanların yüzdesi (0–100, tam sayı). */
  kurallaGecenYuzde: number | null;
  /** İlk gönderimden ilk komisyon kararına ortalama gün (bir ondalık). Karar yoksa null. */
  ortalamaKararGunu: number | null;
}

export function donemOzeti(basvurular: Basvuru[], donem: string): DonemOzeti {
  const bu = basvurular.filter((b) => b.donem === donem);

  const kural = bu.flatMap((b) => b.belgeler.filter((d) => d.tur === "BASVURU_FORMU").flatMap((d) => d.kontroller)).filter((k) => k.kaynak === "KURAL");
  const kurallaGecenYuzde = kural.length ? Math.round((100 * kural.filter((k) => k.sonuc === "TAMAM").length) / kural.length) : null;

  const sureler: number[] = [];
  for (const b of bu) {
    const ilk = b.gecmis[0];
    const karar = b.gecmis.find((g) => KARAR_ISLEMLERI.includes(g.islem));
    if (ilk && karar) sureler.push((Date.parse(karar.tarih) - Date.parse(ilk.tarih)) / 86_400_000);
  }
  const ortalamaKararGunu = sureler.length ? Math.round((10 * sureler.reduce((a, b) => a + b, 0)) / sureler.length) / 10 : null;

  return { basvuru: bu.length, kurallaGecenYuzde, ortalamaKararGunu };
}

export interface KararDilimi {
  /** Dilimin başladığı gün (ISO): hafta için pazartesi, ay için ayın 1'i. */
  baslangic: string;
  onay: number;
  duzeltme: number;
}

const pazartesi = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

/** Haftalık karar dilimlerini aylara toplar. */
export function aylaraTopla(haftalar: KararDilimi[]): KararDilimi[] {
  const aylar = new Map<string, KararDilimi>();
  for (const h of haftalar) {
    const ay = `${h.baslangic.slice(0, 7)}-01`;
    const a = aylar.get(ay) ?? { baslangic: ay, onay: 0, duzeltme: 0 };
    a.onay += h.onay;
    a.duzeltme += h.duzeltme;
    aylar.set(ay, a);
  }
  return [...aylar.values()].sort((a, b) => a.baslangic.localeCompare(b.baslangic));
}

/** İşlem kayıtlarındaki komisyon kararlarını haftalara böler; boş haftalar sıfırla gelir. */
export function haftalikKararlar(kayitlar: Pick<IslemKaydi, "tarih" | "islem">[], bugun: string, haftaSayisi: number): KararDilimi[] {
  const son = pazartesi(bugun);
  const haftalar: KararDilimi[] = [];
  for (let i = haftaSayisi - 1; i >= 0; i--) {
    const d = new Date(`${son}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - 7 * i);
    haftalar.push({ baslangic: d.toISOString().slice(0, 10), onay: 0, duzeltme: 0 });
  }
  const dizin = new Map(haftalar.map((h, i) => [h.baslangic, i]));
  for (const g of kayitlar) {
    if (!KARAR_ISLEMLERI.includes(g.islem)) continue;
    const i = dizin.get(pazartesi(g.tarih.slice(0, 10)));
    if (i === undefined) continue;
    if (g.islem === "Onaylandı") haftalar[i].onay++;
    else haftalar[i].duzeltme++;
  }
  return haftalar;
}
