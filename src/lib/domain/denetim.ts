import { STAJ_KURALLARI, type FormBaslikKutusu } from "../config/staj-kurallari";
import {
  adSoyadGecerli,
  bosMu,
  dahiliNumaraMi,
  ehDegeri,
  epostaBicimiGecerli,
  ogrenciNoGecerli,
  tarihCoz,
  tcAlaniniAyir,
  tcKimlikBicimiGecerli,
  telefonBicimiGecerli,
  telefonlariAyir,
  telefonTuru,
} from "./bicim";
import { aralikTatilleri, gunFarki, isGunuSay, takvimPenceresiDenetle } from "./kurallar";
import type { KontrolMaddesi } from "./types";

/**
 * EK-1 zorunlu staj kabul formu denetimi: docs/denetim_kurallari.html (sürüm 1, 25 madde).
 *
 * Model, formdaki alanların değerini okur (`Ek1Okuma`); "Kuralla karar" maddelerinde karar bu
 * dosyadaki kodla verilir. "Modelle karar" ve "Model ve PDF incelemesi" maddeleri (0, 9, 10, 19,
 * 20, 22) denetçi arayüzünün işidir. Md. 25 modelle karar maddesidir; model başlık kutusunu
 * okuduysa iki geçerli sürümle karşılaştırma burada yapılabilir.
 */

export type MaddeSonucu = "DOGRU" | "YANLIS" | "BELIRSIZ";
export type KararTuru = "KURAL" | "MODEL" | "MODEL_PDF";

export interface MaddeKarari {
  madde: number;
  sonuc: MaddeSonucu;
  gerekce: string;
  kararTuru: KararTuru;
  okunamadi?: boolean;
}

export interface MaddeTanimi {
  madde: number;
  baslik: string;
  kararTuru: KararTuru;
}

/** Kural belgesindeki 25 madde (23 ve 24 kaldırıldı). */
export const EK1_MADDELERI: MaddeTanimi[] = [
  { madde: 0, baslik: "Belge türü", kararTuru: "MODEL" },
  { madde: 1, baslik: "Öğrenci numarası", kararTuru: "KURAL" },
  { madde: 2, baslik: "Ad soyad", kararTuru: "KURAL" },
  { madde: 3, baslik: "TC kimlik numarası", kararTuru: "KURAL" },
  { madde: 4, baslik: "E-posta ve telefon", kararTuru: "KURAL" },
  { madde: 5, baslik: "Firma adı", kararTuru: "KURAL" },
  { madde: 6, baslik: "Faaliyet alanı", kararTuru: "KURAL" },
  { madde: 7, baslik: "Firma telefonu", kararTuru: "KURAL" },
  { madde: 8, baslik: "Firma e-postası", kararTuru: "KURAL" },
  { madde: 9, baslik: "Çalışan sayısı", kararTuru: "MODEL" },
  { madde: 10, baslik: "Mühendis sayısı", kararTuru: "MODEL" },
  { madde: 11, baslik: "Yurt dışı stajı", kararTuru: "KURAL" },
  { madde: 12, baslik: "Staj tarihleri", kararTuru: "KURAL" },
  { madde: 13, baslik: "Cumartesi", kararTuru: "KURAL" },
  { madde: 14, baslik: "Ücret", kararTuru: "KURAL" },
  { madde: 15, baslik: "Yetkili ad soyad", kararTuru: "KURAL" },
  { madde: 16, baslik: "Görev unvanı", kararTuru: "KURAL" },
  { madde: 17, baslik: "Yetkili e-postası", kararTuru: "KURAL" },
  { madde: 18, baslik: "Yetkili telefonu", kararTuru: "KURAL" },
  { madde: 19, baslik: "Kaşe", kararTuru: "MODEL_PDF" },
  { madde: 20, baslik: "Yetkili imzası", kararTuru: "MODEL_PDF" },
  { madde: 21, baslik: "Onay tarihi ve teslim", kararTuru: "KURAL" },
  { madde: 22, baslik: "Öğrenci imzası", kararTuru: "MODEL_PDF" },
  { madde: 25, baslik: "Form başlık kutusu", kararTuru: "MODEL" },
  { madde: 26, baslik: "Staj tarihlerinin uygunluğu", kararTuru: "KURAL" },
];

