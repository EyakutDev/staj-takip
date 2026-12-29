import { STAJ_KURALLARI } from "../config/staj-kurallari";
import type { Rol } from "../domain/types";
import { basvurular } from "../mock-data";

/** Sentetik kullanıcılar. Seed bunları veritabanına yazar; sahte depo doğrudan kullanır. */
export interface DemoKullanici {
  id: string;
  eposta: string;
  unvan: string | null;
  ad: string;
  soyad: string;
  rol: Rol;
  numara?: string;
  telefon?: string;
  danismanId?: string;
}

/** Ekranda ve oturumda görünen kullanıcı: ad ve altındaki satır (numara ya da görev). */
export interface OturumKullanicisi {
  id: string;
  rol: Rol;
  ad: string;
  alt: string;
  /** Hesabın oturum sürümü (0 ise yazılmaz). */
  surum?: number;
  /** Deneme hesabı düğmesiyle girildi. */
  demo?: true;
}

export const UNVANLAR = ["Prof. Dr.", "Doç. Dr.", "Dr. Öğr. Üyesi", "Öğr. Gör."];

/** "Doç. Dr. B. Şahin" → { unvan: "Doç. Dr.", ad: "B.", soyad: "Şahin" } */
export function kisiAdiniAyir(tamAd: string) {
  const unvan = UNVANLAR.find((u) => tamAd.startsWith(`${u} `));
  const parcalar = (unvan ? tamAd.slice(unvan.length) : tamAd).trim().split(/\s+/);
  const soyad = parcalar.pop() ?? "";
  return { unvan: unvan ?? null, ad: parcalar.join(" "), soyad };
}

export const tamAd = (k: { unvan: string | null; ad: string; soyad: string }) =>
  [k.unvan, k.ad, k.soyad].filter(Boolean).join(" ");

const GOREV: Record<Rol, string> = {
  OGRENCI: "Öğrenci",
  KOMISYON: "Staj komisyonu",
  BURO: "Staj bürosu",
  DANISMAN: "Danışman",
  YONETICI: "Yönetici",
};

export function oturumKullanicisi(k: Pick<DemoKullanici, "id" | "rol" | "unvan" | "ad" | "soyad"> & { numara?: string | null }): OturumKullanicisi {
  return { id: k.id, rol: k.rol, ad: tamAd(k), alt: k.rol === "OGRENCI" && k.numara ? k.numara : GOREV[k.rol] };
}

const ASCII: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };
const epostaParcasi = (metin: string) =>
  metin.toLocaleLowerCase("tr").replace(/[çğıöşü]/g, (h) => ASCII[h]).replace(/[^a-z0-9]/g, "");

const ogrenciler = [...new Map(basvurular.map((b) => [b.ogrenci.id, b.ogrenci])).values()];

const danismanlar: DemoKullanici[] = [...new Map(ogrenciler.map((o) => [o.danismanId, o.danisman])).entries()].map(([id, ad]) => {
  const kisi = kisiAdiniAyir(ad);
  return { id, rol: "DANISMAN", ...kisi, eposta: `${epostaParcasi(kisi.ad)}.${epostaParcasi(kisi.soyad)}@ornek.edu.tr` };
});

export const demoKullanicilar: DemoKullanici[] = [
  { id: "kom-1", rol: "KOMISYON", eposta: "h.gunes@ornek.edu.tr", ...kisiAdiniAyir("Doç. Dr. H. Güneş") },
  { id: "buro-1", rol: "BURO", eposta: STAJ_KURALLARI.stajBurosuEposta, unvan: null, ad: "Staj", soyad: "Bürosu" },
  ...danismanlar,
  ...ogrenciler.map((o): DemoKullanici => ({
    id: o.id, rol: "OGRENCI", eposta: o.eposta, unvan: null, ad: o.ad, soyad: o.soyad, numara: o.numara, telefon: o.telefon,
    danismanId: o.danismanId,
  })),
  {
    id: "o11", rol: "OGRENCI", ad: "Ece", soyad: "Aydın", unvan: null,
    numara: "202413709111", telefon: "0500 000 00 11", eposta: "ece.aydin@ogr.ornek.edu.tr", danismanId: "dan-1",
  },
];

/**
 * Giriş ekranındaki deneme hesapları. Üç sekme en sık kullanılanları açar, ötekiler listededir. Zeynep'in başvurusu düzeltmede olduğu için
 * belge yükleme ve sürüm yenileme akışı bu hesapla denenebilir. Selin'in tek stajı (2026)
 * tamamlandığı için yeni başvuru açma ve taslak akışı onunla denenir. Ece ilk başvurusunu açar.
 * İki danışman var: her biri yalnızca kendi öğrencilerini görür (Selin'in danışmanı B. Şahin).
 */
export const GIRIS_HESAPLARI = ["o1", "o3", "o8", "o11", "kom-1", "dan-1", "dan-2"] as const;

export const DENEME_SEKMELERI = [
  { id: "o1", etiket: "Öğrenci" },
  { id: "kom-1", etiket: "Komisyon" },
  { id: "dan-2", etiket: "Danışman" },
] as const;

/** Sekmelerde olmayan deneme hesapları ve neyi gösterdikleri. */
export const DIGER_DENEMELER = [
  { id: "o3", aciklama: "belgesi düzeltmede" },
  { id: "o8", aciklama: "stajı bitmiş, yeni başvuru açabilir" },
  { id: "o11", aciklama: "öteki öğrenci hesabı" },
  { id: "dan-1", aciklama: "öteki danışman hesabı" },
] as const;
