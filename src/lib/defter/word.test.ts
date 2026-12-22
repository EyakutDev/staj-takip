import { readFileSync } from "node:fs";
import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { defterBelgesi, konuSatiri, type DefterVerisi } from "./word";

const sablon = (ad: string) => readFileSync(`src/lib/defter/${ad}.docx`);
const veri: DefterVerisi = {
  adSoyad: "Ece Aydın", numara: "202413709111", stajTuru: "Yaz stajı", stajYeri: "Kuzey & Güney <Yazılım>",
  baslangic: "2027-07-05", bitis: "2027-07-07",
  gunler: [{ gun: "2027-07-05", metin: "Bugün yaptıklarım\n- Şema çizdim\n\nÖğrendiklerim" }, { gun: "2027-07-06", metin: "" }, { gun: "2027-07-07", metin: "Son gün" }],
};

const veri0 = veri;
async function ac(v = veri) {
  const zip = await JSZip.loadAsync(await defterBelgesi(sablon("kapak"), sablon("sayfa"), v));
  const oku = (ad: string) => zip.file(ad)!.async("string");
  return { zip, oku, belge: await oku("word/document.xml") };
}

describe("staj defteri belgesi", () => {
  it("kapağı doldurur, kimlik numarasını boş bırakır", async () => {
    const { belge, oku } = await ac();
    expect(belge).toContain("> Ece Aydın<");
    expect(belge).toContain("> 202413709111<");
    expect(belge).toContain("Kuzey &amp; Güney &lt;Yazılım&gt;");
    expect(belge).toContain(">5 Temmuz 2027 – 7 Temmuz 2027<");
    expect(belge).not.toContain("[</w:t>");
    expect(await oku("docProps/core.xml")).not.toMatch(/creator|lastModifiedBy/u);
    expect(await oku("word/settings.xml")).not.toContain("evenAndOddHeaders");
  });
  it("her gün kendi alt bilgisiyle ayrı bölümdür", async () => {
    const { belge, oku, zip } = await ac();
    expect(belge.match(/<w:sectPr/gu)).toHaveLength(4);
    expect(belge.match(/<w:sz w:val="24"\/>/gu)!.length).toBeGreaterThan(0);
    expect(belge).toContain('<w:rFonts w:ascii="Arial"');
    const alt = await oku("word/footerGun1.xml");
    expect(alt).toContain("07.2027"); expect(alt).toContain(" Şema çizdim<"); expect(alt).toContain(" PAGE ");
    expect(await oku("word/footerGun2.xml")).toContain("06.07.2027");
    expect(await oku("[Content_Types].xml")).toContain("/word/footerGun3.xml");
    expect(await oku("word/_rels/document.xml.rels")).toContain('Id="rIdGun3"');
    expect(zip.file("word/styles.xml")).toBeTruthy();
    expect(await oku("word/styles.xml")).toContain('w:styleId="AltBilgi"');
  });
  it("fotoğrafları o günün sayfasına oranı koruyarak koyar", async () => {
    const veri = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const { belge, oku, zip } = await ac({ ...veri0, gunler: [{ gun: "2027-07-05", metin: "Not", fotograflar: [{ veri, en: 1600, boy: 1200 }, { veri, en: 900, boy: 1600 }] }] });
    expect(zip.file("word/media/gun1-2.jpeg")).toBeTruthy();
    expect(await oku("[Content_Types].xml")).toContain('Extension="jpeg"');
    expect(await oku("word/_rels/document.xml.rels")).toContain('Id="rIdFoto1_2"');
    expect(belge).toContain('<wp:extent cx="4572000" cy="3429000"/>');
    expect(belge).toContain('<wp:extent cx="1928813" cy="3429000"/>');
    expect(belge.indexOf("rIdFoto1_1")).toBeGreaterThan(belge.indexOf(">Not<"));
  });
  it("konu, notun ilk anlamlı satırıdır", () => {
    expect(konuSatiri("Bugün yaptıklarım\n- Şema çizdim")).toBe("Şema çizdim");
    expect(konuSatiri("")).toBe("");
    expect(konuSatiri("x".repeat(80))).toHaveLength(42);
  });
});
