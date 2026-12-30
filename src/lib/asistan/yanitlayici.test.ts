import { describe, expect, it } from "vitest";
import { cumartesiNiyeti, tarihleriBul, uzunTarih, yanitUret } from "./yanitlayici";

describe("asistan yanıtlayıcı", () => {
  it("sorudaki tarihleri bulur", () => {
    expect(tarihleriBul("9 Ağustos'ta başlarsam?")).toEqual(["2027-08-09"]);
    expect(tarihleriBul("05.07.2027 ile 2027-08-02 arası")).toEqual(["2027-07-05", "2027-08-02"]);
    expect(tarihleriBul("3 temmuz 2026")).toEqual(["2026-07-03"]);
    expect(tarihleriBul("31 Şubat")).toEqual([]);
    expect(tarihleriBul("9 agustosta baslarsam, 3 EYLÜL, 5 subat 2026")).toEqual(["2027-08-09", "2027-09-03", "2026-02-05"]);
  });

  it("cumartesi niyetini anlar", () => {
    expect(cumartesiNiyeti("Cumartesi çalışmayacağım.")).toBe(false);
    expect(cumartesiNiyeti("Cumartesi çalışırsam ne değişir?")).toBe(true);
    expect(cumartesiNiyeti("cumartesi calismayacagim")).toBe(false);
    expect(cumartesiNiyeti("Ne zaman biter?")).toBeUndefined();
  });

  it("bitiş sorusunu tarih fonksiyonuyla yanıtlar (plan 4.2: 9 Ağu → 6 Eyl)", () => {
    const y = yanitUret("9 Ağustos'ta başlarsam stajım ne zaman biter? Cumartesi çalışmayacağım.");
    expect(y.tur).toBe("YANIT");
    if (y.tur !== "YANIT") return;
    expect(y.hesap).toMatchObject({ baslangic: "2027-08-09", bitis: "2027-09-06", cumartesi: false, sonYukleme: "2027-07-30" });
    expect(y.metin).toContain("6 Eylül 2027 Pazartesi");
    expect(y.metin).toContain("Zafer Bayramı pazartesiye denk geliyor");
    expect(y.metin).toContain("3 Eylül'den 6 Eylül'e");
    expect(y.ek).toContain("Başlangıç pazartesi, uygun.");
    expect(y.ek).toContain(uzunTarih("2027-07-30"));
    expect(y.not).toContain("güz başlangıcı henüz yayımlanmadı");
  });

  it("cumartesi çalışılırsa 5 Temmuz → 28 Temmuz", () => {
    const y = yanitUret("5 Temmuz'da başlarsam ne zaman biter? Cumartesi de çalışacağım.");
    expect(y.tur === "YANIT" && y.hesap?.bitis).toBe("2027-07-28");
  });

  it("kişisel sorular başvurudaki tarihten yanıtlanır", () => {
    const y = yanitUret("Son yükleme günüm ne?", { baslangic: "2027-07-05" });
    expect(y.tur === "YANIT" && y.metin).toContain("25 Haziran 2027 Cuma");
    const c = yanitUret("Cumartesi çalışırsam ne değişir?", { baslangic: "2027-07-05" });
    expect(c.tur === "YANIT" && c.metin).toContain("2 Ağustos");
    expect(c.tur === "YANIT" && c.hesap?.bitis).toBe("2027-07-28");
  });

  describe("en erken başlama günü takvimden hesaplanır", () => {
    const sor = (soru: string, bugun = "2026-12-30", baslangic?: string) => {
      const y = yanitUret(soru, { bugun, baslangic });
      return y.tur === "YANIT" ? `${y.metin} ${y.ek ?? ""}` : y.tur;
    };
    it.each(["staj en erken ne zaman başlar", "Staja en erken ne zaman başlayabilirim?", "yaz stajı ne zaman başlıyor", "En erken hangi tarihte staja başlayabilirim?"])(
      "%s", (soru) => {
        expect(sor(soru)).toContain("en erken **5 Temmuz 2027 Pazartesi**");
        expect(sor(soru)).toContain("**25 Haziran 2027 Cuma**");
        expect(sor(soru)).toContain("Dönem içi stajda");
      });
    it("başvuru süresi geçtiyse bugün başvuranın ilk pazartesisini söyler", () => {
      expect(sor("staj en erken ne zaman başlar", "2027-06-28")).toContain("**12 Temmuz 2027 Pazartesi**");
    });
    it("takvimi yayımlanmamış ya da kapanmış yaz için yanıltmaz", () => {
      expect(sor("2028 yaz stajı ne zaman başlar?")).toContain("henüz belli değil");
      expect(sor("staj ne zaman başlar", "2027-08-01")).toMatch(/^2028 .*henüz belli değil/u);
      expect(sor("2027 yaz stajı ne zaman başlar?", "2027-08-01")).toContain("başvuru dönemi kapandı");
    });
    it("kendi stajını soran öğrenciye başvurusundaki tarihi söyler", () => {
      expect(sor("Stajım ne zaman başlıyor?", "2026-12-30", "2027-07-12")).toContain("12 Temmuz 2027");
      expect(sor("Stajım ne zaman bitiyor?", "2026-12-30", "2027-07-05")).toContain("2 Ağustos 2027");
    });
    it.each(["Başvurular ne zaman başlıyor?", "Sigortam ne zaman başlar?", "Dönem içi staj ne zaman başlar?", "Staj süresi ne zaman başlar?", "Staja ne zaman başladım?", "Defteri ne zaman teslim etmeye başlayabilirim?"])(
      "başka konuyu bu hesapla yanıtlamaz: %s", (soru) => expect(sor(soru)).toBe("YETKILIYE_AKTARILDI"));
  });

  it("kaynak bulamazsa komisyona aktarır", () => {
    expect(yanitUret("Stajda rapor alırsam ne olur?").tur).toBe("YETKILIYE_AKTARILDI");
    expect(yanitUret("Yemekhane kaçta açılıyor?").tur).toBe("KAPSAM_DISI");
    // Harfsiz "harç" araması stajla ilgili "harcama"yı kapsam dışı saymamalı.
    expect(yanitUret("harc ne zaman yatirilir").tur).toBe("KAPSAM_DISI");
    expect(yanitUret("Yol harcamalarımı firma öder mi?").tur).toBe("YETKILIYE_AKTARILDI");
  });
});
