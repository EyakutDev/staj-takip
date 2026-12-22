import { fotografDosyasi, fotografSil } from "@/lib/gunluk/kayit";
import { GunlukHatasi } from "@/lib/gunluk/plan";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";

type Parametre = { params: Promise<{ id: string; fotoId: string }> };
const GECERLI = (id: string, fotoId: string) => /^[a-z0-9-]{1,80}$/iu.test(id) && /^[0-9a-f-]{36}$/iu.test(fotoId);

/** Fotoğrafın kendisi; yalnızca başvurunun sahibine. */
export async function GET(_: Request, { params }: Parametre) {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return new Response("Oturum gerekli.", { status: 401 });
  if (kullanici.rol !== "OGRENCI") return new Response("Erişim yok.", { status: 403 });
  const { id, fotoId } = await params;
  const yok = () => new Response("Fotoğraf bulunamadı.", { status: 404 });
  if (!process.env.DATABASE_URL || !GECERLI(id, fotoId)) return yok();
  const dosya = await fotografDosyasi(kullanici, id, fotoId);
  if (!dosya) return yok();
  return new Response(new Uint8Array(dosya), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Length": String(dosya.byteLength),
      "Cache-Control": "private, max-age=3600",
      "Cross-Origin-Resource-Policy": "same-origin",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function DELETE(request: Request, { params }: Parametre) {
  const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Oturumun kapanmış. Yeniden giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Bu işlem için PostgreSQL bağlantısı gerekli.", 503);
  const { id, fotoId } = await params;
  if (!GECERLI(id, fotoId)) return hata("Fotoğraf bulunamadı.", 404);
  try {
    await fotografSil(kullanici, id, fotoId);
    return Response.json({ silindi: true });
  } catch (e) {
    if (e instanceof GunlukHatasi) return hata(e.message, e.durum);
    throw e;
  }
}
