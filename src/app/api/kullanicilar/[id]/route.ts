import { KullaniciHatasi } from "@/lib/kullanici/girdi";
import { adlariTazele, komisyonIslemi } from "@/lib/kullanici/istek";
import { etkinligiDegistir, kisiyiDuzenle } from "@/lib/kullanici/yonetim";

/** Kişiyi düzenler ({ kisi }) ya da hesabını kapatıp açar ({ etkin }). */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return komisyonIslemi(request, async (komisyonId) => {
    const g = (await request.json().catch(() => null)) as { kisi?: unknown; etkin?: unknown } | null;
    if (typeof g?.etkin === "boolean") await etkinligiDegistir(komisyonId, id, g.etkin);
    else if (g?.kisi && typeof g.kisi === "object") await kisiyiDuzenle(komisyonId, id, g.kisi);
    else throw new KullaniciHatasi("Değişiklik yok.");
    adlariTazele();
    return { tamam: true };
  });
}
