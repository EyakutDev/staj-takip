import { config } from "dotenv";
import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import type { BasvuruDurumu } from "../domain/types";
import { sonGunHatirlatmalariniYaz, sonGunHatirlatmasi } from "./son-gun";

config({ path: ".env.local", quiet: true });

/** Son gün 2027-06-15. */
const basvuru = (durum: BasvuruDurumu = "TASLAK") => ({
  id: "b-1", ogrenciId: "o-1", durum, baslangic: "2027-07-05",
  belgeler: [{ tur: "BASVURU_FORMU", durum: "KABUL" }, { tur: "BASVURU_EXCEL", durum: "DUZELTME" }] as const,
});
const hatirlat = (bugun: string, durum?: BasvuruDurumu) =>
  sonGunHatirlatmasi({ ...basvuru(durum), belgeler: [...basvuru().belgeler] }, bugun);

describe("son gün hatırlatması", () => {
  it.each([
    ["2027-06-01", 14, "Belgeler için 14 gün kaldı"],
    ["2027-06-07", 14, "Belgeler için 8 gün kaldı"],
    ["2027-06-08", 7, "Belgeler için 7 gün kaldı"],
    ["2027-06-13", 7, "Belgeler için 2 gün kaldı"],
    ["2027-06-14", 1, "Belgeler için son gün yarın"],
    ["2027-06-15", 1, "Belgeler için son gün bugün"],
  ])("%s gününde %i günlük eşiği gönderir", (bugun, esik, baslik) => {
    expect(hatirlat(bugun)).toMatchObject({ anahtar: `son-gun:b-1:2027-06-15:${esik}`, baslik });
  });

  it("erken ya da son gün geçmişse göndermez", () => {
    expect(hatirlat("2027-05-31")).toBeUndefined();
    expect(hatirlat("2027-06-16")).toBeUndefined();
  });

  it.each(["GONDERILDI", "INCELENIYOR", "ONAYLANDI", "STAJDA", "TAMAMLANDI"] as const)("%s durumunda göndermez", (durum) => {
    expect(hatirlat("2027-06-08", durum)).toBeUndefined();
  });

  it("düzeltmede ilk işaretli belgeye bağlar", () => {
    const h = hatirlat("2027-06-08", "DUZELTME_BEKLIYOR");
    expect(h?.baglanti).toBe("/ogrenci/basvuru#belge-BASVURU_EXCEL");
    expect(h?.metin).toContain("düzeltme");
    expect(h?.metin).toContain("15 Haziran 2027 Salı");
  });

  it("sabah 9'dan önce veritabanına bakmaz", async () => {
    const findMany = vi.fn();
    const db = { basvuru: { findMany } } as unknown as Prisma.TransactionClient;
    expect(await sonGunHatirlatmalariniYaz(db, new Date("2027-06-08T08:59:00Z"))).toEqual([]);
    expect(findMany).not.toHaveBeenCalled();
  });
});

// Yazdığı her şeyi geri alır: işlem sonunda bilerek hata fırlatılır.
describe.skipIf(!process.env.DATABASE_URL)("son gün hatırlatması (PostgreSQL)", () => {
  it("aynı hatırlatmayı ikinci kez yazmaz", async () => {
    const { prismaIstemcisi } = await import("../veri/prisma-istemcisi");
    const db = prismaIstemcisi();
    const geriAl = new Error("geri al");
    try {
      await expect(db.$transaction(async (tx) => {
        const taslak = await tx.basvuru.findFirstOrThrow({ select: { id: true, ogrenciId: true } });
        await tx.basvuru.update({ where: { id: taslak.id }, data: { durum: "TASLAK", baslangic: new Date("2031-07-07") } });
        const simdi = new Date("2031-06-10T10:00:00Z");
        const ilk = await sonGunHatirlatmalariniYaz(tx, simdi);
        expect(ilk).toEqual([expect.objectContaining({ kullaniciId: taslak.ogrenciId, baslik: "Belgeler için 7 gün kaldı" })]);
        expect(await sonGunHatirlatmalariniYaz(tx, simdi)).toEqual([]);
        expect(await sonGunHatirlatmalariniYaz(tx, new Date("2031-06-16T10:00:00Z"))).toHaveLength(1);
        throw geriAl;
      })).rejects.toBe(geriAl);
    } finally {
      await db.$disconnect();
    }
  });
});
