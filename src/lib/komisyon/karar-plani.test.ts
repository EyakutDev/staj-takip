import { describe, expect, it } from "vitest";
import { KararHatasi, kararGirdisiniAyikla, kararPlani, type KararOncesi } from "./karar-plani";

const once = (durum: KararOncesi["durum"] = "INCELENIYOR"): KararOncesi => ({
  durum,
  belgeler: [
    { id: "d1", tur: "BASVURU_FORMU", durum: "INCELEMEDE", kontroller: [
      { kod: "md-1", sonuc: "TAMAM" }, { kod: "md-7", sonuc: "UYARI" }, { kod: "md-19", sonuc: "EKSIK" },
    ] },
    { id: "d2", tur: "BASVURU_EXCEL", durum: "INCELEMEDE", kontroller: [{ kod: "x-1", sonuc: "OKUNAMADI" }] },
    { id: "d3", tur: "EK2_UCRET_FORMU", durum: "YUKLENMEDI", kontroller: [] },
  ],
});

/** Bütün maddeleri sistemin geçtiği başvuru. */
const temiz = (durum: KararOncesi["durum"]): KararOncesi => ({
  durum, belgeler: [{ id: "d1", tur: "BASVURU_FORMU", durum: "INCELEMEDE", kontroller: [{ kod: "md-1", sonuc: "TAMAM" }] }],
});

const hataDurumu = (f: () => unknown) => {
  try { f(); } catch (e) { if (e instanceof KararHatasi) return e.durum; throw e; }
  return null;
};

describe("komisyon karar planı", () => {
  it("onay: kabul edilen maddeler TAMAM olur, yüklenmiş belgeler KABUL", () => {
    const p = kararPlani(once(), { tur: "onay", kararlar: { "d1:md-7": "SAYILIR", "d1:md-19": "SAYILIR", "d2:x-1": "SAYILIR" } });
    expect(p.hedef).toBe("ONAYLANDI");
    expect(p.incelemeyeAlindi).toBe(false);
    expect(p.kontroller).toEqual([
      { belgeId: "d1", kod: "md-7", sonuc: "TAMAM", aciklama: "Komisyon kararı: sayılır." },
      { belgeId: "d1", kod: "md-19", sonuc: "TAMAM", aciklama: "Komisyon kararı: sayılır." },
      { belgeId: "d2", kod: "x-1", sonuc: "TAMAM", aciklama: "Komisyon kararı: sayılır." },
    ]);
    expect(p.belgeler).toEqual([
      { belgeId: "d1", durum: "KABUL", komisyonNotu: null },
      { belgeId: "d2", durum: "KABUL", komisyonNotu: null },
    ]);
    expect(p.islem).toEqual({ islem: "Onaylandı", detay: "3 madde komisyonca kabul edildi" });
    expect(p.bildirim).toMatchObject({ baslik: "Başvurun onaylandı", baglanti: "/ogrenci" });
  });

  it("gönderilmiş başvuru önce incelemeye alınır", () => {
    const p = kararPlani(temiz("GONDERILDI"), { tur: "onay", kararlar: {} });
    expect(p.incelemeyeAlindi).toBe(true);
    expect(p.hedef).toBe("ONAYLANDI");
    expect(p.islem).toEqual({ islem: "Onaylandı" });
  });

  it("karar verilmemiş açık madde varken onay reddedilir", () => {
    expect(hataDurumu(() => kararPlani(once(), { tur: "onay", kararlar: { "d1:md-7": "SAYILIR" } }))).toBe(400);
  });

  it("düzeltme: gerekçe yalnızca geri çevrilen maddelerin belgesine yazılır", () => {
    const p = kararPlani(once(), {
      tur: "duzeltme", gerekce: "• Md. 19 · Kaşe: kaşe yok.\n• başka satır", kararlar: { "d1:md-7": "SAYILIR", "d1:md-19": "SAYILMAZ" },
    });
    expect(p.hedef).toBe("DUZELTME_BEKLIYOR");
    expect(p.kontroller.map((k) => k.sonuc)).toEqual(["TAMAM", "EKSIK"]);
    expect(p.belgeler).toEqual([{ belgeId: "d1", durum: "DUZELTME", komisyonNotu: "• Md. 19 · Kaşe: kaşe yok.\n• başka satır" }]);
    expect(p.islem).toEqual({ islem: "Düzeltmeye gönderildi", detay: "Md. 19 · Kaşe: kaşe yok.", notMetni: p.belgeler[0].komisyonNotu });
    expect(p.bildirim.baglanti).toBe("/ogrenci/basvuru");
  });

  it("madde seçmeden yazılan gerekçe kabul edilmemiş yüklü belgelere gider", () => {
    const p = kararPlani(once(), { tur: "duzeltme", gerekce: "Excel listesini yeniden yükle.", kararlar: {} });
    expect(p.belgeler.map((b) => b.belgeId)).toEqual(["d1", "d2"]);
  });

  it("staj sonu: onay tamamlar, düzeltme defter düzeltmesi ister", () => {
    expect(kararPlani(temiz("STAJ_SONU_INCELEME"), { tur: "onay", kararlar: {} }).islem.islem).toBe("Danışman listesine aktarıldı");
    const d = kararPlani(once("STAJ_SONU_INCELEME"), { tur: "duzeltme", gerekce: "3. sayfa imzasız.", kararlar: {} });
    expect([d.hedef, d.bildirim.baglanti]).toEqual(["STAJ_SONU_DUZELTME", "/ogrenci/defter"]);
  });

  it("geri çevrilen madde varken onay reddedilir", () => {
    expect(hataDurumu(() => kararPlani(once(), { tur: "onay", kararlar: { "d1:md-19": "SOR" } }))).toBe(400);
  });

  it("kısa gerekçeyle düzeltme reddedilir", () => {
    expect(hataDurumu(() => kararPlani(once(), { tur: "duzeltme", gerekce: "  ab ", kararlar: {} }))).toBe(400);
  });

  it("karar verilemeyecek durumda 409", () => {
    for (const d of ["ONAYLANDI", "DUZELTME_BEKLIYOR", "TASLAK", "TAMAMLANDI"] as const) {
      expect(hataDurumu(() => kararPlani(temiz(d), { tur: "onay", kararlar: {} }))).toBe(409);
    }
  });

  it("başka başvurunun ya da sistemin geçtiği maddeye karar reddedilir", () => {
    expect(hataDurumu(() => kararPlani(once(), { tur: "onay", kararlar: { "d9:md-7": "SAYILIR" } }))).toBe(409);
    expect(hataDurumu(() => kararPlani(once(), { tur: "onay", kararlar: { "d1:md-1": "SAYILIR" } }))).toBe(400);
  });
});

