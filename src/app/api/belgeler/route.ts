import { revalidateTag } from "next/cache";
import { belgeYuklenebilirMi, yuklenebilenTur } from "@/lib/belgeler/dosya";
import { BelgeHatasi, dosyaAdiniDogrula, dosyaSayfaSayisi, yuklenenDosyayiOku } from "@/lib/belgeler/dogrulama";
import { belgeyiKaydet } from "@/lib/belgeler/prisma-belgeler";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "@/lib/veri/okuma";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan belge yüklenemez.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Belge yüklemek için giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);
  if (!process.env.DATABASE_URL) return hata("Dosya yükleme için PostgreSQL bağlantısı gerekli.", 503);

  const { searchParams } = new URL(request.url);
  const basvuruId = searchParams.get("basvuru") ?? "";
  const tur = searchParams.get("tur");
  if (!/^[a-z0-9-]{1,64}$/iu.test(basvuruId) || !yuklenebilenTur(tur)) {
    return hata("Geçerli bir başvuru ve belge türü seç.", 400);
  }

  try {
    const basvuru = await prismaIstemcisi().basvuru.findFirst({
      where: { id: basvuruId, ogrenciId: kullanici.id }, select: { durum: true },
    });
    if (!basvuru) return hata("Başvuru bulunamadı.", 404);
    if (!belgeYuklenebilirMi(basvuru.durum, tur)) return hata("Bu aşamada bu belge yüklenemez.", 409);
    const ad = dosyaAdiniDogrula(request.headers.get("x-dosya-adi"), tur);
    const dosya = await yuklenenDosyayiOku(request, tur);
    const sayfaSayisi = await dosyaSayfaSayisi(dosya, tur);
    const kayit = await belgeyiKaydet(kullanici, basvuruId, tur, ad, dosya, sayfaSayisi);
    revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });
    return Response.json(kayit, { status: 201 });
  } catch (e) {
    if (e instanceof BelgeHatasi) return hata(e.message, e.durum);
    return hata("Dosya kaydedilemedi. Tekrar dene.", 500);
  }
}
