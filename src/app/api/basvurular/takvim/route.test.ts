import { beforeEach, describe, expect, it, vi } from "vitest";
import { basvurular } from "@/lib/mock-data";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { kullanicininBasvurulari } from "@/lib/veri/okuma";
import { GET } from "./route";

vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({ kullanicininBasvurulari: vi.fn(), raporGunu: async () => "2026-12-22" }));

describe("takvim dosyası", () => {
  const zeynep = basvurular.find((b) => b.id === "b-1044")!;
  beforeEach(() => {
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: zeynep.ogrenci.id, rol: "OGRENCI", ad: "Zeynep Arslan", alt: "" });
    vi.mocked(kullanicininBasvurulari).mockReset().mockResolvedValue([zeynep]);
  });

  it("öğrencinin kendi tarihlerini verir", async () => {
    const yanit = await GET();
    expect(yanit.headers.get("content-type")).toBe("text/calendar; charset=utf-8");
    expect(await yanit.text()).toContain("DTSTART;VALUE=DATE:20270701");
    expect(kullanicininBasvurulari).toHaveBeenCalledExactlyOnceWith(zeynep.ogrenci.id);
  });

  it("oturumsuz ve öğrenci olmayan isteği reddeder, tarih yoksa 404 verir", async () => {
    vi.mocked(kullanicininBasvurulari).mockResolvedValue([]);
    expect((await GET()).status).toBe(404);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce(null);
    expect((await GET()).status).toBe(401);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce({ id: "k", rol: "KOMISYON", ad: "", alt: "" });
    expect((await GET()).status).toBe(403);
  });
});
