/**
 * Biçim kuralları: docs/denetim_kurallari.html → "Ortak tanımlar" ve md. 1–4, 15.
 * Hepsi saf fonksiyondur; formdan okunan ham metni alır.
 */

/** Hiçbir şey yazılmamışsa ya da yalnızca "-", "—" veya "yok" yazılmışsa alan boş sayılır. */
export function bosMu(deger: string | null | undefined): boolean {
  if (deger == null) return true;
  const d = deger.trim().toLocaleLowerCase("tr-TR");
  return d === "" || /^[-–—]+$/.test(d) || d === "yok";
}

/** E/H alanı: E, H, Evet ve Hayır doğrudur. Büyük/küçük harf ayrımı yapılmaz. */
export function ehDegeri(deger: string | null | undefined): "E" | "H" | null {
  if (bosMu(deger)) return null;
  const d = deger!.trim().toLocaleUpperCase("tr-TR").replace(/\.$/, "");
  if (d === "E" || d === "EVET") return "E";
  if (d === "H" || d === "HAYIR") return "H";
  return null;
}

const AYLAR = [
  "ocak",
  "şubat",
  "mart",
  "nisan",
  "mayıs",
  "haziran",
  "temmuz",
  "ağustos",
  "eylül",
  "ekim",
  "kasım",
  "aralık",
];

function isoYap(gun: number, ay: number, yil: number): string | null {
  const d = new Date(Date.UTC(yil, ay - 1, gun));
  if (d.getUTCFullYear() !== yil || d.getUTCMonth() !== ay - 1 || d.getUTCDate() !== gun) return null;
  return d.toISOString().slice(0, 10);
}

/**
 * Tarih biçimi: sıra gün, ay, yıl. Ayraç nokta, eğik çizgi ya da tire olabilir; ay yazıyla da
 * yazılabilir ("3 Ağustos 2026"). Tarih takvimde gerçekten var olmalıdır.
 * Geçerliyse ISO tarih (YYYY-AA-GG), değilse null döner.
 */
export function tarihCoz(deger: string | null | undefined): string | null {
  if (bosMu(deger)) return null;
  const d = deger!.trim();

  const sayisal = /^(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})$/.exec(d);
  if (sayisal) return isoYap(Number(sayisal[1]), Number(sayisal[2]), Number(sayisal[3]));

  const yaziyla = /^(\d{1,2})\s+(\p{L}+)\s+(\d{4})$/u.exec(d);
  if (yaziyla) {
    const ay = AYLAR.indexOf(yaziyla[2].toLocaleLowerCase("tr-TR")) + 1;
    if (ay === 0) return null;
    return isoYap(Number(yaziyla[1]), ay, Number(yaziyla[3]));
  }
  return null;
}

/**
 * E-posta biçimi: tek bir @, @'tan önceki kısım boş değil, alan adında en az bir nokta,
 * adreste boşluk yok.
 */
export function epostaBicimiGecerli(deger: string | null | undefined): boolean {
  if (bosMu(deger)) return false;
  const d = deger!.trim();
  if (/\s/.test(d)) return false;
  const parcalar = d.split("@");
  if (parcalar.length !== 2) return false;
  const [yerel, alan] = parcalar;
  if (yerel === "") return false;
  const alanParcalari = alan.split(".");
  return alanParcalari.length >= 2 && alanParcalari.every((p) => p !== "");
}

export type TelefonTuru = "CEP" | "SABIT" | "850" | "444";

/** Boşluk, tire, parantez ve nokta atılır; baştaki +90, 90 ya da 0 atılır. */
export function telefonSadelestir(deger: string): string {
  let d = deger.replace(/[\s\-().]/g, "");
  if (d.startsWith("+90")) d = d.slice(3);
  else if (d.startsWith("90") && d.length === 12) d = d.slice(2);
  else if (d.startsWith("0") && d.length === 11) d = d.slice(1);
  return d;
}

/**
 * Telefon biçimi: sadeleştirildikten sonra 10 hane (sabit hat 2, 3 ya da 4 ile; cep telefonu 5 ile;
 * ya da 850 ile başlar) ya da 444 ile başlayan 7 hane. Uymuyorsa null.
 */
export function telefonTuru(deger: string | null | undefined): TelefonTuru | null {
  if (bosMu(deger)) return null;
  const d = telefonSadelestir(deger!.trim());
  if (/^444\d{4}$/.test(d)) return "444";
  if (!/^\d{10}$/.test(d)) return null;
  if (d.startsWith("850")) return "850";
  if (d.startsWith("5")) return "CEP";
  if (/^[234]/.test(d)) return "SABIT";
  return null;
}

