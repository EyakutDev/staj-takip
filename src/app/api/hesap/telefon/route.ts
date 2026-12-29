import { telefonBicimiGecerli, telefonSadelestir } from "@/lib/domain/bicim";
import { adlariTazele } from "@/lib/kullanici/istek";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

/** Öğrenci kendi cep telefonunu yazar; staj belgelerine bu numara basılır. Gövde: { telefon } */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Oturumun kapandı. Yeniden giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Telefonu yalnızca öğrenci yazar.", 403);
  if (!process.env.DATABASE_URL) return hata("Kaydetmek için veritabanı gerekli.", 503);
  const g = (await request.json().catch(() => null)) as { telefon?: unknown } | null;
  const yazilan = typeof g?.telefon === "string" ? g.telefon.trim() : "";
  if (yazilan.length > 30 || !telefonBicimiGecerli(yazilan)) return hata("Cep telefonunu 05 ile başlayarak yaz, ör. 0500 000 00 00.", 400);
  const n = telefonSadelestir(yazilan);
  const telefon = `0${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6, 8)} ${n.slice(8)}`;
  await prismaIstemcisi().kullanici.update({ where: { id: kullanici.id }, data: { telefon } });
  adlariTazele();
  return Response.json({ telefon });
}
