// Alan (domain) tipleri. Veritabanı şeması: prisma/schema.prisma
// Bu dosya UI ve iş kuralları arasında ortak dildir.
import type { Ek1Okuma } from "./denetim";
import type { Ek1Karsilastirma } from "../ek1-pdf/alanlar";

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
  /** Yalnızca yetkili dosya rotasından açılabilen bir içerik kaydedilmiş mi? */
  dosyaVarMi?: boolean;
  surum: number;
  dosyaAdi: string;
  yuklenmeTarihi: string;
  sayfaSayisi: number;
  ek1Karsilastirma?: Ek1Karsilastirma;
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
  /** Danışmanın kullanıcı kimliği; danışman atanmamışsa boş. Kapsam bununla belirlenir, adla değil. */
  danismanId: string;
}

export interface IslemKaydi {
  tarih: string;
  kullanici: string;
  islem: string;
  detay?: string;
  /** Komisyonun düzeltme gerekçesinin tamamı (`detay` ilk satırıdır). */
  notMetni?: string;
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
  /** Öğrencinin gönderirken seçtiği cumartesi çalışma durumu; yoksa EK-1'deki değer. */
  cumartesi?: boolean;
  /** Danışmanın OBS not girişini işaretlediği an. */
  notGirildi?: string;
  gecmis: IslemKaydi[];
  guncellenme: string;
}

export interface Bildirim {
  id: string;
  tarih: string;
  baslik: string;
  metin: string;
  okundu: boolean;
  /** Tıklanınca gidilecek sayfa. */
  baglanti?: string;
}

export interface SigortaGonderimi {
  id: string;
  tarih: string;
  alici: string;
  ogrenciSayisi: number;
  gonderen: string;
  durum: "GONDERILDI" | "HATA";
}

/** Asistanın soruyu neden komisyona aktardığı (UYGULAMA_PLANI 3.7). */
export type AktarmaNedeni = "KAYNAK_YOK" | "KAYNAK_YETERSIZ" | "CELISKI";

/** Yanıt durumları (UYGULAMA_PLANI 4.3). */
export type YanitDurumu = "OTOMATIK" | "YETKILI_INCELEDI" | "YETKILI_DUZELTTI" | "KOMISYON_ONAYLI";

export interface OgrenciSorusu {
  id: string;
  ogrenci: string;
  metin: string;
  tarih: string;
}

export interface SoruYaniti {
  metin: string;
  durum: YanitDurumu;
  /** Kaynak rozetleri, örneğin "Denetim kuralları · md. 26". */
  kaynaklar: string[];
  /** Tarih fonksiyonu hesapladı, model değil. */
  hesap?: boolean;
  /** Yanıtı veren ya da onaylayan yetkili; otomatik yanıtta yok. */
  yetkili?: string;
  tarih: string;
  /** Kaç öğrenciye gitti. */
  alici: number;
  /** Onaylı yanıt arşivinde mi: asistan benzer sorulara bunu verir. */
  arsivde: boolean;
}

/**
 * Benzer öğrenci sorularının grubu. Gruplama şimdilik veride hazır geliyor; yapay zekâ fazında
 * asistan benzerliğe göre gruplayacak.
 */
export interface SoruGrubu {
  id: string;
  baslik: string;
  ogrenciSayisi: number;
  /** Gruptaki öğrenci soruları (çok kalabalık gruplarda örnekler). */
  sorular: OgrenciSorusu[];
  /** Asistan yanıt vermeyip komisyona aktardıysa. */
  aktarma?: {
    neden: AktarmaNedeni;
    tarih: string;
    /** Asistanın baktığı en yakın kaynaklar ve ne dedikleri. */
    bakilan: { ad: string; konu: string }[];
    aciklama: string;
    /** "Asistana taslak yazdır" ile gelen taslak (şimdilik hazır metin). */
    taslak: string;
  };
  yanit?: SoruYaniti;
  kapsam: string;
}
