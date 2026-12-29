import "server-only";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { epostaGonder, epostaHazir } from "../eposta/gonderici";
import { sifreEpostasi } from "../eposta/sifre-epostasi";
import { seslenis } from "../oturum/giris";
import { gecerliKullanici } from "../oturum/sunucu";
import { demoIstegi } from "../sunucu/demo-istegi";
import { VERI_ETIKETLERI } from "../veri/okuma";
import { KullaniciHatasi } from "./girdi";
import type { Davet } from "./yonetim";

const yanit = (govde: object, status = 200) => Response.json(govde, { status, headers: { "Cache-Control": "no-store" } });

/** Hesap işlemlerinin ortak kapısı: aynı köken, komisyon oturumu, veritabanı; hatalar anlaşılır yanıta çevrilir. */
export async function komisyonIslemi(request: Request, islem: (komisyonId: string) => Promise<object>) {
  if (!demoIstegi(request).ayniKoken) return yanit({ hata: "Bu sayfadan yapılamaz." }, 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return yanit({ hata: "Oturumun kapandı. Yeniden giriş yap." }, 401);
  if (kullanici.rol !== "KOMISYON") return yanit({ hata: "Bu işlem komisyon hesabı gerektirir." }, 403);
  if (!process.env.DATABASE_URL) return yanit({ hata: "Hesaplar için PostgreSQL bağlantısı gerekli." }, 503);
  try {
    return yanit(await islem(kullanici.id));
  } catch (e) {
    if (e instanceof KullaniciHatasi) return yanit({ hata: e.message }, e.durum);
    // Aynı anda iki kişi aynı e-postayı eklediyse veritabanının tekillik kuralı yakalar.
    if ((e as { code?: string }).code === "P2002") return yanit({ hata: "Bu e-posta ya da numarayla bir hesap var." }, 409);
    console.error("Hesap işlemi:", e);
    return yanit({ hata: "Kaydedilemedi. Yeniden dene." }, 500);
  }
}

/** Danışman ve öğrenci adları başvuru ekranlarının önbelleğindedir. */
export const adlariTazele = () => revalidateTag(VERI_ETIKETLERI.basvurular, { expire: 0 });

/** Davet e-postalarını yanıttan sonra sırayla gönderir. E-posta sunucusu yoksa `false` döner. */
export async function davetleriGonder(davetler: Davet[]) {
  if (!(await epostaHazir())) return false;
  after(async () => {
    for (const d of davetler) {
      try {
        await epostaGonder(sifreEpostasi({ ad: seslenis(d), eposta: d.eposta }, d.baglanti, "davet"));
      } catch (e) {
        console.error("Davet e-postası gönderilemedi:", d.id, e);
      }
    }
  });
  return true;
}
