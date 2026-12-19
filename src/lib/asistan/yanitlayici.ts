import { RESMI_TATILLER_2027, STAJ_KURALLARI } from "../config/staj-kurallari";
import { isGunuSay } from "../domain/kurallar";

/**
 * Staj asistanının arayüzü. Şimdilik anahtar kelimeyle çalışan SAHTE bir
 * yanıtlayıcı var. Yapay zekâ fazında aynı arayüzü uygulayan, yönerge ve
 * soru-cevap arşivini kaynak göstererek kullanan gerçek sürüm takılacak;
 * arayüz kodu değişmeyecek.
 */
export interface Kaynak {
  baslik: string;
  madde?: string;
  guncelleme: string;
}

export type AsistanYaniti =
  | { tur: "YANIT"; metin: string; kaynaklar: Kaynak[]; dogrulandi: boolean }
  | { tur: "KAPSAM_DISI"; metin: string }
  | { tur: "YETKILIYE_AKTARILDI"; metin: string };

export interface Yanitlayici {
  yanitla(soru: string): Promise<AsistanYaniti>;
}

/** Arayüzde öneri olarak gösterilen sorular. */
export const ORNEK_SORULAR = [
  "Formu ne zamana kadar yüklemeliyim?",
  "Ücretli stajda hangi belgeler gerekiyor?",
  "2027-07-05 ile 2027-08-02 arası kaç iş günü?",
];

const YONERGE: Kaynak = { baslik: "Staj Yönergesi", guncelleme: "2026-09-01" };

const SSS: { anahtarlar: string[]; yanit: string; kaynak: Kaynak; dogrulandi: boolean }[] = [
  {
    anahtarlar: ["ücret", "ek 2", "ek2", "maaş"],
    yanit:
      "Ücretli staj yapacaksan başvuru formu ve Excel dosyasına ek olarak Ek 2 · Ücret formunu da yüklemelisin. Toplam 3 belge gerekir.",
    kaynak: { ...YONERGE, madde: "Madde 7 (örnek)" },
    dogrulandi: true,
  },
  {
    anahtarlar: ["sigorta", "işe giriş", "bildirge"],
    yanit:
      "Komisyon onayından sonra dosyan sigorta için staj bürosuna iletilir. Staja başlamadan önce işe giriş bildirgeni e-Devlet'ten kontrol et; sigortan yapılmadan staja başlama.",
    kaynak: { ...YONERGE, madde: "Madde 11 (örnek)" },
    dogrulandi: true,
  },
  {
    anahtarlar: ["defter"],
    yanit:
      "Staj bitince defterini tarayıp sistemden yüklersin. Komisyon bazı sayfaları reddederse yalnızca o sayfaları yeniden yüklemen yeterli.",
    kaynak: { baslik: "Komisyon SSS", guncelleme: "2026-11-20" },
    dogrulandi: true,
  },
  {
    anahtarlar: ["sicil", "zarf"],
    yanit: "Staj sicil fişi firma tarafından doldurulur ve mühürlü zarf içinde komisyona elden teslim edilir.",
    kaynak: { ...YONERGE, madde: "Madde 14 (örnek)" },
    dogrulandi: true,
  },
];

const KAPSAM_DISI = ["e-posta şifre", "şifremi", "wifi", "yemekhane", "harç", "ders kaydı"];

function tarihleriBul(metin: string): string[] {
  return [...metin.matchAll(/(\d{4}-\d{2}-\d{2})/g)].map((m) => m[1]);
}

export const sahteYanitlayici: Yanitlayici = {
  async yanitla(soru) {
    const s = soru.toLocaleLowerCase("tr-TR");
    await new Promise((r) => setTimeout(r, 500));

    if (KAPSAM_DISI.some((k) => s.includes(k))) {
      return {
        tur: "KAPSAM_DISI",
        metin: "Ben yalnızca staj süreciyle ilgili soruları yanıtlayabiliyorum. Bu konu için öğrenci işleri veya bilgi işlem birimine başvurabilirsin.",
      };
    }

    // Tarih hesabı yapay zekâya bırakılmaz: deterministik fonksiyon hesaplar.
    const tarihler = tarihleriBul(soru);
    if (tarihler.length === 2 && (s.includes("gün") || s.includes("yeter"))) {
      const n = isGunuSay(tarihler[0], tarihler[1], RESMI_TATILLER_2027);
      const tam = n === STAJ_KURALLARI.isGunuSayisi;
      return {
        tur: "YANIT",
        metin: `${tarihler[0]} ile ${tarihler[1]} arası hafta sonları ve resmî tatiller hariç ${n} iş günü ediyor. ${
          tam ? `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bu aralık uygun.` : `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bitiş tarihini buna göre ayarlaman gerekir.`
        }`,
        kaynaklar: [{ ...YONERGE, madde: "Madde 5 (örnek)" }, { baslik: "Resmî tatil takvimi 2027", guncelleme: "2026-10-01" }],
        dogrulandi: true,
      };
    }

    const eslesen = SSS.find((x) => x.anahtarlar.some((k) => s.includes(k)));
    if (eslesen) {
      return { tur: "YANIT", metin: eslesen.yanit, kaynaklar: [eslesen.kaynak], dogrulandi: eslesen.dogrulandi };
    }

    return {
      tur: "YETKILIYE_AKTARILDI",
      metin: "Bu soruya kaynaklarda güvenilir bir yanıt bulamadım, bu yüzden tahmin yürütmüyorum. Sorunu staj komisyonuna ilettim; yanıtlandığında bildirim alacaksın.",
    };
  },
};
