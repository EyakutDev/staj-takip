import { DURUM_BILGISI } from "./durum";
import { firmaYolu, type FirmaGrubu } from "./firmalar";
import { kuyrukYolu } from "./kuyruk";
import { aramaMetni } from "./metin";
import type { Basvuru } from "./types";

/** Üst çubuktaki aramada çıkan bir satır. */
export interface AramaKaydi {
  tur: "Sayfa" | "Öğrenci" | "Firma";
  baslik: string;
  alt?: string;
  adres: string;
}

/** Komisyonun arayabildiği kayıtlar: gönderilmiş başvurular (yeniden eskiye) ve firmalar. */
export function komisyonAramaKayitlari(basvurular: Basvuru[], firmalar: Pick<FirmaGrubu, "id" | "ad" | "sehir" | "basvurular">[]): AramaKaydi[] {
  return [
    ...[...basvurular].sort((a, b) => b.guncellenme.localeCompare(a.guncellenme)).map((b): AramaKaydi => ({
      tur: "Öğrenci", baslik: `${b.ogrenci.ad} ${b.ogrenci.soyad}`,
      alt: [b.ogrenci.numara, b.firma, DURUM_BILGISI[b.durum].etiket].filter(Boolean).join(" · "), adres: kuyrukYolu(b),
    })),
    ...firmalar.map((f): AramaKaydi => ({
      tur: "Firma", baslik: f.ad, alt: [f.sehir, `${f.basvurular.length} öğrenci`].filter(Boolean).join(" · "), adres: firmaYolu(f.id),
    })),
  ];
}

/**
 * Yazılan bütün sözcükleri içeren kayıtlar; Türkçe harf ve büyük/küçük farkı gözetilmez. Başlığı
 * aramayla başlayanlar, sonra başlığındaki bir sözcük aramayla başlayanlar öne geçer.
 */
export function aramaSonuclari(kayitlar: AramaKaydi[], arama: string, enFazla = 8): AramaKaydi[] {
  const aranan = aramaMetni(arama);
  if (!aranan) return [];
  const sozcukler = aranan.split(/\s+/);
  return kayitlar
    .flatMap((k) => {
      const baslik = aramaMetni(k.baslik);
      const hepsi = `${baslik} ${aramaMetni(k.alt ?? "")}`;
      if (!sozcukler.every((s) => hepsi.includes(s))) return [];
      return [{ k, puan: baslik.startsWith(aranan) ? 0 : ` ${baslik}`.includes(` ${sozcukler[0]}`) ? 1 : 2 }];
    })
    .sort((a, b) => a.puan - b.puan)
    .slice(0, enFazla)
    .map(({ k }) => k);
}
