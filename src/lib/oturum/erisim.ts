import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Site erişim şifresi: şifresiz deneme hesapları açık bir yayında bütün site tek bir
 * şifrenin arkasındadır (bkz. src/proxy.ts). SITE_SIFRESI boşsa kapı yoktur (yerel geliştirme ve
 * deneme hesapları kapalı yayın). Kullanıcı girişinin yerine geçmez; ondan önce gelir.
 */
export const ERISIM_CEREZI = "staj_erisim";
export const ERISIM_SURESI_MS = 30 * 24 * 60 * 60 * 1000;

export interface ErisimAyari {
  sifre: string;
  sir: string;
}

/** Şifre varken oturum sırrı da zorunlu: depodaki yedek sırla herkes erişim çerezi üretebilirdi. */
export function erisimAyari(env: Record<string, string | undefined> = process.env): ErisimAyari | null {
  const sifre = env.SITE_SIFRESI;
  if (!sifre) return null;
  if (!env.OTURUM_SIRRI) throw new Error("SITE_SIFRESI kullanılırken OTURUM_SIRRI da tanımlı olmalı.");
  return { sifre, sir: env.OTURUM_SIRRI };
}

const ozet = (sir: string, metin: string) => createHmac("sha256", sir).update(metin).digest();

/** Şifre imzaya katılır: şifre değişince eski çerezlerin hepsi geçersiz olur. */
const imza = (bitis: string, { sifre, sir }: ErisimAyari) => ozet(sir, `erisim\0${bitis}\0${sifre}`);

export const sifreDogru = (girilen: string, { sifre, sir }: ErisimAyari) =>
  timingSafeEqual(ozet(sir, girilen), ozet(sir, sifre));

export function erisimJetonu(ayar: ErisimAyari, simdi = Date.now()) {
  const bitis = String(simdi + ERISIM_SURESI_MS);
  return `${bitis}.${imza(bitis, ayar).toString("hex")}`;
}

export function erisimGecerli(jeton: string | undefined, ayar: ErisimAyari, simdi = Date.now()) {
  const parca = /^(\d{1,16})\.([0-9a-f]{64})$/u.exec(jeton ?? "");
  if (!parca || Number(parca[1]) <= simdi) return false;
  return timingSafeEqual(Buffer.from(parca[2], "hex"), imza(parca[1], ayar));
}

/** Yanlış şifre denemelerini adres başına sayar (tek sunucu süreci, bellekte). */
export function denemeSiniri(enCok = 10, pencereMs = 10 * 60 * 1000) {
  const kayitlar = new Map<string, { sayi: number; bitis: number }>();
  return {
    dolu(kim: string, simdi = Date.now()) {
      const k = kayitlar.get(kim);
      return Boolean(k && k.bitis > simdi && k.sayi >= enCok);
    },
    yanlis(kim: string, simdi = Date.now()) {
      for (const [ad, k] of kayitlar) if (k.bitis <= simdi) kayitlar.delete(ad);
      const k = kayitlar.get(kim);
      if (k) k.sayi++;
      else kayitlar.set(kim, { sayi: 1, bitis: simdi + pencereMs });
    },
  };
}
