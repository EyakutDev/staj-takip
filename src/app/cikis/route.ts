import { cookies } from "next/headers";
import { OTURUM_CEREZI } from "@/lib/oturum/jeton";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";

/**
 * Çıkış. Sunucu eylemi yerine düz form gönderimiyle çalışır: tarayıcı sayfayı baştan yükler.
 * Next, ziyaret edilen sayfaları hızlı geri dönüş için gizli tutar; istemci içi bir yönlendirme
 * önceki kullanıcının ekranını sayfada bırakırdı (ortak bilgisayarda gizlilik sorunu).
 */
export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return new Response("Çıkış bu sayfadan yapılamaz.", { status: 403 });
  (await cookies()).delete(OTURUM_CEREZI);
  return new Response(null, { status: 303, headers: { Location: "/" } });
}
