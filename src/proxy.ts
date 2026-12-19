import { NextResponse, type NextRequest } from "next/server";
import { jetonDogrula, OTURUM_CEREZI, oturumSirri, ROL_YOLU, yolunRolu } from "@/lib/oturum/jeton";

/**
 * Rol panellerinin kapısı: oturumu olmayanı girişe, başka rolün paneline girmeye çalışanı
 * kendi paneline gönderir. Sayfalar ve API'ler kimliği ayrıca kendileri de denetler
 * (`rolGerekli`, `gecerliKullanici`); bu yalnızca ilk kapı.
 */
export async function proxy(istek: NextRequest) {
  const gereken = yolunRolu(istek.nextUrl.pathname);
  if (!gereken) return NextResponse.next();

  const oturum = await jetonDogrula(istek.cookies.get(OTURUM_CEREZI)?.value, oturumSirri());
  if (!oturum) {
    const giris = new URL("/", istek.url);
    giris.searchParams.set("oturum", "gerekli");
    return NextResponse.redirect(giris);
  }
  if (oturum.rol !== gereken) return NextResponse.redirect(new URL(ROL_YOLU[oturum.rol] ?? "/", istek.url));
  return NextResponse.next();
}

export const config = {
  matcher: ["/ogrenci/:path*", "/komisyon/:path*", "/danisman/:path*"],
};
