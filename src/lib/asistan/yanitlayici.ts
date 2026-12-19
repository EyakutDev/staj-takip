import { RESMI_TATILLER_2027, STAJ_KURALLARI } from "../config/staj-kurallari";
import { isGunuSay } from "../domain/kurallar";
import { bitisTarihiBul, type AtlananTatil } from "../domain/tarih-ayarlayici";

/**
 * Staj asistanının arayüzü. Şimdilik anahtar kelimeyle çalışan SAHTE bir yanıtlayıcı var.
 * Yapay zekâ fazında aynı arayüzü uygulayan, kaynakları ve onaylı yanıt arşivini kullanan
 * gerçek sürüm takılacak; arayüz kodu değişmeyecek.
 *
 * Tarih hesabını model yapmaz: hesap soruları `bitisTarihiBul` ile yanıtlanır (KARARLAR 8).
 * Yanıtlardaki bilgiler docs/kaynaklar/KAYNAKLAR.md'deki resmî belgelerden alınmıştır.
 */
export interface Kaynak {
  baslik: string;
  madde?: string;
  guncelleme: string;
}

/** Asistanın tarih fonksiyonuyla yaptığı hesap; yanıtta takvim şeridi olarak çizilir. */
export interface TarihHesabi {
  baslangic: string;
  bitis: string;
  isGunu: number;
  cumartesi: boolean;
  atlananTatiller: AtlananTatil[];
  /** Belgenin en geç yükleneceği gün (md. 21, başlangıçtan 20 takvim günü önce). */
  sonYukleme: string;
}

export type AsistanYaniti =
  | {
      tur: "YANIT";
      /** `**kalın**` işaretleri kalın yazılır. */
      metin: string;
      kaynaklar: Kaynak[];
      dogrulandi: boolean;
      hesap?: TarihHesabi;
      /** Hesap kartından sonra gelen metin. */
      ek?: string;
      /** Sarı not: yayımlanmamış bilgi, kaynak çelişkisi. */
      not?: string;
    }
  | { tur: "KAPSAM_DISI"; metin: string }
  | { tur: "YETKILIYE_AKTARILDI"; metin: string };

/** Öğrencinin kendi kaydından gelen bilgiler (kişisel sorular için). Modele TC gibi bilgiler gitmez. */
export interface SoruBaglami {
  baslangic?: string;
  cumartesi?: boolean;
}

export interface Yanitlayici {
  yanitla(soru: string, baglam?: SoruBaglami): Promise<AsistanYaniti>;
}

/** Arayüzde öneri olarak gösterilen sorular. */
export const ORNEK_SORULAR = [
  "Formu ne zamana kadar yüklemeliyim?",
  "Ücretli stajda hangi belgeler gerekiyor?",
  "2027-07-05 ile 2027-08-02 arası kaç iş günü?",
];

/** Asistanın okuduğu resmî kaynak sayısı ve indirildikleri gün (KAYNAKLAR.md). */
export const KAYNAK_OZETI = { sayi: 12, guncelleme: "2026-12-18" };

const INDIRME = KAYNAK_OZETI.guncelleme;
export const KAYNAKLAR = {
  denetim: { baslik: "Denetim kuralları", guncelleme: "2026-10-17" },
  elKitabi: { baslik: "Staj el kitabı 2025", guncelleme: INDIRME },
  takvim: { baslik: "Akademik takvim 2026–27", guncelleme: INDIRME },
  yonerge: { baslik: "Fakülte staj yönergesi", guncelleme: INDIRME },
  bolumSayfasi: { baslik: "Bölüm staj sayfası", guncelleme: INDIRME },
  basvuruSureci: { baslik: "Staj başvuru süreci", guncelleme: INDIRME },
  ek1: { baslik: "EK-1 formu", guncelleme: INDIRME },
} satisfies Record<string, Kaynak>;

