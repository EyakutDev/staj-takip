/** Giriş ekranının gösterdiği hatalar. Hesabın olmadığı ya da kapalı olduğu ayrıca söylenmez. */
export const GIRIS_HATALARI = {
  bos: "Öğrenci numaranı ya da e-postanı ve şifreni yaz.",
  yanlis: "Yanlış şifre. Numaranı da kontrol et.",
  cok: "Çok fazla yanlış deneme oldu. 10 dakika sonra yeniden dene.",
  demo: "Deneme hesapları şu an kapalı.",
} as const;

export type GirisHatasi = keyof typeof GIRIS_HATALARI;
