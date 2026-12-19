import { describe, expect, it } from "vitest";
import { ek1KuralDenetimi, formSurumuBul, madde26, type DenetimBaglami, type Ek1Okuma } from "./denetim";

// Sentetik, kurallara tam uyan bir EK-1 okuması. Örnekler docs/denetim_kurallari.html'den.
const dogruForm: Ek1Okuma = {
  ogrenciNo: "202313709045",
  adSoyad: "Elif Kaya",
  tcKimlik: "10000000146",
  ogrenciEposta: "elif.kaya@ornek.edu.tr",
  ogrenciTelefon: "0532 111 22 33",
  firmaAdi: "Örnek Yazılım A.Ş.",
  faaliyetAlani: "Yazılım geliştirme",
  firmaTelefon: "0850 222 07 24",
  firmaEposta: "ik@ornekyazilim.com.tr",
  yurtDisi: "H",
  baslangic: "03.08.2026",
  bitis: "28.08.2026",
  cumartesi: "Hayır",
  ucret: "E",
  yetkiliAdSoyad: "H. Alper Yılmaz",
  yetkiliUnvan: "Yazılım Müdürü",
  yetkiliEposta: "alper.yilmaz@ornekyazilim.com.tr",
  yetkiliTelefon: "+90 216 234 3410",
  onayTarihi: "08.07.2026",
  gunSayisi: "20",
};

const baglam: DenetimBaglami = { yuklemeTarihi: "2026-07-10" };

function karar(okuma: Partial<Ek1Okuma>, madde: number, b: DenetimBaglami = baglam) {
  const k = ek1KuralDenetimi({ ...dogruForm, ...okuma }, b).find((x) => x.madde === madde);
  if (!k) throw new Error(`Madde ${madde} çalışmadı`);
  return k;
}