/** Bir bölüme basılmış kaşede okunan bilgiler (kaşe istisnası için). */
export interface KaseOkumasi {
  /** Kaşede telefon numarası yazıyor mu. */
  telefon?: boolean;
  /** Kaşede e-posta adresi yazıyor mu. */
  eposta?: boolean;
}

/** Modelin formdan okuduğu ham alan değerleri. Okunamayan alan `undefined` bırakılır. */
export interface Ek1Okuma {
  ogrenciNo?: string;
  adSoyad?: string;
  tcKimlik?: string;
  uyruk?: string;
  ogrenciEposta?: string;
  ogrenciTelefon?: string;
  firmaAdi?: string;
  faaliyetAlani?: string;
  firmaTelefon?: string;
  firmaEposta?: string;
  yurtDisi?: string;
  baslangic?: string;
  bitis?: string;
  cumartesi?: string;
  ucret?: string;
  yetkiliAdSoyad?: string;
  yetkiliUnvan?: string;
  yetkiliEposta?: string;
  yetkiliTelefon?: string;
  onayTarihi?: string;
  /** Md. 9 ve 10 modelle karar verilir; değerler görüntüleme ve firma karşılaştırması için. */
  calisanSayisi?: string;
  muhendisSayisi?: string;
  /** "Yapacağı Staj Türü ve Gün Sayısı" alanındaki gün sayısı. */
  gunSayisi?: string;
  /** Firma bölümüne basılmış kaşe (md. 7, 8). */
  firmaKasesi?: KaseOkumasi;
  /** İmza/Kaşe kutusundaki kaşe (md. 17, 18). */
  yetkiliKasesi?: KaseOkumasi;
  /** Md. 25: başlık kutusundaki beş alan, model okuduysa. */
  baslikKutusu?: FormBaslikKutusu;
}

export interface DenetimBaglami {
  /** Belgenin sisteme yüklendiği gün (ISO). Md. 21. */
  yuklemeTarihi: string;
  /** Öğrenci numarasındaki giriş yılının üst sınırı. Verilmezse yükleme yılı. */
  buYil?: number;
  /** Verilmezse staj tarihlerinin yıllarına ait tatil takvimi. */
  tatiller?: string[];
}

const dogru = (madde: number, gerekce: string): MaddeKarari => ({ madde, sonuc: "DOGRU", gerekce, kararTuru: "KURAL" });
const yanlis = (madde: number, gerekce: string): MaddeKarari => ({ madde, sonuc: "YANLIS", gerekce, kararTuru: "KURAL" });
const belirsiz = (madde: number, gerekce: string, kararTuru: KararTuru = "KURAL"): MaddeKarari => ({
  madde,
  sonuc: "BELIRSIZ",
  gerekce,
  kararTuru,
});

const tarihGoster = (iso: string) => iso.split("-").reverse().join(".");

// ── Öğrencinin ──────────────────────────────────────────────────────────────

export function madde1(o: Ek1Okuma, buYil: number): MaddeKarari {
  if (bosMu(o.ogrenciNo)) return yanlis(1, "Öğrenci numarası yazılmamış.");
  const no = o.ogrenciNo!.trim();
  if (!/^\d{12}$/.test(no)) return yanlis(1, `"${no}" 12 haneli ve yalnızca rakamdan oluşmuyor.`);
  if (no.slice(4, 9) !== STAJ_KURALLARI.ogrenciNoBirimKodu)
    return yanlis(1, `"${no}" YYYY${STAJ_KURALLARI.ogrenciNoBirimKodu}NNN düzenine uymuyor.`);
  if (!ogrenciNoGecerli(no, buYil, STAJ_KURALLARI.ogrenciNoBirimKodu, STAJ_KURALLARI.ilkGirisYili))
    return yanlis(1, `Giriş yılı ${no.slice(0, 4)}, ${STAJ_KURALLARI.ilkGirisYili}–${buYil} aralığında değil.`);
  return dogru(1, `"${no}" biçime uyuyor, giriş yılı ${no.slice(0, 4)}.`);
}

