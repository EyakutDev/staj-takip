import JSZip from "jszip";

/**
 * Staj defteri: bölümün resmî Word şablonları (docs/kaynaklar/orijinal/staj-defteri-*.docx)
 * doldurulur. Kapak bir bölüm, her iş günü kendi alt bilgisiyle (Tarih, Konu, Kaşe ve İmza,
 * Sayfa No) ayrı bir bölümdür; not bir sayfayı aşarsa Word aynı alt bilgiyle sürdürür.
 * Metin 12 punto Arial (el kitabı). T.C. kimlik no uygulamada tutulmadığı için, teslim tarihi,
 * imza ve danışman (logonun yanındaki küçük el yazısı alanı) öğrencinin eliyle doldurulur.
 */

export interface DefterFotosu {
  /** JPEG baytları. */
  veri: Uint8Array;
  en: number;
  boy: number;
}

export interface DefterGunu {
  gun: string;
  metin: string;
  fotograflar?: DefterFotosu[];
}

/** Fotoğrafın sayfadaki en büyük boyutu (EMU): metin genişliği ve iki fotoğrafın sığacağı yükseklik. */
const FOTO_EN = 5_486_400;
const FOTO_BOY = 3_429_000;

function fotografParagrafi(kimlik: string, sira: number, f: DefterFotosu): string {
  const oran = Math.min(FOTO_EN / f.en, FOTO_BOY / f.boy);
  const cx = Math.round(f.en * oran);
  const cy = Math.round(f.boy * oran);
  const a = "http://schemas.openxmlformats.org/drawingml/2006/main";
  const pic = "http://schemas.openxmlformats.org/drawingml/2006/picture";
  return '<w:p><w:pPr><w:spacing w:before="120" w:after="120"/><w:jc w:val="center"/></w:pPr><w:r><w:drawing>'
    + `<wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0">`
    + `<wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${sira}" name="Fotoğraf ${sira}"/>`
    + `<wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="${a}" noChangeAspect="1"/></wp:cNvGraphicFramePr>`
    + `<a:graphic xmlns:a="${a}"><a:graphicData uri="${pic}"><pic:pic xmlns:pic="${pic}">`
    + `<pic:nvPicPr><pic:cNvPr id="${sira}" name="fotograf-${sira}.jpeg"/><pic:cNvPicPr/></pic:nvPicPr>`
    + `<pic:blipFill><a:blip r:embed="${kimlik}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>`
    + `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>`
    + "</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>";
}

export interface DefterVerisi {
  adSoyad: string;
  numara: string;
  stajTuru: string;
  stajYeri: string;
  baslangic: string;
  bitis: string;
  gunler: DefterGunu[];
}

const kacis = (s: string) => s.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;")
  // XML 1.0'da geçersiz denetim karakterleri.
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/gu, "");

const uzunTarih = (iso: string) => new Date(`${iso}T00:00:00Z`)
  .toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const kisaTarih = (iso: string) => `${iso.slice(8)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}`;

const ARIAL = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/>';
const TNR = '<w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>';
const calisma = (metin: string, rPr: string) => `<w:r><w:rPr>${rPr}</w:rPr><w:t xml:space="preserve">${kacis(metin)}</w:t></w:r>`;

/** Notun ilk anlamlı satırı, alt bilgideki "Konu" için. */
export function konuSatiri(metin: string, enFazla = 42): string {
  const satir = metin.split("\n").map((s) => s.replace(/^[-*•]\s*/u, "").trim())
    .find((s) => s && !/^(bugün yaptıklarım|öğrendiklerim|karşılaştığım sorunlar ve çözümü)$/iu.test(s)) ?? "";
  return satir.length > enFazla ? `${satir.slice(0, enFazla - 1).trimEnd()}…` : satir;
}

/** Verilen konumu içeren `<w:r>` öğesinin başı (`<w:rPr>` ile karışmadan). */
function calismaBasi(xml: string, konum: number): number {
  for (let i = xml.lastIndexOf("<w:r", konum); i >= 0; i = xml.lastIndexOf("<w:r", i - 1)) {
    if (xml[i + 4] === ">" || xml[i + 4] === " ") return i;
  }
  throw new Error("Şablon bozuk.");
}

/** Bir etiketin (ör. "Öğrenci No") geçtiği paragrafın sonuna değer ekler. */
function etiketeYaz(xml: string, etiket: string, deger: string): string {
  const i = xml.indexOf(`>${etiket}`);
  if (i < 0) throw new Error(`Kapak şablonunda "${etiket}" yok.`);
  const son = xml.indexOf("</w:p>", i);
  return xml.slice(0, son) + calisma(` ${deger}`, `${TNR}<w:sz w:val="32"/><w:szCs w:val="32"/>`) + xml.slice(son);
}

