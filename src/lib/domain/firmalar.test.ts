import { describe, expect, it } from "vitest";
import { basvurular } from "../mock-data";
import { firmaGruplari, firmaKarsilastirmasi, firmaOnayiylaEslesir } from "./firmalar";
import type { Basvuru, KontrolMaddesi } from "./types";

const eski = basvurular.find((b) => b.id === "b-0981")!;
const guncel = basvurular.find((b) => b.id === "b-1042")!;
const varyant: Basvuru = {
  ...guncel,
  id: "b-1100",
  firma: "Kuzye Yazılım A.Ş.",
  ek1: { firmaAdi: "Kuzye Yazılım A.Ş.", firmaTelefon: "+90 (266) 000 00 10" },
};

describe("firma grupları", () => {
  it("yazım farkını telefonla eşler ve EK-1 okuması bulunmayan geçmiş kayıtları korur", () => {
    expect(firmaGruplari([varyant, guncel, eski]).map((g) => [g.id, g.basvurular.map((b) => b.id)])).toEqual([
      ["firma-b-0981", ["b-0981", "b-1042", "b-1100"]],
    ]);
  });

  it("benzer adları ortak iletişim bilgisi olmadan veya başka şehirde birleştirmez", () => {
    expect(firmaGruplari([guncel, { ...varyant, ek1: {} }])).toHaveLength(2);
    expect(firmaGruplari([guncel, { ...varyant, firmaSehir: "Ankara" }])).toHaveLength(2);
  });
});

describe("firma alanı karşılaştırması ve onayı", () => {
  it("telefon biçimi farkını yoksayar, tek formda eksik olan bir alanı işaretler", () => {
    const alanlar = firmaKarsilastirmasi([guncel, varyant]);
    expect(alanlar.find((a) => a.madde === 7)).toMatchObject({ farkli: false });
    expect(alanlar.find((a) => a.madde === 6)).toMatchObject({ farkli: true });
    expect(alanlar.find((a) => a.madde === 19)).toMatchObject({ farkli: false, degerler: ["Belirsiz", "Belirsiz"] });
  });

  it("yalnızca aynı okunmuş değer için belirsizliği kapatır ve belgeye özgü kaşeyi atlamaz", () => {
    const kontrol: KontrolMaddesi = { id: "md-9", baslik: "Çalışan sayısı", sonuc: "UYARI", kaynak: "YAPAY_ZEKA" };
    const onaylar = { 9: "50'den fazla", 19: "Var" };
    expect(firmaOnayiylaEslesir({ calisanSayisi: " 50'den fazla " }, kontrol, onaylar)).toBe(true);
    expect(firmaOnayiylaEslesir({ calisanSayisi: "64" }, kontrol, onaylar)).toBe(false);
    expect(firmaOnayiylaEslesir({}, kontrol, onaylar)).toBe(false);
    expect(firmaOnayiylaEslesir({ calisanSayisi: "50'den fazla" }, { ...kontrol, sonuc: "EKSIK" }, onaylar)).toBe(false);
    expect(firmaOnayiylaEslesir({}, { ...kontrol, id: "md-19" }, onaylar)).toBe(false);
  });
});
