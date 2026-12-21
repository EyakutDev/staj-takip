import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { icsMetni, takvimOlaylari } from "@/lib/takvim/ics";
import { kullanicininBasvurulari, raporGunu } from "@/lib/veri/okuma";

/** Oturumdaki öğrencinin son başvurusundaki tarihler, takvim dosyası (.ics) olarak. */
export async function GET() {
  const kullanici = await gecerliKullanici();
  if (!kullanici) return new Response("Oturum gerekli.", { status: 401 });
  if (kullanici.rol !== "OGRENCI") return new Response("Erişim yok.", { status: 403 });

  const [bugun, basvurular] = await Promise.all([raporGunu(), kullanicininBasvurulari(kullanici.id)]);
  const son = basvurular.at(-1);
  const olaylar = son ? takvimOlaylari(son, bugun) : [];
  if (!olaylar.length) return new Response("Takvime eklenecek tarih yok.", { status: 404 });
  return new Response(icsMetni(olaylar, new Date()), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // `inline`: iPhone dosyayı indirmek yerine takvime ekleme ekranını açabilsin.
      "Content-Disposition": 'inline; filename="staj-tarihleri.ics"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