/** Paragrafın özelliklerine bölüm sonu ekler (bölüm, paragrafla biter). */
function bolumSonu(paragraf: string, sectPr: string): string {
  if (paragraf.includes("</w:pPr>")) return paragraf.replace(/<\/w:pPr>(?![\s\S]*<\/w:pPr>)/u, `${sectPr}</w:pPr>`);
  return paragraf.replace(/^<w:p( [^>]*)?>/u, (b) => `${b}<w:pPr>${sectPr}</w:pPr>`);
}

function gunBolumu(no: number, ilk: boolean, sonuncu: boolean, metin: string, fotolar: string[] = []): string {
  const rPr = `${ARIAL}<w:sz w:val="24"/><w:szCs w:val="24"/>`;
  const paragraflar = (metin.trim() ? metin.trim().split(/\r?\n/u) : [""])
    .map((s) => `<w:p><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/><w:rPr>${rPr}</w:rPr></w:pPr>${s ? calisma(s, rPr) : ""}</w:p>`)
    .concat(fotolar);
  const sectPr = `<w:sectPr><w:footerReference w:type="default" r:id="rIdGun${no}"/><w:footerReference w:type="first" r:id="rIdGun${no}"/>`
    + `<w:type w:val="nextPage"/><w:pgSz w:w="12240" w:h="15840"/>`
    + `<w:pgMar w:top="1417" w:right="1417" w:bottom="2268" w:left="1417" w:header="720" w:footer="1008" w:gutter="0"/>`
    // Alt bilgideki tablo serbest konumlu: Word gövdeyi ondan uzak tutmaz, alt boşluk geniş.
    + `${ilk ? '<w:pgNumType w:start="1"/>' : ""}<w:cols w:space="720"/><w:docGrid w:linePitch="360"/></w:sectPr>`;
  if (sonuncu) return paragraflar.join("") + sectPr;
  paragraflar[paragraflar.length - 1] = bolumSonu(paragraflar.at(-1)!, sectPr);
  return paragraflar.join("");
}

function altBilgi(sablon: string, gun: string, konu: string): string {
  const kalin = '<w:b/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="tr-TR"/>';
  const duz = '<w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="tr-TR"/>';
  let xml = sablon.replace(/(<w:t xml:space="preserve">Tarih: <\/w:t><\/w:r>)/u, `$1${calisma(kisaTarih(gun), kalin)}`);
  xml = xml.replace(/(<w:t>Konu:<\/w:t><\/w:r>)/u, `$1${calisma(` ${konu}`, duz)}`);
  // Sayfa numarası, "(Sayfa No)" hücresinin ortasına.
  const hucre = xml.lastIndexOf("<w:tc>", xml.indexOf("(Sayfa No)"));
  const hedef = xml.indexOf("</w:pPr></w:p>", hucre + xml.slice(hucre).indexOf("</w:pPr></w:p>") + 1);
  const alan = `<w:r><w:rPr>${duz}</w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr>${duz}</w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>`
    + `<w:r><w:rPr>${duz}</w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr>${duz}</w:rPr><w:t>1</w:t></w:r><w:r><w:rPr>${duz}</w:rPr><w:fldChar w:fldCharType="end"/></w:r>`;
  return xml.slice(0, hedef) + "</w:pPr>" + alan + "</w:p>" + xml.slice(hedef + "</w:pPr></w:p>".length);
}