export function madde2(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.adSoyad)) return yanlis(2, "Ad soyad yazılmamış.");
  return adSoyadGecerli(o.adSoyad)
    ? dogru(2, "Ad ve soyad yalnızca harflerden oluşuyor.")
    : yanlis(2, `"${o.adSoyad!.trim()}" en az iki sözcük, yalnızca harf ve her sözcükte en az iki harf koşuluna uymuyor.`);
}

export function madde3(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.tcKimlik)) return yanlis(3, "TC kimlik numarası yazılmamış.");
  const { numara, ek } = tcAlaniniAyir(o.tcKimlik!);
  if (!/^\d{11}$/.test(numara)) return yanlis(3, "Numara 11 haneli ve yalnızca rakamdan oluşmuyor.");
  if (!tcKimlikBicimiGecerli(numara)) return yanlis(3, "Numara kontrol hanelerine uymuyor ya da 0 ile başlıyor.");
  if (numara.startsWith("99") && bosMu(o.uyruk) && bosMu(ek))
    return yanlis(3, "Numara 99 ile başlıyor (yabancı kimlik numarası) ama uyruk yazılmamış.");
  return dogru(3, "Numara kontrol hanelerine uyuyor.");
}

export function madde4(o: Ek1Okuma): MaddeKarari {
  const epostaYok = bosMu(o.ogrenciEposta);
  const telefonYok = bosMu(o.ogrenciTelefon);
  if (epostaYok && telefonYok) return yanlis(4, "E-posta ve telefon yazılmamış.");
  if (telefonYok) return yanlis(4, "Telefon yazılmamış, yalnızca e-posta var.");
  if (epostaYok) return yanlis(4, "E-posta yazılmamış, yalnızca telefon var.");
  if (!epostaBicimiGecerli(o.ogrenciEposta)) return yanlis(4, `"${o.ogrenciEposta!.trim()}" e-posta biçimine uymuyor.`);
  if (!telefonBicimiGecerli(o.ogrenciTelefon!))
    return yanlis(4, `"${o.ogrenciTelefon!.trim()}" bir cep telefonu numarası değil.`);
  return dogru(4, "E-posta ve cep telefonu biçimleri doğru.");
}

// ── Staj yapılan yerin ──────────────────────────────────────────────────────

function doluMu(madde: number, deger: string | undefined, ad: string): MaddeKarari {
  return bosMu(deger) ? yanlis(madde, `${ad} yazılmamış.`) : dogru(madde, `${ad} yazılmış.`);
}

export const madde5 = (o: Ek1Okuma) => doluMu(5, o.firmaAdi, "Firma adı");
export const madde6 = (o: Ek1Okuma) => doluMu(6, o.faaliyetAlani, "Faaliyet alanı");

/** Alandaki numaralardan biri telefon biçimine uyuyor mu. */
function gecerliTelefonVarMi(deger: string | undefined): boolean {
  if (bosMu(deger)) return false;
  return telefonlariAyir(deger!).some((n) => telefonTuru(n) !== null);
}

export function madde7(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.firmaTelefon)) {
    return o.firmaKasesi?.telefon
      ? dogru(7, "Alan boş, ancak firma bölümündeki kaşede telefon yazıyor (kaşe istisnası).")
      : yanlis(7, "Firma telefonu yazılmamış ve kaşede de telefon yok.");
  }
  return gecerliTelefonVarMi(o.firmaTelefon)
    ? dogru(7, "Telefon biçimine uyan bir numara var.")
    : yanlis(7, `"${o.firmaTelefon!.trim()}" telefon biçimine uymuyor (kısa ya da dahili numara olabilir).`);
}

function epostaMaddesi(madde: number, deger: string | undefined, kase: KaseOkumasi | undefined, ad: string) {
  if (bosMu(deger)) {
    return kase?.eposta
      ? dogru(madde, `Alan boş, ancak kaşede e-posta yazıyor (kaşe istisnası).`)
      : yanlis(madde, `${ad} yazılmamış ve kaşede de e-posta yok.`);
  }
  return epostaBicimiGecerli(deger)
    ? dogru(madde, `${ad} e-posta biçimine uyuyor.`)
    : yanlis(madde, `"${deger!.trim()}" e-posta biçimine uymuyor.`);
}

