import { STAJ_KURALLARI, tatilTakvimi, tatilTakvimiBiliniyorMu } from "../config/staj-kurallari";
import { haftaGunu, takvimPenceresiDenetle, type PencereSonucu } from "./kurallar";

/**
 * Tarih ayarlayıcı (UYGULAMA_PLANI 4.2): başlangıç tarihinden ve cumartesi seçeneğinden
 * tam 20 iş günlük stajın bitiş tarihini bulur. Tarih hesabını model değil bu fonksiyon yapar
 * (KARARLAR 8); asistan da hesap sorularında bunu çağırır.
 */

export interface AtlananTatil {
  tarih: string;
  ad: string;
}

export interface BitisSonucu {
  baslangic: string;
  /** Stajın son iş günü (ISO). */
  bitis: string;
  isGunu: number;
  cumartesi: boolean;
  /** İş günü sayılacakken tatil olduğu için atlanan günler. Hafta sonuna denk gelenler yok. */
  atlananTatiller: AtlananTatil[];
  /** Başlangıç günü iş günü değilse (pazar, tatil ya da seçilmemiş cumartesi) false. */
  baslangicIsGunu: boolean;
  /** Başlangıç pazartesi değilse false (el kitabı: özel durum yoksa staj pazartesi başlar). */
  pazartesi: boolean;
  /** Md. 26 akademik takvim penceresi. */
  pencere: PencereSonucu;
  /** Aralıktaki bir yılın dinî bayram tarihleri tanımlı değilse false; sonuç eksik olabilir. */
  tatilTakvimiTam: boolean;
}

export interface BitisSecenegi {
  cumartesi?: boolean;
  /** Tatil listesi (ISO → ad). Verilmezse yılların resmî tatil takvimi kullanılır. */
  tatiller?: Map<string, string>;
  /** Kaç iş günü. Varsayılan: yaz stajı, 20. */
  isGunu?: number;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

function gecerliIso(iso: string): boolean {
  if (!ISO.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/** Verilen gün ya da sonrasındaki, tatile denk gelmeyen ilk pazartesi: stajın başlayabileceği ilk gün. */
export function ilkStajPazartesi(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7));
  const gun = d.toISOString().slice(0, 10);
  if (!tatilTakvimi(Number(gun.slice(0, 4))).has(gun)) return gun;
  d.setUTCDate(d.getUTCDate() + 1);
  return ilkStajPazartesi(d.toISOString().slice(0, 10));
}

/**
 * Başlangıç tarihinden itibaren `isGunu` kadar iş günü sayar ve son günü döndürür.
 * Pazarlar hiçbir zaman, cumartesiler seçilmediyse sayılmaz; tatiller düşülür.
 */
export function bitisTarihiBul(baslangic: string, secenek: BitisSecenegi = {}): BitisSonucu {
  if (!gecerliIso(baslangic)) throw new Error(`Geçersiz başlangıç tarihi: ${baslangic}`);
  const cumartesi = secenek.cumartesi ?? false;
  const hedef = secenek.isGunu ?? STAJ_KURALLARI.isGunuSayisi;
  if (!Number.isInteger(hedef) || hedef < 1) throw new Error(`Geçersiz iş günü sayısı: ${hedef}`);

  const takvimler = new Map<number, Map<string, string>>();
  const tatilAdi = (iso: string): string | undefined => {
    if (secenek.tatiller) return secenek.tatiller.get(iso);
    const yil = Number(iso.slice(0, 4));
    if (!takvimler.has(yil)) takvimler.set(yil, tatilTakvimi(yil));
    return takvimler.get(yil)!.get(iso);
  };

  const sayilirMi = (gun: number) => gun !== 0 && (gun !== 6 || cumartesi);

  const atlananTatiller: AtlananTatil[] = [];
  let sayac = 0;
  let tarih = baslangic;
  const d = new Date(`${baslangic}T00:00:00Z`);
  for (;;) {
    tarih = d.toISOString().slice(0, 10);
    if (sayilirMi(d.getUTCDay())) {
      const ad = tatilAdi(tarih);
      if (ad) atlananTatiller.push({ tarih, ad });
      else if (++sayac === hedef) break;
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }

  const bitis = tarih;
  const yillar = new Set([Number(baslangic.slice(0, 4)), Number(bitis.slice(0, 4))]);

  return {
    baslangic,
    bitis,
    isGunu: hedef,
    cumartesi,
    atlananTatiller,
    baslangicIsGunu: sayilirMi(haftaGunu(baslangic)) && !tatilAdi(baslangic),
    pazartesi: haftaGunu(baslangic) === 1,
    pencere: takvimPenceresiDenetle(baslangic, bitis),
    tatilTakvimiTam: secenek.tatiller ? true : [...yillar].every(tatilTakvimiBiliniyorMu),
  };
}
