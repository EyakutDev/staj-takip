import { davetleriGonder, komisyonIslemi } from "@/lib/kullanici/istek";
import { yeniBaglanti } from "@/lib/kullanici/yonetim";

/** Yeni şifre bağlantısı üretir; { eposta: true } ise kişiye de gönderir. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return komisyonIslemi(request, async (komisyonId) => {
    const g = (await request.json().catch(() => null)) as { eposta?: unknown } | null;
    const davet = await yeniBaglanti(komisyonId, id);
    return { davetler: [davet], epostaGitti: g?.eposta === true && (await davetleriGonder([davet])) };
  });
}
