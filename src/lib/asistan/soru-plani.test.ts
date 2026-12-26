import { describe, expect, it } from "vitest";
import type { SoruGrubu } from "../domain/types";
import { arsivYaniti, asistanSoruKaydi } from "./soru-plani";
import type { AsistanYaniti } from "./yanitlayici";

const aktarildi: AsistanYaniti = {
  tur: "YETKILIYE_AKTARILDI", metin: "Kaynaklarda net bir yanıt yok.", neden: "KAYNAK_YOK",
  kaynaklar: [{ baslik: "Staj yönergesi", madde: "md. 9", guncelleme: "2026-01-01" }],
} as AsistanYaniti;

const soru = "Staj sırasında yurt dışındaki bir konferansa katılırsam o günler sayılır mı";
const girdi = (ek: Partial<Parameters<typeof asistanSoruKaydi>[1]> = {}) =>
  ({ soru, ogrenci: "Elif Kaya", yanit: aktarildi, tarih: "2026-12-19T10:00:00", yeniId: "y1", ...ek });

describe("asistanSoruKaydi", () => {
  it("aktarılan soru için yeni grup açar", () => {
    const g = asistanSoruKaydi([], girdi())!;
    expect(g).toMatchObject({ id: "y1", baslik: soru, ogrenciSayisi: 1, aktarma: { neden: "KAYNAK_YOK" } });
    expect(g.yanit).toBeUndefined();
    expect(g.sorular).toEqual([{ id: "y1", ogrenci: "Elif Kaya", metin: soru, tarih: "2026-12-19T10:00:00" }]);
  });

  it("benzer yanıtsız gruba ekler, aynı öğrencinin aynı sorusunu tekrar yazmaz", () => {
    const ilk = asistanSoruKaydi([], girdi())!;
    const ikinci = asistanSoruKaydi([ilk], girdi({ ogrenci: "Zeynep Arslan", yeniId: "y2" }))!;
    expect(ikinci.id).toBe("y1");
    expect(ikinci.ogrenciSayisi).toBe(2);
    expect(ikinci.sorular.map((s) => s.id)).toEqual(["y1", "y2"]);
    expect(asistanSoruKaydi([ikinci], girdi({ yeniId: "y3" }))).toBeUndefined();
  });

  it("doğrulanmış ya da kaynaksız yanıtı yazmaz", () => {
    expect(asistanSoruKaydi([], girdi({ yanit: { tur: "YANIT", metin: "x", dogrulandi: true, kaynaklar: [] } as AsistanYaniti }))).toBeUndefined();
    expect(asistanSoruKaydi([], girdi({ yanit: { tur: "KAPSAM_DISI", metin: "x" } }))).toBeUndefined();
  });

  it("kaynaklı ama doğrulanmamış yanıt kontrol bekleyen otomatik yanıt olur", () => {
    const yanit = { tur: "YANIT", metin: "x", dogrulandi: false,
      kaynaklar: [{ baslik: "Yönerge", madde: "md. 5", alinti: "Staj 20 iş günüdür.", guncelleme: "2026-01-01" }] } as AsistanYaniti;
    const g = asistanSoruKaydi([], girdi({ yanit }))!;
    expect(g.aktarma).toBeUndefined();
    expect(g.yanit).toMatchObject({ durum: "OTOMATIK", metin: "Staj 20 iş günüdür. (Yönerge · md. 5)", arsivde: false });
  });
});

describe("arsivYaniti", () => {
  const arsivde = (durum: "KOMISYON_ONAYLI" | "OTOMATIK"): SoruGrubu => ({
    id: "a", baslik: soru, ogrenciSayisi: 1, kapsam: "", sorular: [{ id: "s", ogrenci: "X", metin: soru, tarih: "2026-12-01T00:00:00" }],
    yanit: { metin: "Sayılmaz.", durum, kaynaklar: ["Yönerge"], tarih: "2026-12-02T00:00:00", alici: 1, arsivde: true },
  });

  it("yalnızca komisyonun arşive aldığı aynı soruyu doğrulanmış yanıt olarak verir", () => {
    expect(arsivYaniti(`${soru}?`, [arsivde("KOMISYON_ONAYLI")])).toMatchObject({ tur: "YANIT", metin: "Sayılmaz.", dogrulandi: true });
    expect(arsivYaniti("staj sirasinda yurt disindaki bir konferansa katilirsam o gunler sayilir mi", [arsivde("KOMISYON_ONAYLI")])).toMatchObject({ metin: "Sayılmaz." });
    expect(arsivYaniti(soru, [arsivde("OTOMATIK")])).toBeUndefined();
    expect(arsivYaniti("Başka bir soru", [arsivde("KOMISYON_ONAYLI")])).toBeUndefined();
  });
});
