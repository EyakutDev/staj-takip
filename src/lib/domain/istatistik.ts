/**
 * Sigorta ekranındaki dönem istatistikleri (UYGULAMA_PLANI 3.5): başvuru sayısı, kuralla geçen
 * madde oranı, ortalama karar süresi ve haftalık/aylık karar grafiği.
 */
import { zamanaCevir } from "../veri/zaman";
import type { Basvuru, IslemKaydi } from "./types";

/** İlk başvuru ve ilk kararın işlem adları. */
const GONDERIMLER = ["Başvuru gönderildi", "Yine de gönderildi"];
const KARAR_ISLEMLERI = ["Onaylandı", "Düzeltmeye gönderildi"];

export interface DonemOzeti {
  basvuru: number;
  /** EK-1'de kural motorunun karar verdiği maddelerden doğru çıkanların yüzdesi (0–100, tam sayı). */
  kurallaGecenYuzde: number | null;
  /** İlk gönderimden ilk komisyon kararına ortalama gün (bir ondalık). Karar yoksa null. */
  ortalamaKararGunu: number | null;
}

export function donemOzeti(basvurular: Basvuru[], donem: string): DonemOzeti {
  const bu = basvurular.filter((b) => b.durum !== "TASLAK" && b.donem === donem);

  const kural = bu.flatMap((b) => b.belgeler.filter((d) => d.tur === "BASVURU_FORMU").flatMap((d) => d.kontroller)).filter((k) => k.kaynak === "KURAL");
  const kurallaGecenYuzde = kural.length ? Math.round((100 * kural.filter((k) => k.sonuc === "TAMAM").length) / kural.length) : null;

  const sureler: number[] = [];
  for (const b of bu) {
    const ilk = b.gecmis.find((g) => GONDERIMLER.includes(g.islem));
    const karar = b.gecmis.find((g) => KARAR_ISLEMLERI.includes(g.islem));
    if (!ilk || !karar || karar.tarih < ilk.tarih) continue;
    const sure = zamanaCevir(karar.tarih).getTime() - zamanaCevir(ilk.tarih).getTime();
    sureler.push(sure / 86_400_000);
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

type KararKaydi = Pick<IslemKaydi, "tarih" | "islem">;

/** Aynı tarih aralığını haftaya veya aya göre, kararın kendi gününü kullanarak sayar. */
function dilimlereAyir(kayitlar: KararKaydi[], bugun: string, ilk: string, aylik: boolean) {
  const dilimler = new Map<string, KararDilimi>();
  const anahtar = (gun: string) => aylik ? gun.slice(0, 7) + "-01" : pazartesi(gun);
  const tarih = new Date(ilk + "T00:00:00Z");
  while (tarih.toISOString().slice(0, 10) <= bugun) {
    const baslangic = anahtar(tarih.toISOString().slice(0, 10));
    dilimler.set(baslangic, { baslangic, onay: 0, duzeltme: 0 });
    if (aylik) tarih.setUTCMonth(tarih.getUTCMonth() + 1, 1);
    else tarih.setUTCDate(tarih.getUTCDate() + 7);
  }
  for (const k of kayitlar) {
    const gun = k.tarih.slice(0, 10);
    if (gun < ilk || gun > bugun || !KARAR_ISLEMLERI.includes(k.islem)) continue;
    const dilim = dilimler.get(anahtar(gun))!;
    if (k.islem === "Onaylandı") dilim.onay++;
    else dilim.duzeltme++;
  }
  return [...dilimler.values()];
}

function ilkHafta(bugun: string, haftaSayisi: number) {
  const ilk = new Date(pazartesi(bugun) + "T00:00:00Z");
  ilk.setUTCDate(ilk.getUTCDate() - (haftaSayisi - 1) * 7);
  return ilk.toISOString().slice(0, 10);
}

export function aylikKararlar(kayitlar: KararKaydi[], bugun: string, haftaSayisi: number) {
  return dilimlereAyir(kayitlar, bugun, ilkHafta(bugun, haftaSayisi), true);
}

/** İşlem kayıtlarındaki komisyon kararlarını haftalara böler; boş haftalar sıfırla gelir. */
export function haftalikKararlar(kayitlar: Pick<IslemKaydi, "tarih" | "islem">[], bugun: string, haftaSayisi: number): KararDilimi[] {
  return dilimlereAyir(kayitlar, bugun, ilkHafta(bugun, haftaSayisi), false);
}

/**
 * Gönderilmiş başvurular içinde en ileri tarihte başlayan stajın dönemi. Bir yıldan uzak tarihler
 * yazım hatası sayılır: tek yanlış yıl bütün komisyonun ekranını başka döneme çevirmesin.
 */
export function guncelDonem(basvurular: Pick<Basvuru, "durum" | "donem" | "baslangic">[], bugun: string): string | undefined {
  const sinir = `${Number(bugun.slice(0, 4)) + 1}${bugun.slice(4)}`;
  return basvurular.filter((b) => b.durum !== "TASLAK" && b.baslangic <= sinir)
    .reduce<(typeof basvurular)[number] | undefined>((son, b) => (!son || b.baslangic > son.baslangic ? b : son), undefined)?.donem;
}
