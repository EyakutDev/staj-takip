import { defterDosyasi, gunlugeYaz } from "@/lib/gunluk/kayit";
import { gunlukAyikla, GunlukHatasi } from "@/lib/gunluk/plan";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";
import { raporGunu } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Günlükten hazırlanan staj defteri (Word, bölüm şablonu); yalnızca başvurunun sahibi indirir. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return new Response("Oturum gerekli.", { status: 401 });
  if (kullanici.rol !== "OGRENCI") return new Response("Erişim yok.", { status: 403 });
  if (!process.env.DATABASE_URL) return new Response("Defter için PostgreSQL bağlantısı gerekli.", { status: 503 });
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return new Response("Başvuru bulunamadı.", { status: 404 });
  try {
    const belge = await defterDosyasi(kullanici, id);
    return new Response(new Uint8Array(belge), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Length": String(belge.byteLength),
        "Content-Disposition": 'attachment; filename="staj-defteri.docx"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof GunlukHatasi) return new Response(e.message, { status: e.durum });
    throw e;
  }
}

/**
 * Öğrencinin bir güne ait günlük notu. Gövde: { gun: "2027-07-05", metin }. Kişisel nottur:
 * işlem kaydı ve bildirim yazılmaz, ortak önbellek tazelenmez.
 */
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Oturumun kapanmış. Yeniden giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Bu işlem için PostgreSQL bağlantısı gerekli.", 503);
  if (!govdeVar(request)) return hata("İstek boş.", 400);
  const { id } = await params;
  if (!/^[a-z0-9-]{1,80}$/iu.test(id)) return hata("Başvuru bulunamadı.", 404);

  try {
    await gunlugeYaz(kullanici, id, gunlukAyikla(await request.json().catch(() => null)), await raporGunu());
    return Response.json({ kaydedildi: true });
  } catch (e) {
    if (e instanceof GunlukHatasi) return hata(e.message, e.durum);
    // Not metni günlüğe (loga) düşmesin diye yalnızca hata türü yazılır.
    console.error("Staj günlüğü kaydedilemedi:", e instanceof Error ? e.name : "bilinmeyen hata");
    return hata("Kaydedilemedi. Tekrar dene.", 500);
  }
}