const SSS: { anahtarlar: string[]; yanit: string; kaynaklar: Kaynak[] }[] = [
  {
    anahtarlar: ["ücret", "ek 2", "ek2", "ek-2", "maaş", "hangi belge"],
    yanit: "Ücretsiz stajda EK-1 ve EK-3 (Excel listesi) yüklenir. Ücretli stajda bunlara EK-2 eklenir; toplam 3 belge.",
    kaynaklar: [KAYNAKLAR.bolumSayfasi, KAYNAKLAR.elKitabi],
  },
  {
    anahtarlar: ["sigorta", "işe giriş", "bildirge", "sgk"],
    yanit:
      "Sigorta girişini fakülte yapar. Staja yaklaşık 3 gün kala e-Devlet'ten 4A işe giriş bildirgeni kontrol et; sigorta girişi olmadan staja başlanmaz. Yurt dışı stajında SGK girişi istenmez.",
    kaynaklar: [KAYNAKLAR.basvuruSureci],
  },
  {
    anahtarlar: ["defter"],
    yanit:
      "Evet, 12 punto Arial, Calibri, Tahoma ya da Times New Roman ile bilgisayarda yazabilirsin. Her iş günü için en az bir sayfa yaz; her sayfayı işyeri sorumlusuna imzalatıp kaşelet.",
    kaynaklar: [{ ...KAYNAKLAR.elKitabi, madde: "Staj defteri" }],
  },
  {
    anahtarlar: ["sicil", "zarf"],
    yanit:
      "Staj sicil fişini işyeri doldurur ve kapalı zarf içinde sana verir ya da postalar. Defterle birlikte komisyon üyelerinden birine elden teslim edilir; kargo kabul edilmez.",
    kaynaklar: [{ ...KAYNAKLAR.yonerge, madde: "md. 7/c" }, KAYNAKLAR.elKitabi],
  },
];

const KAPSAM_DISI = ["e-posta şifre", "şifremi", "wifi", "yemekhane", "harç", "ders kaydı"];

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
/** Ay adlarının ayrılma (-den) ve yönelme (-e) ekleri. */
const AY_EKLERI = [
  ["'tan", "'a"], ["'tan", "'a"], ["'tan", "'a"], ["'dan", "'a"], ["'tan", "'a"], ["'dan", "'a"],
  ["'dan", "'a"], ["'tan", "'a"], ["'den", "'e"], ["'den", "'e"], ["'dan", "'a"], ["'tan", "'a"],
];
const GUN_YONELME = ["pazara", "pazartesiye", "salıya", "çarşambaya", "perşembeye", "cumaya", "cumartesiye"];

const iki = (n: number) => String(n).padStart(2, "0");
const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** "6 Eylül 2027 Pazartesi" */
export function uzunTarih(iso: string): string {
  return utc(iso).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", weekday: "long", timeZone: "UTC" });
}

/** "6 Eylül" ve ekli hâlleri: "6 Eylül'den", "6 Eylül'e". */
function gunAy(iso: string, ek?: "den" | "e"): string {
  const d = utc(iso);
  const ay = d.getUTCMonth();
  const ad = AYLAR[ay].charAt(0).toLocaleUpperCase("tr-TR") + AYLAR[ay].slice(1);
  return `${d.getUTCDate()} ${ad}${ek ? AY_EKLERI[ay][ek === "den" ? 0 : 1] : ""}`;
}

function gunEkle(iso: string, gun: number): string {
  const d = utc(iso);
  d.setUTCDate(d.getUTCDate() + gun);
  return d.toISOString().slice(0, 10);
}

/** Sorudaki tarihleri bulur: 2027-08-09, 09.08.2027 ya da "9 Ağustos (2027)". Yıl yoksa varsayılan yıl. */
export function tarihleriBul(metin: string, varsayilanYil = 2027): string[] {
  const s = metin.toLocaleLowerCase("tr-TR");
  const bulunan: { konum: number; iso: string }[] = [];
  for (const m of s.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) bulunan.push({ konum: m.index, iso: m[0] });
  for (const m of s.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/g)) {
    bulunan.push({ konum: m.index, iso: `${m[3]}-${iki(+m[2])}-${iki(+m[1])}` });
  }
  const ayDeseni = new RegExp(`\\b(\\d{1,2})\\s+(${AYLAR.join("|")})\\S*(?:\\s+(\\d{4}))?`, "gu");
  for (const m of s.matchAll(ayDeseni)) {
    const yil = m[3] ? +m[3] : varsayilanYil;
    bulunan.push({ konum: m.index, iso: `${yil}-${iki(AYLAR.indexOf(m[2]) + 1)}-${iki(+m[1])}` });
  }
  return bulunan
    .filter((b) => !Number.isNaN(utc(b.iso).getTime()) && utc(b.iso).toISOString().startsWith(b.iso))
    .sort((a, b) => a.konum - b.konum)
    .map((b) => b.iso);
}

