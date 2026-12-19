import { openAIEk1Denetci } from "@/lib/denetci/openai-ek1";
import { ornekBul, sahteEk1Denetci, sentetikPdfAdi } from "@/lib/denetci/ornekler";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi, govdeVar } from "@/lib/sunucu/demo-istegi";

let modelIstekleri: number[] = [];
const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

export async function POST(request: Request) {
  const { ayniKoken, yerel } = demoIstegi(request);
  if (!ayniKoken) return hata("Denetçiye bu sayfadan erişilemiyor.", 403);
  const kullanici = await gecerliKullanici();
  if (kullanici?.rol !== "KOMISYON") return hata("Denetçiyi yalnızca komisyon kullanabilir.", 401);
  if (govdeVar(request)) return hata("Denetçi yalnızca uygulamadaki sentetik örnek kodlarını kabul eder.", 400);

  const { searchParams } = new URL(request.url);
  const kod = searchParams.get("ornek") ?? "";
  const yontem = searchParams.get("yontem");
  if (searchParams.size !== 2 || !ornekBul(kod) || (yontem !== "sahte" && yontem !== "openai")) {
    return hata("Geçerli bir örnek ve denetim yöntemi seç.", 400);
  }
  if (yontem === "sahte") return Response.json(await sahteEk1Denetci.denetle(kod));
  if (!sentetikPdfAdi(kod)) return hata("Bu sentetik örnek için bir PDF yok.", 400);
  if (!yerel) return hata("OpenAI denetimi yerel prototipte kullanılabilir.", 403);

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return hata("OpenAI denetimi için sunucuda OPENAI_API_KEY yapılandırılmalı.", 503);
  const simdi = Date.now();
  modelIstekleri = modelIstekleri.filter((tarih) => simdi - tarih < 60_000);
  if (modelIstekleri.length >= 6) return hata("Kısa sürede çok fazla denetim istendi. Bir dakika sonra tekrar dene.", 429);
  modelIstekleri.push(simdi);

  try {
    const denetci = openAIEk1Denetci(apiKey, process.env.OPENAI_MODEL?.trim() || undefined);
    return Response.json(await denetci.denetle(kod));
  } catch {
    return hata("OpenAI belge okuması tamamlanamadı. Tekrar dene veya sahte denetçiyi seç.", 502);
  }
}
