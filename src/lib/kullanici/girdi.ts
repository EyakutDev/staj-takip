import { adSoyadGecerli, epostaBicimiGecerli, ogrenciNoGecerli } from "../domain/bicim";

/** Komisyonun açabildiği hesap türleri. */
export const HESAP_ROLLERI = ["OGRENCI", "DANISMAN", "KOMISYON"] as const;
export type HesapRolu = (typeof HESAP_ROLLERI)[number];
export const ROL_ETIKETI: Record<HesapRolu, string> = { OGRENCI: "Öğrenci", DANISMAN: "Danışman", KOMISYON: "Komisyon" };

/** Bir seferde eklenebilecek en fazla kişi (Excel satırı). */
export const EN_COK_KISI = 500;

export interface KisiGirdisi {
  rol: HesapRolu;
  unvan: string;
  ad: string;
  soyad: string;
  eposta: string;
  numara: string;
  /** Danışmanın kimliği, e-postası ya da adı; boş olabilir. */
  danisman: string;
}

export class KullaniciHatasi extends Error {
  constructor(mesaj: string, readonly durum = 400) {
    super(mesaj);
  }
}

const metin = (d: unknown, enCok = 200) => (typeof d === "string" ? d.normalize("NFC").replace(/\s+/g, " ").trim().slice(0, enCok + 1) : "");

/** İstekten gelen kişiyi sadeleştirir: boşluklar, küçük harfli e-posta, boşluksuz numara. */
export function kisiAyikla(ham: unknown): KisiGirdisi {
  const h = (ham && typeof ham === "object" ? ham : {}) as Record<string, unknown>;
  const rol = HESAP_ROLLERI.find((r) => r === h.rol);
  if (!rol) throw new KullaniciHatasi("Görev geçersiz.");
  return {
    rol,
    unvan: rol === "OGRENCI" ? "" : metin(h.unvan, 40),
    ad: metin(h.ad, 60),
    soyad: metin(h.soyad, 60),
    eposta: metin(h.eposta).toLowerCase(),
    numara: rol === "OGRENCI" ? metin(h.numara, 40).replace(/\s/g, "") : "",
    danisman: rol === "OGRENCI" ? metin(h.danisman) : "",
  };
}

/** Kişinin kendi alanlarındaki sorunlar (başka kayıtlarla çakışma ayrıca bakılır). */
export function kisiSorunlari(k: KisiGirdisi, buYil: number): string[] {
  const s: string[] = [];
  if (!k.ad || !k.soyad) s.push("Ad ve soyad gerekli.");
  else if (k.ad.length > 60 || k.soyad.length > 60 || !adSoyadGecerli(`${k.ad} ${k.soyad}`, { yetkili: k.rol !== "OGRENCI" })) s.push("Ad ya da soyad geçersiz.");
  if (!k.eposta) s.push("E-posta gerekli.");
  else if (k.eposta.length > 200 || !epostaBicimiGecerli(k.eposta)) s.push("E-posta geçersiz.");
  if (k.unvan.length > 40) s.push("Unvan çok uzun.");
  if (k.rol === "OGRENCI") {
    if (!k.numara) s.push("Öğrenci numarası gerekli.");
    else if (!ogrenciNoGecerli(k.numara, buYil)) s.push("Öğrenci numarası bölümün düzenine uymuyor: giriş yılı, 13709 ve 3 hane; ör. 202313709012.");
  }
  return s;
}

/** Aynı istekte iki kez geçen e-posta ya da numara. Dizin → sorun. */
export function tekrarlar(kisiler: KisiGirdisi[]) {
  const sorunlar = new Map<number, string>();
  for (const [alan, ad] of [["eposta", "E-posta"], ["numara", "Numara"]] as const) {
    const ilk = new Map<string, number>();
    kisiler.forEach((k, i) => {
      if (!k[alan]) return;
      if (ilk.has(k[alan])) sorunlar.set(i, `${ad} listede iki kez var.`);
      else ilk.set(k[alan], i);
    });
  }
  return sorunlar;
}

/** Karşılaştırma için: küçük harf, Türkçe harfler ve noktalama sade. "Dr. Öğr. Üyesi A. Demir" → "drogruyesiademir" */
export const sade = (d: string) =>
  d.toLocaleLowerCase("tr").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]/g, "");

export interface DanismanAdayi { id: string; ad: string; eposta: string }

/** Danışmanı kimlik, e-posta ya da adıyla bulur; ad unvansız da yazılabilir. Birden çok kişi uyuyorsa bulunamaz. */
export function danismanBul(yazilan: string, adaylar: (DanismanAdayi & { unvansiz: string })[]) {
  const kesin = adaylar.find((a) => a.id === yazilan || a.eposta.toLowerCase() === yazilan.toLowerCase());
  if (kesin) return kesin;
  const s = sade(yazilan);
  const uyan = s ? adaylar.filter((a) => sade(a.ad) === s || sade(a.unvansiz) === s) : [];
  return uyan.length === 1 ? uyan[0] : undefined;
}
