"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jetonImzala, OTURUM_CEREZI, OTURUM_SURESI_MS, oturumSirri, ROL_YOLU } from "@/lib/oturum/jeton";
import { veriDeposu } from "@/lib/veri";
import { GIRIS_HESAPLARI } from "@/lib/veri/demo-kullanicilar";

/**
 * Demo girişi: listedeki sentetik hesaplardan biriyle oturum açar. VARSAYIM: gerçek giriş
 * yöntemi (üniversite e-postası, LDAP, e-Devlet) kuruma sorulacak; yalnızca bu fonksiyon değişir.
 */
export async function girisYap(form: FormData) {
  const id = String(form.get("hesap") ?? "");
  const kullanici = (GIRIS_HESAPLARI as readonly string[]).includes(id) ? await veriDeposu().kullanici(id) : undefined;
  const hedef = kullanici && ROL_YOLU[kullanici.rol];
  if (!kullanici || !hedef) redirect("/?oturum=gecersiz");

  const jeton = await jetonImzala({ kullaniciId: kullanici.id, rol: kullanici.rol, bitis: Date.now() + OTURUM_SURESI_MS }, oturumSirri());
  (await cookies()).set(OTURUM_CEREZI, jeton, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: OTURUM_SURESI_MS / 1000,
  });
  redirect(hedef);
}

export async function cikisYap() {
  (await cookies()).delete(OTURUM_CEREZI);
  redirect("/");
}
