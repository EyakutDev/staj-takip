import { gerekliBasvuruBelgeleri, BELGE_ETIKETLERI, STAJ_KURALLARI } from "../config/staj-kurallari";
import type { BelgeTuru, Bulgu } from "./types";

/**
 * Kesin (deterministik) kurallar. Yapay zekâya gerek olmayan her şey burada,
 * yazılımda kontrol edilir. Yapay zekâ yalnızca imza, kaşe, el yazısı gibi
 * görsel ve belirsiz alanlar için kullanılacak.
 */

/** T.C. kimlik numarası algoritma kontrolü.
 *  Not: Bu yalnızca BİÇİM doğrulamasıdır; numaranın öğrenciye ait olduğunu kanıtlamaz. */
export function tcKimlikBicimiGecerli(tc: string): boolean {
  if (!/^[1-9]\d{10}$/.test(tc)) return false;
  const d = tc.split("").map(Number);
  const tek = d[0] + d[2] + d[4] + d[6] + d[8];
  const cift = d[1] + d[3] + d[5] + d[7];
  const onuncu = (((tek * 7 - cift) % 10) + 10) % 10;
  if (onuncu !== d[9]) return false;
  const toplam = d.slice(0, 10).reduce((a, b) => a + b, 0);
  return toplam % 10 === d[10];
}

/** Türkiye cep telefonu biçimi: 05XX XXX XX XX (boşluk/tire serbest). */
export function telefonBicimiGecerli(tel: string): boolean {
  const sade = tel.replace(/[\s\-()]/g, "").replace(/^\+90/, "0");
  return /^05\d{9}$/.test(sade);
}

function isoGun(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Hafta sonu ve resmî tatiller hariç iş günü sayısı (başlangıç ve bitiş dahil). */
export function isGunuSay(baslangic: string, bitis: string, tatiller: string[] = []): number {
  const tatilSeti = new Set(tatiller);
  const bas = new Date(`${baslangic}T00:00:00Z`);
  const bit = new Date(`${bitis}T00:00:00Z`);
  let sayac = 0;
  for (let d = new Date(bas); d <= bit; d.setUTCDate(d.getUTCDate() + 1)) {
    const gun = d.getUTCDay();
    if (gun !== 0 && gun !== 6 && !tatilSeti.has(isoGun(d))) sayac++;
  }
  return sayac;
}

export interface OnKontrolGirdisi {
  tcKimlik: string;
  telefon: string;
  baslangic: string;
  bitis: string;
  ucretli: boolean;
  yuklenenBelgeler: BelgeTuru[];
  formSurumu?: string;
  bugun?: string;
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
      mesaj: "Telefon numarası 05XX XXX XX XX biçiminde olmalı.",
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
      const isGunu = isGunuSay(g.baslangic, g.bitis, g.tatiller);
      if (isGunu < STAJ_KURALLARI.minimumIsGunu) {
        bulgular.push({
          kod: "TARIH_SURE",
          alan: "bitis",
          mesaj: `Seçilen aralık ${isGunu} iş günü. Yönergeye göre en az ${STAJ_KURALLARI.minimumIsGunu} iş günü gerekiyor.`,
          siddet: "UYARI",
        });
      }
    }
    const bugun = g.bugun ?? isoGun(new Date());
    if (g.baslangic < bugun) {
      bulgular.push({
        kod: "TARIH_GECMIS",
        alan: "baslangic",
        mesaj: "Başlangıç tarihi geçmişte kalıyor.",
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
