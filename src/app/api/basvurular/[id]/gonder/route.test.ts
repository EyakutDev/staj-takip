import { beforeEach, describe, expect, it, vi } from "vitest";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { POST } from "./route";

const gun = vi.hoisted(() => ({ bugun: "" }));
const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(async () => [{ id: "b-1" }]),
  basvuru: { findUniqueOrThrow: vi.fn(), update: vi.fn() }, islemKaydi: { create: vi.fn() },
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/komisyon/bildirim", () => ({ komisyonaBildir: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({ raporGunu: async () => gun.bugun, VERI_ETIKETLERI: { basvurular: "basvurular" } }));
vi.mock("@/lib/veri/prisma-istemcisi", () => ({ prismaIstemcisi: () => ({ $transaction: (f: (t: typeof tx) => unknown) => f(tx) }) }));

const gonder = (baslangic: string, aciklama?: string) => {
  const body = JSON.stringify({ baslangic, cumartesi: false, ucretli: false, kendiFormu: false, aciklama });
  return POST(new Request("http://localhost/api/basvurular/b-1/gonder", {
    method: "POST", body, headers: { "content-length": String(body.length) },
  }), { params: Promise.resolve({ id: "b-1" }) });
};

describe("başvuru gönderimi gerçek güne göre denetlenir", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: "o-1", rol: "OGRENCI", ad: "Ece", alt: "" });
    tx.basvuru.findUniqueOrThrow.mockResolvedValue({
      bolumId: "b", durum: "TASLAK",
      belgeler: ["BASVURU_FORMU", "BASVURU_EXCEL"].map((tur) => ({ tur, durum: "INCELEMEDE", surumler: [{ id: "s" }] })),
    });
  });

  it("geç gönderimde açıklama ister ve komisyon için saklar", async () => {
    gun.bugun = "2027-06-25";
    expect((await gonder("2027-07-05")).status).toBe(400);
    expect(tx.basvuru.update).not.toHaveBeenCalled();
    const aciklama = "Firma onayı bu hafta geldiği için geç yüklüyorum.";
    expect((await gonder("2027-07-05", aciklama)).status).toBe(200);
    expect(tx.basvuru.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ ogrenciAciklamasi: aciklama, donem: "2027 Yaz" }),
    }));
  });

  it("zamanında gönderimde açıklama istemez, dönemi başlangıç yılından yazar", async () => {
    gun.bugun = "2028-05-02";
    expect((await gonder("2028-07-10")).status).toBe(200);
    expect(tx.basvuru.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ ogrenciAciklamasi: null, donem: "2028 Yaz" }),
    }));
  });
});
