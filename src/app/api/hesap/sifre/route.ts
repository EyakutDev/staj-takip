import { denemeSiniri } from "@/lib/oturum/erisim";
import { sifreOzetle, sifreUyuyor } from "@/lib/oturum/sifre";
import { sifreHatasi } from "@/lib/oturum/sifre-kurali";
import { gecerliKullanici, oturumAc } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number, alan?: "eski" | "yeni") => Response.json({ hata: mesaj, alan }, { status, headers: { "Cache-Control": "no-store" } });
const sinir = denemeSiniri(8);

/** Şifre değiştirir. Öteki cihazlardaki oturumlar kapanır, bu oturum sürer. Gövde: { eski, yeni } */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Oturumun kapandı. Yeniden giriş yap.", 401);
  if (!process.env.DATABASE_URL) return hata("Şifre için veritabanı gerekli.", 503);
  if (sinir.dolu(kullanici.id)) return hata("Çok fazla yanlış deneme oldu. 10 dakika sonra yeniden dene.", 429);
  const g = (await request.json().catch(() => null)) as { eski?: unknown; yeni?: unknown } | null;
  if (typeof g?.eski !== "string" || typeof g.yeni !== "string") return hata("Şimdiki ve yeni şifreni yaz.", 400);

  const db = prismaIstemcisi();
  const k = await db.kullanici.findUniqueOrThrow({ where: { id: kullanici.id }, select: { eposta: true, numara: true, sifreOzeti: true, oturumSurumu: true } });
  if (!k.sifreOzeti) return hata("Bu hesabın henüz şifresi yok. Giriş ekranındaki “İlk kez giriyorum” ile belirlenir.", 409);
  if (!(await sifreUyuyor(g.eski, k.sifreOzeti))) {
    sinir.yanlis(kullanici.id);
    return hata("Şimdiki şifren yanlış.", 400, "eski");
  }
  const kural = g.yeni === g.eski ? "Yeni şifren eskisiyle aynı." : sifreHatasi(g.yeni, [k.eposta, k.numara]);
  if (kural) return hata(kural, 400, "yeni");
  // Sürüm koşulu: aynı anda iki değişiklik gelirse yalnızca biri yazılır.
  const { count } = await db.kullanici.updateMany({
    where: { id: kullanici.id, oturumSurumu: k.oturumSurumu },
    data: { sifreOzeti: await sifreOzetle(g.yeni), oturumSurumu: k.oturumSurumu + 1 },
  });
  if (!count) return hata("Şifren az önce değişti. Yeniden giriş yap.", 409);
  await db.sifreBaglantisi.deleteMany({ where: { kullaniciId: kullanici.id } });
  await oturumAc({ id: kullanici.id, rol: kullanici.rol, surum: k.oturumSurumu + 1 }, kullanici.demo);
  return Response.json({ tamam: true }, { headers: { "Cache-Control": "no-store" } });
}
