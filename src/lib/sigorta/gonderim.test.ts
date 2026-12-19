import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { GonderimHatasi, kimlikleriAyikla } = await import("./gonderim");

describe("gönderim listesi denetimi", () => {
  it("tekrarları ayıklar, sırayı korur", () => {
    expect(kimlikleriAyikla(["b-2", "b-1", "b-2"])).toEqual(["b-2", "b-1"]);
  });

  it.each([
    [null], ["b-1"], [[]], [[1]], [["b 1"]], [["../x"]], [Array.from({ length: 501 }, (_, i) => `b-${i}`)],
  ])("geçersiz girdiyi reddeder: %j", (girdi) => {
    expect(() => kimlikleriAyikla(girdi)).toThrow(GonderimHatasi);
  });
});
