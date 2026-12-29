import ExcelJS from "exceljs";
import { XLSX_MIME } from "@/lib/belgeler/dosya";
import { kisiAyikla, KullaniciHatasi } from "@/lib/kullanici/girdi";
import { komisyonIslemi } from "@/lib/kullanici/istek";
import { dosyadanKisiler, LISTE_SUTUNLARI } from "@/lib/kullanici/tablo";
import { listeyiDenetle } from "@/lib/kullanici/yonetim";
import { gecerliKullanici } from "@/lib/oturum/sunucu";

const SINIR = 2 * 1024 * 1024;

/** Yüklenen listeyi okuyup satır satır denetler; hiçbir şey kaydetmez. Gövde dosyanın kendisidir. */
export const POST = (request: Request) => komisyonIslemi(request, async (komisyonId) => {
  if (Number(request.headers.get("content-length") ?? Infinity) > SINIR) throw new KullaniciHatasi("Dosya en fazla 2 MB olabilir.", 413);
  const dosya = Buffer.from(await request.arrayBuffer());
  if (!dosya.length) throw new KullaniciHatasi("Dosya boş.");
  if (dosya.length > SINIR) throw new KullaniciHatasi("Dosya en fazla 2 MB olabilir.", 413);
  const satirlar = await dosyadanKisiler(dosya);
  const denetim = await listeyiDenetle(komisyonId, satirlar.map((s) => kisiAyikla(s.kisi)));
  return {
    satirlar: satirlar.map((s, i) => ({ satir: s.satir, ...denetim[i], sorunlar: [...(s.sorun ? [s.sorun] : []), ...denetim[i].sorunlar] })),
  };
});

/** Doldurulacak örnek liste. İçindeki kişiler uydurmadır. */
export async function GET() {
  const kullanici = await gecerliKullanici();
  if (kullanici?.rol !== "KOMISYON") return new Response("Erişim yok.", { status: kullanici ? 403 : 401 });
  const kitap = new ExcelJS.Workbook();
  const sayfa = kitap.addWorksheet("Kişiler", { views: [{ state: "frozen", ySplit: 1 }] });
  sayfa.columns = LISTE_SUTUNLARI.map((b) => ({ header: b, width: { "E-posta": 34, Danışman: 34, Görev: 12, Unvan: 16 }[b as string] ?? 18 }));
  sayfa.getRow(1).font = { bold: true };
  sayfa.getColumn(5).numFmt = "@";
  sayfa.addRow(["Danışman", "Dr. Öğr. Üyesi", "Örnek", "Danışman", "", "ornek.danisman@ornek.edu.tr", ""]);
  sayfa.addRow(["Öğrenci", "", "Örnek", "Öğrenci", "202413709001", "ornek.ogrenci@ogr.ornek.edu.tr", "ornek.danisman@ornek.edu.tr"]);
  return new Response(new Uint8Array(Buffer.from(await kitap.xlsx.writeBuffer())), {
    headers: { "Content-Type": XLSX_MIME, "Content-Disposition": 'attachment; filename="kisi-listesi-ornek.xlsx"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
}
