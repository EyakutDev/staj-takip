import "server-only";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Rol } from "../domain/types";
import type { OturumKullanicisi } from "../veri/demo-kullanicilar";
import { veriDeposu } from "../veri";
import { jetonDogrula, OTURUM_CEREZI, oturumSirri, type Oturum } from "./jeton";

/** Çerezdeki oturum; yoksa ya da geçersizse `null`. Çalışma anı verisidir: `<Suspense>` içinde çağrılır. */
export async function oturumuOku(): Promise<Oturum | null> {
  const jeton = (await cookies()).get(OTURUM_CEREZI)?.value;
  // Süre denetimi şu anki saate bakar; ön üretimde değil istek anında çalışmalı.
  await io();
  return jetonDogrula(jeton, oturumSirri());
}

/**
 * Oturumdaki kullanıcı. Hesap artık yoksa ya da rolü değiştiyse oturum geçersiz sayılır.
 * Veri erişim katmanının tek kapısı: ekranlar ve API'ler kimliği buradan alır.
 */
export async function gecerliKullanici(): Promise<OturumKullanicisi | null> {
  const oturum = await oturumuOku();
  if (!oturum) return null;
  const kullanici = await veriDeposu().kullanici(oturum.kullaniciId);
  return kullanici && kullanici.rol === oturum.rol ? kullanici : null;
}

/** Sayfalar için: oturum yoksa ya da rol tutmuyorsa giriş ekranına gönderir. */
export async function rolGerekli(...roller: Rol[]): Promise<OturumKullanicisi> {
  const kullanici = await gecerliKullanici();
  if (!kullanici || !roller.includes(kullanici.rol)) redirect("/?oturum=gerekli");
  return kullanici;
}
