// Yayın kurulumu: veritabanı boşsa sentetik demo veriyi yazar, doluysa hiçbir şeye dokunmaz.
// (`npm run db:seed` ise mevcut kayıtları siler; yayında kullanılmaz.)
import { demoVerisiniYaz } from "../src/lib/veri/demo-aktarimi";
import { prismaIstemcisi } from "../src/lib/veri/prisma-istemcisi";

async function main() {
  const db = prismaIstemcisi();
  try {
    const kayit = (await db.kullanici.count()) + (await db.bolum.count()) + (await db.basvuru.count());
    if (kayit) console.log("Veritabanında kayıt var, demo verisi yazılmadı.");
    else console.log("Demo verisi yazıldı:", await demoVerisiniYaz(db));
  } finally {
    await db.$disconnect();
  }
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
