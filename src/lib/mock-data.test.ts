import { describe, expect, it } from "vitest";
import { ogrenciNoGecerli, telefonBicimiGecerli } from "./domain/bicim";
import { isGunuSay } from "./domain/kurallar";
import { resmiTatiller } from "./config/staj-kurallari";
import { basvurular } from "./mock-data";

const form = (id: string) => basvurular.find((b) => b.id === id)!.belgeler.find((d) => d.tur === "BASVURU_FORMU")!;
const sorunlar = (id: string) =>
  form(id)
    .kontroller.filter((k) => k.sonuc !== "TAMAM")
    .map((k) => `${k.id}:${k.sonuc}`);

describe("sentetik başvuru verisi", () => {
  it("öğrenci numaraları ve telefonları kurallara uyuyor", () => {
    for (const b of basvurular) {
      expect(ogrenciNoGecerli(b.ogrenci.numara, 2026)).toBe(true);
      expect(telefonBicimiGecerli(b.ogrenci.telefon)).toBe(true);
    }
  });

  it("düzeltme bekleyen dışındaki stajlar tam 20 iş günü", () => {
    for (const b of basvurular.filter((x) => x.durum !== "DUZELTME_BEKLIYOR")) {
      const tatiller = resmiTatiller(Number(b.baslangic.slice(0, 4)));
      expect(isGunuSay(b.baslangic, b.bitis, tatiller), b.id).toBe(20);
    }
  });

  it("EK-1 kontrolleri 25 maddenin hepsini taşıyor", () => {
    expect(form("b-1043").kontroller).toHaveLength(25);
  });

  it("onaylanan ve gönderilen başvurularda yalnızca 2027 takvim belirsizliği var", () => {
    for (const id of ["b-1043", "b-1045", "b-1046", "b-1047"]) expect(sorunlar(id), id).toEqual(["md-26:UYARI"]);
  });

  it("incelenen başvuruda yetkili e-postası eksik, imza okunamadı, kaşe silik", () => {
    expect(sorunlar("b-1042")).toEqual(["md-17:EKSIK", "md-19:UYARI", "md-20:OKUNAMADI", "md-26:UYARI"]);
  });

  it("ikinci sürümde çalışan sayısı belirsiz, ilk kez gelen firmada unvan boş", () => {
    expect(sorunlar("b-1048")).toEqual(["md-9:UYARI", "md-26:UYARI"]);
    expect(sorunlar("b-1049")).toEqual(["md-16:EKSIK", "md-26:UYARI"]);
  });

  it("düzeltme bekleyen başvuruda başlık kutusu ve tarihler yanlış", () => {
    expect(sorunlar("b-1044")).toEqual(["md-25:EKSIK", "md-26:EKSIK"]);
  });
});
