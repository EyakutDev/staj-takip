import { describe, expect, it } from "vitest";
import { bildirimEpostasi, uygulamaAdresi } from "./bildirim-epostasi";

const kisi = { ad: "Elif Kaya", eposta: "elif.kaya@ogr.ornek.edu.tr" };

describe("bildirimEpostasi", () => {
  it("başlığı konuya, bağlantıyı tam adrese çevirir", () => {
    const e = bildirimEpostasi(kisi, { baslik: "Başvurun onaylandı", metin: "Sigorta için büroya iletilecek.", baglanti: "/ogrenci" }, "https://staj.ornek.edu.tr");
    expect(e.alici).toBe(kisi.eposta);
    expect(e.konu).toBe("Staj Takip · Başvurun onaylandı");
    expect(e.metin).toContain("Merhaba Elif Kaya,");
    expect(e.metin).toContain("Sigorta için büroya iletilecek.");
    expect(e.metin).toContain("Ayrıntılar: https://staj.ornek.edu.tr/ogrenci");
  });

  it("bağlantı yoksa ya da göreli değilse eklemez", () => {
    expect(bildirimEpostasi(kisi, { baslik: "x", metin: "y" }, "http://a").metin).not.toContain("Ayrıntılar");
    expect(bildirimEpostasi(kisi, { baslik: "x", metin: "y", baglanti: "https://kotu.example" }, "http://a").metin).not.toContain("kotu");
  });
});

describe("uygulamaAdresi", () => {
  it("varsayılan yerel adres, sondaki eğik çizgi atılır", () => {
    expect(uygulamaAdresi({})).toBe("http://localhost:3000");
    expect(uygulamaAdresi({ UYGULAMA_ADRESI: "https://staj.ornek.edu.tr/" })).toBe("https://staj.ornek.edu.tr");
  });
});
