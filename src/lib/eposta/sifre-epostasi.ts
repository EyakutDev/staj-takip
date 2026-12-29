import type { Eposta } from "./gonderici";

/** Şifre bağlantısı e-postası: komisyonun daveti ya da kişinin kendi isteği. */
export function sifreEpostasi(kisi: { ad: string; eposta: string }, baglanti: string, tur: "davet" | "istek"): Eposta {
  const davet = tur === "davet";
  return {
    alici: kisi.eposta,
    konu: davet ? "Staj Takip · Hesabın hazır, şifreni belirle" : "Staj Takip · Şifre bağlantın",
    metin: [
      `Merhaba ${kisi.ad},`,
      "",
      davet
        ? "Staj komisyonu sana Staj Takip'te bir hesap açtı. Şifreni belirleyip girmek için:"
        : "Staj Takip şifreni belirlemek için:",
      baglanti,
      "",
      `Bağlantı ${davet ? "7 gün" : "30 dakika"} geçerli ve bir kez kullanılır.`,
      davet ? "Bu hesabı beklemiyorsan e-postayı dikkate alma." : "Bunu sen istemediysen e-postayı dikkate alma; şifren değişmedi.",
    ].join("\n"),
  };
}
