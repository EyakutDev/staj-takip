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
  const govde = base64url(kodla.encode(JSON.stringify({ k: oturum.kullaniciId, r: oturum.rol, b: oturum.bitis })));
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
    const { k, r, b } = JSON.parse(new TextDecoder().decode(base64urlCoz(govde)));
    if (typeof k !== "string" || !ROLLER.includes(r) || typeof b !== "number" || b <= (simdi ?? Date.now())) return null;
    return { kullaniciId: k, rol: r, bitis: b };
  } catch {
    return null;
  }
}

/**
 * İmza sırrı. Demo girişte herkes her hesaba girebildiği için geliştirmede sabit bir yedek
 * kabul edilir; gerçek giriş yöntemi eklenince OTURUM_SIRRI zorunlu olmalı (bkz. .env.example).
 */
export function oturumSirri(): string {
  return process.env.OTURUM_SIRRI || "staj-takip-yerel-demo-sirri-uretimde-kullanmayin";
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