/** Md. 4: öğrencinin telefonu yalnızca cep telefonu olabilir. */
export function telefonBicimiGecerli(deger: string): boolean {
  return telefonTuru(deger) === "CEP";
}

/** Alana birden fazla numara yazılmış olabilir (md. 7): "/", ",", ";", satır sonu ya da "veya" ile. */
export function telefonlariAyir(deger: string): string[] {
  return deger
    .split(/[/,;\n]|\s+veya\s+/i)
    .map((p) => p.trim())
    .filter((p) => p !== "");
}

/** Dahili numara: 2–6 haneli kısa numara (md. 18, örnek "10116"). */
export function dahiliNumaraMi(deger: string): boolean {
  return /^\d{2,6}$/.test(deger.replace(/[\s-]/g, "").replace(/^dahili:?/i, ""));
}

/**
 * Md. 1: Öğrenci numarası 12 hane, YYYY13709NNN düzeninde; giriş yılı ilk giriş yılı ile
 * içinde bulunulan yıl arasında.
 */
export function ogrenciNoGecerli(
  deger: string | null | undefined,
  buYil: number,
  birimKodu = "13709",
  ilkGirisYili = 2015,
): boolean {
  if (bosMu(deger)) return false;
  const d = deger!.trim();
  if (!/^\d{12}$/.test(d)) return false;
  if (d.slice(4, 9) !== birimKodu) return false;
  const yil = Number(d.slice(0, 4));
  return yil >= ilkGirisYili && yil <= buYil;
}

/**
 * T.C. kimlik numarası algoritma kontrolü (md. 3). Yabancı kimlik numaraları da aynı kurala uyar.
 * Not: Yalnızca BİÇİM doğrulamasıdır; numaranın öğrenciye ait olduğunu kanıtlamaz.
 */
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

/**
 * Md. 3 için alanı ayrıştırır: "12345678901 / T.C." gibi eklerden numarayı ve eki ayırır.
 * Numaranın içindeki boşluklar atılır.
 */
export function tcAlaniniAyir(deger: string): { numara: string; ek: string } {
  const [numara, ...ek] = deger.split("/");
  return { numara: numara.replace(/\s/g, ""), ek: ek.join("/").trim() };
}

const HARF_SOZCUK = /^\p{L}{2,}$/u;
const KISALTMA = /^\p{Lu}\.$/u;
/** Md. 15'te kabul edilen unvanlar (noktalı ya da noktasız, büyük/küçük harf serbest). */
const UNVANLAR = new Set([
  "prof",
  "doç",
  "dr",
  "yrd",
  "öğr",
  "gör",
  "arş",
  "üyesi",
  "uzm",
  "müh",
  "av",
  "op",
]);

function unvanMi(sozcuk: string): boolean {
  return UNVANLAR.has(sozcuk.replace(/\.$/, "").toLocaleLowerCase("tr-TR"));
}

/**
 * Md. 2: Ad soyad boş değil; yalnızca harf ve boşluk; en az iki sözcük; her sözcük en az iki harf.
 * Md. 15 (yetkili) için `yetkili: true`: unvanlar ("Doç. Dr.") ve noktalı tek harf
 * kısaltmaları ("H. Alper Yılmaz") kabul edilir; son sözcük (soyad) tam yazılmalıdır.
 */
export function adSoyadGecerli(deger: string | null | undefined, secenek: { yetkili?: boolean } = {}): boolean {
  if (bosMu(deger)) return false;
  let sozcukler = deger!.trim().split(/\s+/);

  if (secenek.yetkili) {
    while (sozcukler.length > 0 && unvanMi(sozcukler[0])) sozcukler = sozcukler.slice(1);
    // "Öğr. Üyesi" gibi iki parçalı unvanlar da baştan atıldı; geriye ad soyad kalmalı.
    if (sozcukler.length < 2) return false;
    const soyad = sozcukler[sozcukler.length - 1];
    if (!HARF_SOZCUK.test(soyad)) return false;
    return sozcukler.every((s) => HARF_SOZCUK.test(s) || KISALTMA.test(s));
  }

  return sozcukler.length >= 2 && sozcukler.every((s) => HARF_SOZCUK.test(s));
}