describe("EK-1 kural denetimi", () => {
  it("kurallara uyan formda bütün kural maddeleri doğru", () => {
    const kararlar = ek1KuralDenetimi(dogruForm, baglam);
    expect(kararlar.map((k) => k.madde)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 14, 15, 16, 17, 18, 21, 26]);
    expect(kararlar.filter((k) => k.sonuc !== "DOGRU")).toEqual([]);
    expect(kararlar.every((k) => k.gerekce.length > 0 && k.kararTuru === "KURAL")).toBe(true);
  });

  it("md. 1: giriş yılı 2015'ten önceyse yanlış", () => {
    expect(karar({ ogrenciNo: "201213709045" }, 1).sonuc).toBe("YANLIS");
  });

  it("md. 2: tek sözcüklü ad yanlış", () => {
    expect(karar({ adSoyad: "Elif" }, 2).sonuc).toBe("YANLIS");
  });

  describe("md. 3", () => {
    it("Örnek 01: 99 ile başlıyor, uyruk yazılmamış → yanlış", () => {
      expect(karar({ tcKimlik: "99123456740" }, 3).sonuc).toBe("YANLIS");
    });
    it("99 ile başlayan numarada uyruk yazılmışsa doğru", () => {
      expect(karar({ tcKimlik: "99123456740", uyruk: "Azerbaycan" }, 3).sonuc).toBe("DOGRU");
      expect(karar({ tcKimlik: "99123456740 / Azerbaycan" }, 3).sonuc).toBe("DOGRU");
    });
    it('"/ T.C." eki kabul edilir', () => {
      expect(karar({ tcKimlik: "10000000146 / T.C." }, 3).sonuc).toBe("DOGRU");
    });
    it("kontrol hanesi hatalıysa yanlış", () => {
      expect(karar({ tcKimlik: "10000000147" }, 3).sonuc).toBe("YANLIS");
    });
  });

  describe("md. 4", () => {
    it("Örnek 03 ve 16: telefon yazılmamış, yalnızca e-posta var → yanlış", () => {
      expect(karar({ ogrenciTelefon: "" }, 4).sonuc).toBe("YANLIS");
    });
    it("sabit hat öğrenci telefonu olamaz", () => {
      expect(karar({ ogrenciTelefon: "0266 612 14 00" }, 4).sonuc).toBe("YANLIS");
    });
  });

  it("md. 5: Örnek 07: alana basılan kaşe okunduysa doğru", () => {
    expect(karar({ firmaAdi: "ÖRNEK YAZILIM A.Ş. (kaşe)" }, 5).sonuc).toBe("DOGRU");
    expect(karar({ firmaAdi: "—" }, 5).sonuc).toBe("YANLIS");
  });

  describe("md. 7", () => {
    it.each(["0850 222 07 24", "+90 216 234 3410", "444 1 234"])("doğru örnek: %s", (tel) => {
      expect(karar({ firmaTelefon: tel }, 7).sonuc).toBe("DOGRU");
    });
    it("Örnek 06: 612 1400 (kısa numara) → yanlış", () => {
      expect(karar({ firmaTelefon: "612 1400" }, 7).sonuc).toBe("YANLIS");
    });
    it("birden fazla numaradan biri uyuyorsa doğru", () => {
      expect(karar({ firmaTelefon: "612 1400 / 0266 612 14 00" }, 7).sonuc).toBe("DOGRU");
    });
    it("kaşe istisnası: alan boş, kaşede telefon var → doğru", () => {
      expect(karar({ firmaTelefon: "", firmaKasesi: { telefon: true } }, 7).sonuc).toBe("DOGRU");
    });
  });

  describe("md. 8", () => {
    it("Örnek 11: alan boş, kaşe de yok → yanlış", () => {
      expect(karar({ firmaEposta: "" }, 8).sonuc).toBe("YANLIS");
    });
    it("kaşede e-posta varsa alan boş olabilir", () => {
      expect(karar({ firmaEposta: "", firmaKasesi: { eposta: true } }, 8).sonuc).toBe("DOGRU");
    });
    it("alan doluysa kaşe olsa da biçime uymalı", () => {
      expect(karar({ firmaEposta: "ik@firma", firmaKasesi: { eposta: true } }, 8).sonuc).toBe("YANLIS");
    });
  });

  describe("md. 11", () => {
    it.each(["H", "Hayır"])("doğru örnek: %s", (v) => {
      expect(karar({ yurtDisi: v }, 11).sonuc).toBe("DOGRU");
    });
    it("Örnek 13 ve 14: alan boş → yanlış; Örnek 10: yalnızca \"—\" → yanlış", () => {
      expect(karar({ yurtDisi: "" }, 11).sonuc).toBe("YANLIS");
      expect(karar({ yurtDisi: "—" }, 11).sonuc).toBe("YANLIS");
    });
  });

  it("md. 12: başlama bitişten sonraysa yanlış", () => {
    expect(karar({ baslangic: "28.08.2026", bitis: "03.08.2026" }, 12).sonuc).toBe("YANLIS");
    expect(karar({ bitis: "31.08.2026x" }, 12).sonuc).toBe("YANLIS");
  });

  it("md. 15: unvanlı yetkili adı doğru", () => {
    expect(karar({ yetkiliAdSoyad: "Doç. Dr. Hüseyin GÜNEŞ" }, 15).sonuc).toBe("DOGRU");
    expect(karar({ yetkiliAdSoyad: "Mehmet 2" }, 15).sonuc).toBe("YANLIS");
  });

  it("md. 17: yetkili kaşesinde e-posta varsa alan boş olabilir", () => {
    expect(karar({ yetkiliEposta: "" }, 17).sonuc).toBe("YANLIS");
    expect(karar({ yetkiliEposta: "", yetkiliKasesi: { eposta: true } }, 17).sonuc).toBe("DOGRU");
  });

  describe("md. 18", () => {
    it("Örnek 06: firma numarası yazılıyken dahili numara (10116) → doğru", () => {
      expect(karar({ yetkiliTelefon: "10116" }, 18).sonuc).toBe("DOGRU");
    });
    it("firma numarası yokken dahili numara → yanlış", () => {
      expect(karar({ yetkiliTelefon: "10116", firmaTelefon: "" }, 18).sonuc).toBe("YANLIS");
    });
    it("Örnek 16: alan boş, kaşede de numara yok → yanlış", () => {
      expect(karar({ yetkiliTelefon: "" }, 18).sonuc).toBe("YANLIS");
    });
  });

  describe("md. 21", () => {
    it("onay tarihi yükleme tarihinden sonraysa yanlış", () => {
      expect(karar({ onayTarihi: "11.07.2026" }, 21).sonuc).toBe("YANLIS");
    });
    it("belge başlangıçtan 20 günden az önce yüklendiyse yanlış", () => {
      // 03.08.2026 başlangıç; 15.07.2026 yükleme → 19 gün
      expect(karar({}, 21, { yuklemeTarihi: "2026-07-15" }).sonuc).toBe("YANLIS");
      // 14.07.2026 yükleme → tam 20 gün
      expect(karar({}, 21, { yuklemeTarihi: "2026-07-14" }).sonuc).toBe("DOGRU");
    });
    it("onay tarihi yoksa yanlış", () => {
      expect(karar({ onayTarihi: "" }, 21).sonuc).toBe("YANLIS");
    });
  });

  describe("md. 25", () => {
    const rev00 = {
      dokumanNo: "KDYS.FR.0296",
      ilkYayinTarihi: "19.03.2025",
      revizyonTarihi: "",
      revizyonNo: "00",
      sayfaNo: "1/1",
    };
    it("iki geçerli sürümü tanır", () => {
      expect(formSurumuBul(rev00)).toBe("Rev 00");
      expect(formSurumuBul({ ...rev00, revizyonTarihi: "08.07.2026", revizyonNo: "01" })).toBe("Rev 01");
    });
    it("Örnek 02: Revizyon No 00, Revizyon Tarihi elle 14/07/2026 → yanlış", () => {
      expect(karar({ baslikKutusu: { ...rev00, revizyonTarihi: "14/07/2026" } }, 25).sonuc).toBe("YANLIS");
    });
    it("sürümler karıştırılmışsa (Rev 01, tarih boş) → yanlış", () => {
      expect(karar({ baslikKutusu: { ...rev00, revizyonNo: "01" } }, 25).sonuc).toBe("YANLIS");
    });
    it("başlık kutusu okunmadıysa madde kural denetiminde yer almaz", () => {
      expect(ek1KuralDenetimi(dogruForm, baglam).some((k) => k.madde === 25)).toBe(false);
    });
  });

  describe("md. 26", () => {
    it("doğru örnek: 03.08–28.08.2026, 20 iş günü (30 Ağustos pazara denk geliyor)", () => {
      expect(madde26(dogruForm, baglam).sonuc).toBe("DOGRU");
    });
    it("Örnek 19: 20.07–21.08.2026 arası 25 iş günü → yanlış", () => {
      const k = karar({ baslangic: "20.07.2026", bitis: "21.08.2026" }, 26);
      expect(k.sonuc).toBe("YANLIS");
      expect(k.gerekce).toContain("25 iş günü");
    });
    it("Örnek 01: 21.09–13.10.2026 güz yarıyılına denk geliyor → yanlış", () => {
      const k = karar({ baslangic: "21.09.2026", bitis: "13.10.2026" }, 26);
      expect(k.sonuc).toBe("YANLIS");
      expect(k.gerekce).toContain("güz yarıyılına");
    });
    it("formda 20'den farklı gün sayısı yazıyorsa yanlış", () => {
      expect(karar({ gunSayisi: "25" }, 26).sonuc).toBe("YANLIS");
    });
    it("cumartesi E ise cumartesiler sayılır: 03.08–25.08.2026 → 20 iş günü", () => {
      // Pzt–Cmt: 6 + 6 + 6 + 2 = 20; cumartesisiz: 5 + 5 + 5 + 2 = 17
      expect(karar({ bitis: "25.08.2026", cumartesi: "E" }, 26).sonuc).toBe("DOGRU");
      expect(karar({ bitis: "25.08.2026", cumartesi: "H" }, 26).sonuc).toBe("YANLIS");
    });
    it("bahar bütünlemesi bitmeden başlayan staj yanlış (2026: en erken 15.07)", () => {
      const k = karar({ baslangic: "06.07.2026", bitis: "31.07.2026" }, 26, { yuklemeTarihi: "2026-06-01" });
      expect(k.sonuc).toBe("YANLIS");
      expect(k.gerekce).toContain("bütünlemesi");
    });
    it("2027: 20 iş günü ama güz başlangıcı yayımlanmadığı için belirsiz", () => {
      // 05.07–02.08.2027: 15 Temmuz düşülür
      const k = karar({ baslangic: "05.07.2027", bitis: "02.08.2027" }, 26, { yuklemeTarihi: "2027-06-01" });
      expect(k.sonuc).toBe("BELIRSIZ");
    });
  });
});
