import { bosMu, epostaBicimiGecerli, telefonlariAyir, telefonSadelestir, telefonTuru } from "./bicim";
import { EK1_MADDELERI, type Ek1Okuma } from "./denetim";
import type { Basvuru, KontrolMaddesi } from "./types";

export const FIRMA_ALANLARI = {
  5: "firmaAdi",
  6: "faaliyetAlani",
  7: "firmaTelefon",
  8: "firmaEposta",
  9: "calisanSayisi",
  10: "muhendisSayisi",
  15: "yetkiliAdSoyad",
  16: "yetkiliUnvan",
  17: "yetkiliEposta",
  18: "yetkiliTelefon",
} as const satisfies Record<number, keyof Ek1Okuma>;

export type FirmaOnaylari = Partial<Record<number, string>>;

export const karsilastirilanMaddeler = EK1_MADDELERI.filter((m) => m.madde in FIRMA_ALANLARI || m.madde === 19);

export function firmaAlanDegeri(okuma: Ek1Okuma, madde: number): string {
  const alan = FIRMA_ALANLARI[madde as keyof typeof FIRMA_ALANLARI];
  return okuma[alan] ?? "";
}

export function aramaMetni(metin: string): string {
  return metin.trim().toLocaleLowerCase("tr-TR").normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i");
}

const adAnahtari = (ad: string) => aramaMetni(ad).replace(/[^a-z0-9]/g, "");

export function firmaDegerAnahtari(madde: number, deger: string): string {
  if (madde === 19) return deger;
  if (bosMu(deger)) return "";
  if (madde === 5) return adAnahtari(deger);
  if (madde === 7 || madde === 18) {
    return telefonlariAyir(deger).map(telefonSadelestir).sort().join("/");
  }
  if (madde === 8 || madde === 17) return deger.trim().toLowerCase();
  return deger.trim().replace(/\s+/g, " ").toLocaleLowerCase("tr-TR");
}

