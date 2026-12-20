import type { TaslakGirdisi } from "../basvuru/taslak-plani";
import { STAJ_KURALLARI } from "../config/staj-kurallari";
import type { Ogrenci } from "../domain/types";

/**
 * Öğrencinin form sayfasında girdiği bilgilerle doldurulan belgeler (EK-3 Excel, Ek 2 PDF).
 * Sistemde olmayan alanlar (T.C. kimlik, doğum tarihi, firma vergi/SGK no, adres, banka, IBAN,
 * ücret) boş bırakılır: PDF alanları düzenlenebilir kalır, öğrenci ve firma tamamlar.
 */
export type HazirBelgeTuru = "ek2" | "ek3";

export const HAZIR_BELGE_ADLARI: Record<HazirBelgeTuru, string> = {
  ek3: "EK-3-Staj-ve-Ucret-Listesi.xlsx",
  ek2: "Ek-2-Issizlik-Fonu-Bilgi-Formu.pdf",
};

export type HazirBelgeBilgisi = {
  adSoyad: string;
  numara: string;
  eposta: string;
  telefon: string;
  bolum: string;
  firma: string;
  baslangic: string;
  bitis: string;
  cumartesi: boolean;
  gunSayisi: number;
};

const trTarih = (iso: string) => iso.split("-").reverse().join(".");

export function hazirBelgeBilgisi(
  ogrenci: Pick<Ogrenci, "ad" | "soyad" | "numara" | "eposta" | "telefon">,
  girdi: Pick<TaslakGirdisi, "firma" | "baslangic" | "bitis" | "cumartesi">,
): HazirBelgeBilgisi {
  return {
    adSoyad: `${ogrenci.ad} ${ogrenci.soyad}`,
    numara: ogrenci.numara,
    eposta: ogrenci.eposta,
    telefon: ogrenci.telefon,
    bolum: STAJ_KURALLARI.bolum,
    firma: girdi.firma,
    baslangic: girdi.baslangic,
    bitis: girdi.bitis,
    cumartesi: girdi.cumartesi,
    gunSayisi: STAJ_KURALLARI.isGunuSayisi,
  };
}

/**
 * Ek 2 (KDYS.FR.0298) form alanları. Alan adları PDF'teki AcroForm adlarıdır; adı anlamsız
 * olanlar ("fill_2" gibi) sayfadaki konumlarından eşlendi.
 */
export function ek2Alanlari(b: HazirBelgeBilgisi): Record<string, string> {
  const [bYil, bAy, bGun] = b.baslangic.split("-");
  const [sYil, sAy, sGun] = b.bitis.split("-");
  return {
    // Giriş paragrafı: "…/…/20… - …/…/20... staj tarihleri arasında"
    Text1: bGun, Text2: bAy, Text3: bYil.slice(2),
    Text111: sGun, Text222: sAy, Text333: sYil.slice(2),
    // Öğrenciye ait bilgiler
    fill_2: b.adSoyad,
    fill_5: b.numara,
    "Bölüm": b.bolum,
    "Telefon ve EPosta": [b.telefon, b.eposta].filter(Boolean).join(" · "),
    "Öğrenci Ad Soyad İmza": b.adSoyad,
    // İşletme ve staj bilgileri
    fill_11: b.firma,
    Tarih32_af_date: trTarih(b.baslangic),
    Tarih33_af_date: trTarih(b.bitis),
    fill_1: String(b.gunSayisi),
    fill_24: b.adSoyad,
  };
}

/** EK-3 listesinin 3. satırı (A–U). Sütun başlıkları şablondaki 2. satırdır. */
export function ek3Satiri(b: HazirBelgeBilgisi): (string | number)[] {
  return [
    1, // A Sıra no
    b.adSoyad, // B
    "", // C T.C. kimlik no
    b.bolum, // D
    b.numara, // E
    b.telefon, // F
    "", // G Doğum tarihi
    b.cumartesi ? "Dahil" : "Değil", // H
    trTarih(b.baslangic), // I
    trTarih(b.bitis), // J
    b.gunSayisi, // K
    b.eposta, // L
    "Zorunlu yaz stajı", // M Stajın adı
    b.firma, // N İşletme adı
    "", "", "", "", "", "", "", // O–U işletme bilgileri (ücretli stajda firma doldurur)
  ];
}