/** Şablonlardan doldurulmuş defteri (.docx) üretir. */
export async function defterBelgesi(kapakSablonu: Uint8Array, sayfaSablonu: Uint8Array, v: DefterVerisi): Promise<Uint8Array> {
  if (v.gunler.length === 0) throw new Error("Defterde gün yok.");
  const zip = await JSZip.loadAsync(kapakSablonu);
  const sayfa = await JSZip.loadAsync(sayfaSablonu);
  const oku = async (z: JSZip, ad: string) => {
    const dosya = z.file(ad);
    if (!dosya) throw new Error(`Şablonda ${ad} yok.`);
    return dosya.async("string");
  };

  // Kapak alanları.
  let belge = await oku(zip, "word/document.xml");
  for (const [etiket, deger] of [["BÖLÜM", "Bilgisayar Mühendisliği"], ["Adı – Soyadı ", v.adSoyad], ["Öğrenci No", v.numara],
    ["Staj Türü", v.stajTuru], ["Staj Yeri", v.stajYeri]] as const) {
    if (deger) belge = etiketeYaz(belge, etiket, deger);
  }
  // "[Tarihi Giriniz]" yer tutucusu (dört parça) staj tarihleriyle değişir.
  belge = belge.replace(/<w:showingPlcHdr\/>/gu, "");
  const ac = belge.indexOf("<w:t>[</w:t>");
  const kapa = belge.indexOf("<w:t>]</w:t></w:r>", ac);
  if (ac < 0 || kapa < 0) throw new Error("Kapak şablonunda tarih alanı yok.");
  const parcaBasi = calismaBasi(belge, ac);
  belge = belge.slice(0, parcaBasi)
    + calisma(`${uzunTarih(v.baslangic)} – ${uzunTarih(v.bitis)}`, `${TNR}<w:sz w:val="30"/><w:szCs w:val="30"/>`)
    + belge.slice(kapa + "<w:t>]</w:t></w:r>".length);

  // Kapağın bölüm bilgisi son paragrafına taşınır; ardından her gün bir bölüm.
  const govdeSonu = /<w:sectPr[\s\S]*<\/w:sectPr>\s*<\/w:body>/u;
  const kapakSectPr = belge.match(govdeSonu)?.[0].replace(/<\/w:body>$/u, "").trim();
  if (!kapakSectPr) throw new Error("Kapak şablonunda bölüm bilgisi yok.");
  belge = belge.replace(govdeSonu, "</w:body>");
  // Sondaki yalnızca sekme içeren boş paragraf kapağı ikinci sayfaya taşırıyor: atılır.
  belge = belge.replace(/(?:<w:p(?: [^>]*)?>(?:<w:r(?: [^>]*)?><w:tab\/><\/w:r>)*<\/w:p>)+<\/w:body>/u, "</w:body>");
  const sonuc = belge.indexOf("</w:body>");
  const sonP = Math.max(belge.lastIndexOf("<w:p>", sonuc), belge.lastIndexOf("<w:p ", sonuc));
  belge = belge.slice(0, sonP) + bolumSonu(belge.slice(sonP, sonuc), kapakSectPr) + belge.slice(sonuc);
  // Fotoğraflar `word/media/` altına; kimlikleri kapaktaki çizimlerle çakışmasın diye 5000'den başlar.
  let iliskiler = await oku(zip, "word/_rels/document.xml.rels");
  let turler = await oku(zip, "[Content_Types].xml");
  if (!/Extension="jpeg"/u.test(turler)) turler = turler.replace("<Default ", '<Default Extension="jpeg" ContentType="image/jpeg"/><Default ');
  let sira = 5000;
  const gunler = v.gunler.map((g, i) => {
    const fotolar = (g.fotograflar ?? []).map((f, k) => {
      const kimlik = `rIdFoto${i + 1}_${k + 1}`;
      zip.file(`word/media/gun${i + 1}-${k + 1}.jpeg`, f.veri);
      iliskiler = iliskiler.replace("</Relationships>",
        `<Relationship Id="${kimlik}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/gun${i + 1}-${k + 1}.jpeg"/></Relationships>`);
      return fotografParagrafi(kimlik, ++sira, f);
    });
    return gunBolumu(i + 1, i === 0, i === v.gunler.length - 1, g.metin, fotolar);
  }).join("");
  belge = belge.replace("</w:body>", `${gunler}</w:body>`);
  zip.file("word/document.xml", belge);

  // Her güne kendi alt bilgisi.
  const altSablon = await oku(sayfa, "word/footer1.xml");
  v.gunler.forEach((g, i) => {
    const ad = `footerGun${i + 1}.xml`;
    zip.file(`word/${ad}`, altBilgi(altSablon, g.gun, konuSatiri(g.metin)));
    iliskiler = iliskiler.replace("</Relationships>",
      `<Relationship Id="rIdGun${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="${ad}"/></Relationships>`);
    turler = turler.replace("</Types>",
      `<Override PartName="/word/${ad}" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`);
  });
  zip.file("word/_rels/document.xml.rels", iliskiler);
  zip.file("[Content_Types].xml", turler);

  // Alt bilgi biçemi kapak şablonunda yok: sayfa şablonundan alınır.
  let bicemler = await oku(zip, "word/styles.xml");
  if (!bicemler.includes('w:styleId="AltBilgi"')) {
    const bicem = (await oku(sayfa, "word/styles.xml")).match(/<w:style [^>]*w:styleId="AltBilgi"[\s\S]*?<\/w:style>/u)?.[0];
    if (bicem) bicemler = bicemler.replace("</w:styles>", `${bicem}</w:styles>`);
    zip.file("word/styles.xml", bicemler);
  }

  // Kapak şablonu tek ve çift sayfalara ayrı alt bilgi istiyor: çift sayfalar alt bilgisiz kalırdı.
  zip.file("word/settings.xml", (await oku(zip, "word/settings.xml")).replace(/<w:evenAndOddHeaders\/>/u, ""));

  // Şablonu hazırlayanın kişisel bilgileri belgede kalmasın. Kapak başlığı bu başlığa bağlıdır.
  zip.file("docProps/core.xml", '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/">'
    + `<dc:title>STAJ DEFTERİ</dc:title></cp:coreProperties>`);
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