export const madde8 = (o: Ek1Okuma) => epostaMaddesi(8, o.firmaEposta, o.firmaKasesi, "Firma e-postası");

function ehMaddesi(madde: number, deger: string | undefined, ad: string): MaddeKarari {
  const eh = ehDegeri(deger);
  if (eh) return dogru(madde, `${ad}: ${eh === "E" ? "Evet" : "Hayır"}.`);
  return bosMu(deger)
    ? yanlis(madde, `${ad} alanı boş.`)
    : yanlis(madde, `${ad} alanında "${deger!.trim()}" yazıyor; E, H, Evet ya da Hayır olmalı.`);
}

export const madde11 = (o: Ek1Okuma) => ehMaddesi(11, o.yurtDisi, "Yurt dışı stajı");

export function madde12(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.baslangic) || bosMu(o.bitis)) return yanlis(12, "Başlama ya da bitiş tarihi yazılmamış.");
  const bas = tarihCoz(o.baslangic);
  const bit = tarihCoz(o.bitis);
  if (!bas) return yanlis(12, `Başlama tarihi "${o.baslangic!.trim()}" tarih biçimine uymuyor.`);
  if (!bit) return yanlis(12, `Bitiş tarihi "${o.bitis!.trim()}" tarih biçimine uymuyor.`);
  if (bas >= bit) return yanlis(12, "Başlama tarihi bitiş tarihinden önce değil.");
  return dogru(12, `${tarihGoster(bas)} – ${tarihGoster(bit)}.`);
}

export const madde13 = (o: Ek1Okuma) => ehMaddesi(13, o.cumartesi, "Cumartesi çalışma");
export const madde14 = (o: Ek1Okuma) => ehMaddesi(14, o.ucret, "Ücret");

// ── İşveren veya yetkilinin ─────────────────────────────────────────────────

export function madde15(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.yetkiliAdSoyad)) return yanlis(15, "Yetkilinin adı soyadı yazılmamış.");
  return adSoyadGecerli(o.yetkiliAdSoyad, { yetkili: true })
    ? dogru(15, "Yetkilinin adı soyadı harflerden oluşuyor (unvan ve kısaltmalar kabul edilir).")
    : yanlis(15, `"${o.yetkiliAdSoyad!.trim()}" ad soyad kurallarına uymuyor.`);
}

export const madde16 = (o: Ek1Okuma) => doluMu(16, o.yetkiliUnvan, "Görev unvanı");
export const madde17 = (o: Ek1Okuma) => epostaMaddesi(17, o.yetkiliEposta, o.yetkiliKasesi, "Yetkilinin e-postası");

export function madde18(o: Ek1Okuma): MaddeKarari {
  if (bosMu(o.yetkiliTelefon)) {
    return o.yetkiliKasesi?.telefon
      ? dogru(18, "Alan boş, ancak kaşede telefon yazıyor (kaşe istisnası).")
      : yanlis(18, "Yetkilinin telefonu yazılmamış ve kaşede de numara yok.");
  }
  if (gecerliTelefonVarMi(o.yetkiliTelefon)) return dogru(18, "Telefon biçimine uyan bir numara var.");

  const firmaNumarasiVar =
    gecerliTelefonVarMi(o.firmaTelefon) || !!o.firmaKasesi?.telefon || !!o.yetkiliKasesi?.telefon;
  const dahili = telefonlariAyir(o.yetkiliTelefon!).some(dahiliNumaraMi);
  if (dahili && firmaNumarasiVar)
    return dogru(18, "Dahili numara yazılmış; firmanın telefonu formda ya da kaşede var.");
  if (dahili) return yanlis(18, "Yalnızca dahili numara var; firmanın telefonu formda ya da kaşede yazmıyor.");
  return yanlis(18, `"${o.yetkiliTelefon!.trim()}" telefon biçimine uymuyor.`);
}

// ── Öğrencinin onayı ───────────────────────────────────────────────────────

