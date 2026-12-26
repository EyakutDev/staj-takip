import { resmiTatiller, STAJ_KURALLARI } from "../config/staj-kurallari";
import { isGunuSay } from "../domain/kurallar";
import { aramaMetni } from "../domain/metin";
import { bitisTarihiBul, type AtlananTatil } from "../domain/tarih-ayarlayici";
import type { AktarmaNedeni } from "../domain/types";

/**
 * Staj asistanının yanıt türleri ve deterministik hesapları.
 * Tarih hesabını model yapmaz: hesap soruları `bitisTarihiBul` ile yanıtlanır (KARARLAR 8).
 * Yanıtlardaki bilgiler docs/kaynaklar/KAYNAKLAR.md'deki resmî belgelerden alınmıştır.
 */
export interface Kaynak {
  baslik: string;
  madde?: string;
  guncelleme: string;
  alinti?: string;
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
  | { tur: "KAPSAM_DISI" | "HATA"; metin: string }
  | { tur: "YETKILIYE_AKTARILDI"; metin: string; neden?: AktarmaNedeni; kaynaklar?: Kaynak[] };

export const SORU_UZUNLUGU = 600;
export const ASISTAN_HATASI = "Asistana şu anda ulaşılamıyor. Biraz sonra tekrar dene.";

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
  "Staj defterine kaç sayfa yazmalıyım?",
  "2027-07-05 ile 2027-08-02 arası kaç iş günü?",
];

/** Asistanın kaynaklarının indirildiği gün (KAYNAKLAR.md). */
export const KAYNAK_OZETI = { guncelleme: "2026-12-18" };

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

/*
 * Soru kalıpları `aramaMetni` ile sadeleştirilmiş metinde aranır; bu yüzden Türkçe harfsiz yazılır.
 * Böylece "Son yükleme günüm ne?" ile "son yukleme gunum ne" aynı yanıtı alır.
 */
const KAPSAM_DISI = /e-posta sifre|sifremi|wifi|yemekhane|\bharc(?!am|an|irah)|ders kaydi/u;

const AYLAR = ["ocak", "şubat", "mart", "nisan", "mayıs", "haziran", "temmuz", "ağustos", "eylül", "ekim", "kasım", "aralık"];
const SADE_AYLAR = AYLAR.map(aramaMetni);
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
  const s = aramaMetni(metin);
  const bulunan: { konum: number; iso: string }[] = [];
  for (const m of s.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) bulunan.push({ konum: m.index, iso: m[0] });
  for (const m of s.matchAll(/\b(\d{1,2})[./](\d{1,2})[./](\d{4})\b/g)) {
    bulunan.push({ konum: m.index, iso: `${m[3]}-${iki(+m[2])}-${iki(+m[1])}` });
  }
  const ayDeseni = new RegExp(`\\b(\\d{1,2})\\s+(${SADE_AYLAR.join("|")})\\S*(?:\\s+(\\d{4}))?`, "gu");
  for (const m of s.matchAll(ayDeseni)) {
    const yil = m[3] ? +m[3] : varsayilanYil;
    bulunan.push({ konum: m.index, iso: `${yil}-${iki(SADE_AYLAR.indexOf(m[2]) + 1)}-${iki(+m[1])}` });
  }
  return bulunan
    .filter((b) => !Number.isNaN(utc(b.iso).getTime()) && utc(b.iso).toISOString().startsWith(b.iso))
    .sort((a, b) => a.konum - b.konum)
    .map((b) => b.iso);
}