describe("firma onayı (karar 18)", () => {
  const ek1Li = (onaylar: Record<number, string>): KararOncesi => ({
    durum: "INCELENIYOR",
    ek1: { firmaTelefon: "0266 555 01 02" } as KararOncesi["ek1"],
    firmaOnaylari: onaylar,
    belgeler: [{ id: "d1", tur: "BASVURU_FORMU", durum: "INCELEMEDE", kontroller: [{ kod: "md-7", sonuc: "UYARI" }] }],
  });

  it("onaylı değerle eşleşen belirsiz madde karar beklemeden kabul edilir", () => {
    const p = kararPlani(ek1Li({ 7: "0266 555 0102" }), { tur: "onay", kararlar: {} });
    expect(p.kontroller).toEqual([{ belgeId: "d1", kod: "md-7", sonuc: "TAMAM", aciklama: "Firmanın onaylı bilgisiyle eşleşti." }]);
  });

  it("eşleşmeyen değer için karar gerekir", () => {
    expect(hataDurumu(() => kararPlani(ek1Li({ 7: "0266 555 99 99" }), { tur: "onay", kararlar: {} }))).toBe(400);
  });

  it("komisyonun açık kararı firma onayından önce gelir", () => {
    const p = kararPlani(ek1Li({ 7: "0266 555 0102" }), { tur: "duzeltme", gerekce: "Telefonu düzelt.", kararlar: { "d1:md-7": "SAYILMAZ" } });
    expect(p.kontroller.map((k) => k.sonuc)).toEqual(["EKSIK"]);
  });
});

describe("karar isteği denetimi", () => {
  it("geçerli gövdeyi ayıklar", () => {
    expect(kararGirdisiniAyikla({ tur: "duzeltme", gerekce: "x", kararlar: { "d1:md-7": "SOR" }, fazla: 1 }))
      .toEqual({ tur: "duzeltme", gerekce: "x", kararlar: { "d1:md-7": "SOR" } });
  });

  it.each([
    [null], [{ tur: "sil" }], [{ tur: "onay", kararlar: [] }], [{ tur: "onay", kararlar: { "d1:md-7": "EVET" } }],
    [{ tur: "onay", kararlar: { "../x": "SAYILIR" } }], [{ tur: "duzeltme", gerekce: 5 }],
  ])("geçersiz gövdeyi reddeder: %j", (g) => {
    expect(hataDurumu(() => kararGirdisiniAyikla(g))).toBe(400);
  });
});
