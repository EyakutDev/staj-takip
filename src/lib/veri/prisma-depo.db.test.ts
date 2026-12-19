import { config } from "dotenv";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { VeriDeposu } from "./depo";
import { demoKullanicilar } from "./demo-kullanicilar";
import { sahteDepo } from "./sahte-depo";

// Yalnızca .env.local'de DATABASE_URL varsa ve `npm run db:seed` çalıştırılmışsa koşar.
// Salt okunurdur: veritabanına yazmaz. Adres yoksa (yeni klon, CI) atlanır.
config({ path: ".env.local", quiet: true });
const adres = process.env.DATABASE_URL;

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
    expect(await depo.basvurular()).toEqual(await sahteDepo.basvurular());
  });

  it("tek başvuruyu kimliğiyle bulur", async () => {
    expect(await depo.basvuru("b-1044")).toEqual(await sahteDepo.basvuru("b-1044"));
    expect(await depo.basvuru("yok")).toBeUndefined();
  });

  it("soru gruplarını, sigorta geçmişini, eski kararları ve bildirimleri aynı verir", async () => {
    expect(await depo.soruGruplari()).toEqual(await sahteDepo.soruGruplari());
    expect(await depo.sigortaGecmisi()).toEqual(await sahteDepo.sigortaGecmisi());
    expect(await depo.eskiKararlar()).toEqual(await sahteDepo.eskiKararlar());
    expect(await depo.bildirimler("o1")).toEqual(await sahteDepo.bildirimler("o1"));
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
