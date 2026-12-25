import { NextResponse, type NextRequest } from "next/server";
import { ERISIM_CEREZI, erisimAyari, erisimGecerli } from "@/lib/oturum/erisim";
import { jetonDogrula, OTURUM_CEREZI, oturumSirri, ROL_YOLU, yolunRolu } from "@/lib/oturum/jeton";

/**
 * Site erişim kapısı (yalnızca SITE_SIFRESI tanımlıysa). Erişim çerezi olmayan istek şifre
 * ekranını görür ve şifresini gönderebilir, başka hiçbir şeye ulaşamaz. İstek geçebiliyorsa
 * `undefined` döner.
 */
function erisimKapisi(istek: NextRequest) {
  const ayar = erisimAyari();
  if (!ayar || erisimGecerli(istek.cookies.get(ERISIM_CEREZI)?.value, ayar)) return undefined;

  const { pathname } = istek.nextUrl;
  const okuma = istek.method === "GET" || istek.method === "HEAD";
  // Şifre ekranına yalnızca okuma izni: sunucu eylemleri (POST) kapının dışından çalıştırılamaz.
  if (pathname === "/erisim" ? okuma : pathname === "/erisim/gir" && istek.method === "POST") return undefined;
  if (!okuma || pathname.startsWith("/api/")) {
    return NextResponse.json({ hata: "Site erişiminin süresi dolmuş. Sayfayı yenileyip erişim şifresini gir." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/erisim", istek.url));
}

/**
 * Önce site erişim kapısı, sonra rol panellerinin kapısı: oturumu olmayanı girişe, başka rolün
 * paneline girmeye çalışanı kendi paneline gönderir. Sayfalar ve API'ler kimliği ayrıca kendileri de denetler
 * (`rolGerekli`, `gecerliKullanici`); bu yalnızca ilk kapı.
 */
export async function proxy(istek: NextRequest) {
  const kapali = erisimKapisi(istek);
  if (kapali) return kapali;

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

// Derleme çıktısı ve uygulama simgeleri şifre ekranında da gerekir; kişisel veri içermezler.
export const config = {
  matcher: ["/((?!_next/static/|favicon\\.ico$|icon\\.png$|apple-icon\\.png$|manifest\\.json$|staj-(?:192|512)\\.png$).*)"],
};
