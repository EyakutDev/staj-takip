import { describe, expect, it, vi } from "vitest";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { GET } from "./route";

vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/veri/okuma", async () => {
  const { basvurular } = await import("@/lib/mock-data");
  const { firmaGruplari } = await import("@/lib/domain/firmalar");
  return { basvurulariOku: async () => basvurular, firmaGruplariOku: async () => firmaGruplari(basvurular) };
});

const rol = (r: "OGRENCI" | "DANISMAN" | "KOMISYON") => vi.mocked(gecerliKullanici).mockResolvedValueOnce({ id: "x", rol: r, ad: "", alt: "" });

describe("/api/arama", () => {
  it("yalnızca komisyona kayıt verir", async () => {
    vi.mocked(gecerliKullanici).mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    rol("OGRENCI");
    expect((await GET()).status).toBe(403);
    rol("DANISMAN");
    expect((await GET()).status).toBe(403);
    rol("KOMISYON");
    const yanit = await GET();
    expect(yanit.headers.get("cache-control")).toBe("no-store");
    expect((await yanit.json()).kayitlar.length).toBeGreaterThan(10);
  });
});
