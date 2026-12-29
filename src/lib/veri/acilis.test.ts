import { areTagsExpired } from "next/dist/server/lib/incremental-cache/tags-manifest.external";
import { expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));

test("açılıştan önce hazırlanan sayfalar eski, sonra hazırlananlar güncel sayılır", async () => {
  const { hazirSayfalariEskit } = await import("./acilis");
  const { VERI_ETIKETLERI } = await import("./okuma");
  const once = Date.now() - 1000;
  expect(areTagsExpired([VERI_ETIKETLERI.basvurular], once)).toBe(false);
  hazirSayfalariEskit();
  for (const etiket of Object.values(VERI_ETIKETLERI)) {
    expect(areTagsExpired([etiket], once)).toBe(true);
    expect(areTagsExpired([etiket], Date.now() + 1000)).toBe(false);
  }
});
