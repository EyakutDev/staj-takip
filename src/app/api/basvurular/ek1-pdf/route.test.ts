import { PDFDocument } from "pdf-lib";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { doldurulmusEk1 } from "@/lib/ek1-pdf/form";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { kullanicininBasvurulari } from "@/lib/veri/okuma";
import { POST } from "./route";

vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({ kullanicininBasvurulari: vi.fn() }));
vi.mock("@/lib/ek1-pdf/form", { spy: true });
const ciktiKaydet = vi.hoisted(() => vi.fn());
const ogrenciOku = vi.hoisted(() => vi.fn());
vi.mock("@/lib/veri/prisma-istemcisi", () => ({ prismaIstemcisi: () => ({ ek1Cikti: { create: ciktiKaydet } }) }));
vi.mock("@/lib/veri", () => ({ veriDeposu: () => ({ ogrenci: ogrenciOku }) }));

const ogrenci = {
  id: "o8", ad: "Işıl", soyad: "Gökçeoğlu", numara: "202313709045",
  eposta: "isil@example.test", telefon: "0555 010 20 30", danisman: "", danismanId: "",
};
const basvuru = {
  id: "b-test", ogrenci, firma: "Kayıtlı Firma", firmaSehir: "Balıkesir",
  donem: "2027 Yaz", baslangic: "2027-07-12", bitis: "2027-08-09",
  ucretli: false, belgeler: [], gecmis: [], guncellenme: "2026-12-20",
};
const girdi = { firma: "Çağrı Ölçüm ve Yazılım A.Ş.", baslangic: "2027-07-12", cumartesi: true, ucretli: true };

function istek(degerler = {}, headers = {}) {
  return new Request("http://localhost/api/basvurular/ek1-pdf", {
    method: "POST", headers, body: JSON.stringify({ ...girdi, ...degerler }),
  });
}

describe("öğrencinin EK-1 PDF indirmesi", () => {
  beforeEach(() => {
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: ogrenci.id, rol: "OGRENCI", ad: "Işıl Gökçeoğlu", alt: ogrenci.numara });
    vi.mocked(kullanicininBasvurulari).mockResolvedValue([{ ...basvuru, durum: "TAMAMLANDI" }]);
    vi.mocked(doldurulmusEk1).mockClear();
    ciktiKaydet.mockClear();
    ogrenciOku.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("taslak oluşturulmadan tek sayfa üretir, oturumun profilini ve hesaplanan bitişi kullanır", async () => {
    const yanit = await POST(istek({ ogrenci: { id: "baskasi" }, kendiFormu: true, elleBitis: "2027-07-13" }));
    expect(yanit.status).toBe(200);
    expect(yanit.headers.get("content-disposition")).toContain("attachment");
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
    expect((await PDFDocument.load(await yanit.arrayBuffer())).getPageCount()).toBe(1);
    expect(kullanicininBasvurulari).toHaveBeenCalledWith(ogrenci.id);
    // 15 Temmuz düşer, cumartesiler sayılır.
    expect(doldurulmusEk1).toHaveBeenCalledWith(expect.objectContaining({
      numara: ogrenci.numara, baslangic: "12.07.2027", bitis: "04.08.2027", cumartesi: "E", ucret: "E",
    }), expect.any(String));
    const [alanlar, id] = vi.mocked(doldurulmusEk1).mock.calls[0];
    expect(ciktiKaydet).toHaveBeenCalledWith({ data: { id, alanlar, ogrenciId: ogrenci.id, donem: basvuru.donem, basvuruId: null } });
  });

  it("düzeltmede gönderilmiş başvurunun firma adını kullanır", async () => {
    vi.mocked(kullanicininBasvurulari).mockResolvedValue([{ ...basvuru, durum: "DUZELTME_BEKLIYOR" }]);
    expect((await POST(istek())).status).toBe(200);
    expect(doldurulmusEk1).toHaveBeenCalledWith(expect.objectContaining({ firma: basvuru.firma }), expect.any(String));
  });

  it("ilk başvuru açılmadan oturumdaki öğrencinin profilinden EK-1 üretir", async () => {
    vi.mocked(kullanicininBasvurulari).mockResolvedValue([]);
    ogrenciOku.mockResolvedValue(ogrenci);
    expect((await POST(istek({ ogrenciId: "baskasi" }))).status).toBe(200);
    expect(ogrenciOku).toHaveBeenCalledWith(ogrenci.id);
    expect(ciktiKaydet).toHaveBeenCalledWith({ data: expect.objectContaining({
      ogrenciId: ogrenci.id, basvuruId: null, donem: "2027 Yaz",
      alanlar: expect.objectContaining({ adSoyad: "Işıl Gökçeoğlu", numara: ogrenci.numara }),
    }) });
  });

  it("bozuk tarihi ve incelemeye alınmış başvuruyu reddeder", async () => {
    expect((await POST(istek({ baslangic: "2027-02-30" }))).status).toBe(400);
    vi.mocked(kullanicininBasvurulari).mockResolvedValue([{ ...basvuru, durum: "INCELENIYOR" }]);
    expect((await POST(istek())).status).toBe(409);
    expect(doldurulmusEk1).not.toHaveBeenCalled();
  });

  it("başka siteden, oturumsuz ve öğrenci dışındaki istekleri reddeder", async () => {
    expect((await POST(istek({}, { "sec-fetch-site": "cross-site" }))).status).toBe(403);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce(null);
    expect((await POST(istek())).status).toBe(401);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce({ id: "kom-1", rol: "KOMISYON", ad: "Komisyon", alt: "" });
    expect((await POST(istek())).status).toBe(403);
    expect(doldurulmusEk1).not.toHaveBeenCalled();
  });
});
