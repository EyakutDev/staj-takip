import { komisyonAramaKayitlari } from "@/lib/domain/arama";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { basvurulariOku, firmaGruplariOku } from "@/lib/veri/okuma";

/**
 * Komisyonun üst çubuk aramasının kayıtları. Hepsi bir kez verilir, süzme tarayıcıda yapılır:
 * aranan öğrenci adları adres çubuğuna ve sunucu günlüklerine düşmez.
 */
export async function GET() {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return Response.json({ hata: "Giriş yap." }, { status: 401 });
  if (kullanici.rol !== "KOMISYON") return Response.json({ hata: "Bu arama komisyon hesabı gerektirir." }, { status: 403 });
  const [basvurular, firmalar] = await Promise.all([basvurulariOku(), firmaGruplariOku()]);
  return Response.json({ kayitlar: komisyonAramaKayitlari(basvurular, firmalar) }, { headers: { "Cache-Control": "no-store" } });
}
