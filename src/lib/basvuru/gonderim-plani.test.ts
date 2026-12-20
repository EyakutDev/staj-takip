import { describe, expect, it } from "vitest";
import { GonderimHatasi, gonderimGirdisiniAyikla, gonderimPlani, type GonderimGirdisi, type GonderimOncesi } from "./gonderim-plani";

const BUGUN = "2026-12-19";
const belgeler = (ek: Partial<Record<string, string>> = {}): GonderimOncesi["belgeler"] => [
  { tur: "BASVURU_FORMU", durum: (ek.BASVURU_FORMU ?? "INCELEMEDE") as "INCELEMEDE", surumler: [1] },
  { tur: "BASVURU_EXCEL", durum: "KABUL", surumler: [1] },
];
// 5 Temmuz 2027 pazartesi; 20 iş günü 30 Temmuz'da biter (15 Temmuz tatili düşülür).
const temiz: GonderimGirdisi = { baslangic: "2027-07-05", cumartesi: false, ucretli: false, kendiFormu: false };
const durum = (f: () => unknown) => {
  try { f(); } catch (e) { if (e instanceof GonderimHatasi) return e.durum; throw e; }
  return null;
};

describe("başvuru gönderim planı", () => {
  it("düzeltme bekleyen başvuru gönderilir, bitişi sistem hesaplar", () => {
    const p = gonderimPlani({ durum: "DUZELTME_BEKLIYOR", belgeler: belgeler() }, temiz, BUGUN);
    expect(p.hedef).toBe("GONDERILDI");
    expect(p.islem).toBe("Düzeltilmiş belgeler gönderildi");
    expect(p.bitis > p.baslangic).toBe(true);
    expect(p.ogrenciAciklamasi).toBeNull();
  });

  it("taslak gönderilir", () => {
    expect(gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, temiz, BUGUN).islem).toBe("Başvuru gönderildi");
  });

  it.each(["GONDERILDI", "INCELENIYOR", "ONAYLANDI", "TAMAMLANDI"] as const)("%s durumunda 409", (d) => {
    expect(durum(() => gonderimPlani({ durum: d, belgeler: belgeler() }, temiz, BUGUN))).toBe(409);
  });

  it("düzeltilmemiş belge gönderimi durdurur", () => {
    expect(durum(() => gonderimPlani({ durum: "DUZELTME_BEKLIYOR", belgeler: belgeler({ BASVURU_FORMU: "DUZELTME" }) }, temiz, BUGUN))).toBe(400);
  });

  it("ücretli seçilince EK-2 istenir", () => {
    expect(durum(() => gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, { ...temiz, ucretli: true }, BUGUN))).toBe(400);
  });

  it("uyarı varken açıklama ister, açıklamayla gönderir", () => {
    const sali = { ...temiz, baslangic: "2027-07-06" };
    expect(durum(() => gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, sali, BUGUN))).toBe(400);
    const p = gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, { ...sali, aciklama: "Firma salı başlatıyor." }, BUGUN);
    expect(p).toMatchObject({ islem: "Yine de gönderildi", ogrenciAciklamasi: "Firma salı başlatıyor." });
  });

  it("kendi formunda elle girilen bitiş kullanılır; eksik iş günü uyarıdır", () => {
    const g = { ...temiz, kendiFormu: true, elleBitis: "2027-07-23" };
    expect(durum(() => gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, g, BUGUN))).toBe(400);
    expect(gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, { ...g, aciklama: "Firma 15 gün kabul etti." }, BUGUN).bitis).toBe("2027-07-23");
  });

  it("geçersiz tarih gönderilmez", () => {
    expect(durum(() => gonderimPlani({ durum: "TASLAK", belgeler: belgeler() }, { ...temiz, baslangic: "2027-02-30" }, BUGUN))).toBe(400);
  });
});

describe("gönderim isteği", () => {
  it("biçimi bozuk gövdeyi reddeder", () => {
    for (const g of [null, {}, { ...temiz, cumartesi: "H" }, { ...temiz, aciklama: "x".repeat(1001) }]) {
      expect(durum(() => gonderimGirdisiniAyikla(g))).toBe(400);
    }
  });
  it("kendi formu değilse elle bitişi yok sayar", () => {
    expect(gonderimGirdisiniAyikla({ ...temiz, elleBitis: "2027-07-10", aciklama: "  " })).toEqual(temiz);
  });
});
