import { revalidateTag } from "next/cache";
import { komisyonKarariniKaydet } from "@/lib/komisyon/karar";
import { KararHatasi, kararGirdisiniAyikla } from "@/lib/komisyon/karar-plani";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Komisyon kararı. Gövde: { tur: "onay" | "duzeltme", gerekce?, kararlar: { "belgeId:kod": "SAYILIR" | ... } } */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan karar verilemez.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Karar için giriş yap.", 401);
  if (kullanici.rol !== "KOMISYON") return hata("Bu işlem komisyon hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Kararı kaydetmek için PostgreSQL bağlantısı gerekli.", 503);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,64}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);
  if (!govdeVar(request)) return hata("Karar bilgisi yok.", 400);

  try {
    const girdi = kararGirdisiniAyikla(await request.json().catch(() => null));
    const sonuc = await komisyonKarariniKaydet(kullanici, id, girdi);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(sonuc, { status: 200 });
  } catch (e) {
    if (e instanceof KararHatasi) return hata(e.message, e.durum);
    console.error("Komisyon kararı:", e);
    return hata("Karar kaydedilemedi. Tekrar dene.", 500);
  }
}