export function madde21(o: Ek1Okuma, b: DenetimBaglami): MaddeKarari {
  if (bosMu(o.onayTarihi)) return yanlis(21, "Öğrenci onayı kısmına tarih yazılmamış.");
  const onay = tarihCoz(o.onayTarihi);
  if (!onay) return yanlis(21, `Onay tarihi "${o.onayTarihi!.trim()}" tarih biçimine uymuyor.`);
  if (onay > b.yuklemeTarihi)
    return yanlis(21, `Onay tarihi (${tarihGoster(onay)}) yükleme tarihinden (${tarihGoster(b.yuklemeTarihi)}) sonra.`);

  const bas = tarihCoz(o.baslangic);
  if (!bas) return belirsiz(21, "Staj başlangıç tarihi okunamadığı için teslim süresi hesaplanamadı.");
  const fark = gunFarki(b.yuklemeTarihi, bas);
  const gerekli = STAJ_KURALLARI.basvuruEnGecGunOnce;
  if (fark < gerekli)
    return yanlis(21, `Belge staj başlangıcından ${fark} gün önce yüklenmiş; en az ${gerekli} gün önce yüklenmeliydi.`);
  return dogru(21, `Belge staj başlangıcından ${fark} gün önce yüklenmiş.`);
}

// ── Form ve tarihler ────────────────────────────────────────────────────────

const BASLIK_ALANLARI: { alan: keyof FormBaslikKutusu; ad: string }[] = [
  { alan: "dokumanNo", ad: "Doküman No" },
  { alan: "ilkYayinTarihi", ad: "İlk Yayın Tarihi" },
  { alan: "revizyonTarihi", ad: "Revizyon Tarihi" },
  { alan: "revizyonNo", ad: "Revizyon No" },
  { alan: "sayfaNo", ad: "Sayfa No" },
];

const baslikSade = (v: string) => (bosMu(v) ? "" : v.replace(/\s/g, ""));

/** Başlık kutusu iki geçerli sürümden birine birebir uyuyorsa o sürümün adı, yoksa null. */
export function formSurumuBul(kutu: FormBaslikKutusu): string | null {
  const surum = STAJ_KURALLARI.formSurumleri.find((s) =>
    BASLIK_ALANLARI.every(({ alan }) => baslikSade(kutu[alan]) === baslikSade(s[alan])),
  );
  return surum?.ad ?? null;
}

export function madde25(o: Ek1Okuma): MaddeKarari {
  if (!o.baslikKutusu) return belirsiz(25, "Başlık kutusu okunmadı; model değerlendirmesi bekleniyor.", "MODEL");
  const surum = formSurumuBul(o.baslikKutusu);
  if (surum) return { madde: 25, sonuc: "DOGRU", gerekce: `Başlık kutusu ${surum} sürümüyle aynı.`, kararTuru: "MODEL" };

  // En yakın sürüme göre farklı alanları say.
  const farklar = STAJ_KURALLARI.formSurumleri
    .map((s) => ({
      s,
      farkli: BASLIK_ALANLARI.filter(({ alan }) => baslikSade(o.baslikKutusu![alan]) !== baslikSade(s[alan])),
    }))
    .sort((a, b) => a.farkli.length - b.farkli.length)[0];
  const liste = farklar.farkli.map((f) => f.ad).join(", ");
  return {
    madde: 25,
    sonuc: "YANLIS",
    gerekce: `Başlık kutusu geçerli sürümlerin hiçbirine uymuyor; ${farklar.s.ad} ile farklı alanlar: ${liste}.`,
    kararTuru: "MODEL",
  };
}

