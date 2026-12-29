// Yayın kurulumu: yalnızca boş veritabanına yazar, doluysa hiçbir şeye dokunmaz. Deneme hesapları
// açıksa sentetik demo veriyi, kapalıysa (gerçek kullanım) yalnızca bölümü ve tatilleri yazar.
// (`npm run db:seed` ise mevcut kayıtları siler; yayında kullanılmaz.)
import { demoGirisAcik } from "../src/lib/oturum/jeton";
import { bolumuYaz, demoVerisiniYaz } from "../src/lib/veri/demo-aktarimi";
import { prismaIstemcisi } from "../src/lib/veri/prisma-istemcisi";

async function main() {
  const db = prismaIstemcisi();
  try {
    const kayit = (await db.kullanici.count()) + (await db.bolum.count()) + (await db.basvuru.count());
    if (kayit) console.log("Veritabanında kayıt var, hiçbir şey yazılmadı.");
    else if (!demoGirisAcik()) {
      await db.$transaction(bolumuYaz);
      console.log("Bölüm ve tatiller yazıldı; örnek öğrenci yok.");
    } else console.log("Demo verisi yazıldı:", await demoVerisiniYaz(db));
  } finally {
    await db.$disconnect();
  }
}

main().catch((hata) => {
  console.error(hata);
  process.exit(1);
});