/** Bir harflik ekleme, çıkarma, değiştirme veya komşu harflerin yer değiştirmesi. */
function benzerAd(a: string, b: string): boolean {
  if (a === b) return a !== "";
  if (a.length > b.length) return benzerAd(b, a);
  if (a.length < 6 || b.length - a.length > 1) return false;
  const i = [...a].findIndex((harf, j) => harf !== b[j]);
  if (i < 0) return b.length === a.length + 1;
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

function ayniFirma(a: Basvuru, b: Basvuru): boolean {
  const sehirA = aramaMetni(a.firmaSehir);
  const sehirB = aramaMetni(b.firmaSehir);
  if (sehirA && sehirB && sehirA !== sehirB) return false;
  const epostaA = a.ek1?.firmaEposta?.trim().toLowerCase() ?? "";
  const epostaB = b.ek1?.firmaEposta?.trim().toLowerCase() ?? "";
  const telefonlar = (o?: Ek1Okuma) => telefonlariAyir(o?.firmaTelefon ?? "")
    .filter((telefon) => telefonTuru(telefon)).map(telefonSadelestir);
  const iletisimAyni = (epostaA === epostaB && epostaBicimiGecerli(epostaA)) ||
    telefonlar(a.ek1).some((telefon) => telefonlar(b.ek1).includes(telefon));
  if (!iletisimAyni) return false;

  return benzerAd(adAnahtari(a.firma), adAnahtari(b.firma)) ||
    benzerAd(adAnahtari(a.ek1?.firmaAdi ?? a.firma), adAnahtari(b.ek1?.firmaAdi ?? b.firma));
}

export interface FirmaGrubu {
  id: string;
  ad: string;
  sehir: string;
  basvurular: Basvuru[];
}

export function firmaGruplari(basvurular: Basvuru[]): FirmaGrubu[] {
  const kayitliAdlar = new Map<string, FirmaGrubu>();
  for (const b of [...basvurular].sort((a, b) => a.id.localeCompare(b.id, "en"))) {
    const ad = adAnahtari(b.firma);
    const anahtar = ad ? `${aramaMetni(b.firmaSehir)}:${ad}` : b.id;
    const varOlan = kayitliAdlar.get(anahtar);
    if (varOlan) varOlan.basvurular.push(b);
    else kayitliAdlar.set(anahtar, { id: `firma-${b.id}`, ad: b.firma, sehir: b.firmaSehir, basvurular: [b] });
  }
  const gruplar = [...kayitliAdlar.values()];
  const eslesmeler = new Map(gruplar.map((g) => [g.id, gruplar.filter((diger) =>
    g !== diger && g.basvurular.some((b) => diger.basvurular.some((d) => ayniFirma(b, d))),
  )]));
  const birlesenler: FirmaGrubu[] = [];
  for (const grup of gruplar) {
    const adaylar = eslesmeler.get(grup.id) ?? [];
    const aday = adaylar[0];
    // Birden çok aday varsa şirket kaydı birleştirilmez.
    if (adaylar.length === 1 && eslesmeler.get(aday.id)?.length === 1) {
      if (grup.id < aday.id) birlesenler.push({ ...grup, basvurular: [...grup.basvurular, ...aday.basvurular] });
    } else {
      birlesenler.push(grup);
    }
  }
  return birlesenler;
}

export function firmaKarsilastirmasi(formlar: Basvuru[]) {
  return karsilastirilanMaddeler.map(({ madde, baslik }) => {
    const degerler = formlar.map((b) => {
      if (!b.ek1) return "";
      if (madde !== 19) return firmaAlanDegeri(b.ek1, madde).trim();
      const sonuc = b.belgeler.find((d) => d.tur === "BASVURU_FORMU")
        ?.kontroller.find((k) => k.id === "md-19")?.sonuc;
      return sonuc === "TAMAM" ? "Var" : sonuc === "EKSIK" ? "Eksik" : sonuc ? "Belirsiz" : "";
    });
    const anahtarlar = degerler.map((deger) => firmaDegerAnahtari(madde, deger));
    const secenekler = [...new Map(anahtarlar.flatMap((a, i) => a ? [[a, degerler[i]] as const] : [])).values()];
    const farkli = formlar.length > 1 && new Set(anahtarlar).size > 1;
    return { madde, baslik, degerler, anahtarlar, farkli, secenekler };
  });
}

/** Kaşe her belgede ayrıca görülmeli; açık kural ihlali firma onayıyla kapanmaz. */
export function firmaOnayiylaEslesir(okuma: Ek1Okuma | undefined, kontrol: KontrolMaddesi, onaylar: FirmaOnaylari): boolean {
  if (!okuma || kontrol.sonuc === "EKSIK" || kontrol.sonuc === "TAMAM") return false;
  const madde = Number(/^md-(\d+)$/.exec(kontrol.id)?.[1]);
  const deger = firmaDegerAnahtari(madde, firmaAlanDegeri(okuma, madde));
  return deger !== "" && deger === firmaDegerAnahtari(madde, onaylar[madde] ?? "");
}

export const firmaYolu = (id: string) => `/komisyon/firmalar/${id}`;
export const basvuruYolu = (id: string, firmaId?: string) =>
  `/komisyon/basvuru/${id}${firmaId ? `?firma=${encodeURIComponent(firmaId)}` : ""}`;

/** Komisyonun firmaya düştüğü not. */
export interface FirmaNotu {
  metin: string;
  yazan?: string;
  tarih?: string;
}

export interface FirmaKaydi {
  notlar: FirmaNotu[];
  onaylar: FirmaOnaylari;
}

/** Onaylanabilen firma alanları: md. 5–10, 15–18 (kaşe, md. 19, her formda ayrıca incelenir). */
export const ONAYLANABILEN_MADDELER = Object.keys(FIRMA_ALANLARI).map(Number);
export const FIRMA_NOTU_EN_FAZLA = 500;
export const FIRMA_DEGERI_EN_FAZLA = 300;

/**
 * Bir firma grubunun (aynı firma sayılan kayıtlar) notları ve onayları tek kayıtta: notlar en
 * yenisi üstte, aynı maddenin onayında en son verilen geçerli.
 */
export function firmaKaydiniBirlestir(
  notlar: Required<FirmaNotu>[],
  onaylar: { madde: number; deger: string; tarih: string }[],
): FirmaKaydi {
  const sonOnay = new Map<number, { deger: string; tarih: string }>();
  for (const o of onaylar) {
    const onceki = sonOnay.get(o.madde);
    if (!onceki || onceki.tarih < o.tarih) sonOnay.set(o.madde, o);
  }
  return {
    notlar: [...notlar].sort((a, b) => b.tarih.localeCompare(a.tarih)),
    onaylar: Object.fromEntries([...sonOnay].map(([madde, o]) => [madde, o.deger])),
  };
}
