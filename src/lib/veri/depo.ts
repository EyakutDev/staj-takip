import type { FirmaKaydi } from "../domain/firmalar";
import type { Basvuru, Bildirim, IslemKaydi, Ogrenci, SigortaGonderimi, SoruGrubu } from "../domain/types";
import type { OturumKullanicisi } from "./demo-kullanicilar";

/**
 * Ekranların veriye eriştiği tek arayüz. İki uygulaması var: sentetik demo veri
 * (`sahteDepo`, adres yokken) ve PostgreSQL (`prismaDeposu`). Ekranlar hangisinin
 * çalıştığını bilmez; asistan ve denetçideki "tek arayüz, sahte + gerçek" düzeni.
 */
export interface VeriDeposu {
  /** Başvurular, oluşturulma sırasıyla. */
  basvurular(): Promise<Basvuru[]>;
  basvuru(id: string): Promise<Basvuru | undefined>;
  /** Listede olmayan, daha önce karara bağlanmış başvuruların kararları (dönem grafiği). */
  eskiKararlar(): Promise<Pick<IslemKaydi, "tarih" | "islem">[]>;
  /** Sigorta listesi gönderimleri, en yenisi önce. */
  sigortaGecmisi(): Promise<SigortaGonderimi[]>;
  soruGruplari(): Promise<SoruGrubu[]>;
  /** Oturumdaki kullanıcının görünen bilgileri; hesap yoksa ya da kapalıysa `undefined`. */
  kullanici(id: string): Promise<OturumKullanicisi | undefined>;
  /** Başvuru geçmişinden bağımsız öğrenci profili. */
  ogrenci(id: string): Promise<Ogrenci | undefined>;
  /** Kullanıcının bildirimleri, en yenisi önce. */
  bildirimler(kullaniciId: string): Promise<Bildirim[]>;
  /** Adları verilen firma kayıtlarının (bir firma grubu) notları ve onaylı alanları, birleşik. */
  firmaKaydi(firmaAdlari: string[]): Promise<FirmaKaydi>;
}
