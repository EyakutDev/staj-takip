import { randomUUID } from "node:crypto";
import { stajDonemi } from "@/lib/domain/basvuru-donemi";
import { TaslakHatasi, yeniBasvuruAcilabilir, taslakGirdisiniAyikla } from "@/lib/basvuru/taslak-plani";
import { doldurulmusEk1, ek1Degerleri } from "@/lib/ek1-pdf/form";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { demoIstegi } from "@/lib/sunucu/demo-istegi";
import { veriDeposu } from "@/lib/veri";
import { kullanicininBasvurulari } from "@/lib/veri/okuma";
import { prismaIstemcisi } from "@/lib/veri/prisma-istemcisi";

const hata = (mesaj: string, status: number) => Response.json({ hata: mesaj }, { status });

export async function POST(request: Request) {
  if (!demoIstegi(request).ayniKoken) return hata("Bu sayfadan EK-1 hazırlanamaz.", 403);
  const kullanici = await gecerliKullanici();
  if (!kullanici) return hata("EK-1 indirmek için giriş yap.", 401);
  if (kullanici.rol !== "OGRENCI") return hata("Bu işlem öğrenci hesabı gerektirir.", 403);

  try {
    const govde: unknown = await request.json().catch(() => null);
    if (!govde || typeof govde !== "object") return hata("Başvuru bilgileri eksik.", 400);
    const basvurular = await kullanicininBasvurulari(kullanici.id);
    const son = basvurular.at(-1);
    const yeni = yeniBasvuruAcilabilir(basvurular.map((b) => b.durum));
    const mevcut = yeni ? undefined : son;
    if (process.env.DATABASE_URL && !yeni && son?.durum !== "TASLAK" && son?.durum !== "DUZELTME_BEKLIYOR") {
      return hata("Bu başvuru aşamasında yeni EK-1 hazırlanamaz.", 409);
    }
    // Düzeltmede firma değişmez. Öğrenci bilgileri ve bitiş tarihi sunucudan gelir.
    const firma = process.env.DATABASE_URL && son?.durum === "DUZELTME_BEKLIYOR" ? { firma: son.firma } : {};
    const girdi = taslakGirdisiniAyikla({ ...govde, ...firma, kendiFormu: false });
    const ogrenci = son?.ogrenci ?? await veriDeposu().ogrenci(kullanici.id);
    if (!ogrenci) return hata("Öğrenci profili bulunamadı.", 404);
    const alanlar = ek1Degerleri(ogrenci, girdi);
    const ciktiId = process.env.DATABASE_URL ? randomUUID() : undefined;
    const pdf = await doldurulmusEk1(alanlar, ciktiId);
    if (ciktiId) {
      await prismaIstemcisi().ek1Cikti.create({ data: {
        id: ciktiId, ogrenciId: kullanici.id, basvuruId: mevcut?.id ?? null,
        donem: stajDonemi(girdi.baslangic), alanlar,
      } });
    }
    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="EK-1-Yaz-Staji-Kabul-Formu.pdf"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (e) {
    if (e instanceof TaslakHatasi) return hata(e.message, e.durum);
    return hata("EK-1 hazırlanamadı. Tekrar dene.", 500);
  }
}
