import { openAIYanitlayici, kaynakliYanitlayici } from "@/lib/asistan/openai-yanitlayici";
import { SORU_UZUNLUGU, yerelYanitUret } from "@/lib/asistan/yanitlayici";
import { demoAsistanBaglami as baglam } from "@/lib/mock-data";

const demo = kaynakliYanitlayici();
const YEREL_ADRES = /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/iu;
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
  const host = request.headers.get("host") ?? new URL(request.url).host;
  const origin = request.headers.get("origin");
  const gezinme = request.headers.get("sec-fetch-site");
  const ayniKoken = !origin || origin === `http://${host}` || origin === `https://${host}` || gezinme === "same-origin";
  if ((gezinme && gezinme !== "same-origin" && gezinme !== "none") || !ayniKoken) {
    return hata("Asistana bu sayfadan erişilemiyor.", 403);
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return hata("Soru biçimi geçersiz.", 415);

  const soru = await soruOku(request);
  if (!soru || soru.length > SORU_UZUNLUGU) return hata(`En fazla ${SORU_UZUNLUGU} karakterlik bir soru yaz.`, 400);

  const yerel = yerelYanitUret(soru, baglam);
  if (yerel) return Response.json(yerel);
  if (/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.[\p{L}]{2,}/iu.test(soru) || /(?:\d[ ().-]*){10,}/u.test(soru)) {
    return hata("E-posta, telefon ve kimlik numarası gibi bilgileri çıkarıp tekrar sor.", 400);
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  // Kimlik doğrulama eklenene kadar ücretli prototip çağrısı yerel geliştirme içindir.
  if (!apiKey || !YEREL_ADRES.test(host)) return Response.json(await demo.yanitla(soru, baglam));

  const simdi = Date.now();
  modelIstekleri = modelIstekleri.filter((tarih) => simdi - tarih < 60_000);
  if (modelIstekleri.length >= 12) return hata("Asistan kısa sürede çok fazla istek aldı. Bir dakika sonra tekrar dene.", 429);
  modelIstekleri.push(simdi);
  const yanitlayici = openAIYanitlayici(apiKey, process.env.OPENAI_MODEL?.trim() || undefined);
  return Response.json(await yanitlayici.yanitla(soru, baglam));
}