/** Soruda cumartesi geçiyorsa niyeti: çalışacak mı? Geçmiyorsa undefined. */
export function cumartesiNiyeti(metin: string): boolean | undefined {
  const s = aramaMetni(metin);
  if (!s.includes("cumartesi")) return undefined;
  return !/cumartesi[^.?!]*(calisma(yacagim|yacak|m|z)|calismiyor|yok|hayir|olmayacak)/u.test(s);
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

/** Tarih ve kişisel başvuru hesapları model kullanılmadan çözülür. */
export function yerelYanitUret(soru: string, baglam: SoruBaglami = {}): AsistanYaniti | undefined {
  const s = aramaMetni(soru);

  if (KAPSAM_DISI.test(s)) {
    return {
      tur: "KAPSAM_DISI",
      metin: "Ben yalnızca staj süreciyle ilgili soruları yanıtlayabiliyorum. Bu konu için öğrenci işleri veya bilgi işlem birimine başvurabilirsin.",
    };
  }

  const tarihler = tarihleriBul(soru);
  const niyet = cumartesiNiyeti(soru);

  // İki tarih: aradaki iş günü sayısı.
  if (tarihler.length === 2 && /(?<!uy)gun|yeter/u.test(s)) {
    const [ilk, son] = tarihler;
    const ilkYil = Number(ilk.slice(0, 4));
    const sonYil = Number(son.slice(0, 4));
    if (son < ilk || sonYil - ilkYil > 1) return { tur: "HATA", metin: "Lütfen geçerli bir staj tarih aralığı yaz." };
    const tatiller = sonYil === ilkYil ? resmiTatiller(ilkYil) : [...resmiTatiller(ilkYil), ...resmiTatiller(sonYil)];
    const cumartesi = niyet ?? baglam.cumartesi ?? false;
    const n = isGunuSay(ilk, son, tatiller, { cumartesi });
    const tam = n === STAJ_KURALLARI.isGunuSayisi;
    return {
      tur: "YANIT",
      metin: `${uzunTarih(ilk)} ile ${uzunTarih(son)} arası **${n} iş günü** ediyor. ${
        tam
          ? `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bu aralık uygun.`
          : `Yaz stajı tam ${STAJ_KURALLARI.isGunuSayisi} iş günü olmalı; bitiş tarihini buna göre ayarlaman gerekir.`
      }`,
      kaynaklar: [{ ...KAYNAKLAR.denetim, madde: "md. 26" }, KAYNAKLAR.elKitabi],
      dogrulandi: false,
    };
  }

  // Tek tarih: bitiş tarihi hesabı.
  if (tarihler.length === 1 && /biter|bitis|bitir|basla.*ne zaman/u.test(s) && !/defter|sicil|sigorta/u.test(s)) {
    return bitisYaniti(tarihler[0], niyet ?? baglam.cumartesi ?? false);
  }

  // Kişisel: kendi başvurusundaki tarihten.
  if (baglam.baslangic && /yukleme gunum|yukleme tarihim|basvurumun son|belgelerimi.*(?:ne zaman|en gec)|formu ne zamana kadar yuklemeliyim/u.test(s)) {
    const son = gunEkle(baglam.baslangic, -STAJ_KURALLARI.basvuruEnGecGunOnce);
    return {
      tur: "YANIT",
      metin: `Başvurundaki başlangıç tarihi ${uzunTarih(baglam.baslangic)}. Belgelerini en geç **${uzunTarih(son)}** yüklemelisin; başlangıçtan ${STAJ_KURALLARI.basvuruEnGecGunOnce} gün önce.`,
      not: "Staj el kitabı en geç 15 gün önce diyor. Bu hesap denetim kurallarındaki 20 günü kullanıyor. Teslim için komisyona danışabilirsin.",
      kaynaklar: [{ ...KAYNAKLAR.denetim, madde: "md. 21" }, KAYNAKLAR.ek1],
      dogrulandi: false,
    };
  }

  if (baglam.baslangic && niyet !== undefined && /degis|calisirsam|ne olur/u.test(s)) {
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

  return undefined;
}

/** Örnek konuşma için eşzamanlı yerel yanıtlayıcı. */
export function yanitUret(soru: string, baglam: SoruBaglami = {}): AsistanYaniti {
  return yerelYanitUret(soru, baglam) ?? {
    tur: "YETKILIYE_AKTARILDI",
    metin: "Bu soru için kaynak doğrulaması gerekiyor.",
  };
}
