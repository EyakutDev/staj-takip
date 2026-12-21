import { describe, expect, it } from "vitest";
import { basvurular } from "../mock-data";
import { ogrenciGecmisi } from "./ogrenci-gecmisi";
import type { IslemKaydi } from "./types";

const kayit = (islem: string, ek: Partial<IslemKaydi> = {}): IslemKaydi =>
  ({ tarih: "2026-12-10T10:00:00", kullanici: "Komisyon · H. Güneş", islem, ...ek });

describe("öğrencinin başvuru geçmişi", () => {
  it("en yeni üstte, öğrencinin diliyle yazar", () => {
    const b = basvurular.find((x) => x.id === "b-1044")!;
    expect(ogrenciGecmisi(b.gecmis)).toEqual([
      { tarih: "2026-12-09T16:30:00", baslik: "Komisyon düzeltme istedi", detay: "Başlık kutusu, iş günü, takvim" },
      { tarih: "2026-12-05T11:00:00", baslik: "Başvurunu gönderdin" },
    ]);
  });

  it("sistem kontrollerini ve bilinmeyen kayıtları göstermez", () => {
    expect(ogrenciGecmisi([kayit("Ön kontrol", { detay: "1 eksik" }), kayit("İç not"), kayit("toString")])).toEqual([]);
  });

  it("hocanın adını, büronun adresini ve dosya adını geçirmez", () => {
    const metin = JSON.stringify(ogrenciGecmisi([
      kayit("Onaylandı", { detay: "3 madde komisyonca kabul edildi" }),
      kayit("Sigorta için büroya iletildi", { detay: "sigorta.xlsx → buro@ornek.edu.tr" }),
      kayit("Staj başvuru formu yüklendi", { detay: "v2 · ek1-tarama.pdf" }),
    ]));
    expect(metin).not.toMatch(/Güneş|buro@|\.xlsx|\.pdf|madde komisyonca/u);
    expect(metin).toContain("Sürüm 2");
  });

  it("notun tamamını yalnızca kısaltılmışsa ayrıca verir", () => {
    expect(ogrenciGecmisi([kayit("Düzeltmeye gönderildi", { detay: "Kaşe yok.", notMetni: "• Kaşe yok.\n• Tarih yanlış." })])[0])
      .toMatchObject({ detay: "Kaşe yok.", tamNot: "• Kaşe yok.\n• Tarih yanlış." });
    expect(ogrenciGecmisi([kayit("Düzeltmeye gönderildi", { detay: "Kaşe yok.", notMetni: "Kaşe yok." })])[0].tamNot).toBeUndefined();
  });

  it("kararla aynı anda yazılan incelemeyi ve geri alınan not işaretini atlar", () => {
    expect(ogrenciGecmisi([kayit("İncelemeye alındı"), kayit("Onaylandı")]).map((o) => o.baslik)).toEqual(["Komisyon başvurunu onayladı"]);
    expect(ogrenciGecmisi([kayit("İncelemeye alındı")])).toHaveLength(1);
    expect(ogrenciGecmisi([kayit("Not girişi işaretlendi"), kayit("Not girişi işareti geri alındı")])).toEqual([]);
  });
});
