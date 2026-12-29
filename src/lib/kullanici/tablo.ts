import { fromBuffer, type Entry, type ZipFile } from "yauzl";
import { kisiAdiniAyir } from "../veri/demo-kullanicilar";
import { EN_COK_KISI, HESAP_ROLLERI, KullaniciHatasi, ROL_ETIKETI, sade, type KisiGirdisi } from "./girdi";

/**
 * Kişi listesini okur: .xlsx ya da .csv. Kullanıcının yüklediği Excel `exceljs` ile açılmaz
 * (docs/DEVIR.md); yalnızca gereken üç parça, boyut sınırıyla ve formüller çalıştırılmadan okunur.
 */
const PARCA_SINIRI = 8 * 1024 * 1024;
const bozuk = () => new KullaniciHatasi("Dosya okunamadı. Örnek dosyayı indirip onu doldur.", 415);

function zipAc(dosya: Buffer) {
  return new Promise<ZipFile>((tamam, hata) =>
    fromBuffer(dosya, { lazyEntries: true, strictFileNames: true }, (e, zip) => (e || !zip ? hata(bozuk()) : tamam(zip))));
}

function parcaOku(zip: ZipFile, girdi: Entry) {
  return new Promise<string>((tamam, hata) => {
    if (girdi.uncompressedSize > PARCA_SINIRI) return hata(new KullaniciHatasi("Dosya çok büyük.", 413));
    zip.openReadStream(girdi, (e, akis) => {
      if (e || !akis) return hata(bozuk());
      const parcalar: Buffer[] = [];
      let toplam = 0;
      akis.on("data", (p: Buffer) => {
        toplam += p.length;
        if (toplam > PARCA_SINIRI) akis.destroy(new KullaniciHatasi("Dosya çok büyük.", 413));
        else parcalar.push(p);
      });
      akis.on("error", (h) => hata(h instanceof KullaniciHatasi ? h : bozuk()));
      akis.on("end", () => tamam(Buffer.concat(parcalar).toString("utf8")));
    });
  });
}

/** İlk sayfa ve ortak metinler. İlk sayfa: xl/worksheets altındaki en küçük numaralı sayfa. */
async function xlsxParcalari(dosya: Buffer) {
  const zip = await zipAc(dosya);
  try {
    const girdiler = await new Promise<Entry[]>((tamam, hata) => {
      const liste: Entry[] = [];
      if (zip.entryCount > 2048) return hata(bozuk());
      zip.on("error", () => hata(bozuk()));
      zip.on("entry", (g: Entry) => { liste.push(g); zip.readEntry(); });
      zip.on("end", () => tamam(liste));
      zip.readEntry();
    });
    const no = (ad: string) => Number(/^xl\/worksheets\/sheet(\d+)\.xml$/.exec(ad)?.[1] ?? NaN);
    const sayfa = girdiler.filter((g) => !Number.isNaN(no(g.fileName))).sort((a, b) => no(a.fileName) - no(b.fileName))[0];
    if (!sayfa) throw bozuk();
    const ortak = girdiler.find((g) => g.fileName === "xl/sharedStrings.xml");
    return { sayfa: await parcaOku(zip, sayfa), ortak: ortak ? await parcaOku(zip, ortak) : "" };
  } finally {
    zip.close();
  }
}

const VARLIK: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
const xmlMetni = (d: string) =>
  d.replace(/&(?:#(\d{1,7})|#x([0-9a-f]{1,6})|(amp|lt|gt|quot|apos));/gi, (tam, on, onalti, ad) => {
    if (ad) return VARLIK[ad.toLowerCase()];
    const kod = on ? Number(on) : parseInt(onalti, 16);
    return kod <= 0x10ffff ? String.fromCodePoint(kod) : tam;
  });
/** Zengin metin parçalarını birleştirir; okunuş (rPh) satırlarını atlar. */
const tMetni = (d: string) => [...d.replace(/<rPh[\s\S]*?<\/rPh>/g, "").matchAll(/<t(?:\s[^>]*)?>([^<]*)<\/t>/g)].map((m) => xmlMetni(m[1])).join("");

function sutunNo(basvuru: string) {
  let n = 0;
  for (const h of /^[A-Z]{1,3}/.exec(basvuru)?.[0] ?? "") n = n * 26 + h.charCodeAt(0) - 64;
  return n - 1;
}

