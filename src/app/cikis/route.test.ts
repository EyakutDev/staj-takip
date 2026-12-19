import { beforeEach, describe, expect, it, vi } from "vitest";

const silinen: string[] = [];
vi.mock("next/headers", () => ({ cookies: async () => ({ delete: (ad: string) => silinen.push(ad) }) }));

const { POST } = await import("./route");

describe("/cikis", () => {
  beforeEach(() => { silinen.length = 0; });

  it("aynı kökenden gelen çıkışta çerezi siler ve girişe yönlendirir", async () => {
    const yanit = await POST(new Request("http://localhost:3000/cikis", {
      method: "POST", headers: { host: "localhost:3000", origin: "http://localhost:3000", "sec-fetch-site": "same-origin" },
    }));
    expect(yanit.status).toBe(303);
    expect(yanit.headers.get("location")).toBe("/");
    expect(silinen).toEqual(["staj_oturum"]);
  });

  it("başka siteden gelen çıkış isteğini reddeder", async () => {
    const yanit = await POST(new Request("http://localhost:3000/cikis", {
      method: "POST", headers: { host: "localhost:3000", origin: "https://baska.example", "sec-fetch-site": "cross-site" },
    }));
    expect(yanit.status).toBe(403);
    expect(silinen).toEqual([]);
  });
});
