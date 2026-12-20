import { revalidateTag } from "next/cache";
import { komisyonSorusunuIsle, SoruHatasi, soruIsleminiAyikla } from "@/lib/asistan/soru-yazici";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/**
 * Komisyonun soru grubuna yanıtı ya da otomatik yanıtı incelemesi.
 * Gövde: { islem: "yanitla", metin, hepsine, arsive } | { islem: "incele", metin }
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (kullanici.rol !== "KOMISYON") return hata("Bu işlem komisyon hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Yanıt kaydı için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Soru bulunamadı.", 404);

  try {
    const girdi = soruIsleminiAyikla(await request.json().catch(() => null));
    const grup = await komisyonSorusunuIsle(kullanici, id, girdi);
    revalidateTag(VERI_ETIKETLERI.sorular, { expire: 0 });
    return Response.json({ grup });
  } catch (e) {
    if (e instanceof SoruHatasi) return hata(e.message, e.durum);
    console.error("Soru yanıtı:", e);
    return hata("Yanıt kaydedilemedi. Tekrar dene.", 500);
  }
}
