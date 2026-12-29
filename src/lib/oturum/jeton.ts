import type { Rol } from "../domain/types";

/**
 * Oturum çerezi: imzalı ve süreli küçük bir jeton (kullanıcı, rol, bitiş). Sunucu tarafında
 * oturum tablosu yok; imza Web Crypto HMAC-SHA256 ile atılır, böylece hem proxy'de hem
 * sunucu kodunda aynı fonksiyon çalışır. Çıkışta çerez silinir.
 */
export interface Oturum {
  kullaniciId: string;
  rol: Rol;
  /** Son geçerlilik, ms. */
  bitis: number;
  /** Hesabın oturum sürümü; şifre değişince eski jetonlar düşer. Hiç değişmediyse yazılmaz. */
  surum?: number;
  /** Deneme hesabı düğmesiyle açıldı: deneme girişi kapatılınca geçersiz olur. */
  demo?: true;
}

export const OTURUM_CEREZI = "staj_oturum";
export const OTURUM_SURESI_MS = 8 * 60 * 60 * 1000;
const ROLLER: readonly Rol[] = ["OGRENCI", "KOMISYON", "BURO", "DANISMAN", "YONETICI"];

const kodla = new TextEncoder();
const base64url = (veri: Uint8Array) =>
  btoa(String.fromCharCode(...veri)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const base64urlCoz = (metin: string) =>
  Uint8Array.from(atob(metin.replace(/-/g, "+").replace(/_/g, "/")), (h) => h.charCodeAt(0));

async function anahtar(sir: string) {
  return crypto.subtle.importKey("raw", kodla.encode(sir), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function jetonImzala(oturum: Oturum, sir: string): Promise<string> {
  const govde = base64url(kodla.encode(JSON.stringify({ k: oturum.kullaniciId, r: oturum.rol, b: oturum.bitis, s: oturum.surum || undefined, d: oturum.demo ? 1 : undefined })));
  const imza = new Uint8Array(await crypto.subtle.sign("HMAC", await anahtar(sir), kodla.encode(govde)));
  return `${govde}.${base64url(imza)}`;
}

/** İmzası tutmayan, bozuk ya da süresi geçmiş jeton için `null`. */
export async function jetonDogrula(jeton: string | undefined, sir: string, simdi?: number): Promise<Oturum | null> {
  if (!jeton || jeton.length > 1024) return null;
  const [govde, imza, fazla] = jeton.split(".");
  if (!govde || !imza || fazla !== undefined) return null;
  try {
    const gecerli = await crypto.subtle.verify("HMAC", await anahtar(sir), base64urlCoz(imza), kodla.encode(govde));
    if (!gecerli) return null;
    const { k, r, b, s, d } = JSON.parse(new TextDecoder().decode(base64urlCoz(govde)));
    if (typeof k !== "string" || !ROLLER.includes(r) || typeof b !== "number" || b <= (simdi ?? Date.now())) return null;
    if (s !== undefined && !Number.isInteger(s)) return null;
    return { kullaniciId: k, rol: r, bitis: b, ...(s ? { surum: s } : {}), ...(d === 1 ? { demo: true as const } : {}) };
  } catch {
    return null;
  }
}

/**
 * İmza sırrı. Yedek sır depoda durduğu için yalnızca geliştirmede ve veritabanısız demoda
 * kullanılır: gerçek hesapların olduğu yayında onunla herkes komisyon çerezi üretebilirdi.
 */
export function oturumSirri(env: Record<string, string | undefined> = process.env): string {
  if (env.OTURUM_SIRRI) return env.OTURUM_SIRRI;
  if (env.NODE_ENV === "production" && env.DATABASE_URL) throw new Error("OTURUM_SIRRI tanımlı değil (bkz. .env.example).");
  return "staj-takip-yerel-demo-sirri-uretimde-kullanmayin";
}

/**
 * Deneme hesapları (şifresiz, tek tıkla giriş) açık mı? `DEMO_GIRIS=acik|kapali` ile seçilir.
 * Seçilmemişse geliştirmede açık, yayında kapalıdır. Veritabanı yoksa şifre de olamayacağı için açık kalır.
 */
export function demoGirisAcik(env: Record<string, string | undefined> = process.env): boolean {
  if (!env.DATABASE_URL) return true;
  if (env.DEMO_GIRIS) return env.DEMO_GIRIS === "acik";
  return env.NODE_ENV !== "production";
}

/** Girişten sonra dönülecek sayfa: yalnızca kişinin kendi panelindeki bir adres kabul edilir. */
export function donusYolu(rol: Rol, istenen: string | null | undefined): string {
  const ev = ROL_YOLU[rol] ?? "/";
  if (!istenen || !/^\/[a-z0-9\-/]{1,200}$/iu.test(istenen) || istenen.includes("//")) return ev;
  return yolunRolu(istenen) === rol ? istenen : ev;
}

/** Rolün ana sayfası ve yalnızca o rolün girebildiği yol öneki. */
export const ROL_YOLU: Partial<Record<Rol, string>> = {
  OGRENCI: "/ogrenci",
  KOMISYON: "/komisyon",
  DANISMAN: "/danisman",
};

/** Yolu hangi rolün görebileceği; korunmayan yollar için `undefined`. */
export function yolunRolu(yol: string): Rol | undefined {
  return (Object.entries(ROL_YOLU) as [Rol, string][]).find(([, onek]) => yol === onek || yol.startsWith(`${onek}/`))?.[0];
}
