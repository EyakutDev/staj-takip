import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { aramaMetni } from "../domain/metin";
import { INDIRME, KAYNAKLAR, type Kaynak } from "./yanitlayici";

const BELGELER = [
  ["bilgi", "staj-bilgi-sayfasi.txt", KAYNAKLAR.bilgi],
  ["el-kitabi", "bilgisayar-staj-el-kitabi-2025.txt", KAYNAKLAR.elKitabi],
  ["basvuru", "bolum-staj-basvuru-sureci.txt", KAYNAKLAR.basvuruSureci],
  ["bolum", "bolum-staj-sayfasi.txt", KAYNAKLAR.bolumSayfasi],
  ["yonerge", "fakulte-staj-yonergesi.txt", KAYNAKLAR.yonerge],
  ["takvim", "akademik-takvim-2026-2027.txt", KAYNAKLAR.takvim],
  ["ek1", "EK-1-yaz-staji-kabul-formu.txt", KAYNAKLAR.ek1],
  ["ek1a", "EK-1A-donem-ici-staj-kabul-formu.txt", { baslik: "EK-1A dönem içi staj formu", guncelleme: INDIRME }],
  ["ek2", "EK-2-issizlik-fonu-bilgi-formu.txt", { baslik: "EK-2 ücret formu", guncelleme: INDIRME }],
  ["zorunluluk", "staj-zorunluluk-belgesi-2026.txt", { baslik: "Staj zorunluluk belgesi 2026", guncelleme: INDIRME }],
] as const;

export const KAYNAK_SAYISI = BELGELER.length + 1;

export interface KaynakParcasi extends Kaynak {
  id: string;
  belge: string;
  metin: string;
}

export const alintiMetni = (metin: string) => metin.normalize("NFC").replace(/\s+/gu, " ").trim();

function metniBol(metin: string, belge: string, kaynak: Kaynak): KaynakParcasi[] {
  const sayfalar = metin.split("\f");
  return sayfalar.flatMap((sayfa, i) => {
    const parcalar = sayfa.split(/(?=^\s*Madde\s+\d+\s*[-–—])/imu);
    return parcalar.flatMap((parca, j) => {
      const madde = parca.match(/^\s*Madde\s+(\d+)/iu)?.[1];
      const konum = madde ? `md. ${madde}` : sayfalar.length > 1 ? `s. ${i + 1}` : undefined;
      // Ardışık parçalar biraz örtüşür; satır sonuna bölünmüş cümleler de alıntılanabilir.
      const kelimeler = alintiMetni(parca).split(" ").filter(Boolean);
      const sonuc: KaynakParcasi[] = [];
      for (let k = 0; k < kelimeler.length; k += 140) {
        sonuc.push({ ...kaynak, id: `${belge}-${i + 1}-${j + 1}-${k}`, belge, madde: konum,
          metin: kelimeler.slice(k, k + 175).join(" ") });
        if (k + 175 >= kelimeler.length) break;
      }
      return sonuc;
    });
  });
}

async function kaynaklariOku(): Promise<KaynakParcasi[]> {
  const docs = join(process.cwd(), "docs");
  const [metinler, kurallar] = await Promise.all([
    Promise.all(BELGELER.map(async ([id, dosya, kaynak]) =>
      metniBol(await readFile(join(docs, "kaynaklar", "metin", dosya), "utf8"), id, kaynak))),
    readFile(join(docs, "denetim_kurallari.html"), "utf8"),
  ]);
  const maddeler = [...kurallar.matchAll(/<article class="kural" id="m(\d+)">([\s\S]*?)<\/article>/gu)]
    .map(([, madde, icerik]) => ({
      ...KAYNAKLAR.denetim, id: `denetim-${madde}`, belge: "denetim", madde: `md. ${madde}`,
      metin: alintiMetni(icerik.replace(/<[^>]*>/gu, " ")),
    }));
  return [...metinler.flat(), ...maddeler];
}

let kaynaklar: Promise<KaynakParcasi[]> | undefined;
export function kaynaklariAl() {
  return kaynaklar ??= kaynaklariOku();
}

const ONEMSIZ = new Set(["staj", "staji", "icin", "hangi", "nasil", "nedir", "gerekiyor", "gerekli", "ilgili", "yapilir", "zaman"]);
const kucukHarf = (metin: string) => metin.toLocaleLowerCase("tr-TR");
/** Türkçe harfsiz yazılmış soru sadeleştirilmiş metinde, ötekiler yazıldığı harflerle aranır ("dışı" ≠ "disiplin"). */
const aramaBicimi = (soru: string) => /[çğıöşüÇĞİÖŞÜ]/u.test(soru) ? kucukHarf : aramaMetni;

function aramaKelimeleri(soru: string, bicim: (metin: string) => string) {
  return [...new Set(bicim(soru).match(/[\p{L}\p{N}]+/gu) ?? [])]
    .filter((k) => k.length >= 3 && !ONEMSIZ.has(aramaMetni(k))).map((k) => k.length >= 6 ? k.slice(0, 5) : k);
}

/** Soruya en yakın parçaları seçer ve bir belgenin tüm bağlamı doldurmasını önler. */
export function ilgiliKaynaklar(soru: string, kaynaklar: KaynakParcasi[]) {
  const bicim = aramaBicimi(soru);
  const kelimeler = aramaKelimeleri(soru, bicim);
  const sirali = kaynaklar.map((parca) => {
    const metin = bicim(parca.metin);
    return { parca, puan: kelimeler.filter((k) => metin.includes(k)).length };
  }).filter((x) => x.puan > 0).sort((a, b) => b.puan - a.puan).map((x) => x.parca);
  const belgeSayilari = new Map<string, number>();
  return sirali.filter(({ belge }) => {
    const sayi = belgeSayilari.get(belge) ?? 0;
    belgeSayilari.set(belge, sayi + 1);
    return sayi < 4;
  }).slice(0, 20);
}

export interface AlintiSecimi { id: string; alinti: string }

export function alintilariDogrula(secimler: AlintiSecimi[], kaynaklar: KaynakParcasi[]): Kaynak[] | null {
  if (!secimler.length || secimler.length > 4) return null;
  const dogrulanan: Kaynak[] = [];
  for (const { id, alinti } of secimler) {
    const kaynak = kaynaklar.find((k) => k.id === id);
    const temiz = alintiMetni(alinti);
    if (!kaynak || temiz.length < 24 || temiz.length > 450 || !kaynak.metin.includes(temiz)) return null;
    if (!dogrulanan.some((k) => k.alinti === temiz)) {
      dogrulanan.push({ baslik: kaynak.baslik, guncelleme: kaynak.guncelleme, madde: kaynak.madde, alinti: temiz });
    }
  }
  return dogrulanan;
}
