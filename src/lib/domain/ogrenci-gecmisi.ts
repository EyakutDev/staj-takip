import { BELGE_ETIKETLERI } from "../config/staj-kurallari";
import type { IslemKaydi } from "./types";

export interface GecmisOlayi {
  tarih: string;
  baslik: string;
  detay?: string;
  /** Komisyon notunun tamamı; yalnızca `detay` onu kısalttıysa. */
  tamNot?: string;
}

type Gorunum = { baslik: string; detay?: (k: IslemKaydi) => string | undefined };

const komisyonNotu = (k: IslemKaydi) => k.detay;

/**
 * Öğrenciye gösterilen işlemler. Listede olmayan kayıt (sistem ön kontrolü, ileride eklenecek iç
 * işlemler) gösterilmez; ayrıntı da yalnızca burada izin verilirse geçer. Böylece büronun e-posta
 * adresi, dosya adları ve kararı verenin adı öğrenciye ulaşmaz.
 */
const GORUNUM: Record<string, Gorunum> = {
  "Başvuru oluşturuldu": { baslik: "Başvurunu oluşturdun" },
  "Başvuru gönderildi": { baslik: "Başvurunu gönderdin" },
  "Yine de gönderildi": { baslik: "Başvurunu gönderdin", detay: () => "Komisyona açıklama ekledin" },
  "Düzeltilmiş belgeler gönderildi": { baslik: "Düzeltip yeniden gönderdin" },
  "İncelemeye alındı": { baslik: "Komisyon incelemeye aldı" },
  "Düzeltmeye gönderildi": { baslik: "Komisyon düzeltme istedi", detay: komisyonNotu },
  "Onaylandı": { baslik: "Komisyon başvurunu onayladı" },
  "Sigorta için büroya iletildi": { baslik: "Dosyan staj bürosuna iletildi", detay: () => "Sigorta girişin yapılacak" },
  "Staja başlandı": { baslik: "Staja başladığını işaretledin" },
  "Defter teslim edildi": { baslik: "Staj defterini teslim ettin" },
  "Düzeltilmiş defter teslim edildi": { baslik: "Düzeltilmiş defterini teslim ettin" },
  "Defter düzeltmesi istendi": { baslik: "Komisyon defterinde düzeltme istedi", detay: komisyonNotu },
  "Danışman listesine aktarıldı": { baslik: "Komisyon stajını onayladı", detay: () => "Not girişi için danışmanına iletildi" },
  "Not girişi işaretlendi": { baslik: "Danışmanın notunu girdi" },
  ...Object.fromEntries(Object.values(BELGE_ETIKETLERI).map((ad): [string, Gorunum] => [
    `${ad} yüklendi`,
    { baslik: `${ad} yüklendi`, detay: (k) => {
      const surum = /^v(\d+)\b/.exec(k.detay ?? "")?.[1];
      return surum && `Sürüm ${surum}`;
    } },
  ])),
};

/** Başvurunun işlem kayıtlarını öğrencinin diliyle, en yeni üstte verir. */
export function ogrenciGecmisi(gecmis: IslemKaydi[]): GecmisOlayi[] {
  const olaylar: GecmisOlayi[] = [];
  gecmis.forEach((k, i) => {
    // Danışman işareti geri aldıysa "notunu girdi" olayı da geçersizdir.
    if (k.islem === "Not girişi işareti geri alındı") {
      const son = olaylar.findLastIndex((o) => o.baslik === GORUNUM["Not girişi işaretlendi"].baslik);
      if (son >= 0) olaylar.splice(son, 1);
      return;
    }
    // İnceleme kararla aynı anda yazılır; ayrı bir olay gibi göstermek bilgi vermez.
    if (k.islem === "İncelemeye alındı" && gecmis[i + 1]?.tarih === k.tarih) return;
    const g = Object.hasOwn(GORUNUM, k.islem) ? GORUNUM[k.islem] : undefined;
    if (!g) return;
    const detay = g.detay?.(k);
    const tamNot = g.detay === komisyonNotu && k.notMetni && k.notMetni !== detay ? k.notMetni : undefined;
    olaylar.push({ tarih: k.tarih, baslik: g.baslik, ...(detay ? { detay } : {}), ...(tamNot ? { tamNot } : {}) });
  });
  return olaylar.reverse();
}
