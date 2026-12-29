/** Yaz stajı dönemleri ve giriş ekranındaki pano (başvuruların açılışı, son günü, kalan süre). */
import { STAJ_KURALLARI, YAZ_BASVURU_DONEMI } from "@/lib/config/staj-kurallari";
import { gunFarki } from "./kurallar";

export interface BasvuruPanosu {
  baslik: string;
  /** Takvim yaprağı: başvuru açılmadıysa açılış günü, açıksa son gün. */
  yaprak: { ay: string; gun: string; haftaGunu: string };
  satirlar: { baslik: string; aciklama: string }[];
}

const yaz = (iso: string, bicim: Intl.DateTimeFormatOptions) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { ...bicim, timeZone: "UTC" });

/** Stajın dönemi başladığı yılın yazıdır: "2027-07-05" → "2027 Yaz". */
export const stajDonemi = (baslangic: string) => `${baslangic.slice(0, 4)} Yaz`;

/** Şimdi başvurulacak yaz: bu yılın son günü geçtiyse gelecek yıl. */
export function basvuruYili(bugun: string): number {
  const buYil = Number(bugun.slice(0, 4));
  return bugun > `${buYil}-${YAZ_BASVURU_DONEMI.son}` ? buYil + 1 : buYil;
}

/** Henüz tarih seçilmemişken gösterilecek dönem. */
export const siradakiDonem = (bugun: string) => stajDonemi(String(basvuruYili(bugun)));

/** `bugun` ISO günüdür (2027-06-01). Son gün geçince pano gelecek yaza döner. */
export function basvuruPanosu(bugun: string): BasvuruPanosu {
  const yil = basvuruYili(bugun);
  const ilk = `${yil}-${YAZ_BASVURU_DONEMI.ilk}`;
  const son = `${yil}-${YAZ_BASVURU_DONEMI.son}`;
  const acik = bugun >= ilk;
  const kalan = gunFarki(bugun, acik ? son : ilk);
  const yaprak = acik ? son : ilk;
  return {
    baslik: `${yil} yaz stajı`,
    yaprak: { ay: yaz(yaprak, { month: "long" }), gun: yaz(yaprak, { day: "numeric" }), haftaGunu: yaz(yaprak, { weekday: "long" }) },
    satirlar: [
      acik
        ? { baslik: "Başvurular açık", aciklama: kalan ? `Kapanmasına ${kalan} gün kaldı` : "Bugün son gün" }
        : { baslik: `Başvurular ${YAZ_BASVURU_DONEMI.acilisYazisi} açılır`, aciklama: `${kalan} gün kaldı` },
      { baslik: `Son gün ${yaz(son, { day: "numeric", month: "long" })}`, aciklama: `Stajdan en az ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce yükle` },
      { baslik: `Staj ${STAJ_KURALLARI.isGunuSayisi} iş günü sürer`, aciklama: "Pazartesi başlar, tatiller sayılmaz" },
    ],
  };
}
