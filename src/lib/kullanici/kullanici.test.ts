import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { danismanBul, kisiAyikla, kisiSorunlari, tekrarlar, type KisiGirdisi } from "./girdi";
import { csvSatirlari, dosyadanKisiler, tablodanKisiler } from "./tablo";

const kisi = (d: Partial<KisiGirdisi> = {}): KisiGirdisi => ({
  rol: "OGRENCI", unvan: "", ad: "Deneme", soyad: "Kişi", eposta: "deneme@ogr.ornek.edu.tr", numara: "202413709001", danisman: "", ...d,
});

describe("kişi bilgisi", () => {
  it("boşlukları ve e-postayı sadeleştirir, görevle ilgisiz alanı atar", () => {
    expect(kisiAyikla({ ...kisi(), ad: "  Ayşe   Nur ", eposta: " AYSE@Ogr.Ornek.edu.tr ", numara: "2024 1370 9001" }))
      .toMatchObject({ ad: "Ayşe Nur", eposta: "ayse@ogr.ornek.edu.tr", numara: "202413709001" });
    expect(kisiAyikla({ ...kisi(), rol: "DANISMAN", unvan: "Doç. Dr." })).toMatchObject({ numara: "", danisman: "", unvan: "Doç. Dr." });
    expect(() => kisiAyikla({ rol: "YONETICI" })).toThrow(/Görev/);
    expect(() => kisiAyikla(null)).toThrow(/Görev/);
  });

  it("eksik ve hatalı alanları söyler", () => {
    expect(kisiSorunlari(kisi(), 2026)).toEqual([]);
    expect(kisiSorunlari(kisi({ soyad: "", eposta: "a", numara: "123" }), 2026)).toHaveLength(3);
    expect(kisiSorunlari(kisi({ rol: "DANISMAN", numara: "", ad: "B.", soyad: "Şahin" }), 2026)).toEqual([]);
  });

  it("listede tekrar edeni bulur", () => {
    expect([...tekrarlar([kisi(), kisi({ numara: "202413709002" }), kisi({ eposta: "b@c.d", numara: "202413709003" })]).keys()]).toEqual([1]);
  });

  it("danışmanı e-posta, unvanlı ya da unvansız adla bulur; belirsizse bulmaz", () => {
    const a = [
      { id: "d1", ad: "Dr. Öğr. Üyesi A. Demir", unvansiz: "A. Demir", eposta: "a.demir@ornek.edu.tr" },
      { id: "d2", ad: "Doç. Dr. B. Şahin", unvansiz: "B. Şahin", eposta: "b.sahin@ornek.edu.tr" },
    ];
    for (const y of ["d1", "A.DEMIR@ornek.edu.tr", "a. demir", "Dr. Öğr. Üyesi A. Demir"]) expect(danismanBul(y, a)?.id).toBe("d1");
    expect(danismanBul("B Şahin", a)?.id).toBe("d2");
    expect(danismanBul("C. Kaya", a)).toBeUndefined();
    expect(danismanBul("A. Demir", [...a, { ...a[0], id: "d3", eposta: "x@y.z" }])).toBeUndefined();
  });
});

describe("Excel ve CSV listesi", () => {
  const excel = async (satirlar: unknown[][]) => {
    const kitap = new ExcelJS.Workbook();
    kitap.addWorksheet("Liste").addRows(satirlar);
    return Buffer.from(await kitap.xlsx.writeBuffer());
  };

  it("sütun sırasından bağımsız okur, sayı olarak yazılmış numarayı bozmaz", async () => {
    const dosya = await excel([
      ["Bölüm listesi"], [],
      ["E-POSTA", "Öğrenci No", "ADI", "SOYADI", "Danışmanı"],
      ["ayse@ogr.ornek.edu.tr", 202413709001, "Ayşe & Nur", "Çığ", "A. Demir"], [],
      ["ali@ogr.ornek.edu.tr", "202413709002", "Ali", "Işık", ""],
    ]);
    const s = await dosyadanKisiler(dosya);
    expect(s.map((x) => x.satir)).toEqual([4, 6]);
    expect(s[0].kisi).toEqual({ rol: "OGRENCI", unvan: "", ad: "Ayşe & Nur", soyad: "Çığ", eposta: "ayse@ogr.ornek.edu.tr", numara: "202413709001", danisman: "A. Demir" });
  });

  it("formül hücresinin sonucunu alır, formülü çalıştırmaz", async () => {
    const [s] = await dosyadanKisiler(await excel([["Ad", "Soyad", "E-posta"], ["Ali", "Işık", { formula: 'HYPERLINK("http://kotu.ornek")', result: "ali@b.c" }]]));
    expect(s.kisi.eposta).toBe("ali@b.c");
  });

  it("görevi ve birleşik adı ayırır", () => {
    const s = tablodanKisiler([["Görev", "Ad Soyad", "E-posta"], ["danışman", "Doç. Dr. Can Er", "c@d.e"], ["", "Ela Su Ak", "e@d.e"], ["bekçi", "Oya Ak", "o@d.e"]]);
    expect(s[0].kisi).toMatchObject({ rol: "DANISMAN", unvan: "Doç. Dr.", ad: "Can", soyad: "Er" });
    expect(s[1].kisi).toMatchObject({ rol: "OGRENCI", ad: "Ela Su", soyad: "Ak" });
    expect(s[2].sorun).toMatch(/Görev/);
  });

  it("noktalı virgüllü ve Windows-1254 CSV okur", () => {
    const utf = csvSatirlari(Buffer.from('﻿Ad;Soyad;E-posta\r\n"Şule; Nur";"O""Neil";s@b.c\r\n'));
    expect(utf[1]).toEqual(["Şule; Nur", 'O"Neil', "s@b.c"]);
    // "Ş" Windows-1254'te 0xDE'dir.
    expect(csvSatirlari(Buffer.from([0xde, 0x3b, 0x61]))[0]).toEqual(["Ş", "a"]);
  });

  it("başlıksız, boş ve bozuk dosyayı reddeder", async () => {
    expect(() => tablodanKisiler([["Ali", "Işık", "a@b.c"]])).toThrow(/Başlık/);
    expect(() => tablodanKisiler([["Ad", "Soyad", "E-posta"]])).toThrow(/kişi yok/);
    await expect(dosyadanKisiler(Buffer.from("PK bozuk"))).rejects.toThrow(/okunamadı/);
  });
});
