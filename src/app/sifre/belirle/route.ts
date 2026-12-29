import { baglantiylaSifreYaz, SifreIslemiHatasi } from "@/lib/oturum/baglanti";
import { seslenis } from "@/lib/oturum/giris";
import { ROL_YOLU } from "@/lib/oturum/jeton";
import { oturumAc } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status, headers: { "Cache-Control": "no-store" } });

/** Bağlantıyla şifre belirler ve kişiyi içeri alır. Gövde: { k, sifre } */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan yapılamaz.", 403);
  if (!process.env.DATABASE_URL) return hata("Şifre için veritabanı gerekli.", 503);
  const g = (await request.json().catch(() => null)) as { k?: unknown; sifre?: unknown } | null;
  if (typeof g?.sifre !== "string") return hata("Yeni şifreni yaz.", 400);
  try {
    const k = await baglantiylaSifreYaz(prismaIstemcisi(), g.k, g.sifre);
    await oturumAc({ id: k.id, rol: k.rol, surum: k.oturumSurumu });
    return Response.json({ hedef: ROL_YOLU[k.rol] ?? "/", ad: seslenis(k) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    if (e instanceof SifreIslemiHatasi) return hata(e.message, 400);
    console.error("Şifre belirleme:", e);
    return hata("Şifre kaydedilemedi. Yeniden dene.", 500);
  }
}
