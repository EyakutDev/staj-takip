import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { veriDeposu } from "@/lib/veri";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Zilde gösterilecek en fazla bildirim. */
const EN_FAZLA = 20;

/** Oturumdaki kullanıcının son bildirimleri ve okunmamış sayısı. */
export async function GET() {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  const hepsi = await veriDeposu().bildirimler(kullanici.id);
  return Response.json(
    { bildirimler: hepsi.slice(0, EN_FAZLA), okunmamis: hepsi.filter((b) => !b.okundu).length },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/** Kullanıcının bütün bildirimlerini okundu yapar (zil açılınca). Veritabanı yoksa bir şey yapmaz. */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Giriş yap.", 401);
  if (!process.env.DATABASE_URL) return Response.json({ guncellenen: 0 });
  const { count } = await prismaIstemcisi().bildirim.updateMany({
    where: { kullaniciId: kullanici.id, okundu: false },
    data: { okundu: true },
  });
  return Response.json({ guncellenen: count });
}
