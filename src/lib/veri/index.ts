import "server-only";
import type { VeriDeposu } from "./depo";
import { prismaDeposu } from "./prisma-depo";
import { prismaIstemcisi } from "./prisma-istemcisi";
import { sahteDepo } from "./sahte-depo";

export type { VeriDeposu } from "./depo";

/**
 * Sunucu kodunun kullanacağı depo: DATABASE_URL varsa PostgreSQL, yoksa sentetik demo veri.
 * Adres yokken (yeni bir klon, Codex'in kopyası, CI) uygulama veritabanısız çalışmaya devam eder.
 */
export function veriDeposu(): VeriDeposu {
  return process.env.DATABASE_URL ? prismaDeposu(prismaIstemcisi()) : sahteDepo;
}
