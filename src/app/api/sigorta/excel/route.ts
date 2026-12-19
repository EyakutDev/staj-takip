import { XLSX_MIME } from "@/lib/belgeler/dosya";
import { GonderimHatasi, kimlikleriAyikla, sigortaOnizlemesi } from "@/lib/sigorta/gonderim";
import { gecerliKullanici } from "@/lib/oturum/sunucu";

/** Seçili öğrencilerin sigorta Excel'i, göndermeden önce bakmak için: ?basvuru=a&basvuru=b */
export async function GET(request: Request) {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return new Response("Oturum gerekli.", { status: 401 });
  if (kullanici.rol !== "KOMISYON") return new Response("Erişim yok.", { status: 403 });
  if (!process.env.DATABASE_URL) return new Response("Excel için PostgreSQL bağlantısı gerekli.", { status: 503 });

  try {
    const idler = kimlikleriAyikla(new URL(request.url).searchParams.getAll("basvuru"));
    const { ad, icerik } = await sigortaOnizlemesi(kullanici, idler);
    return new Response(new Uint8Array(icerik), {
      headers: {
        "Content-Type": XLSX_MIME,
        "Content-Length": String(icerik.byteLength),
        "Content-Disposition": `attachment; filename="${ad}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof GonderimHatasi) return new Response(e.message, { status: e.durum });
    throw e;
  }
}
