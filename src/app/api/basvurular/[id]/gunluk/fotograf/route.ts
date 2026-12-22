import { fotografEkle } from "@/lib/gunluk/kayit";
import { GUNLUK_FOTO_BAYT, GunlukHatasi } from "@/lib/gunluk/plan";
import { BelgeHatasi } from "@/lib/belgeler/dogrulama";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { raporGunu } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Günlüğe fotoğraf: gövde küçültülmüş JPEG'in kendisi, ?gun=2027-07-05. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Oturumun kapanmış. Yeniden giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Bu işlem için PostgreSQL bağlantısı gerekli.", 503);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);
  const gun = new URL(request.url).searchParams.get("gun") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(gun)) return hata("Gün gerekli.", 400);

  try {
    const veri = await govdeyiOku(request);
    return Response.json(await fotografEkle(kullanici, id, gun, veri, await raporGunu()), { status: 201 });
  } catch (e) {
    if (e instanceof GunlukHatasi || e instanceof BelgeHatasi) return hata(e.message, e.durum);
    console.error("Günlük fotoğrafı eklenemedi:", e instanceof Error ? e.name : "bilinmeyen hata");
    return hata("Fotoğraf eklenemedi. Tekrar dene.", 500);
  }
}

async function govdeyiOku(request: Request) {
  const sinir = GUNLUK_FOTO_BAYT;
  const buyuk = () => new GunlukHatasi("Fotoğraf çok büyük.", 413);
  if (Number(request.headers.get("content-length")) > sinir) throw buyuk();
  const okuyucu = request.body?.getReader();
  if (!okuyucu) throw new GunlukHatasi("Fotoğraf seç.", 400);
  const parcalar: Uint8Array[] = [];
  let toplam = 0;
  try {
    for (;;) {
      const { value, done } = await okuyucu.read();
      if (done) break;
      toplam += value.byteLength;
      if (toplam > sinir) {
        await okuyucu.cancel().catch(() => undefined);
        throw buyuk();
      }
      parcalar.push(value);
    }
  } finally {
    okuyucu.releaseLock();
  }
  if (!toplam) throw new GunlukHatasi("Fotoğraf boş.", 400);
  return Buffer.concat(parcalar, toplam);
}
