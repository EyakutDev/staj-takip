import { describe, expect, it } from "vitest";
import { basvurular, soruGruplari } from "../mock-data";
import { kisiAdiniAyir } from "./demo-kullanicilar";
import { sahteDepo } from "./sahte-depo";
import { gunYaz, zamanaCevir, zamanYaz } from "./zaman";

describe("zaman dönüşümü", () => {
  it("saat dilimsiz yerel saati olduğu gibi geri verir", () => {
    expect(zamanYaz(zamanaCevir("2026-12-08T10:12:00"))).toBe("2026-12-08T10:12:00");
    expect(zamanYaz(zamanaCevir("2026-03-29T02:30:00"))).toBe("2026-03-29T02:30:00");
  });

  it("takvim gününü kaydırmadan geri verir", () => {
    expect(gunYaz(zamanaCevir("2027-07-05"))).toBe("2027-07-05");
    expect(gunYaz(zamanaCevir("2027-01-01"))).toBe("2027-01-01");
  });

  it("geçersiz zamanı kabul etmez", () => {
    expect(() => zamanaCevir("05.07.2027")).toThrow("Geçersiz");
  });

  it("demo verisindeki bütün zamanlar sorunsuz gidip gelir", () => {
    const zamanlar = [
      ...basvurular.flatMap((b) => [b.guncellenme, ...b.gecmis.map((g) => g.tarih), ...b.belgeler.flatMap((x) => x.surumler.map((s) => s.yuklenmeTarihi))]),
      ...soruGruplari.flatMap((g) => g.sorular.map((s) => s.tarih)),
    ];
    for (const z of zamanlar) expect(zamanYaz(zamanaCevir(z))).toBe(z);
  });
});

describe("kişi adının ayrılması", () => {
  it("unvanı, adı ve soyadı ayırır", () => {
    expect(kisiAdiniAyir("Doç. Dr. B. Şahin")).toEqual({ unvan: "Doç. Dr.", ad: "B.", soyad: "Şahin" });
    expect(kisiAdiniAyir("Dr. Öğr. Üyesi A. Demir")).toEqual({ unvan: "Dr. Öğr. Üyesi", ad: "A.", soyad: "Demir" });
    expect(kisiAdiniAyir("Staj Bürosu")).toEqual({ unvan: null, ad: "Staj", soyad: "Bürosu" });
  });
});

describe("sahte depo", () => {
  it("demo veriyi verir", async () => {
    expect(await sahteDepo.basvurular()).toBe(basvurular);
    expect((await sahteDepo.basvuru("b-1042"))?.ogrenci.ad).toBe("Elif");
    expect(await sahteDepo.basvuru("yok")).toBeUndefined();
    expect(await sahteDepo.bildirimler("o1")).toHaveLength(3);
    expect(await sahteDepo.bildirimler("o2")).toEqual([]);
    expect(await sahteDepo.kullanici("o1")).toEqual({ id: "o1", rol: "OGRENCI", ad: "Elif Kaya", alt: "202313709012" });
    expect(await sahteDepo.kullanici("dan-1")).toEqual({ id: "dan-1", rol: "DANISMAN", ad: "Dr. Öğr. Üyesi A. Demir", alt: "Danışman" });
    expect(await sahteDepo.kullanici("yok")).toBeUndefined();
  });
});
