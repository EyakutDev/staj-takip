import { revalidateTag } from "next/cache";
import { notIsaretiniKaydet } from "@/lib/danisman/not-girisi";
import { NotHatasi, notGirdisiniAyikla } from "@/lib/danisman/not-plani";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Danışmanın OBS not girişi işareti. Gövde: { girildi: boolean } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (kullanici.rol !== "DANISMAN") return hata("Bu işlem danışman hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("İşaret için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);

  try {
    const girildi = notGirdisiniAyikla(await request.json().catch(() => null));
    const sonuc = await notIsaretiniKaydet(kullanici, id, girildi);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(sonuc);
  } catch (e) {
    if (e instanceof NotHatasi) return hata(e.message, e.durum);
    console.error("Not işareti:", e);
    return hata("Kaydedilemedi. Tekrar dene.", 500);
  }
}
