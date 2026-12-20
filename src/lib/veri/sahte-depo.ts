import { basvuruBul, basvurular, eskiKararlar, ogrenciBildirimleri, sigortaGecmisi, soruGruplari } from "../mock-data";
import type { VeriDeposu } from "./depo";
import { demoKullanicilar, oturumKullanicisi } from "./demo-kullanicilar";

/** Demo bildirimlerinin sahibi: öğrenci paneli kullanıcısı Elif Kaya. */
export const DEMO_OGRENCI_ID = "o1";

/** Sentetik demo veri (`mock-data.ts`). Veritabanı adresi yokken kullanılır. */
export const sahteDepo: VeriDeposu = {
  basvurular: async () => basvurular,
  basvuru: async (id) => basvuruBul(id),
  eskiKararlar: async () => eskiKararlar,
  sigortaGecmisi: async () => sigortaGecmisi,
  soruGruplari: async () => soruGruplari,
  kullanici: async (id) => {
    const k = demoKullanicilar.find((d) => d.id === id);
    return k && oturumKullanicisi(k);
  },
  bildirimler: async (kullaniciId) => (kullaniciId === DEMO_OGRENCI_ID ? ogrenciBildirimleri : []),
  // Veritabanısız demoda firma notları ve onayları tarayıcıda tutulur (firma-kaydi.ts).
  firmaKaydi: async () => ({ notlar: [], onaylar: {} }),
};
