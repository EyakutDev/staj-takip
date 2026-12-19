import type { Basvuru, Bildirim, IslemKaydi, SigortaGonderimi, SoruGrubu } from "../domain/types";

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
  /** Kullanıcının bildirimleri, en yenisi önce. */
  bildirimler(kullaniciId: string): Promise<Bildirim[]>;
}
