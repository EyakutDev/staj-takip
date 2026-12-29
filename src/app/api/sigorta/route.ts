import { revalidateTag } from "next/cache";
import { GonderimHatasi, kimlikleriAyikla, sigortaListesiniGonder } from "@/lib/sigorta/gonderim";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Sigorta listesini büroya gönderir. Gövde: { basvurular: string[], elden?: true } */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan gönderim yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Gönderim için giriş yap.", 401);
  if (kullanici.rol !== "KOMISYON") return hata("Bu işlem komisyon hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Gönderim için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("Gönderilecek öğrenci listesi yok.", 400);

  try {
    const govde = (await request.json().catch(() => null)) as { basvurular?: unknown; elden?: unknown } | null;
    const sonuc = await sigortaListesiniGonder(kullanici, kimlikleriAyikla(govde?.basvurular), { elden: govde?.elden === true });
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    revalidateTag(VERI_ETIKETLERI.sigorta, { expire: 0 });
    return Response.json(sonuc, { status: 201 });
  } catch (e) {
    if (e instanceof GonderimHatasi) {
      // E-posta gidemediyse "Hata" kaydı geçmişte görünsün.
      if (e.durum === 502) revalidateTag(VERI_ETIKETLERI.sigorta, { expire: 0 });
      return hata(e.message, e.durum);
    }
    console.error("Sigorta gönderimi:", e);
    return hata("Gönderim kaydedilemedi. Tekrar dene.", 500);
  }
}
