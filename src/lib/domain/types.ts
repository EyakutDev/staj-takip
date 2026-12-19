// Alan (domain) tipleri. Veritabanı şeması: prisma/schema.prisma
// Bu dosya UI ve iş kuralları arasında ortak dildir.
import type { Ek1Okuma } from "./denetim";

export type Rol = "OGRENCI" | "KOMISYON" | "BURO" | "DANISMAN" | "YONETICI";

export type BasvuruDurumu =
  | "TASLAK"
  | "GONDERILDI"
  | "INCELENIYOR"
  | "DUZELTME_BEKLIYOR"
  | "ONAYLANDI"
  | "BUROYA_ILETILDI"
  | "STAJDA"
  | "STAJ_SONU_INCELEME"
  | "STAJ_SONU_DUZELTME"
  | "TAMAMLANDI";

export type BelgeTuru =
  | "BASVURU_FORMU"
  | "BASVURU_EXCEL"
  | "EK2_UCRET_FORMU"
  | "KABUL_BELGESI"
  | "STAJ_DEFTERI"
  | "SICIL_FISI";

/** Bir kontrol maddesinin sonucu. OKUNAMADI, EKSIK'ten ayrı tutulur (hocanın isteği). */
export type KontrolSonucu = "TAMAM" | "EKSIK" | "OKUNAMADI" | "UYARI";

/** ENGEL: gönderimi durdurur (ör. dosya hiç yüklenmemiş).
 *  UYARI: öğrenci açıklama yazarak yine de gönderebilir. */
export type BulguSiddeti = "ENGEL" | "UYARI";

export interface Bulgu {
  kod: string;
  alan: string;
  mesaj: string;
  siddet: BulguSiddeti;
}

export interface KontrolMaddesi {
  id: string;
  baslik: string;
  sonuc: KontrolSonucu;
  aciklama?: string;
  /** Kontrolü kim/ne yaptı: kural motoru, yapay zekâ veya insan */
  kaynak: "KURAL" | "YAPAY_ZEKA" | "INSAN";
}

export interface BelgeSurumu {
  surum: number;
  dosyaAdi: string;
  yuklenmeTarihi: string;
  sayfaSayisi: number;
}

/** Yeniden yüklenen belgede değişen alan (karar 17: sürgülü karşılaştırma yok, liste var). */
export interface AlanDegisikligi {
  madde: number;
  alan: string;
  eski: string;
  yeni: string;
}

export interface Belge {
  id: string;
  tur: BelgeTuru;
  durum: "YUKLENMEDI" | "INCELEMEDE" | "KABUL" | "DUZELTME";
  surumler: BelgeSurumu[];
  kontroller: KontrolMaddesi[];
  komisyonNotu?: string;
  /** Son sürümde bir önceki sürüme göre değişen alanlar. */
  degisiklikler?: AlanDegisikligi[];
}

export interface Ogrenci {
  id: string;
  ad: string;
  soyad: string;
  numara: string;
  eposta: string;
  telefon: string;
  danisman: string;
}

export interface IslemKaydi {
  tarih: string;
  kullanici: string;
  islem: string;
  detay?: string;
}

export interface Basvuru {
  id: string;
  ogrenci: Ogrenci;
  donem: string;
  firma: string;
  firmaSehir: string;
  baslangic: string; // ISO tarih
  bitis: string;
  ucretli: boolean;
  durum: BasvuruDurumu;
  belgeler: Belge[];
  /** EK-1'den okunan alan değerleri (belge görüntüleyici ve firma karşılaştırması için). */
  ek1?: Ek1Okuma;
  /** Öğrenci "sistem göremedi, yine de gönder" dediyse yazdığı açıklama */
  ogrenciAciklamasi?: string;
  gecmis: IslemKaydi[];
  guncellenme: string;
}

export interface Bildirim {
  id: string;
  tarih: string;
  baslik: string;
  metin: string;
  okundu: boolean;
}

export interface SigortaGonderimi {
  id: string;
  tarih: string;
  alici: string;
  ogrenciSayisi: number;
  gonderen: string;
  durum: "GONDERILDI" | "HATA";
}

export interface BekleyenSoru {
  id: string;
  ogrenci: string;
  soru: string;
  tarih: string;
  otomatikYanit?: string;
  durum: "CEVAPSIZ" | "OTOMATIK_YANIT" | "YETKILI_INCELEDI" | "YETKILI_DUZELTTI";
  benzerSoruSayisi: number;
}
