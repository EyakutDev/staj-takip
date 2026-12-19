import { openAIYanitlayici, kaynakliYanitlayici } from "@/lib/asistan/openai-yanitlayici";
import { SORU_UZUNLUGU, yerelYanitUret } from "@/lib/asistan/yanitlayici";
import { asistanBaglami, basvurulariOku } from "@/lib/veri/okuma";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";

const demo = kaynakliYanitlayici();
let modelIstekleri: number[] = [];

function hata(metin: string, status: number) {
  return Response.json({ tur: "HATA", metin }, { status });
}

async function soruOku(request: Request): Promise<string> {
  const okuyucu = request.body?.getReader();
  if (!okuyucu) return "";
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
        return "";
      }
      metin += decoder.decode(value, { stream: true });
    }
    const body: unknown = JSON.parse(metin + decoder.decode());
    return body && typeof body === "object" && "soru" in body && typeof body.soru === "string" ? body.soru.trim() : "";
  } catch {
    return "";
  } finally {
    okuyucu.releaseLock();
  }
}

export async function POST(request: Request) {
  const { ayniKoken, yerel: yerelAdres } = demoIstegi(request);
  if (!ayniKoken) {
    return hata("Asistana bu sayfadan erişilemiyor.", 403);
  }
  const kullanici = await gecerliKullanici();
  if (kullanici?.rol !== "OGRENCI") return hata("Asistanı kullanmak için öğrenci olarak giriş yap.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return hata("Soru biçimi geçersiz.", 415);

  const soru = await soruOku(request);
  if (!soru || soru.length > SORU_UZUNLUGU) return hata(`En fazla ${SORU_UZUNLUGU} karakterlik bir soru yaz.`, 400);

  // Kişisel tarih hesapları oturumdaki öğrencinin son başvurusuna göre yapılır.
  const basvuru = (await basvurulariOku()).filter((b) => b.ogrenci.id === kullanici.id).at(-1);
  const baglam = basvuru ? asistanBaglami(basvuru) : undefined;
  const yerel = yerelYanitUret(soru, baglam);
  if (yerel) return Response.json(yerel);
  if (/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/iu.test(soru) || /(?:\d[ ().-]*){10,}/u.test(soru)) {
    return hata("E-posta, telefon ve kimlik numarası gibi bilgileri çıkarıp tekrar sor.", 400);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  // Kimlik doğrulama eklenene kadar ücretli prototip çağrısı yerel geliştirme içindir.
  if (!apiKey || !yerelAdres) return Response.json(await demo.yanitla(soru, baglam));

  const simdi = Date.now();
  modelIstekleri = modelIstekleri.filter((tarih) => simdi - tarih < 60_000);
  if (modelIstekleri.length >= 12) return hata("Asistan kısa sürede çok fazla istek aldı. Bir dakika sonra tekrar dene.", 429);
  modelIstekleri.push(simdi);
  const yanitlayici = openAIYanitlayici(apiKey, process.env.OPENAI_MODEL?.trim() || undefined);
  return Response.json(await yanitlayici.yanitla(soru, baglam));
}
