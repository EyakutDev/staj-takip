import { describe, expect, it } from "vitest";
import { hazirMi, ilkKezMi, kuyrukGruplari, kuyrukListesiBul, kuyrukYolu, listedekiler } from "./kuyruk";
import { firmaGruplari } from "./firmalar";
import type { Basvuru, KontrolSonucu } from "./types";

/** Sentetik, en küçük başvuru: yalnızca kuyruğun baktığı alanlar dolu. */
function b(id: string, firma: string, sonuclar: KontrolSonucu[], durum: Basvuru["durum"] = "GONDERILDI", guncellenme = "2026-12-10"): Basvuru {
  return {
    id,
    firma,
    durum,
    guncellenme,
    ogrenci: { id, ad: "A", soyad: "B", numara: "202313709001", eposta: "a@ornek", telefon: "0500 000 00 00", danisman: "X", danismanId: "" },
    donem: "2027 Yaz",
    firmaSehir: "X",
    baslangic: "2027-07-05",
    bitis: "2027-08-02",
    ucretli: false,
    belgeler: [
      {
        id: `${id}-d`,
        tur: "BASVURU_FORMU",
        durum: "INCELEMEDE",
        surumler: [],
        kontroller: sonuclar.map((sonuc, i) => ({ id: `md-${i}`, baslik: `${i}`, sonuc, kaynak: "KURAL" })),
      },
    ],
    gecmis: [],
  };
}

const tamam = Array<KontrolSonucu>(25).fill("TAMAM");
const birBelirsiz: KontrolSonucu[] = [...tamam.slice(1), "UYARI"];

describe("komisyon kuyruğu", () => {
  it("25/25 doğru başvuru hazır, tek belirsiz maddesi olan hazır değil", () => {
    expect(hazirMi(b("1", "F", tamam))).toBe(true);
    expect(hazirMi(b("2", "F", birBelirsiz))).toBe(false);
    expect(hazirMi(b("3", "F", []))).toBe(false);
  });

  it("tümü görünümünde hazırlar üstte ayrı grupta", () => {
    const g = kuyrukGruplari([b("1", "F", birBelirsiz), b("2", "G", tamam)], "tumu");
    expect(g.map((x) => [x.baslik, x.basvurular.map((y) => y.id)])).toEqual([
      ["Hazır", ["2"]],
      ["İncelenecek", ["1"]],
    ]);
    expect(g[0].hazir).toBe(true);
  });

  it("hazır yoksa tek başlıksız grup", () => {
    const g = kuyrukGruplari([b("1", "F", birBelirsiz)], "tumu");
    expect(g).toHaveLength(1);
    expect(g[0].baslik).toBeNull();
  });

  it("firmaya görünümü firma başlıkları altında, kalabalık firma önce; ilk kez rozeti", () => {
    const liste = [b("1", "Ege", tamam), b("2", "Kuzey", tamam), b("3", "Kuzey", birBelirsiz)];
    const eski = b("9", "Ege", tamam, "TAMAMLANDI");
    const g = kuyrukGruplari(liste, "firmaya", firmaGruplari([...liste, eski]));
    expect(g.map((x) => [x.baslik, x.basvurular.length])).toEqual([
      ["Kuzey", 2],
      ["Ege", 1],
    ]);
    expect(g.find((x) => x.baslik === "Ege")!.ilkKez).toBe(false);
    expect(ilkKezMi(b("5", "Yeni", tamam), liste)).toBe(true);
  });

  it("sorunlu görünümü hazır olanları gizler", () => {
    const g = kuyrukGruplari([b("1", "F", tamam), b("2", "F", birBelirsiz)], "sorunlu");
    expect(g[0].basvurular.map((x) => x.id)).toEqual(["2"]);
  });

  it("listeler duruma göre ayrılır, en uzun bekleyen önce", () => {
    const tumu = [b("1", "F", tamam, "INCELENIYOR", "2026-12-12"), b("2", "F", tamam, "GONDERILDI", "2026-12-08"), b("3", "F", tamam, "DUZELTME_BEKLIYOR")];
    expect(listedekiler(tumu, "inceleme").map((x) => x.id)).toEqual(["2", "1"]);
    expect(kuyrukListesiBul("DUZELTME_BEKLIYOR")).toBe("duzeltme");
    expect(kuyrukListesiBul("ONAYLANDI")).toBeNull();
  });
});

describe("ayrıntı adresi", () => {
  it("başvuruyu bulunduğu listenin altında açar; firma sırası yalnızca İncelenecek'te kalır", () => {
    expect(kuyrukYolu({ id: "b-1", durum: "INCELENIYOR" }, "f-1")).toBe("/komisyon/basvuru/b-1?firma=f-1");
    expect(kuyrukYolu({ id: "b-1", durum: "DUZELTME_BEKLIYOR" }, "f-1")).toBe("/komisyon/duzeltme/b-1");
    expect(kuyrukYolu({ id: "b-1", durum: "STAJ_SONU_DUZELTME" })).toBe("/komisyon/duzeltme/b-1");
    expect(kuyrukYolu({ id: "b-1", durum: "STAJ_SONU_INCELEME" })).toBe("/komisyon/staj-sonu/b-1");
    expect(kuyrukYolu({ id: "b-1", durum: "TAMAMLANDI" })).toBe("/komisyon/basvuru/b-1");
  });
});
