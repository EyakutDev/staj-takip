import { revalidateTag } from "next/cache";
import { basvuruyuGonder } from "@/lib/basvuru/gonderim";
import { GonderimHatasi, gonderimGirdisiniAyikla } from "@/lib/basvuru/gonderim-plani";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Öğrenci başvurusunu komisyona gönderir. Gövde: { baslangic, cumartesi, ucretli, kendiFormu, elleBitis?, aciklama? } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan gönderilemez.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Gönderim için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);

  try {
    const girdi = gonderimGirdisiniAyikla(await request.json().catch(() => null));
    // Ön kontroldeki "bugün" sayfanınkiyle aynı olmalı (demo takvimi).
    const sonuc = await basvuruyuGonder(kullanici, id, girdi, DEMO_BUGUN);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(sonuc);
  } catch (e) {
    if (e instanceof GonderimHatasi) return hata(e.message, e.durum);
    console.error("Başvuru gönderimi:", e);
    return hata("Gönderilemedi. Tekrar dene.", 500);
  }
}
