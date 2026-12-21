import { YAZ_STAJ_PENCERELERI } from "../config/akademik-takvim";
import {
  BELGE_ETIKETLERI,
  STAJ_KURALLARI,
  gerekliBasvuruBelgeleri,
  resmiTatiller,
} from "../config/staj-kurallari";
import { tcKimlikBicimiGecerli, telefonBicimiGecerli } from "./bicim";
import type { BelgeTuru, Bulgu } from "./types";

export { tcKimlikBicimiGecerli, telefonBicimiGecerli };

/**
 * Kesin (deterministik) kurallar. Yapay zekâya gerek olmayan her şey burada,
 * yazılımda kontrol edilir. Yapay zekâ yalnızca imza, kaşe, el yazısı gibi
 * görsel ve belirsiz alanlar için kullanılacak.
 */

function isoGun(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function utc(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

/** İki ISO tarih arasındaki takvim günü farkı (bitis − baslangic). */
export function gunFarki(baslangic: string, bitis: string): number {
  return Math.round((utc(bitis).getTime() - utc(baslangic).getTime()) / 86_400_000);
}

/** Md. 21: belgelerin yüklenebileceği son gün (başlangıçtan 20 takvim günü önce). */
export function belgeSonGunu(baslangic: string): string {
  const d = utc(baslangic);
  d.setUTCDate(d.getUTCDate() - STAJ_KURALLARI.basvuruEnGecGunOnce);
  return d.toISOString().slice(0, 10);
}

/** ISO tarihin haftanın hangi günü olduğu: 0 pazar … 6 cumartesi. */
export function haftaGunu(iso: string): number {
  return utc(iso).getUTCDay();
}

export interface IsGunuSecenegi {
  /** Md. 13/26: Cumartesi alanı "E" ise cumartesiler de iş günü sayılır. */
  cumartesi?: boolean;
}

/**
 * İş günleri (başlangıç ve bitiş dahil). Pazarlar ve verilen tatiller düşülür;
 * cumartesi seçili değilse cumartesiler de düşülür. Cumartesi seçiliyse cumartesiye
 * denk gelen tatil de düşülür (KARARLAR 20).
 */
export function isGunleri(
  baslangic: string,
  bitis: string,
  tatiller: string[] = [],
  secenek: IsGunuSecenegi = {},
): string[] {
  const tatilSeti = new Set(tatiller);
  const bit = utc(bitis);
  const gunler: string[] = [];
  for (let d = utc(baslangic); d <= bit; d.setUTCDate(d.getUTCDate() + 1)) {
    const gun = d.getUTCDay();
    if (gun === 0) continue;
    if (gun === 6 && !secenek.cumartesi) continue;
    if (tatilSeti.has(isoGun(d))) continue;
    gunler.push(isoGun(d));
  }
  return gunler;
}

/** İş günü sayısı; hangi günlerin sayıldığı için bkz. `isGunleri`. */
export function isGunuSay(...girdi: Parameters<typeof isGunleri>): number {
  return isGunleri(...girdi).length;
}

/** Aralığın kapsadığı yılların resmî ve dinî tatilleri. */
export function aralikTatilleri(baslangic: string, bitis: string): string[] {
  const ilk = Number(baslangic.slice(0, 4));
  const son = Number(bitis.slice(0, 4));
  const liste: string[] = [];
  for (let y = ilk; y <= son; y++) liste.push(...resmiTatiller(y));
  return liste;
}

export type PencereSonucu =
  | { durum: "UYGUN" }
  | { durum: "ERKEN"; enErken: string }
  | { durum: "GEC"; enGec: string; guzBaslangici: string | null }
  | { durum: "BILINMIYOR"; neden: string };

/**
 * Md. 26: Staj bahar bütünlemesi bittikten sonra başlar, sonraki güz yarıyılı başlamadan biter.
 * Takvim yayımlanmamışsa (ör. 2027 bitişi) karar verilemez.
 */
export function takvimPenceresiDenetle(baslangic: string, bitis: string): PencereSonucu {
  const yil = Number(baslangic.slice(0, 4));
  const p = YAZ_STAJ_PENCERELERI[yil];
  if (!p) return { durum: "BILINMIYOR", neden: `${yil} yılı için akademik takvim tanımlı değil.` };
  if (baslangic < p.enErkenBaslangic) return { durum: "ERKEN", enErken: p.enErkenBaslangic };
  if (p.enGecBitis === null) {
    return {
      durum: "BILINMIYOR",
      neden: `${yil}-${String(yil + 1).slice(2)} güz yarıyılı başlangıcı henüz yayımlanmadı.`,
    };
  }
  if (bitis > p.enGecBitis) return { durum: "GEC", enGec: p.enGecBitis, guzBaslangici: p.guzBaslangici };
  return { durum: "UYGUN" };
}

export interface OnKontrolGirdisi {
  tcKimlik: string;
  telefon: string;
  baslangic: string;
  bitis: string;
  ucretli: boolean;
  /** Cumartesi çalışılacak mı (md. 13). */
  cumartesi?: boolean;
  yuklenenBelgeler: BelgeTuru[];
  formSurumu?: string;
  bugun?: string;
  /** Verilmezse aralığın yıllarına ait tatil takvimi kullanılır. */
  tatiller?: string[];
}

/**
 * Başvuru gönderilmeden önce çalışan ön kontrol.
 * ENGEL → gönderim durur. UYARI → öğrenci açıklama yazıp yine de gönderebilir.
 */
export function basvuruOnKontrol(g: OnKontrolGirdisi): Bulgu[] {
  const bulgular: Bulgu[] = [];

  for (const tur of gerekliBasvuruBelgeleri(g.ucretli)) {
    if (!g.yuklenenBelgeler.includes(tur)) {
      bulgular.push({
        kod: "BELGE_EKSIK",
        alan: tur,
        mesaj: `${BELGE_ETIKETLERI[tur]} yüklenmedi.`,
        siddet: "ENGEL",
      });
    }
  }

  if (g.tcKimlik && !tcKimlikBicimiGecerli(g.tcKimlik)) {
    bulgular.push({
      kod: "TC_BICIM",
      alan: "tcKimlik",
      mesaj: "T.C. kimlik numarası geçerli bir biçimde değil.",
      siddet: "UYARI",
    });
  }

  if (g.telefon && !telefonBicimiGecerli(g.telefon)) {
    bulgular.push({
      kod: "TELEFON_BICIM",
      alan: "telefon",
      mesaj: "Telefon numarası 05XX XXX XX XX biçiminde bir cep telefonu olmalı.",
      siddet: "UYARI",
    });
  }

  if (g.baslangic && g.bitis) {
    if (g.bitis < g.baslangic) {
      bulgular.push({
        kod: "TARIH_SIRA",
        alan: "bitis",
        mesaj: "Bitiş tarihi başlangıç tarihinden önce olamaz.",
        siddet: "ENGEL",
      });
    } else {
      const tatiller = g.tatiller ?? aralikTatilleri(g.baslangic, g.bitis);
      const isGunu = isGunuSay(g.baslangic, g.bitis, tatiller, { cumartesi: g.cumartesi });
      if (isGunu !== STAJ_KURALLARI.isGunuSayisi) {
        bulgular.push({
          kod: "TARIH_SURE",
          alan: "bitis",
          mesaj: `Seçilen aralık ${isGunu} iş günü. Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı.`,
          siddet: "UYARI",
        });
      }

      const pencere = takvimPenceresiDenetle(g.baslangic, g.bitis);
      if (pencere.durum === "ERKEN" || pencere.durum === "GEC") {
        bulgular.push({
          kod: "TARIH_TAKVIM",
          alan: pencere.durum === "ERKEN" ? "baslangic" : "bitis",
          mesaj:
            pencere.durum === "ERKEN"
              ? `Staj bahar bütünlemesi bittikten sonra, en erken ${pencere.enErken} tarihinde başlayabilir.`
              : `Staj güz yarıyılı başlamadan, en geç ${pencere.enGec} tarihinde bitmeli.`,
          siddet: "UYARI",
        });
      }
    }

    if (haftaGunu(g.baslangic) !== 1) {
      bulgular.push({
        kod: "TARIH_PAZARTESI",
        alan: "baslangic",
        mesaj: "Özel bir durum yoksa staj pazartesi başlar (bölüm staj el kitabı).",
        siddet: "UYARI",
      });
    }

    const bugun = g.bugun ?? isoGun(new Date());
    if (g.baslangic < bugun) {
      bulgular.push({
        kod: "TARIH_GECMIS",
        alan: "baslangic",
        mesaj: "Başlangıç tarihi geçmişte kalıyor.",
        siddet: "UYARI",
      });
    } else if (gunFarki(bugun, g.baslangic) < STAJ_KURALLARI.basvuruEnGecGunOnce) {
      bulgular.push({
        kod: "TESLIM_SURESI",
        alan: "baslangic",
        mesaj: `Belgeler staj başlangıcından en az ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce yüklenmeli.`,
        siddet: "UYARI",
      });
    }
  }

  if (g.formSurumu && g.formSurumu !== STAJ_KURALLARI.guncelFormSurumu) {
    bulgular.push({
      kod: "FORM_ESKI",
      alan: "BASVURU_FORMU",
      mesaj: `Eski form sürümü (${g.formSurumu}) kullanılmış. Güncel sürüm: ${STAJ_KURALLARI.guncelFormSurumu}.`,
      siddet: "UYARI",
    });
  }

  return bulgular;
}

export function gonderimEngelliMi(bulgular: Bulgu[]): boolean {
  return bulgular.some((b) => b.siddet === "ENGEL");
}
