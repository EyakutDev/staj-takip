import { beforeEach, describe, expect, it, vi } from "vitest";
import JSZip from "jszip";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { GET, PUT } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({ raporGunu: async () => "2027-07-07" }));
const db = vi.hoisted(() => ({ basvuru: { findFirst: vi.fn() }, gunlukKaydi: { upsert: vi.fn(), deleteMany: vi.fn(), findMany: vi.fn() }, gunlukFotografi: { findMany: vi.fn(async () => []) } }));
vi.mock("@/lib/veri/prisma-istemcisi", () => ({ prismaIstemcisi: () => db }));

const yaz = (govde: unknown, headers = {}) => {
  const body = JSON.stringify(govde);
  return PUT(new Request("http://localhost/api/basvurular/b-1/gunluk", {
    method: "PUT", body, headers: { "content-length": String(body.length), ...headers },
  }), { params: Promise.resolve({ id: "b-1" }) });
};
const not = { gun: "2027-07-06", metin: "Veritabanı şemasını çizdim." };

describe("günlük kaydı", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: "o-1", rol: "OGRENCI", ad: "Ece", alt: "" });
    db.basvuru.findFirst.mockResolvedValue({
      durum: "STAJDA", baslangic: new Date("2027-07-05"), bitis: new Date("2027-08-02"), cumartesi: false, ek1: null,
    });
  });

  it("öğrencinin kendi başvurusuna yazar", async () => {
    expect((await yaz(not)).status).toBe(200);
    expect(db.basvuru.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: "b-1", ogrenciId: "o-1" } }));
    expect(db.gunlukKaydi.upsert).toHaveBeenCalledWith(expect.objectContaining({ create: { basvuruId: "b-1", gun: new Date("2027-07-06"), metin: not.metin } }));
  });
  it("boş not kaydı siler", async () => {
    expect((await yaz({ ...not, metin: " \n" })).status).toBe(200);
    expect(db.gunlukKaydi.deleteMany).toHaveBeenCalledOnce();
    expect(db.gunlukKaydi.upsert).not.toHaveBeenCalled();
  });
  it("başkasının başvurusunda 404, gelecek ve iş günü olmayan günde 400 verir", async () => {
    expect((await yaz({ ...not, gun: "2027-07-08" })).status).toBe(400);
    expect((await yaz({ ...not, gun: "2027-07-04" })).status).toBe(400);
    db.basvuru.findFirst.mockResolvedValue(null);
    expect((await yaz(not)).status).toBe(404);
    expect(db.gunlukKaydi.upsert).not.toHaveBeenCalled();
  });
  it("defteri yalnızca sahibine Word belgesi olarak verir", async () => {
    db.basvuru.findFirst.mockResolvedValue({
      ...(await db.basvuru.findFirst()), donem: "2027 Yaz", firma: { ad: "Kuzey Yazılım A.Ş." },
      ogrenci: { ad: "Ece", soyad: "Aydın", numara: "202413709111" },
    });
    db.gunlukKaydi.findMany.mockResolvedValue([{ gun: new Date("2027-07-06"), metin: not.metin }]);
    const indir = () => GET(new Request("http://localhost/x"), { params: Promise.resolve({ id: "b-1" }) });
    const yanit = await indir();
    expect(yanit.headers.get("content-disposition")).toContain("staj-defteri.docx");
    const zip = await JSZip.loadAsync(await yanit.arrayBuffer());
    const belge = await zip.file("word/document.xml")!.async("string");
    expect(belge).toContain(not.metin);
    expect(belge).toContain("> Ece Aydın<");
    expect(await zip.file("word/footerGun2.xml")!.async("string")).toContain("06.07.2027");
    expect(db.gunlukKaydi.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { basvuruId: "b-1", basvuru: { ogrenciId: "o-1" } } }));
    db.basvuru.findFirst.mockResolvedValue(null);
    expect((await indir()).status).toBe(404);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce({ id: "k", rol: "KOMISYON", ad: "", alt: "" });
    expect((await indir()).status).toBe(403);
  });
  it("oturumsuz, komisyon ve başka siteden gelen isteği reddeder", async () => {
    expect((await yaz(not, { origin: "https://baska.test", "sec-fetch-site": "cross-site" })).status).toBe(403);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce(null);
    expect((await yaz(not)).status).toBe(401);
    vi.mocked(gecerliKullanici).mockResolvedValueOnce({ id: "k", rol: "KOMISYON", ad: "", alt: "" });
    expect((await yaz(not)).status).toBe(403);
    expect(db.basvuru.findFirst).not.toHaveBeenCalled();
  });
});
