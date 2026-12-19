// Prisma CLI ayarları. Bağlantı adresi depoda değil, .env.local dosyasındadır (bkz. .env.example).
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: ".env.local", quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // `prisma generate` adres istemez; geçiş ve seed komutları adres yoksa hata verir.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
