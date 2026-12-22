import { beforeEach, describe, expect, it, vi } from "vitest";
import { notIsaretiniKaydet } from "./not-girisi";

vi.mock("server-only", () => ({}));
const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(async () => [{ id: "b-1" }]),
  basvuru: { findUniqueOrThrow: vi.fn(), update: vi.fn() },
  islemKaydi: { create: vi.fn() },
}));
vi.mock("../veri/prisma-istemcisi", () => ({
  prismaIstemcisi: () => ({ $transaction: (f: (t: typeof tx) => unknown) => f(tx) }),
}));

const danisman = { id: "dan-1", rol: "DANISMAN" as const, ad: "Dr. Öğr. Üyesi A. Demir", alt: "Danışman" };
const basvuru = (danismanId: string | null) => ({ durum: "TAMAMLANDI", notGirildi: null, ogrenci: { danismanId } });

describe("not işareti kapsamı", () => {
  beforeEach(() => vi.clearAllMocks());

  it("danışmanı olduğu öğrencinin başvurusunu işaretler", async () => {
    tx.basvuru.findUniqueOrThrow.mockResolvedValue(basvuru("dan-1"));
    const sonuc = await notIsaretiniKaydet(danisman, "b-1", true);
    expect(sonuc.notGirildi).toBeTruthy();
    expect(tx.basvuru.update).toHaveBeenCalledOnce();
    expect(tx.islemKaydi.create).toHaveBeenCalledOnce();
  });

  it("başka danışmanın ya da danışmansız öğrencinin başvurusunda 404 verir, bir şey yazmaz", async () => {
    for (const d of ["dan-2", null]) {
      tx.basvuru.findUniqueOrThrow.mockResolvedValue(basvuru(d));
      await expect(notIsaretiniKaydet(danisman, "b-1", true)).rejects.toMatchObject({ durum: 404 });
    }
    expect(tx.basvuru.update).not.toHaveBeenCalled();
    expect(tx.islemKaydi.create).not.toHaveBeenCalled();
  });
});