/** Soruda cumartesi geçiyorsa niyeti: çalışacak mı? Geçmiyorsa undefined. */
export function cumartesiNiyeti(metin: string): boolean | undefined {
  const s = metin.toLocaleLowerCase("tr-TR");
  if (!s.includes("cumartesi")) return undefined;
  return !/cumartesi[^.?!]*(çalışma(yacağım|yacak|m|z)|çalışmıyor|yok|hayır|olmayacak)/u.test(s);
}

/** Tarih ayarlayıcının hesabı, asistan yanıtındaki biçimde. */
export function tarihHesabi(baslangic: string, cumartesi: boolean) {
  const sonuc = bitisTarihiBul(baslangic, { cumartesi });
  const hesap: TarihHesabi = {
    baslangic,
    bitis: sonuc.bitis,
    isGunu: sonuc.isGunu,
    cumartesi,
    atlananTatiller: sonuc.atlananTatiller,
    sonYukleme: gunEkle(baslangic, -STAJ_KURALLARI.basvuruEnGecGunOnce),
  };
  return { sonuc, hesap };
}

function bitisYaniti(baslangic: string, cumartesi: boolean): AsistanYaniti {
  const { sonuc, hesap } = tarihHesabi(baslangic, cumartesi);
  let metin = `Stajın **${uzunTarih(sonuc.bitis)}** biter.`;
  const atlanan = sonuc.atlananTatiller;
  if (atlanan.length > 0) {
    const tatilsiz = bitisTarihiBul(baslangic, { cumartesi, tatiller: new Map() }).bitis;
    const adlar = atlanan.map((t) => `${gunAy(t.tarih)} ${t.ad}`);
    const denk =
      atlanan.length === 1
        ? `${adlar[0]} ${GUN_YONELME[utc(atlanan[0].tarih).getUTCDay()]} denk geliyor`
        : `${adlar.slice(0, -1).join(", ")} ve ${adlar.at(-1)} iş gününe denk geliyor`;
    metin += ` ${denk}; bayramlar iş günü sayılmadığı için bitiş ${gunAy(tatilsiz, "den")} ${gunAy(sonuc.bitis, "e")} kayıyor.`;
  }

  const gunAdi = utc(baslangic).toLocaleDateString("tr-TR", { weekday: "long", timeZone: "UTC" }).toLocaleLowerCase("tr-TR");
  const baslangicNotu = !sonuc.baslangicIsGunu
    ? `Başlangıç günü (${gunAdi}) iş günü değil; stajı bir iş gününde başlatmalısın.`
    : sonuc.pazartesi
      ? "Başlangıç pazartesi, uygun."
      : `Başlangıç ${gunAdi}; özel bir durum yoksa staj pazartesi başlar.`;
  const ek = `${baslangicNotu} Belgeni en geç **${uzunTarih(hesap.sonYukleme)}** yüklemelisin.`;

  const p = sonuc.pencere;
  const not =
    p.durum === "BILINMIYOR"
      ? `${p.neden.replace("güz yarıyılı", "güz")} Yayımlanınca bitiş tarihin kontrol edilir.`
      : p.durum === "ERKEN"
        ? `Staj bahar bütünlemesinden sonra, en erken ${uzunTarih(p.enErken)} başlayabilir.`
        : p.durum === "GEC"
          ? `Staj güz yarıyılından önce, en geç ${uzunTarih(p.enGec)} bitmeli.`
          : undefined;

  return {
    tur: "YANIT",
    metin,
    hesap,
    ek,
    not,
    kaynaklar: [{ ...KAYNAKLAR.denetim, madde: "md. 26" }, KAYNAKLAR.elKitabi, KAYNAKLAR.takvim],
    dogrulandi: false,
  };
}

