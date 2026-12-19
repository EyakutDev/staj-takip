import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const kuresel = globalThis as typeof globalThis & { stajPrisma?: PrismaClient };

/**
 * Süreç başına tek Prisma istemcisi (her istemci kendi bağlantı havuzunu açar). İlk
 * kullanımda kurulur: içe aktarmak bağlantı açmaz, adres yokken derleme ve testler çalışır.
 * Geliştirmede sıcak yeniden yüklemeler arasında globalThis üzerinde tutulur.
 */
export function prismaIstemcisi(adres = process.env.DATABASE_URL): PrismaClient {
  if (!adres) throw new Error("DATABASE_URL tanımlı değil (bkz. .env.example).");
  kuresel.stajPrisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: adres }) });
  return kuresel.stajPrisma;
}
