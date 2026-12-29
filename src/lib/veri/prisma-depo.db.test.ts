import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { VeriDeposu } from "./depo";
import { demoKullanicilar } from "./demo-kullanicilar";
import { sahteDepo } from "./sahte-depo";

// Yalnızca .env.local'de DATABASE_URL varsa ve `npm run db:seed` çalıştırılmışsa koşar.
// Yalnızca demo kayıtlarına bakar: elle eklenmiş deneme kayıtları karşılaştırmaya girmez.
// Salt okunurdur: veritabanına yazmaz. Adres yoksa (yeni klon, CI) atlanır.
config({ path: ".env.local", quiet: true });
const adres = process.env.DATABASE_URL;

const ayniKimlikler = <T extends { id: string }>(gelen: T[], beklenen: T[]) =>
  gelen.filter((g) => beklenen.some((b) => b.id === g.id));
/** Uygulama kullanıldıkça değişen alanlar: son güncelleme anı ve bildirimin okunması. */
const kalici = <T extends object>(kayitlar: T[]) => kayitlar.map((k) => ({ ...k, guncellenme: null, okundu: null }));

describe.skipIf(!adres)("PostgreSQL deposu (seed sonrası)", () => {
  let db: PrismaClient;
  let depo: VeriDeposu;
  beforeAll(async () => {
    const { prismaIstemcisi } = await import("./prisma-istemcisi");
    const { prismaDeposu } = await import("./prisma-depo");
    db = prismaIstemcisi(adres);
    depo = prismaDeposu(db);
  });
  afterAll(() => db?.$disconnect());

  it("başvuruları demo veriyle birebir aynı verir", async () => {
    const demo = await sahteDepo.basvurular();
    const gelen = ayniKimlikler(await depo.basvurular(), demo);
    expect(gelen.map((b) => b.id)).toEqual(demo.map((b) => b.id));
    // Uygulamada üzerinde işlem yapılan başvurunun geçmişi uzar; içeriği artık demo verisi değildir.
    const dokunulmamis = demo.filter((d) => gelen.find((g) => g.id === d.id)?.gecmis.length === d.gecmis.length);
    expect(dokunulmamis.length).toBeGreaterThan(0);
    expect(kalici(ayniKimlikler(gelen, dokunulmamis))).toEqual(kalici(dokunulmamis));
  });

  it("tek başvuruyu kimliğiyle bulur", async () => {
    expect(await depo.basvuru("b-1044")).toEqual(await sahteDepo.basvuru("b-1044"));
    expect(await depo.basvuru("yok")).toBeUndefined();
  });

  it("soru gruplarını, sigorta geçmişini, eski kararları ve bildirimleri aynı verir", async () => {
    const gruplar = await sahteDepo.soruGruplari();
    expect(ayniKimlikler(await depo.soruGruplari(), gruplar)).toEqual(gruplar);
    const gonderimler = await sahteDepo.sigortaGecmisi();
    expect(ayniKimlikler(await depo.sigortaGecmisi(), gonderimler)).toEqual(gonderimler);
    expect(await depo.eskiKararlar()).toEqual(await sahteDepo.eskiKararlar());
    const bildirimler = await sahteDepo.bildirimler("o1");
    expect(kalici(ayniKimlikler(await depo.bildirimler("o1"), bildirimler))).toEqual(kalici(bildirimler));
  });

  it("demo kullanıcılarını aynı verir", async () => {
    for (const { id } of demoKullanicilar) expect(await depo.kullanici(id)).toEqual(await sahteDepo.kullanici(id));
    expect(await depo.kullanici("yok")).toBeUndefined();
  });

  it("öğrencileri danışmanlarına bağlar", async () => {
    const elif = await db.kullanici.findUnique({ where: { id: "o1" }, include: { danisman: true } });
    expect(elif?.danisman).toMatchObject({ rol: "DANISMAN", soyad: "Demir" });
  });
});