/** Yanıtı üretir (eşzamanlı). Arayüz `sahteYanitlayici` üzerinden çağırır. */
export function yanitUret(soru: string, baglam: SoruBaglami = {}): AsistanYaniti {
  const s = soru.toLocaleLowerCase("tr-TR");

  if (KAPSAM_DISI.some((k) => s.includes(k))) {
    return {
      tur: "KAPSAM_DISI",
      metin: "Ben yalnızca staj süreciyle ilgili soruları yanıtlayabiliyorum. Bu konu için öğrenci işleri veya bilgi işlem birimine başvurabilirsin.",
    };
  }

  const tarihler = tarihleriBul(soru);
  const niyet = cumartesiNiyeti(soru);

  // İki tarih: aradaki iş günü sayısı.
  if (tarihler.length === 2 && (s.includes("gün") || s.includes("yeter"))) {
    const n = isGunuSay(tarihler[0], tarihler[1], RESMI_TATILLER_2027);
    const tam = n === STAJ_KURALLARI.isGunuSayisi;
    return {
      tur: "YANIT",
      metin: `${uzunTarih(tarihler[0])} ile ${uzunTarih(tarihler[1])} arası hafta sonları ve resmî tatiller hariç **${n} iş günü** ediyor. ${
        tam
          ? `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bu aralık uygun.`
          : `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bitiş tarihini buna göre ayarlaman gerekir.`
      }`,
      kaynaklar: [{ ...KAYNAKLAR.denetim, madde: "md. 26" }, KAYNAKLAR.elKitabi],
      dogrulandi: false,
    };
  }

  // Tek tarih: bitiş tarihi hesabı.
  if (tarihler.length === 1 && /biter|bitiş|bitir|ne zaman|kaç/u.test(s)) {
    return bitisYaniti(tarihler[0], niyet ?? baglam.cumartesi ?? false);
  }

  // Kişisel: kendi başvurusundaki tarihten.
  if (baglam.baslangic && /son yükleme|son gün|ne zamana kadar|en geç/u.test(s)) {
    const son = gunEkle(baglam.baslangic, -STAJ_KURALLARI.basvuruEnGecGunOnce);
    return {
      tur: "YANIT",
      metin: `Başvurundaki başlangıç tarihi ${uzunTarih(baglam.baslangic)}. Belgelerini en geç **${uzunTarih(son)}** yüklemelisin; başlangıçtan ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce.`,
      not: "Staj el kitabı en geç 15 gün önce diyor; sistem denetim kurallarındaki 20 günü esas alıyor. Çelişki komisyona soruldu.",
      kaynaklar: [{ ...KAYNAKLAR.denetim, madde: "md. 21" }, KAYNAKLAR.ek1],
      dogrulandi: false,
    };
  }

  if (baglam.baslangic && niyet !== undefined && /değiş|çalışırsam|ne olur/u.test(s)) {
    const hayir = bitisTarihiBul(baglam.baslangic, { cumartesi: false }).bitis;
    const evet = tarihHesabi(baglam.baslangic, true);
    return {
      tur: "YANIT",
      metin: `Başvurundaki başlangıç ${gunAy(baglam.baslangic)}. Cumartesi çalışmazsan staj **${gunAy(hayir)}**, cumartesi çalışırsan **${gunAy(evet.hesap.bitis)}** biter.`,
      hesap: evet.hesap,
      ek: "Cumartesi çalışacaksan EK-1'de cumartesi alanına E yaz; işletmenin cumartesi çalıştığı sicil fişinde de belirtilmeli.",
      kaynaklar: [KAYNAKLAR.elKitabi, { ...KAYNAKLAR.denetim, madde: "md. 26" }],
      dogrulandi: false,
    };
  }

  const eslesen = SSS.find((x) => x.anahtarlar.some((k) => s.includes(k)));
  if (eslesen) return { tur: "YANIT", metin: eslesen.yanit, kaynaklar: eslesen.kaynaklar, dogrulandi: false };

  return {
    tur: "YETKILIYE_AKTARILDI",
    metin: "Bu soruya kaynaklarda güvenilir bir yanıt bulamadım, bu yüzden tahmin yürütmüyorum. Sorunu staj komisyonuna ilettim; yanıtlandığında bildirim alacaksın.",
  };
}

export const sahteYanitlayici: Yanitlayici = {
  async yanitla(soru, baglam) {
    await new Promise((r) => setTimeout(r, 500));
    return yanitUret(soru, baglam);
  },
};
