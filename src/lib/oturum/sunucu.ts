import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Rol } from "../domain/types";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { veriDeposu } from "../veri";
import { demoGirisAcik, jetonDogrula, jetonImzala, OTURUM_CEREZI, OTURUM_SURESI_MS, oturumSirri, type Oturum } from "./jeton";

/** Çerezdeki oturum; yoksa ya da geçersizse `null`. Çalışma anı verisidir: `<Suspense>` içinde çağrılır. */
export async function oturumuOku(): Promise<Oturum | null> {
  const jeton = (await cookies()).get(OTURUM_CEREZI)?.value;
  // Süre denetimi şu anki saate bakar; ön üretimde değil istek anında çalışmalı.
  await io();
  return jetonDogrula(jeton, oturumSirri());
}

/**
 * Oturumdaki kullanıcı. Hesap artık yoksa, kapatıldıysa, rolü ya da şifresi değiştiyse, ya da
 * deneme girişi kapatıldıysa oturum geçersiz sayılır.
 * Veri erişim katmanının tek kapısı: ekranlar ve API'ler kimliği buradan alır.
 */
export async function gecerliKullanici(): Promise<OturumKullanicisi | null> {
  const oturum = await oturumuOku();
  if (!oturum) return null;
  const kullanici = await veriDeposu().kullanici(oturum.kullaniciId);
  if (!kullanici || kullanici.rol !== oturum.rol || (kullanici.surum ?? 0) !== (oturum.surum ?? 0)) return null;
  if (!oturum.demo) return kullanici;
  return demoGirisAcik() ? { ...kullanici, demo: true } : null;
}

/** Oturum çerezini yazar (giriş, şifre belirleme ve şifre değiştirme). */
export async function oturumAc(k: { id: string; rol: Rol; surum?: number }, demo = false) {
  const jeton = await jetonImzala(
    { kullaniciId: k.id, rol: k.rol, surum: k.surum, bitis: Date.now() + OTURUM_SURESI_MS, ...(demo ? { demo: true as const } : {}) },
    oturumSirri(),
  );
  (await cookies()).set(OTURUM_CEREZI, jeton, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OTURUM_SURESI_MS / 1000,
  });
}

/** Sayfalar için: oturum yoksa ya da rol tutmuyorsa giriş ekranına gönderir. */
export async function rolGerekli(...roller: Rol[]): Promise<OturumKullanicisi> {
  const kullanici = await gecerliKullanici();
  if (!kullanici || !roller.includes(kullanici.rol)) redirect("/?oturum=gerekli");
  return kullanici;
}
