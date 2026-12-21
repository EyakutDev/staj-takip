import { describe, expect, it } from "vitest";
import type { BasvuruDurumu } from "../domain/types";
import { icsMetni, takvimOlaylari } from "./ics";

const b = (durum: BasvuruDurumu) => ({ id: "b-1", durum, firma: "Çağrı Ölçüm, Yazılım; A.Ş.", baslangic: "2027-07-05", bitis: "2027-08-02" });
const gunler = (durum: BasvuruDurumu, bugun = "2026-12-22") => takvimOlaylari(b(durum), bugun).map((o) => o.gun);

describe("takvime eklenen tarihler", () => {
  it("son günü yalnızca belge beklenirken ekler", () => {
    expect(gunler("TASLAK")).toEqual(["2027-06-15", "2027-07-05", "2027-08-02"]);
    expect(gunler("DUZELTME_BEKLIYOR")).toHaveLength(3);
    expect(gunler("ONAYLANDI")).toEqual(["2027-07-05", "2027-08-02"]);
  });
  it("geçmiş tarihleri ve biten stajı eklemez", () => {
    expect(gunler("STAJDA", "2027-07-10")).toEqual(["2027-08-02"]);
    expect(gunler("TAMAMLANDI")).toEqual([]);
    expect(takvimOlaylari({ ...b("TASLAK"), baslangic: "" }, "2026-12-22")).toEqual([]);
  });
  it("onaydan önce tarihin değişebileceğini yazar", () => {
    expect(takvimOlaylari(b("INCELENIYOR"), "2026-12-22")[0].aciklama).toContain("değişebilir");
    expect(takvimOlaylari(b("ONAYLANDI"), "2026-12-22")[0].aciklama).not.toContain("değişebilir");
  });
});

describe("ics metni", () => {
  const ics = icsMetni(takvimOlaylari(b("TASLAK"), "2026-12-22"), new Date("2026-12-22T08:00:00.000Z"));
  it("tam gün olay yazar; bitiş ertesi gündür", () => {
    expect(ics).toContain("UID:b-1-baslangic@staj-takip\r\nDTSTAMP:20261222T080000Z\r\nDTSTART;VALUE=DATE:20270705\r\nDTEND;VALUE=DATE:20270706\r\n");
    expect(ics.match(/BEGIN:VEVENT/gu)).toHaveLength(3);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("satırları 75 baytta katlar, açılınca metin bozulmaz", () => {
    expect(ics.split("\r\n").every((s) => Buffer.byteLength(s) <= 75)).toBe(true);
    expect(ics.replaceAll("\r\n ", "")).toContain(
      "DESCRIPTION:Firma: Çağrı Ölçüm\\, Yazılım\\; A.Ş.\\nTarih komisyon onayına kadar değişebilir.\r\n");
  });
});
