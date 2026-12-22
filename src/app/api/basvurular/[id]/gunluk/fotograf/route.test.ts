import { beforeEach, describe, expect, it, vi } from "vitest";
import { gecerliKullanici } from "@/lib/oturum/sunucu";
import { POST } from "./route";
import { DELETE, GET } from "./[fotoId]/route";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/oturum/sunucu", () => ({ gecerliKullanici: vi.fn() }));
vi.mock("@/lib/veri/okuma", () => ({ raporGunu: async () => "2027-07-07" }));
const disk = vi.hoisted(() => ({
  dosyayiSakla: vi.fn(async () => "11111111-1111-4111-8111-111111111111"), dosyayiSil: vi.fn(async () => undefined),
  dosyayiOku: vi.fn(async () => Buffer.from([0xff, 0xd8, 0xff, 0xd9])),
}));
vi.mock("@/lib/belgeler/dosya-deposu", () => disk);
const tx = vi.hoisted(() => ({
  $queryRaw: vi.fn(), basvuru: { findUniqueOrThrow: vi.fn() }, gunlukFotografi: { count: vi.fn(), create: vi.fn() },
}));
const db = vi.hoisted(() => ({
  $transaction: vi.fn(), gunlukFotografi: { findFirst: vi.fn(), delete: vi.fn() },
}));
vi.mock("@/lib/veri/prisma-istemcisi", () => ({ prismaIstemcisi: () => db }));

// 640×480, EXIF içeren en küçük JPEG.
const bolum = (isaret: number, govde: number[]) => [0xff, isaret, (govde.length + 2) >> 8, (govde.length + 2) & 0xff, ...govde];
const JPEG = Buffer.from([0xff, 0xd8, ...bolum(0xe1, [...Buffer.from("Exif\0\0GPS")]),
  ...bolum(0xc0, [8, 0x01, 0xe0, 0x02, 0x80, 1, 1, 0x11, 0]), ...bolum(0xda, [1, 1, 0, 0, 0x3f, 0]), 1, 2, 0xff, 0xd9]);
const FOTO = "22222222-2222-4222-8222-222222222222";
const ekle = (govde: Uint8Array = JPEG, basliklar: Record<string, string> = {}, gun = "2027-07-06") =>
  POST(new Request(`http://localhost/api/basvurular/b-1/gunluk/fotograf?gun=${gun}`, { method: "POST", body: new Uint8Array(govde), headers: basliklar }),
    { params: Promise.resolve({ id: "b-1" }) });
const parametre = { params: Promise.resolve({ id: "b-1", fotoId: FOTO }) };

describe("günlük fotoğrafı", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("DATABASE_URL", "postgresql://test");
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: "o-1", rol: "OGRENCI", ad: "Ece", alt: "" });
    db.$transaction.mockImplementation(async (f: (t: typeof tx) => unknown) => f(tx));
    tx.$queryRaw.mockResolvedValue([{ id: "b-1" }]);
    tx.basvuru.findUniqueOrThrow.mockResolvedValue({ durum: "STAJDA", baslangic: new Date("2027-07-05"), bitis: new Date("2027-08-02"), cumartesi: false, ek1: null });
    tx.gunlukFotografi.count.mockResolvedValue(0);
    tx.gunlukFotografi.create.mockImplementation(async ({ data }: { data: object }) => ({ id: FOTO, ...data }));
    db.gunlukFotografi.findFirst.mockResolvedValue(null);
  });

  it("kendi stajına ekler, üst veriyi silerek saklar", async () => {
    const yanit = await ekle();
    expect(yanit.status).toBe(201);
    expect(await yanit.json()).toMatchObject({ id: FOTO, en: 640, boy: 480 });
    const saklanan = (disk.dosyayiSakla.mock.calls[0] as unknown as [Buffer])[0];
    expect(saklanan.includes(Buffer.from("GPS"))).toBe(false);
    expect(tx.gunlukFotografi.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ basvuruId: "b-1", gun: new Date("2027-07-06") }) }));
  });
  it("başkasının başvurusunda 404, beşinciden sonra 409 verir ve dosyayı siler", async () => {
    tx.$queryRaw.mockResolvedValueOnce([]);
    expect((await ekle()).status).toBe(404);
    tx.gunlukFotografi.count.mockResolvedValueOnce(5);
    expect((await ekle()).status).toBe(409);
    expect(disk.dosyayiSil).toHaveBeenCalledTimes(2);
    expect(tx.gunlukFotografi.create).not.toHaveBeenCalled();
  });
  it("gelecek güne, JPEG olmayana, başka köke ve öğrenci olmayana izin vermez", async () => {
    expect((await ekle(JPEG, {}, "2027-07-08")).status).toBe(400);
    expect((await ekle(Buffer.from("%PDF-1.7"))).status).toBe(415);
    expect((await ekle(JPEG, { origin: "https://baska.test", "sec-fetch-site": "cross-site" })).status).toBe(403);
    vi.mocked(gecerliKullanici).mockResolvedValue({ id: "k-1", rol: "KOMISYON", ad: "K", alt: "" });
    expect((await ekle()).status).toBe(403);
    expect((await GET(new Request("http://localhost/x"), parametre)).status).toBe(403);
    expect(disk.dosyayiSakla).toHaveBeenCalledTimes(1);
  });
  it("fotoğrafı yalnızca sahibine verir, önbelleğe aldırmaz", async () => {
    expect((await GET(new Request("http://localhost/x"), parametre)).status).toBe(404);
    expect(db.gunlukFotografi.findFirst).toHaveBeenCalledWith(expect.objectContaining({ where: { id: FOTO, basvuruId: "b-1", basvuru: { ogrenciId: "o-1" } } }));
    db.gunlukFotografi.findFirst.mockResolvedValue({ dosyaYolu: "x" });
    const yanit = await GET(new Request("http://localhost/x"), parametre);
    expect(yanit.headers.get("content-type")).toBe("image/jpeg");
    expect(yanit.headers.get("cache-control")).toBe("private, no-store");
  });
  it("siler; başkasınınkinde 404, salt okunur aşamada 409", async () => {
    const sil = () => DELETE(new Request("http://localhost/x", { method: "DELETE" }), parametre);
    expect((await sil()).status).toBe(404);
    db.gunlukFotografi.findFirst.mockResolvedValue({ id: FOTO, dosyaYolu: "y", basvuru: { durum: "TAMAMLANDI" } });
    expect((await sil()).status).toBe(409);
    expect(db.gunlukFotografi.delete).not.toHaveBeenCalled();
    db.gunlukFotografi.findFirst.mockResolvedValue({ id: FOTO, dosyaYolu: "y", basvuru: { durum: "STAJDA" } });
    expect((await sil()).status).toBe(200);
    expect(disk.dosyayiSil).toHaveBeenCalledWith("y");
  });
});
