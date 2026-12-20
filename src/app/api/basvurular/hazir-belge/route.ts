import { TaslakHatasi, yeniBasvuruAcilabilir, taslakGirdisiniAyikla } from "@/lib/basvuru/taslak-plani";
import { HAZIR_BELGE_ADLARI, hazirBelgeBilgisi, type HazirBelgeTuru } from "@/lib/hazir-belgeler/degerler";
import { doldurulmusEk2, doldurulmusEk3 } from "@/lib/hazir-belgeler/uretici";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { veriDeposu } from "@/lib/veri";
import { kullanicininBasvurulari } from "@/lib/veri/okuma";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

const TURLER: Record<HazirBelgeTuru, { tip: string; uret: typeof doldurulmusEk2 }> = {
  ek2: { tip: "application/pdf", uret: doldurulmusEk2 },
  ek3: { tip: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", uret: doldurulmusEk3 },
};

/**
 * Formdaki bilgilerle doldurulmuş EK-3 (Excel) ya da Ek 2 (PDF). EK-1 ile aynı kurallar:
 * yalnızca öğrenci, yalnızca taslak ya da düzeltmede; öğrenci bilgileri sunucudan gelir.
 * Üretilen belge saklanmaz.
 */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan belge hazırlanamaz.", 403);
  const tur = new URL(request.url).searchParams.get("tur");
  if (tur !== "ek2" && tur !== "ek3") return hata("Bilinmeyen belge.", 400);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("Belge indirmek için giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);

  try {
    const govde: unknown = await request.json().catch(() => null);
    if (!govde || typeof govde !== "object") return hata("Başvuru bilgileri eksik.", 400);
    const basvurular = await kullanicininBasvurulari(kullanici.id);
    const son = basvurular.at(-1);
    const yeni = yeniBasvuruAcilabilir(basvurular.map((b) => b.durum));
    if (process.env.DATABASE_URL && !yeni && son?.durum !== "TASLAK" && son?.durum !== "DUZELTME_BEKLIYOR") {
      return hata("Bu başvuru aşamasında yeni belge hazırlanamaz.", 409);
    }
    const firma = process.env.DATABASE_URL && son?.durum === "DUZELTME_BEKLIYOR" ? { firma: son.firma } : {};
    const girdi = taslakGirdisiniAyikla({ ...govde, ...firma, kendiFormu: false });
    if (tur === "ek2" && !girdi.ucretli) return hata("Ek 2 yalnızca ücretli stajda gerekir.", 400);
    const ogrenci = son?.ogrenci ?? await veriDeposu().ogrenci(kullanici.id);
    if (!ogrenci) return hata("Öğrenci profili bulunamadı.", 404);
    const dosya = await TURLER[tur].uret(hazirBelgeBilgisi(ogrenci, girdi));
    return new Response(new Uint8Array(dosya), {
      headers: {
        "Content-Type": TURLER[tur].tip,
        "Content-Disposition": `attachment; filename="${HAZIR_BELGE_ADLARI[tur]}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof TaslakHatasi) return hata(e.message, e.durum);
    return hata("Belge hazırlanamadı. Tekrar dene.", 500);
  }
}
