import { describe, expect, it, vi } from "vitest";
import type { Basvuru } from "../domain/types";
import { topluOnayla, topluOnaylanabilir } from "./toplu-onay";

const yanit = (govde: unknown, status = 200) => Response.json(govde, { status });

describe("toplu onay", () => {
  it("her başvuruyu karar kapısına onay olarak gönderir", async () => {
    const istek = vi.fn(async () => yanit({ durum: "ONAYLANDI" }));
    expect(await topluOnayla(["b-1", "b-2"], istek as unknown as typeof fetch)).toEqual({ onaylanan: ["b-1", "b-2"], hatalar: [] });
    const [adres, ayar] = istek.mock.calls[0] as unknown as [string, RequestInit];
    expect(adres).toBe("/api/basvurular/b-1/karar");
    expect(ayar.method).toBe("POST");
    expect(JSON.parse(String(ayar.body))).toEqual({ tur: "onay", kararlar: {} });
  });

  it("biri kaydedilemezse kalanları sürdürür ve nedeni bildirir", async () => {
    const istek = vi.fn()
      .mockResolvedValueOnce(yanit({ hata: "1 madde için karar verilmeden onaylanamaz." }, 400))
      .mockRejectedValueOnce(new Error("ağ"))
      .mockResolvedValueOnce(yanit({ durum: "ONAYLANDI" }));
    expect(await topluOnayla(["b-1", "b-2", "b-3"], istek)).toEqual({
      onaylanan: ["b-3"],
      hatalar: [
        { id: "b-1", mesaj: "1 madde için karar verilmeden onaylanamaz." },
        { id: "b-2", mesaj: "Sunucuya ulaşılamadı. Tekrar dene." },
      ],
    });
  });

  it("öğrencide düzeltmede bekleyen başvuruyu toplu onaya almaz", () => {
    const b = (id: string, durum: Basvuru["durum"]) => ({ id, durum }) as Basvuru;
    const liste = [b("1", "GONDERILDI"), b("2", "DUZELTME_BEKLIYOR"), b("3", "INCELENIYOR"), b("4", "STAJ_SONU_INCELEME")];
    expect(topluOnaylanabilir(liste).map((x) => x.id)).toEqual(["1", "3", "4"]);
  });
});
