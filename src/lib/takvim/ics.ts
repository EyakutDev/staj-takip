import { belgeSonGunu } from "../domain/kurallar";
import type { Basvuru } from "../domain/types";
import { BELGE_BEKLENEN } from "../hatirlatma/son-gun";

export interface TakvimOlayi {
  /** Aynı olay yeniden eklenince takvimin kopya yerine güncelleme yapabilmesi için sabit kimlik. */
  kimlik: string;
  /** ISO gün; olay tam gündür. */
  gun: string;
  baslik: string;
  aciklama: string;
}

/** Tarihleri kesinleşmemiş durumlar: komisyon onayından önce staj tarihi değişebilir. */
const KESIN_DEGIL = new Set<Basvuru["durum"]>(["TASLAK", "GONDERILDI", "INCELENIYOR", "DUZELTME_BEKLIYOR"]);
const STAJ_BITMEDI = new Set<Basvuru["durum"]>([...KESIN_DEGIL, "ONAYLANDI", "BUROYA_ILETILDI", "STAJDA"]);

type TakvimBasvurusu = Pick<Basvuru, "id" | "durum" | "firma" | "baslangic" | "bitis">;

/** Öğrencinin takvimine eklenecek, bugün ve sonrasındaki tarihler. Staj bittiyse boştur. */
export function takvimOlaylari(b: TakvimBasvurusu, bugun: string): TakvimOlayi[] {
  if (!STAJ_BITMEDI.has(b.durum) || !/^\d{4}-\d{2}-\d{2}$/.test(b.baslangic)) return [];
  const not = `Firma: ${b.firma}${KESIN_DEGIL.has(b.durum) ? "\nTarih komisyon onayına kadar değişebilir." : ""}`;
  const olaylar: TakvimOlayi[] = [
    ...(BELGE_BEKLENEN.some((d) => d === b.durum) ? [{
      kimlik: `${b.id}-son-gun`, gun: belgeSonGunu(b.baslangic), baslik: "Staj belgeleri için son gün",
      aciklama: "Belgelerini yükleyip başvurunu komisyona gönder.",
    }] : []),
    { kimlik: `${b.id}-baslangic`, gun: b.baslangic, baslik: "Staj başlangıcı", aciklama: not },
    { kimlik: `${b.id}-bitis`, gun: b.bitis, baslik: "Staj bitişi", aciklama: `${not}\nBitince staj defterini yükle.` },
  ];
  return olaylar.filter((o) => o.gun >= bugun);
}

const kacis = (metin: string) => metin.replace(/[\\;,]/gu, "\\$&").replace(/\r?\n/gu, "\\n");

/** RFC 5545: satır en fazla 75 bayt; devam satırı boşlukla başlar. Türkçe harfler bölünmez. */
function katla(satir: string): string {
  const satirlar: string[] = [];
  let parca = "";
  let bayt = 0;
  for (const harf of satir) {
    const b = Buffer.byteLength(harf);
    if (bayt + b > 75) {
      satirlar.push(parca);
      parca = " ";
      bayt = 1;
    }
    parca += harf;
    bayt += b;
  }
  return [...satirlar, parca].join("\r\n");
}

/** Olayları telefon ve bilgisayar takvimlerinin açtığı .ics metnine çevirir. */
export function icsMetni(olaylar: TakvimOlayi[], simdi: Date): string {
  const sade = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/gu, "");
  const ertesi = (gun: string) => new Date(Date.parse(`${gun}T00:00:00Z`) + 86_400_000);
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Staj Takip//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    ...olaylar.flatMap((o) => [
      "BEGIN:VEVENT", `UID:${o.kimlik}@staj-takip`, `DTSTAMP:${sade(simdi)}`,
      `DTSTART;VALUE=DATE:${o.gun.replaceAll("-", "")}`, `DTEND;VALUE=DATE:${sade(ertesi(o.gun)).slice(0, 8)}`,
      `SUMMARY:${kacis(o.baslik)}`, `DESCRIPTION:${kacis(o.aciklama)}`, "TRANSP:TRANSPARENT",
      // Tam gün olay gece yarısı başlar; 15 saat öncesi bir önceki gün 09.00.
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${kacis(o.baslik)}`, "TRIGGER:-PT15H", "END:VALARM",
      "END:VEVENT",
    ]),
    "END:VCALENDAR", "",
  ].map(katla).join("\r\n");
}
