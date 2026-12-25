import { cookies } from "next/headers";
import { denemeSiniri, ERISIM_CEREZI, ERISIM_SURESI_MS, erisimAyari, erisimJetonu, sifreDogru } from "@/lib/oturum/erisim";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";

const sinir = denemeSiniri();
const git = (adres: string) => new Response(null, { status: 303, headers: { Location: adres } });

/** Erişim şifresi formu. Düz form gönderimi: JavaScript yüklenmeden de çalışır. */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return new Response("Şifre bu sayfadan gönderilemez.", { status: 403 });
  const ayar = erisimAyari();
  if (!ayar) return git("/");
  if (Number(request.headers.get("content-length") ?? Infinity) > 4096) return git("/erisim?hata=yanlis");

  // Yayında öndeki Caddy, ziyaretçinin gerçek adresini son sıraya yazar.
  const kim = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "bilinmiyor";
  if (sinir.dolu(kim)) return git("/erisim?hata=cok");
  const sifre = (await request.formData().catch(() => undefined))?.get("sifre");
  if (typeof sifre !== "string" || !sifreDogru(sifre, ayar)) {
    sinir.yanlis(kim);
    return git("/erisim?hata=yanlis");
  }

  (await cookies()).set(ERISIM_CEREZI, erisimJetonu(ayar), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: ERISIM_SURESI_MS / 1000,
  });
  return git("/");
}
