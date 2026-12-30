import { komisyonaAktar, openAIYanitlayici, kaynakliYanitlayici } from "@/lib/asistan/openai-yanitlayici";
import { arsivYaniti } from "@/lib/asistan/soru-plani";
import { sohbetOku } from "@/lib/asistan/sohbet-okuma";
import { revalidateTag } from "next/cache";
import { asistanSorusunuKaydet } from "@/lib/asistan/soru-yazici";
import { SORU_UZUNLUGU, yerelYanitUret, type AsistanYaniti } from "@/lib/asistan/yanitlayici";
import type { OturumKullanicisi } from "@/lib/veri/demo-kullanicilar";
import { VERI_ETIKETLERI, asistanBaglami, kullanicininBasvurulari, raporGunu, yanitArsiviOku } from "@/lib/veri/okuma";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";

const demo = kaynakliYanitlayici();
let modelIstekleri: number[] = [];

function hata(metin: string, status: number) {
  return Response.json({ tur: "HATA", metin }, { status });
}

/** `komisyona`: öğrenci önerilen soruların hiçbirini seçmedi, soru doğrudan komisyona gider (KARARLAR 46). */
async function soruOku(request: Request): Promise<{ soru: string; komisyona: boolean }> {
  const bos = { soru: "", komisyona: false };
  const okuyucu = request.body?.getReader();
  if (!okuyucu) return bos;
  let metin = "";
  let boyut = 0;
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const { done, value } = await okuyucu.read();
      if (done) break;
      boyut += value.byteLength;
      if (boyut > 8192) {
        await okuyucu.cancel();
        return bos;
      }
      metin += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(metin + decoder.decode());
    if (!body || typeof body !== "object" || !("soru" in body) || typeof body.soru !== "string") return bos;
    return { soru: body.soru.trim(), komisyona: "komisyona" in body && body.komisyona === true };
  } catch {
    return bos;
  } finally {
    okuyucu.releaseLock();
  }
}

// Başka sekmede hesap değişmişse eski ekranın konuşmalarını yeni hesaba karıştırma.
function hesapDegisti(request: Request, kullanici: OturumKullanicisi) {
  const beklenen = request.headers.get("X-Ogrenci");
  return beklenen !== null && beklenen !== kullanici.id;
}

export async function GET(request: Request) {
  const kullanici = await gecerliKullanici();
  if (kullanici?.rol !== "OGRENCI") return hata("Öğrenci olarak giriş yap.", 401);
  if (hesapDegisti(request, kullanici)) return hata("Hesap değişti. Sayfayı yenile.", 409);
  const onceki = new URL(request.url).searchParams.get("onceki");
  if (onceki !== null && (!/^[1-9]\d{0,9}$/.test(onceki) || Number(onceki) > 2147483647)) {
    return hata("Geçersiz sayfa.", 400);
  }
  const sayfa = await sohbetOku(kullanici.id, onceki === null ? undefined : Number(onceki));
  return Response.json(sayfa, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  const { ayniKoken, yerel: yerelAdres } = demoIstegi(request);
  if (!ayniKoken) {
    return hata("Asistana bu sayfadan erişilemiyor.", 403);
  }
  const kullanici = await gecerliKullanici();
  if (kullanici?.rol !== "OGRENCI") return hata("Asistanı kullanmak için öğrenci olarak giriş yap.", 401);
  if (hesapDegisti(request, kullanici)) return hata("Hesap değişti. Sayfayı yenile.", 409);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return hata("Soru biçimi geçersiz.", 415);

  const { soru, komisyona } = await soruOku(request);
  if (!soru || soru.length > SORU_UZUNLUGU) return hata(`En fazla ${SORU_UZUNLUGU} karakterlik bir soru yaz.`, 400);

  // Kişisel tarih hesapları oturumdaki öğrencinin son başvurusuna göre yapılır.
  const basvuru = (await kullanicininBasvurulari(kullanici.id)).at(-1);
  const baglam = { ...(basvuru && asistanBaglami(basvuru)), bugun: await raporGunu() };
  if (/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/iu.test(soru) || /(?:\d[ ().-]*){10,}/u.test(soru)) {
    return hata("E-posta, telefon ve kimlik numarası gibi bilgileri çıkarıp tekrar sor.", 400);
  }

  if (komisyona) return Response.json(await listeyeYaz(kullanici, soru, komisyonaAktar()));

  const yerel = yerelYanitUret(soru, baglam) ?? arsivYaniti(soru, await yanitArsiviOku());
  if (yerel) return Response.json(await listeyeYaz(kullanici, soru, yerel));

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  // Kimlik doğrulama eklenene kadar ücretli prototip çağrısı yerel geliştirme içindir.
  if (!apiKey || !yerelAdres) return Response.json(await listeyeYaz(kullanici, soru, await demo.yanitla(soru, baglam)));

  const simdi = Date.now();
  modelIstekleri = modelIstekleri.filter((tarih) => simdi - tarih < 60_000);
  if (modelIstekleri.length >= 12) return hata("Asistan kısa sürede çok fazla istek aldı. Bir dakika sonra tekrar dene.", 429);
  modelIstekleri.push(simdi);
  const yanitlayici = openAIYanitlayici(apiKey, process.env.OPENAI_MODEL?.trim() || undefined);
  return Response.json(await listeyeYaz(kullanici, soru, await yanitlayici.yanitla(soru, baglam)));
}

/** Kayıt başarısızsa öğrenciye aktarım veya kalıcılık sözü verme. */
async function listeyeYaz(kullanici: OturumKullanicisi, soru: string, yanit: AsistanYaniti): Promise<AsistanYaniti> {
  if (!process.env.DATABASE_URL) return yanit;
  try {
    if (await asistanSorusunuKaydet(kullanici, soru, yanit)) revalidateTag(VERI_ETIKETLERI.sorular, { expire: 0 });
    return yanit;
  } catch {
    console.error("Asistan sohbeti kaydedilemedi.");
    return yanit.tur === "YETKILIYE_AKTARILDI"
      ? { tur: "HATA", metin: "Soru komisyon listesine kaydedilemedi. Biraz sonra tekrar dene." }
      : { tur: "HATA", metin: "Sohbet kaydedilemedi. Biraz sonra tekrar dene." };
  }
}
