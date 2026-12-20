import type { Eposta } from "./gonderici";

export interface EpostaBildirimi {
  kullaniciId: string;
  baslik: string;
  metin: string;
  baglanti?: string | null;
}

/** Bağlantıların başına eklenen adres; yayında `UYGULAMA_ADRESI` ile verilir. */
export function uygulamaAdresi(env: Record<string, string | undefined> = process.env) {
  const adres = env.UYGULAMA_ADRESI?.trim() || "http://localhost:3000";
  return adres.replace(/\/+$/u, "");
}

/**
 * Uygulama içi bildirimin e-posta hali: konu bildirimin başlığı, gövde metni ve ilgili sayfanın
 * bağlantısı. Kişisel bilgi olarak yalnızca öğrencinin adı geçer.
 */
export function bildirimEpostasi(kisi: { ad: string; eposta: string }, b: Omit<EpostaBildirimi, "kullaniciId">, adres: string): Eposta {
  const baglanti = b.baglanti?.startsWith("/") ? `${adres}${b.baglanti}` : undefined;
  return {
    alici: kisi.eposta,
    konu: `Staj Takip · ${b.baslik}`,
    metin: [
      `Merhaba ${kisi.ad},`,
      "",
      b.metin,
      ...(baglanti ? ["", `Ayrıntılar: ${baglanti}`] : []),
      "",
      "Bu e-posta Staj Takip sisteminden otomatik gönderildi; yanıtlamana gerek yok.",
    ].join("\n"),
  };
}
