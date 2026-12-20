import { revalidateTag } from "next/cache";
import { taslakOlustur } from "@/lib/basvuru/taslak";
import { TaslakHatasi, taslakGirdisiniAyikla } from "@/lib/basvuru/taslak-plani";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Öğrenci yeni dönem için taslak başvuru açar. Gövde: { firma, firmaSehir?, baslangic, cumartesi, ucretli, kendiFormu, elleBitis? } */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan kaydedilemez.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Kayıt için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  try {
    const girdi = taslakGirdisiniAyikla(await request.json().catch(() => null));
    const sonuc = await taslakOlustur(kullanici, girdi);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(sonuc, { status: 201 });
  } catch (e) {
    if (e instanceof TaslakHatasi) return hata(e.message, e.durum);
    console.error("Taslak oluşturma:", e);
    return hata("Kaydedilemedi. Tekrar dene.", 500);
  }
}
