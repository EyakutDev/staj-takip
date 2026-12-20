import { beforeEach, describe, expect, it, vi } from "vitest";
import { DOGRU_EK1 } from "../ornek-ek1";
import { MODEL_MADDELERI } from "./ek1";
import { modelOkumasiniCoz, openAIEk1Denetci } from "./openai-ek1";

const { responsesCreate } = vi.hoisted(() => ({ responsesCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: class {
    responses = { create: responsesCreate };
  },
}));

const METIN = [
  "ogrenciNo", "adSoyad", "tcKimlik", "uyruk", "ogrenciEposta", "ogrenciTelefon",
  "firmaAdi", "faaliyetAlani", "firmaTelefon", "firmaEposta", "calisanSayisi", "muhendisSayisi",
  "yurtDisi", "baslangic", "bitis", "cumartesi", "ucret", "yetkiliAdSoyad", "yetkiliUnvan",
  "yetkiliEposta", "yetkiliTelefon", "onayTarihi", "gunSayisi",
] as const;

/** S00'ın sentetik PDF'inden beklenen, şemaya uygun model çıktısı. */
function modelCiktisi() {
  return {
    alanlar: Object.fromEntries(METIN.map((a) => [a, DOGRU_EK1[a] ?? ""])) as Record<string, string | null>,
    baslikKutusu: { ...DOGRU_EK1.baslikKutusu } as Record<string, string | null>,
    kase: { firmaTelefon: false, firmaEposta: false, yetkiliTelefon: false, yetkiliEposta: false } as Record<string, boolean | null>,
    gozlemler: Object.fromEntries(MODEL_MADDELERI.map((m) => [m, { sonuc: "DOGRU", gerekce: "Görünüyor." }])) as Record<string, unknown>,
  };
}

describe("model okumasının çözülmesi", () => {
  it("null değerleri okunamayan olarak ayırır, boş metni boş alan olarak tutar", () => {
    const c = modelCiktisi();
    c.alanlar.firmaAdi = null;
    c.alanlar.firmaEposta = "";
    c.baslikKutusu.revizyonNo = null;
    c.kase.yetkiliTelefon = null;
    const o = modelOkumasiniCoz(c);
    expect([...o.okunamayan].sort()).toEqual(["baslikKutusu", "firmaAdi"]);
    expect(o.alanlar.firmaAdi).toBeUndefined();
    expect(o.alanlar.firmaEposta).toBe("");
    expect(o.alanlar.baslikKutusu).toBeUndefined();
    expect([...o.okunamayanKase]).toEqual(["yetkiliTelefon"]);
    expect(o.alanlar.yetkiliKasesi).toEqual({ telefon: undefined, eposta: false });
  });

  it("şemaya uymayan çıktıyı kabul etmez", () => {
    const yanlisSonuc = modelCiktisi();
    yanlisSonuc.gozlemler["19"] = { sonuc: "EVET", gerekce: "Var." };
    expect(() => modelOkumasiniCoz(yanlisSonuc)).toThrow();

    const gerekcesiz = modelCiktisi();
    gerekcesiz.gozlemler["20"] = { sonuc: "DOGRU", gerekce: "  " };
    expect(() => modelOkumasiniCoz(gerekcesiz)).toThrow();

    const uzun = modelCiktisi();
    uzun.alanlar.adSoyad = "a".repeat(501);
    expect(() => modelOkumasiniCoz(uzun)).toThrow();

    expect(() => modelOkumasiniCoz({ alanlar: [] })).toThrow();
  });
});

describe("OpenAI EK-1 denetçisi", () => {
  beforeEach(() => responsesCreate.mockReset());

  it("yalnızca depodaki sentetik PDF'i gönderir ve sonucu kural motorundan geçirir", async () => {
    responsesCreate.mockResolvedValue({ status: "completed", output_text: JSON.stringify(modelCiktisi()) });
    const sonuc = await openAIEk1Denetci("test-anahtari", "test-modeli").denetle("S00");

    const istek = responsesCreate.mock.calls[0][0];
    expect(istek).toMatchObject({ model: "test-modeli", store: false });
    expect(istek.text.format).toMatchObject({ type: "json_schema", strict: true });
    const dosya = istek.input[0].content[0];
    expect(dosya).toMatchObject({ type: "input_file", filename: "S00.pdf" });
    expect(dosya.file_data.startsWith("data:application/pdf;base64,JVBERi")).toBe(true);

    expect(sonuc.kararlar.filter((k) => k.sonuc !== "DOGRU")).toEqual([]);
  });

  it("PDF'i olmayan örnek için modele istek atmaz", async () => {
    await expect(openAIEk1Denetci("test-anahtari").denetle("S01")).rejects.toThrow("PDF");
    expect(responsesCreate).not.toHaveBeenCalled();
  });

  it("tamamlanmayan model yanıtını hata sayar", async () => {
    responsesCreate.mockResolvedValue({ status: "incomplete", output_text: "" });
    await expect(openAIEk1Denetci("test-anahtari").denetle("S00")).rejects.toThrow("tamamlanmadı");
    expect(responsesCreate).toHaveBeenLastCalledWith(expect.objectContaining({ model: "gpt-6-luna" }));
  });
});
