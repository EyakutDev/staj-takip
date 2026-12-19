import { basvuruBul, basvurular, eskiKararlar, ogrenciBildirimleri, sigortaGecmisi, soruGruplari } from "../mock-data";
import type { VeriDeposu } from "./depo";

/** Demo bildirimlerinin sahibi: öğrenci paneli kullanıcısı Elif Kaya. */
export const DEMO_OGRENCI_ID = "o1";

/** Sentetik demo veri (`mock-data.ts`). Veritabanı adresi yokken kullanılır. */
export const sahteDepo: VeriDeposu = {
  basvurular: async () => basvurular,
  basvuru: async (id) => basvuruBul(id),
  eskiKararlar: async () => eskiKararlar,
  sigortaGecmisi: async () => sigortaGecmisi,
  soruGruplari: async () => soruGruplari,
  bildirimler: async (kullaniciId) => (kullaniciId === DEMO_OGRENCI_ID ? ogrenciBildirimleri : []),
};