export async function xlsxSatirlari(dosya: Buffer): Promise<string[][]> {
  const { sayfa, ortak } = await xlsxParcalari(dosya);
  const metinler = [...ortak.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>|<si\/>/g)].map((m) => tMetni(m[1] ?? ""));
  const satirlar: string[][] = [];
  for (const [, rNitelik, icerik] of sayfa.matchAll(/<row((?:\s[^>]*)?)>([\s\S]*?)<\/row>/g)) {
    // Boş satırlar dosyada yazılmayabilir; Excel'deki satır numarası korunur.
    const satirNo = Number(/\sr="(\d+)"/.exec(rNitelik)?.[1] ?? satirlar.length + 1);
    if (satirNo > EN_COK_KISI + 1000) break;
    while (satirlar.length < satirNo - 1) satirlar.push([]);
    const satir: string[] = [];
    for (const [, nitelik, govde = ""] of icerik.matchAll(/<c((?:\s[^>]*?)?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const yer = /\sr="([A-Z]+)\d+"/.exec(nitelik)?.[1];
      const i = yer ? sutunNo(yer) : satir.length;
      if (i > 60) continue;
      const tur = /\st="(\w+)"/.exec(nitelik)?.[1];
      const deger = /<v(?:\s[^>]*)?>([^<]*)<\/v>/.exec(govde)?.[1] ?? "";
      let metin = tur === "s" ? metinler[Number(deger)] ?? "" : tur === "inlineStr" ? tMetni(govde) : xmlMetni(deger);
      // Numara sayı olarak yazılmışsa Excel onu 2.02313709012E11 diye saklayabilir.
      if ((!tur || tur === "n") && /e/i.test(metin) && Number.isSafeInteger(Number(metin))) metin = String(Number(metin));
      satir[i] = metin.trim();
    }
    satirlar.push(Array.from(satir, (h) => h ?? ""));
  }
  return satirlar;
}

export function csvSatirlari(dosya: Buffer): string[][] {
  let metin = dosya.toString("utf8");
  // Türkçe Excel'in "CSV" kaydı çoğunlukla Windows-1254'tür.
  if (metin.includes("�")) metin = new TextDecoder("windows-1254").decode(dosya);
  metin = metin.replace(/^﻿/, "");
  const ilk = metin.split(/\r?\n/, 1)[0];
  const ayrac = [";", "\t", ","].map((a) => [a, ilk.split(a).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const satirlar: string[][] = [[]];
  let hucre = "", tirnak = false;
  const bitir = () => { satirlar.at(-1)!.push(hucre.trim()); hucre = ""; };
  for (let i = 0; i < metin.length; i++) {
    const h = metin[i];
    if (tirnak) {
      if (h !== '"') hucre += h;
      else if (metin[i + 1] === '"') { hucre += '"'; i++; } else tirnak = false;
    } else if (h === '"' && !hucre) tirnak = true;
    else if (h === ayrac) bitir();
    else if (h === "\n") { bitir(); if (satirlar.length > EN_COK_KISI + 50) break; satirlar.push([]); }
    else if (h !== "\r") hucre += h;
  }
  bitir();
  return satirlar;
}

export const LISTE_SUTUNLARI = ["Görev", "Unvan", "Ad", "Soyad", "Öğrenci no", "E-posta", "Danışman"] as const;

type Alan = "rol" | "unvan" | "ad" | "soyad" | "adSoyad" | "numara" | "eposta" | "danisman";
const BASLIKLAR: Record<string, Alan> = {
  gorev: "rol", gorevi: "rol", rol: "rol", tur: "rol", unvan: "unvan", unvani: "unvan", ad: "ad", adi: "ad", isim: "ad", soyad: "soyad", soyadi: "soyad",
  adsoyad: "adSoyad", adisoyadi: "adSoyad", advesoyad: "adSoyad", adsoyadi: "adSoyad", ogrenci: "adSoyad", isimsoyisim: "adSoyad",
  numara: "numara", numarasi: "numara", no: "numara", ogrencino: "numara", ogrencinumarasi: "numara", okulno: "numara", ogrno: "numara",
  eposta: "eposta", epostasi: "eposta", epostaadresi: "eposta", email: "eposta", mail: "eposta", mailadresi: "eposta", okulepostasi: "eposta",
  danisman: "danisman", danismani: "danisman", danismanadi: "danisman", danismaneposta: "danisman",
};

export interface TabloSatiri { satir: number; kisi: KisiGirdisi; sorun?: string }

/** Satırlardan kişileri çıkarır. Başlık satırı ilk 10 satırda aranır; sütun sırası önemli değildir. */
export function tablodanKisiler(satirlar: string[][]): TabloSatiri[] {
  const alanlar = (s: string[]) => s.map((h) => BASLIKLAR[sade(h)] as Alan | undefined);
  const bas = satirlar.slice(0, 10).findIndex((s) => {
    const a = alanlar(s);
    return a.includes("eposta") && (a.includes("ad") && a.includes("soyad") || a.includes("adSoyad"));
  });
  if (bas < 0) throw new KullaniciHatasi("Başlık satırı bulunamadı. En az Ad, Soyad ve E-posta sütunları olmalı; örnek dosyayı indirip doldurabilirsin.", 422);
  const sutun = alanlar(satirlar[bas]);
  const kisiler: TabloSatiri[] = [];
  satirlar.slice(bas + 1).forEach((s, i) => {
    if (!s.some((h) => h?.trim())) return;
    const al = (a: Alan) => s[sutun.indexOf(a)]?.trim() ?? "";
    const birlesik = al("adSoyad") ? kisiAdiniAyir(al("adSoyad")) : null;
    const numara = al("numara").replace(/\s/g, "");
    const yazilan = sade(al("rol"));
    const rol = yazilan ? HESAP_ROLLERI.find((r) => yazilan.startsWith(sade(ROL_ETIKETI[r]).slice(0, 7))) : numara || !al("unvan") && !birlesik?.unvan ? "OGRENCI" : "DANISMAN";
    kisiler.push({
      satir: bas + i + 2,
      kisi: {
        rol: rol ?? "OGRENCI", unvan: al("unvan") || birlesik?.unvan || "", ad: birlesik?.ad ?? al("ad"), soyad: birlesik?.soyad ?? al("soyad"),
        eposta: al("eposta"), numara, danisman: al("danisman"),
      },
      ...(rol ? {} : { sorun: `Görev anlaşılmadı: ${al("rol").slice(0, 30)}. Öğrenci, Danışman ya da Komisyon yaz.` }),
    });
  });
  if (!kisiler.length) throw new KullaniciHatasi("Listede kişi yok. Başlığın altına en az bir satır yaz.", 422);
  if (kisiler.length > EN_COK_KISI) throw new KullaniciHatasi(`Bir seferde en fazla ${EN_COK_KISI} kişi eklenebilir. Listeyi böl.`, 422);
  return kisiler;
}

export async function dosyadanKisiler(dosya: Buffer) {
  const zipMi = dosya.subarray(0, 2).toString("latin1") === "PK";
  return tablodanKisiler(zipMi ? await xlsxSatirlari(dosya) : csvSatirlari(dosya));
}
