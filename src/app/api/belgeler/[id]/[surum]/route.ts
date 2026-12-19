import { belgeBicimi, PDF_MIME } from "@/lib/belgeler/dosya";
import { dosyayiOku } from "@/lib/belgeler/dosya-deposu";
import { yetkiliSurumuBul } from "@/lib/belgeler/prisma-belgeler";
import { gecerliKullanici } from "@/lib/oturum/sunucu";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; surum: string }> }) {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return new Response("Oturum gerekli.", { status: 401 });
  if (kullanici.rol !== "OGRENCI" && kullanici.rol !== "KOMISYON") return new Response("Erişim yok.", { status: 403 });
  const { id, surum } = await params;
  const no = Number(surum);
  const yok = () => new Response("Dosya bulunamadı.", { status: 404 });
  if (!process.env.DATABASE_URL || !/^[a-z0-9-]{1,64}$/iu.test(id) || !/^[1-9]\d{0,8}$/u.test(surum)) return yok();

  const kayit = await yetkiliSurumuBul(kullanici, id, no);
  if (!kayit?.dosyaYolu) return yok();
  const dosya = await dosyayiOku(kayit.dosyaYolu);
  if (!dosya) return yok();

  const { uzanti, mime } = belgeBicimi(kayit.belge.tur);
  const ad = encodeURIComponent(kayit.dosyaAdi).replace(/['()*]/g, (h) => `%${h.charCodeAt(0).toString(16)}`);
  return new Response(new Uint8Array(dosya), {
    headers: {
      "Content-Type": mime,
      "Content-Length": String(dosya.byteLength),
      "Content-Disposition": `${mime === PDF_MIME ? "inline" : "attachment"}; filename="belge${uzanti}"; filename*=UTF-8''${ad}`,
      "Cache-Control": "private, no-store",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "frame-ancestors 'self'",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
