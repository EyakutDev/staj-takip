import { EN_COK_KISI, kisiAyikla, KullaniciHatasi } from "@/lib/kullanici/girdi";
import { adlariTazele, davetleriGonder, komisyonIslemi } from "@/lib/kullanici/istek";
import { kisileriEkle } from "@/lib/kullanici/yonetim";

/** Kişi ekler (tek tek ya da Excel'den denetlenmiş liste). Gövde: { kisiler: [...], eposta: boolean } */
export const POST = (request: Request) => komisyonIslemi(request, async (komisyonId) => {
  const g = (await request.json().catch(() => null)) as { kisiler?: unknown; eposta?: unknown } | null;
  if (!Array.isArray(g?.kisiler) || !g.kisiler.length) throw new KullaniciHatasi("Eklenecek kişi yok.");
  if (g.kisiler.length > EN_COK_KISI) throw new KullaniciHatasi(`Bir seferde en fazla ${EN_COK_KISI} kişi eklenebilir.`, 413);
  const davetler = await kisileriEkle(komisyonId, g.kisiler.map(kisiAyikla));
  adlariTazele();
  return { davetler, epostaGitti: g.eposta === true && (await davetleriGonder(davetler)) };
});
