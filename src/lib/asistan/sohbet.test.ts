import { describe, expect, it } from "vitest";
import { ogrencininSorulari } from "../domain/sorular";
import { asistanSoruKaydi } from "./soru-plani";
import { komisyonListesineGirer, SAYFA_BOYU, sohbetSayfasi } from "./sohbet";
import { yerelYanitUret, type AsistanYaniti } from "./yanitlayici";

const yanit: AsistanYaniti = { tur: "YETKILIYE_AKTARILDI", metin: "Aktarıldı." };

describe("öğrenci sohbeti", () => {
  it("örnek konuşmayla başlamaz", () => {
    expect(sohbetSayfasi([])).toEqual({ mesajlar: [], onceki: null });
  });

  it("soruları özgün yanıtlarıyla birlikte eskiden yeniye sıralar", () => {
    const soru = "9 Ağustos'ta başlarsam stajım ne zaman biter? Cumartesi çalışmayacağım.";
    const hesap = yerelYanitUret(soru)!;
    expect(hesap).toMatchObject({ tur: "YANIT", hesap: { isGunu: 20 } });
    const sayfa = sohbetSayfasi([{ id: 5, soru: "İkinci", yanit }, { id: 1, soru, yanit: hesap }]);
    expect(sayfa.mesajlar).toEqual([
      { kimden: "ogrenci", metin: soru }, { kimden: "asistan", yanit: hesap },
      { kimden: "ogrenci", metin: "İkinci" }, { kimden: "asistan", yanit },
    ]);
    expect(komisyonListesineGirer(hesap)).toBe(false);
  });

  it("yakın soru önerisi komisyon listesine girmez", () => {
    expect(komisyonListesineGirer({ tur: "ONERI", metin: "Bunlardan biri mi?", sorular: ["Yaz stajı kaç iş günü sürer?"] })).toBe(false);
  });

  it("eski sayfayı ilk gösterilen kaydın önünden başlatır", () => {
    const kayitlar = Array.from({ length: SAYFA_BOYU + 1 }, (_, i) => ({ id: 101 - 2 * i, soru: String(i), yanit }));
    const sayfa = sohbetSayfasi(kayitlar);
    expect(sayfa.mesajlar).toHaveLength(2 * SAYFA_BOYU);
    expect(sayfa.onceki).toBe(kayitlar[SAYFA_BOYU - 1].id);
    expect(sohbetSayfasi(kayitlar.slice(1)).onceki).toBeNull();
  });

  it("adaş öğrencilerin sorularını ve yalnız ilk sorana giden yanıtı ayırır", () => {
    const girdi = { soru: "Yurt dışında staj?", yanit, ogrenci: "Ece Aydın", tarih: "2026-12-20", yeniId: "a" };
    const ilk = asistanSoruKaydi([], girdi)!;
    const grup = asistanSoruKaydi([ilk], { ...girdi, yeniId: "b" }, () => false)!;
    expect(grup.ogrenciSayisi).toBe(2);
    grup.yanit = { durum: "KOMISYON_ONAYLI", metin: "İlk öğrenciye", alici: 1, arsivde: false, tarih: "2026-12-21", kaynaklar: [] };
    const liste = ogrencininSorulari("b", [grup], (s) => s.id);
    expect(liste).toHaveLength(1);
    expect(liste[0]).toMatchObject({ soru: { id: "b" }, durum: "KOMISYONDA" });
    expect(liste[0].yanit).toBeUndefined();
  });
});
