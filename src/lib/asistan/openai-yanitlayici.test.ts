import { beforeEach, describe, expect, it, vi } from "vitest";
import { soruGruplari } from "../mock-data";
import { alintilariDogrula, ilgiliKaynaklar, kaynaklariAl, type KaynakParcasi } from "./kaynaklar";
import { dogrulanmisYanit, kaynakliYanitlayici, openAIYanitlayici } from "./openai-yanitlayici";
import { ORNEK_SORULAR } from "./yanitlayici";

const { responsesCreate } = vi.hoisted(() => ({ responsesCreate: vi.fn() }));
vi.mock("openai", () => ({
  default: class {
    responses = { create: responsesCreate };
  },
}));

const ornek: KaynakParcasi = {
  id: "a-21", belge: "a", baslik: "Denetim kuralları", madde: "md. 21", guncelleme: "2026-10-17",
  metin: "Belgenin yükleme tarihi, staj başlangıcından en az 20 gün öncedir.",
};
const alinti = { id: ornek.id, alinti: ornek.metin };

describe("asistanın kaynak denetimi", () => {
  it("yalnızca boşluk farklarını tolere eder ve madde numarasını kaynaktan alır", () => {
    expect(alintilariDogrula([{ ...alinti, alinti: alinti.alinti.replace("en az", "en\n az") }], [ornek]))
      .toEqual([{ baslik: ornek.baslik, guncelleme: ornek.guncelleme, madde: "md. 21", alinti: ornek.metin }]);
    expect(alintilariDogrula([{ ...alinti, id: "b-21" }], [ornek])).toBeNull();
    expect(alintilariDogrula([{ ...alinti, alinti: alinti.alinti.replace("20", "10") }], [ornek])).toBeNull();
  });

  it("bir alıntı bile uydurmaysa yanıtı bütünüyle komisyona aktarır", () => {
    const y = dogrulanmisYanit({ sonuc: "YANIT", alintilar: [alinti, { ...alinti, alinti: "Uydurma ve kaynakta bulunmayan bir metin." }] }, [ornek]);
    expect(y).toMatchObject({ tur: "YETKILIYE_AKTARILDI", neden: "KAYNAK_YETERSIZ", kaynaklar: [] });
    expect(dogrulanmisYanit({ sonuc: "YANIT", alintilar: [] }, [ornek]).tur).toBe("YETKILIYE_AKTARILDI");
  });

  it("eski belgelerin farklı yazdığı başvuru süresini bölümün güncel sayfasından, modele sormadan yanıtlar", async () => {
    const sec = vi.fn();
    const y = await kaynakliYanitlayici(sec).yanitla("Başvuru belgeleri kaç gün önce teslim edilir?");
    expect(y).toMatchObject({ tur: "YANIT", kaynaklar: [
      { baslik: "Bölümün staj bilgi sayfası", guncelleme: "2026-12-30", alinti: expect.stringContaining("10 gün önce") },
    ] });
    expect(sec).not.toHaveBeenCalled();
  });

  it("çevrimdışı defter sorusunda depodaki metni kullanır", async () => {
    const y = await kaynakliYanitlayici().yanitla("Staj defterine kaç sayfa yazmalıyım?");
    expect(y).toMatchObject({ tur: "YANIT", dogrulandi: false, kaynaklar: [
      { alinti: "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır." },
    ] });
  });
});

/** Telefonda sık görülen yazım: "Son yükleme günüm" → "Son yukleme gunum". */
const harfsiz = (s: string) => s.replace(/[çğıöşüÇĞİÖŞÜ]/g, (h) => "cgiosuCGIOSU"["çğıöşüÇĞİÖŞÜ".indexOf(h)]);

