// `npm run db:seed`: veritabanını sentetik demo veriyle (src/lib/mock-data.ts) doldurur.
// DİKKAT: staj_takip veritabanındaki mevcut kayıtları silip yeniden yazar.
import { config } from "dotenv";
import { demoVerisiniYaz } from "../src/lib/veri/demo-aktarimi";
import { prismaIstemcisi } from "../src/lib/veri/prisma-istemcisi";

config({ path: ".env.local", quiet: true });

async function main() {
  const db = prismaIstemcisi();
  try {
    console.log("Demo verisi yazıldı:", await demoVerisiniYaz(db));
  } finally {
    await db.$disconnect();
  }
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
