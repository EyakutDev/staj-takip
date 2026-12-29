import { after } from "next/server";
import { epostaGonder, epostaHazir } from "@/lib/eposta/gonderici";
import { uygulamaAdresi } from "@/lib/eposta/bildirim-epostasi";
import { sifreEpostasi } from "@/lib/eposta/sifre-epostasi";
import { epostaBicimiGecerli } from "@/lib/domain/bicim";
import { baglantiUret } from "@/lib/oturum/baglanti";
import { baglantiSiniri, istekAdresi, kimlikKosulu, seslenis } from "@/lib/oturum/giris";
import { ROL_YOLU } from "@/lib/oturum/jeton";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status, headers: { "Cache-Control": "no-store" } });

/**
 * "İlk kez giriyorum" ve "Şifremi unuttum": e-postaya tek kullanımlık şifre bağlantısı gönderir.
 * Yanıt, adres kayıtlı olsun olmasın aynıdır ve gönderim yanıttan sonra yapılır; kimin kayıtlı
 * olduğu buradan anlaşılmaz. E-posta sunucusu yanıt vermiyorsa bu herkese açıkça söylenir.
 */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan istenemez.", 403);
  const govde: unknown = await request.json().catch(() => null);
  const eposta = String((govde as { eposta?: unknown } | null)?.eposta ?? "").trim();
  if (eposta.length > 200 || !epostaBicimiGecerli(eposta)) return hata("E-postanı tam yaz, örneğin ad.soyad@ogr.ornek.edu.tr", 400);
  if (!process.env.DATABASE_URL) return hata("Bu denemede veritabanı yok; deneme hesaplarından biriyle girebilirsin.", 503);

  const adres = istekAdresi(request);
  const anahtar = eposta.toLowerCase();
  if (baglantiSiniri.adres.dolu(adres) || baglantiSiniri.hesap.dolu(anahtar)) {
    return hata("Kısa sürede çok fazla bağlantı istendi. 10 dakika sonra yeniden dene.", 429);
  }
  if (!(await epostaHazir())) {
    return hata("Şu an e-posta gönderemiyoruz. Staj komisyonu sana şifre bağlantısını elden de verebilir.", 503);
  }
  baglantiSiniri.adres.yanlis(adres);
  baglantiSiniri.hesap.yanlis(anahtar);

  after(async () => {
    try {
      const db = prismaIstemcisi();
      const k = await db.kullanici.findFirst({ where: { ...kimlikKosulu(eposta), etkin: true }, select: { id: true, ad: true, soyad: true, eposta: true, rol: true } });
      if (!k || !ROL_YOLU[k.rol]) return;
      const baglanti = await baglantiUret(db, k.id, "istek", uygulamaAdresi());
      await epostaGonder(sifreEpostasi({ ad: seslenis(k), eposta: k.eposta }, baglanti, "istek"));
    } catch (e) {
      console.error("Şifre bağlantısı gönderilemedi:", e);
    }
  });
  return Response.json({ tamam: true }, { headers: { "Cache-Control": "no-store" } });
}