describe("Türkçe harfsiz yazılan sorular", () => {
  const baglam = { baslangic: "2027-07-05" };
  const sorular = [
    ...ORNEK_SORULAR,
    ...soruGruplari.flatMap((g) => g.sorular.map((s) => s.metin)),
    "Son yükleme günüm ne?",
    "Başvurumun son günü ne zaman?",
    "9 Ağustos'ta başlarsam stajım ne zaman biter? Cumartesi çalışmayacağım.",
    "5 Şubat ile 3 Mayıs arası kaç iş günü?",
    "Cumartesi çalışırsam ne değişir?",
    "Başvuru belgeleri kaç gün önce teslim edilir?",
    "Sigorta girişini ne zaman kontrol etmeliyim?",
    "Şifremi unuttum",
    "Harç ne zaman yatırılır?",
  ];

  it.each(sorular)("aynı yanıtı alır: %s", async (soru) => {
    const yanitlayici = kaynakliYanitlayici();
    const beklenen = await yanitlayici.yanitla(soru, baglam);
    expect(await yanitlayici.yanitla(harfsiz(soru), baglam)).toEqual(beklenen);
    expect(await yanitlayici.yanitla(soru.toLocaleUpperCase("tr-TR"), baglam)).toEqual(beklenen);
  });

  it.each([
    ["staj defterine kac sayfa yazmaliyim", "en az 1 sayfa"],
    ["SIGORTA GIRISINI NE ZAMAN KONTROL ETMELIYIM", "4A İşe Giriş"],
  ])("modele cevabın geçtiği kaynak parçası seçilir: %s", async (soru, ifade) => {
    expect(ilgiliKaynaklar(soru, await kaynaklariAl()).some((k) => k.metin.includes(ifade))).toBe(true);
  });
});

describe("OpenAI yanıtlayıcısı", () => {
  beforeEach(() => responsesCreate.mockReset());

  it("tarih ve kişisel başvuru bilgilerini API çağırmadan hesaplar", async () => {
    const y = await openAIYanitlayici("test-only").yanitla("Son yükleme günüm ne?", { baslangic: "2027-07-05" });
    expect(y).toMatchObject({ tur: "YANIT", metin: expect.stringContaining("25 Haziran 2027") });
    expect(responsesCreate).not.toHaveBeenCalled();
  });

  it("yalnızca doğrulanan kaynakları çıkarır ve öğrenci bağlamını API'ye göndermez", async () => {
    const alinti = "Staj defterinizde her staj günü için en az 1 sayfa doldurulmalıdır.";
    responsesCreate.mockImplementationOnce(async ({ input }) => {
      const icerik = JSON.parse(input);
      const gonderilen = icerik.kaynaklar.find((k: KaynakParcasi) => k.metin.includes(alinti));
      expect(gonderilen?.id).toBeTruthy();
      return { status: "completed", output_text: JSON.stringify({ sonuc: "YANIT", alintilar: [{ id: gonderilen?.id, alinti }], metin: "Modelin serbest metni" }) };
    });
    const y = await openAIYanitlayici("test-only", "test-model").yanitla("Staj defteri her gün kaç sayfa doldurulmalı?", { baslangic: "2042-07-05" });
    expect(y).toMatchObject({ tur: "YANIT", kaynaklar: [{ alinti }] });
    expect(y.metin).not.toContain("Modelin serbest metni");
    const [istek] = responsesCreate.mock.calls[0];
    expect(istek).toMatchObject({ model: "test-model", store: false, text: { format: { type: "json_schema", strict: true } } });
    expect(JSON.parse(istek.input)).not.toHaveProperty("baglam");
    expect(istek.input).not.toContain("2042-07-05");
  });

  it("eksik model çıktısını komisyona aktarır, servis hatasını geçici hata olarak döndürür", async () => {
    const model = openAIYanitlayici("test-only");
    responsesCreate.mockResolvedValueOnce({ status: "incomplete", output_text: '{"sonuc":"YANIT"}' });
    expect((await model.yanitla("Staj defteri kaç sayfa?")).tur).toBe("YETKILIYE_AKTARILDI");
    expect(responsesCreate).toHaveBeenLastCalledWith(expect.objectContaining({ model: "gpt-6-luna" }));
    responsesCreate.mockRejectedValueOnce(new Error("Test servis hatası"));
    expect((await model.yanitla("Staj defteri kaç sayfa?")).tur).toBe("HATA");
  });
});
