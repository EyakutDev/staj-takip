import { oturumAc } from "@/lib/oturum/sunucu";
import { girisDene, istekAdresi, seslenis } from "@/lib/oturum/giris";
import { GIRIS_HATALARI, type GirisHatasi } from "@/lib/oturum/giris-hatalari";
import { demoGirisAcik, donusYolu } from "@/lib/oturum/jeton";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { veriDeposu } from "@/lib/veri";
import { demoKullanicilar, GIRIS_HESAPLARI } from "@/lib/veri/demo-kullanicilar";

const git = (adres: string) => new Response(null, { status: 303, headers: { Location: adres, "Cache-Control": "no-store" } });

/** Adres çubuğuna /giris yazan giriş ekranını görür. */
export const GET = () => git("/");

/**
 * Giriş: numara ya da e-posta ve şifre, ya da (açıksa) bir deneme hesabı. Ekran JSON ister ve
 * imza ile kaşeyi oynatır; JavaScript yüklenmediyse aynı form düz gönderilir ve sayfa yönlenir.
 */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return new Response("Giriş bu sayfadan yapılamaz.", { status: 403 });
  const json = request.headers.get("accept")?.includes("application/json") ?? false;
  const hata = (neden: GirisHatasi, status: number) =>
    json ? Response.json({ neden, hata: GIRIS_HATALARI[neden] }, { status, headers: { "Cache-Control": "no-store" } }) : git(`/?hata=${neden}`);
  const tamam = (hedef: string, ad: string) =>
    json ? Response.json({ hedef, ad }, { headers: { "Cache-Control": "no-store" } }) : git(hedef);

  if (Number(request.headers.get("content-length") ?? Infinity) > 8192) return hata("bos", 413);
  const form = await request.formData().catch(() => undefined);
  const al = (ad: string) => {
    const d = form?.get(ad);
    return typeof d === "string" ? d : "";
  };
  const donus = al("donus");

  const hesap = al("hesap");
  if (hesap) {
    if (!demoGirisAcik() || !(GIRIS_HESAPLARI as readonly string[]).includes(hesap)) return hata("demo", 403);
    const k = await veriDeposu().kullanici(hesap);
    const kisi = demoKullanicilar.find((d) => d.id === hesap);
    if (!k || !kisi) return hata("demo", 403);
    await oturumAc(k, true);
    return tamam(donusYolu(k.rol, donus), seslenis(kisi));
  }

  const kimlik = al("kimlik");
  const sifre = al("sifre");
  if (!kimlik.trim() || !sifre) return hata("bos", 400);
  if (!process.env.DATABASE_URL || kimlik.length > 200) return hata("yanlis", 401);
  const sonuc = await girisDene(kimlik, sifre, istekAdresi(request));
  if ("neden" in sonuc) return hata(sonuc.neden, sonuc.neden === "cok" ? 429 : 401);
  await oturumAc(sonuc.kisi);
  return tamam(donusYolu(sonuc.kisi.rol, donus), sonuc.kisi.ad);
}
