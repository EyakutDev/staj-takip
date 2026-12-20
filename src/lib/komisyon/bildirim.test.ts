import { describe, expect, it, vi } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { komisyonaBildir } from "./bildirim";

const tarih = new Date("2026-12-20T11:00:00Z");

function islem(uyeler = ["k1", "k2"]) {
  const findMany = vi.fn().mockResolvedValue(uyeler.map((id) => ({ id })));
  const createMany = vi.fn();
  const tx = { kullanici: { findMany }, bildirim: { createMany } } as unknown as Prisma.TransactionClient;
  return { tx, findMany, createMany };
}

describe("komisyon bildirimleri", () => {
  it.each([
    ["basvuru", false, "Yeni staj başvurusu"],
    ["basvuru", true, "Başvuru yeniden gönderildi"],
    ["defter", false, "Staj defteri teslim edildi"],
    ["defter", true, "Düzeltilmiş defter teslim edildi"],
  ] as const)("%s için düzeltme=%s durumunda bölüm üyelerine ayrı kayıt açar", async (tur, duzeltme, baslik) => {
    const { tx, findMany, createMany } = islem();
    await komisyonaBildir(tx, "bm", "Ece Aydın", tarih, { tur, basvuruId: "b-1", duzeltme });
    expect(findMany).toHaveBeenCalledWith({ where: { bolumId: "bm", rol: "KOMISYON" }, select: { id: true } });
    expect(createMany).toHaveBeenCalledExactlyOnceWith({
      data: ["k1", "k2"].map((kullaniciId) => ({
        kullaniciId, tarih, baslik, metin: expect.stringContaining("Ece Aydın"), baglanti: "/komisyon/basvuru/b-1",
      })),
    });
  });

  it("soru bağlantısında grup kimliğini korur", async () => {
    const { tx, createMany } = islem(["k1"]);
    await komisyonaBildir(tx, "bm", "Ece", tarih, { tur: "soru", grupId: "s&1" });
    expect(createMany.mock.calls[0][0].data).toMatchObject([
      { baslik: "Komisyona soru aktarıldı", baglanti: "/komisyon/sorular?grup=s%261" },
    ]);
  });

  it("bölümde üye yoksa kayıt açmaz", async () => {
    const { tx, createMany } = islem([]);
    await komisyonaBildir(tx, "bm", "Ece", tarih, { tur: "soru", grupId: "s" });
    expect(createMany).not.toHaveBeenCalled();
  });
});
