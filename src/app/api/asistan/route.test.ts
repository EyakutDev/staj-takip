import { beforeEach, describe, expect, it, vi } from "vitest";
import { asistanSorusunuKaydet } from "@/lib/asistan/soru-yazici";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/asistan/soru-yazici", () => ({ asistanSorusunuKaydet: vi.fn(async () => true) }));
vi.mock("@/lib/asistan/sohbet-okuma", () => ({ sohbetOku: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({
  VERI_ETIKETLERI: { sorular: "sorular" }, asistanBaglami: vi.fn(), kullanicininBasvurulari: async () => [], yanitArsiviOku: async () => [], raporGunu: async () => "2027-06-26",
}));

const sor = async (govde: object) => {
  const yanit = await POST(new Request("http://localhost/api/asistan", {
    method: "POST", body: JSON.stringify(govde),
    headers: { "content-type": "application/json", origin: "http://localhost", host: "localhost" },
  }));
  return { durum: yanit.status, govde: await yanit.json() };
};
const SORU = "Bütünlemeye kalırsam staj yapabilir miyim?";

describe("tam anlaşılmayan soru", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    vi.stubEnv("OPENAI_API_KEY", "");
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: "o-1", rol: "OGRENCI", ad: "Ece", alt: "" });
  });

  it("önce yakın soruları gösterir", async () => {
    expect((await sor({ soru: SORU })).govde).toMatchObject({ tur: "ONERI", sorular: expect.arrayContaining(["Bütünleme döneminde staj yapabilir miyim?"]) });
  });

  it("'Hiçbiri' denince sorunun kendisini komisyona yazar", async () => {
    expect((await sor({ soru: SORU, komisyona: true })).govde).toMatchObject({ tur: "YETKILIYE_AKTARILDI" });
    expect(asistanSorusunuKaydet).toHaveBeenCalledWith(expect.objectContaining({ id: "o-1" }), SORU, expect.objectContaining({ tur: "YETKILIYE_AKTARILDI" }));
  });

  it("en erken başlama gününü Türkiye'deki güne göre hesaplar", async () => {
    expect((await sor({ soru: "staj en erken ne zaman başlar" })).govde.ek).toContain("12 Temmuz 2027");
  });

  it("komisyona giderken de kişisel bilgiyi reddeder", async () => {
    expect((await sor({ soru: "Bana 0555 123 45 67 numarasından ulaşın", komisyona: true })).durum).toBe(400);
    expect(asistanSorusunuKaydet).not.toHaveBeenCalled();
  });
});
