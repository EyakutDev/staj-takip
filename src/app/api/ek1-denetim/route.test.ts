import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { govdeVar } from "@/lib/sunucu/demo-istegi";
import { POST } from "./route";

const { responsesCreate, oturumdaki } = vi.hoisted(() => ({
  responsesCreate: vi.fn(),
  oturumdaki: vi.fn(),
}));
vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: oturumdaki }));
vi.mock("openai", () => ({
  default: class {
    responses = { create: responsesCreate };
  },
}));

function istek(sorgu: string, basliklar: Record<string, string> = {}, govde?: string) {
  return new Request(`http://localhost:3000/api/ek1-denetim?${sorgu}`, {
    method: "POST",
    headers: { host: "localhost:3000", "sec-fetch-site": "same-origin", ...basliklar },
    body: govde,
  });
}

describe("EK-1 denetim API'si", () => {
  beforeEach(() => {
    responsesCreate.mockReset();
    oturumdaki.mockResolvedValue({ id: "kom-1", rol: "KOMISYON", ad: "Doç. Dr. H. Güneş", alt: "Staj komisyonu" });
    vi.stubEnv("OPENAI_API_KEY", "");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("tarayıcının gövdesiz POST isteğine sahte denetimle yanıt verir", async () => {
    // Next.js boş POST'ta da `request.body` akışını dolu verir; boş metin gövde bunu taklit eder.
    const bos = istek("ornek=S03&yontem=sahte", { "content-length": "0" }, "");
    expect(bos.body).not.toBeNull();
    const yanit = await POST(bos);
    expect(yanit.status).toBe(200);
    const veri = await yanit.json();
    expect(veri.kararlar.filter((k: { sonuc: string }) => k.sonuc === "YANLIS").map((k: { madde: number }) => k.madde))
      .toEqual([7, 8, 19]);
  });

  it("gövde gönderilen isteği reddeder", async () => {
    const yanit = await POST(istek("ornek=S00&yontem=sahte", { "content-type": "application/pdf", "content-length": "8" }, "%PDF-1.7"));
    expect(yanit.status).toBe(400);
  });

  it.each([
    ["oturum yokken", null],
    ["öğrenci oturumunda", { id: "o1", rol: "OGRENCI", ad: "Elif Kaya", alt: "202313709012" }],
  ])("%s denetimi çalıştırmaz", async (_, kullanici) => {
    oturumdaki.mockResolvedValue(kullanici);
    expect((await POST(istek("ornek=S00&yontem=sahte"))).status).toBe(401);
  });

  it("başka siteden gelen isteği reddeder", async () => {
    const yanit = await POST(istek("ornek=S00&yontem=sahte", { "sec-fetch-site": "cross-site", origin: "https://kotu.ornek" }));
    expect(yanit.status).toBe(403);
  });

  it.each([
    ["bilinmeyen örnek", "ornek=S99&yontem=sahte"],
    ["bilinmeyen yöntem", "ornek=S00&yontem=gercek"],
    ["fazladan parametre", "ornek=S00&yontem=sahte&dosya=x.pdf"],
    ["PDF'i olmayan örnek", "ornek=S01&yontem=openai"],
  ])("%s için 400 döner", async (_, sorgu) => {
    expect((await POST(istek(sorgu))).status).toBe(400);
  });

  it("anahtar yokken OpenAI denetimini çalıştırmaz", async () => {
    const yanit = await POST(istek("ornek=S00&yontem=openai"));
    expect(yanit.status).toBe(503);
    expect(responsesCreate).not.toHaveBeenCalled();
  });

  it("yerel olmayan adreste OpenAI denetimini çalıştırmaz", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-anahtari");
    const yanit = await POST(new Request("https://staj.ornek.edu.tr/api/ek1-denetim?ornek=S00&yontem=openai", {
      method: "POST", headers: { host: "staj.ornek.edu.tr", "sec-fetch-site": "same-origin" },
    }));
    expect(yanit.status).toBe(403);
    expect(responsesCreate).not.toHaveBeenCalled();
  });

  it("model hatasında 502 ile sahte denetçiyi önerir", async () => {
    vi.stubEnv("OPENAI_API_KEY", "test-anahtari");
    responsesCreate.mockRejectedValue(new Error("ağ hatası"));
    const yanit = await POST(istek("ornek=S00&yontem=openai"));
    expect(yanit.status).toBe(502);
    expect((await yanit.json()).hata).toContain("sahte denetçi");
  });
});

describe("gövde denetimi", () => {
  const baslikli = (basliklar: Record<string, string>) => new Request("http://localhost/", { method: "POST", headers: basliklar });

  it("boş POST'u gövdesiz sayar", () => {
    expect(govdeVar(baslikli({}))).toBe(false);
    expect(govdeVar(baslikli({ "content-length": "0" }))).toBe(false);
  });

  it("uzunluğu olan ya da parça parça gelen isteği gövdeli sayar", () => {
    expect(govdeVar(baslikli({ "content-length": "12" }))).toBe(true);
    expect(govdeVar(baslikli({ "transfer-encoding": "chunked" }))).toBe(true);
  });
});