export function madde26(o: Ek1Okuma, b: DenetimBaglami): MaddeKarari {
  const bas = tarihCoz(o.baslangic);
  const bit = tarihCoz(o.bitis);
  if (!bas || !bit || bas >= bit) return yanlis(26, "Staj tarihleri geçerli olmadığı için uygunluk denetlenemedi (bkz. md. 12).");

  const istenen = STAJ_KURALLARI.isGunuSayisi;
  if (!bosMu(o.gunSayisi)) {
    const yazilan = Number(o.gunSayisi!.replace(/\D/g, ""));
    if (yazilan !== istenen) return yanlis(26, `Formda ${o.gunSayisi!.trim()} gün yazıyor; yaz stajı ${istenen} iş günüdür.`);
  }

  const cumartesi = ehDegeri(o.cumartesi) === "E";
  const tatiller = b.tatiller ?? aralikTatilleri(bas, bit);
  const sayi = isGunuSay(bas, bit, tatiller, { cumartesi });
  const aralik = `${tarihGoster(bas)} – ${tarihGoster(bit)}`;
  const cumartesiNotu = cumartesi ? " (cumartesiler dahil)" : "";
  const sorunlar: string[] = [];
  if (sayi !== istenen) sorunlar.push(`${aralik} arası ${sayi} iş günü${cumartesiNotu}; tam ${istenen} olmalı.`);

  const pencere = takvimPenceresiDenetle(bas, bit);
  if (pencere.durum === "ERKEN")
    sorunlar.push(`Staj bahar bütünlemesi bitmeden başlıyor; en erken ${tarihGoster(pencere.enErken)}.`);
  if (pencere.durum === "GEC")
    sorunlar.push(
      pencere.guzBaslangici
        ? `Staj ${tarihGoster(pencere.guzBaslangici)} tarihinde başlayan güz yarıyılına denk geliyor.`
        : `Staj en geç ${tarihGoster(pencere.enGec)} tarihinde bitmeli.`,
    );

  if (sorunlar.length > 0) return yanlis(26, sorunlar.join(" "));
  if (pencere.durum === "BILINMIYOR")
    return belirsiz(26, `${aralik} arası ${istenen} iş günü${cumartesiNotu}, ancak ${pencere.neden}`);
  return dogru(26, `${aralik} arası ${istenen} iş günü${cumartesiNotu}; akademik takvime uygun.`);
}

/**
 * Kuralla karar verilen bütün maddeleri (ve okunduysa md. 25'i) çalıştırır.
 * Model maddeleri (0, 9, 10, 19, 20, 22) burada yoktur; denetçi arayüzü ekler.
 */
export function ek1KuralDenetimi(o: Ek1Okuma, b: DenetimBaglami): MaddeKarari[] {
  const buYil = b.buYil ?? Number(b.yuklemeTarihi.slice(0, 4));
  const kararlar = [
    madde1(o, buYil),
    madde2(o),
    madde3(o),
    madde4(o),
    madde5(o),
    madde6(o),
    madde7(o),
    madde8(o),
    madde11(o),
    madde12(o),
    madde13(o),
    madde14(o),
    madde15(o),
    madde16(o),
    madde17(o),
    madde18(o),
    madde21(o, b),
    madde26(o, b),
  ];
  if (o.baslikKutusu) kararlar.push(madde25(o));
  return kararlar.sort((x, y) => x.madde - y.madde);
}

const SONUC_ESLEME: Record<MaddeSonucu, KontrolMaddesi["sonuc"]> = {
  DOGRU: "TAMAM",
  YANLIS: "EKSIK",
  BELIRSIZ: "UYARI",
};

/** Ekranlardaki kontrol maddesi kimliği: "md-4" gibi. */
export const maddeKimligi = (madde: number) => `md-${madde}`;

/**
 * Denetim kararlarını ekranların kullandığı kontrol maddelerine çevirir.
 * Doğru → TAMAM, yanlış → EKSIK, belirsiz → UYARI. Model maddeleri (`modelMaddeleri`) olduğu gibi
 * eklenir; madde sırasına göre dizilir.
 */
export function kontrolMaddelerineCevir(
  kararlar: MaddeKarari[],
  modelMaddeleri: KontrolMaddesi[] = [],
): KontrolMaddesi[] {
  const baslik = new Map(EK1_MADDELERI.map((m) => [m.madde, m.baslik]));
  const kuralMaddeleri: KontrolMaddesi[] = kararlar.map((k) => ({
    id: maddeKimligi(k.madde),
    baslik: `${k.madde}. ${baslik.get(k.madde) ?? ""}`,
    sonuc: k.sonuc === "BELIRSIZ" && k.okunamadi ? "OKUNAMADI" : SONUC_ESLEME[k.sonuc],
    aciklama: k.gerekce,
    kaynak: k.kararTuru === "KURAL" ? "KURAL" : "YAPAY_ZEKA",
  }));
  const no = (id: string) => Number(id.replace("md-", ""));
  return [...kuralMaddeleri, ...modelMaddeleri].sort((a, b) => no(a.id) - no(b.id));
}
