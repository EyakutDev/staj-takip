import { revalidateTag } from "next/cache";
import { stajAdiminiUygula } from "@/lib/basvuru/staj-asamasi";
import { StajAsamasiHatasi, stajAdiminiAyikla } from "@/lib/basvuru/staj-asamasi-plani";
import { DEMO_BUGUN } from "@/lib/mock-data";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Öğrencinin staj aşaması adımı. Gövde: { adim: "staj-baslat" | "defter-teslim" } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Bu işlem için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);

  try {
    const adim = stajAdiminiAyikla(await request.json().catch(() => null));
    const sonuc = await stajAdiminiUygula(kullanici, id, adim, DEMO_BUGUN);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(sonuc);
  } catch (e) {
    if (e instanceof StajAsamasiHatasi) return hata(e.message, e.durum);
    console.error("Staj aşaması:", e);
    return hata("İşlem yapılamadı. Tekrar dene.", 500);
  }
}
