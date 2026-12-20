import { BELGE_ETIKETLERI, STAJ_KURALLARI, gerekliBasvuruBelgeleri } from "../config/staj-kurallari";
import { aralikTatilleri, gunFarki, haftaGunu, isGunuSay, takvimPenceresiDenetle } from "./kurallar";
import { bitisTarihiBul } from "./tarih-ayarlayici";
import type { Belge, BelgeTuru } from "./types";

export const BASVURU_BELGE_ADI: Record<BelgeTuru, string> = {
  ...BELGE_ETIKETLERI,
  BASVURU_FORMU: "EK-1 Zorunlu staj kabul formu",
  BASVURU_EXCEL: "EK-3 Staj başvuru listesi (Excel)",
};

/** bilgi: hatırlatma; göndermeyi etkilemez. */
export type OnKontrolSeviyesi = "ok" | "uyari" | "engel" | "bekliyor" | "bilgi";
export interface OnKontrol {
  baslik: string;
  alt: string;
  seviye: OnKontrolSeviyesi;
}

export interface OnKontrolGirdisi {
  baslangic: string;
  cumartesi: boolean;
  ucretli: boolean;
  /** Öğrenci kendi doldurduğu formu yüklüyorsa bitiş tarihini kendisi girer. */
  kendiFormu: boolean;
  elleBitis?: string;
  aciklama?: string;
}

export interface OnKontrolSonucu {
  /** Kendi formunda girilen, yoksa sistemin hesapladığı bitiş ("" geçersizse). */
  bitis: string;
  tarihlerGecerli: boolean;
  isGunu: number;
  atlananTatiller: { tarih: string; ad: string }[];
  gerekli: BelgeTuru[];
  kontroller: OnKontrol[];
  engel: boolean;
  uyari: boolean;
  /** Uyarı varken göndermek için açıklama yeterli mi. */
  gonderilebilir: boolean;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const ACIKLAMA_EN_AZ = 10;
export const ACIKLAMA_EN_FAZLA = 1000;

const gunAy = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function gecerliTarih(iso: string | undefined): iso is string {
  if (!iso || !ISO.test(iso)) return false;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso;
}

/**
 * Başvuru ön kontrolü (UYGULAMA_PLANI 3.2): ENGEL gönderimi durdurur, UYARI varsa öğrenci en az
 * 10 karakterlik açıklamayla yine de gönderebilir. Form "siz yazdıkça" bunu gösterir; sunucu
 * göndermeden önce aynısını yeniden hesaplar.
 */
export function basvuruOnKontrolu(
  girdi: OnKontrolGirdisi,
  belgeler: { tur: BelgeTuru; durum: Belge["durum"]; surumler: readonly unknown[] }[],
  bugun: string,
): OnKontrolSonucu {
  const gerekli = gerekliBasvuruBelgeleri(girdi.ucretli);
  const hesap = gecerliTarih(girdi.baslangic) ? bitisTarihiBul(girdi.baslangic, { cumartesi: girdi.cumartesi }) : null;
  const bitis = girdi.kendiFormu ? (gecerliTarih(girdi.elleBitis) ? girdi.elleBitis : "") : hesap?.bitis ?? "";
  const tarihlerGecerli = gecerliTarih(girdi.baslangic) && gecerliTarih(bitis) && bitis >= girdi.baslangic
    && gunFarki(girdi.baslangic, bitis) <= 366;
  const isGunu = tarihlerGecerli
    ? isGunuSay(girdi.baslangic, bitis, aralikTatilleri(girdi.baslangic, bitis), { cumartesi: girdi.cumartesi })
    : 0;
  const atlananTatiller = tarihlerGecerli && hesap && !girdi.kendiFormu ? hesap.atlananTatiller : [];

  const k: OnKontrol[] = [];
  if (!tarihlerGecerli) {
    k.push({ baslik: "Staj tarihleri", alt: "Başlangıç ve bitiş tarihini gir", seviye: "engel" });
  } else {
    const pencere = takvimPenceresiDenetle(girdi.baslangic, bitis);
    if (pencere.durum === "ERKEN")
      k.push({ baslik: "Bahar bütünlemesiyle çakışıyor", alt: `En erken ${gunAy(pencere.enErken)} başlayabilir (md. 26)`, seviye: "uyari" });
    else if (pencere.durum === "GEC")
      k.push({ baslik: "Güz yarıyılıyla çakışıyor", alt: `En geç ${gunAy(pencere.enGec)} bitmeli (md. 26)`, seviye: "uyari" });
    else
      k.push({
        baslik: "Tarihler yaz dönemine uygun",
        alt: pencere.durum === "BILINMIYOR" ? `Bütünlemeden sonra başlıyor · ${pencere.neden}` : "Bütünlemeden sonra başlıyor, güzden önce bitiyor",
        seviye: "ok",
      });

    if (haftaGunu(girdi.baslangic) !== 1)
      k.push({ baslik: "Başlangıç pazartesi değil", alt: "Özel bir durum yoksa staj pazartesi başlar (el kitabı)", seviye: "uyari" });

    const sonGun = new Date(`${girdi.baslangic}T00:00:00Z`);
    sonGun.setUTCDate(sonGun.getUTCDate() - STAJ_KURALLARI.basvuruEnGecGunOnce);
    const sonGunIso = sonGun.toISOString().slice(0, 10);
    const kalan = gunFarki(bugun, sonGunIso);
    k.push(
      kalan >= 0
        ? { baslik: "Zamanında yükleme", alt: `Son gün ${gunAy(sonGunIso)} · ${kalan} gün var`, seviye: "ok" }
        : { baslik: "Yükleme süresi geçti", alt: `Belgeler başlangıçtan en az ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce yüklenmeliydi (md. 21)`, seviye: "uyari" },
    );
  }

  if (girdi.kendiFormu)
    k.push({
      baslik: "Formdaki ücret alanı",
      alt: `${girdi.ucretli ? "Ücretli" : "Ücretsiz"} seçtin; EK-1'de ücret alanına ${girdi.ucretli ? "E" : "H"} yazılmalı (md. 14)`,
      seviye: "bilgi",
    });

  for (const tur of gerekli) {
    const belge = belgeler.find((b) => b.tur === tur);
    if (!belge?.surumler.length) k.push({ baslik: `${BASVURU_BELGE_ADI[tur]} yüklenmedi`, alt: "Göndermek için gerekli", seviye: "engel" });
    // Yükleme belgeyi incelemeye alır; hâlâ düzeltmede ise yeni sürüm yüklenmemiştir.
    else if (belge.durum === "DUZELTME")
      k.push({ baslik: `${BASVURU_BELGE_ADI[tur]} düzeltilmedi`, alt: "Komisyonun istediği düzeltmeyle yeni sürümü yükle", seviye: "engel" });
  }

  k.push({ baslik: "İmza ve kaşe kontrolü", alt: "Belgeler gönderildikten sonra yapılır", seviye: "bekliyor" });

  const engel = k.some((x) => x.seviye === "engel");
  // İş günü sayısı halka göstergede görünür; tam 20 değilse uyarıdır.
  const uyari = (tarihlerGecerli && isGunu !== STAJ_KURALLARI.isGunuSayisi) || k.some((x) => x.seviye === "uyari");
  const aciklama = girdi.aciklama?.trim() ?? "";
  return {
    bitis, tarihlerGecerli, isGunu, atlananTatiller, gerekli, kontroller: k, engel, uyari,
    gonderilebilir: !engel && (!uyari || (aciklama.length >= ACIKLAMA_EN_AZ && aciklama.length <= ACIKLAMA_EN_FAZLA)),
  };
}
