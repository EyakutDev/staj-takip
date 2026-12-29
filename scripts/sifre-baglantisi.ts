// Sunucuda ilk komisyon hesabını açmak ya da kilitlenen birine şifre bağlantısı vermek için.
//   npm run hesap:baglanti -- ad.soyad@okul.edu.tr
//   npm run hesap:baglanti -- ad.soyad@okul.edu.tr --komisyon "Doç. Dr. Ad Soyad"   (hesap yoksa açar)
import { config } from "dotenv";
import { uygulamaAdresi } from "../src/lib/eposta/bildirim-epostasi";
import { kisiSorunlari } from "../src/lib/kullanici/girdi";
import { baglantiUret } from "../src/lib/oturum/baglanti";
import { kisiAdiniAyir, tamAd } from "../src/lib/veri/demo-kullanicilar";
import { prismaIstemcisi } from "../src/lib/veri/prisma-istemcisi";

config({ path: ".env.local", quiet: true });

async function main() {
  const [adres, secenek, ad] = process.argv.slice(2);
  const eposta = adres?.trim().toLowerCase();
  if (!eposta || (secenek && (secenek !== "--komisyon" || !ad))) throw new Error('Kullanım: npm run hesap:baglanti -- e-posta [--komisyon "Ad Soyad"]');
  const db = prismaIstemcisi();
  try {
    let k = await db.kullanici.findFirst({ where: { eposta: { equals: eposta, mode: "insensitive" } } });
    if (!k && ad) {
      const kisi = kisiAdiniAyir(ad.trim());
      const sorun = kisiSorunlari({ rol: "KOMISYON", eposta, numara: "", danisman: "", ...kisi, unvan: kisi.unvan ?? "" }, new Date().getUTCFullYear())[0];
      if (sorun) throw new Error(sorun);
      const bolumler = await db.bolum.findMany({ select: { id: true } });
      if (bolumler.length !== 1) throw new Error("Tek bir bölüm kaydı bekleniyordu; önce veritabanını kur.");
      k = await db.kullanici.create({ data: { ...kisi, rol: "KOMISYON", eposta, bolumId: bolumler[0].id } });
      console.log("Komisyon hesabı açıldı:", tamAd(k));
    }
    if (!k) throw new Error('Bu e-postayla hesap yok. Komisyon hesabı açmak için --komisyon "Ad Soyad" ekle.');
    if (!k.etkin) throw new Error("Bu hesap kapalı.");
    console.log(`${tamAd(k)} için şifre bağlantısı (7 gün, bir kez):\n${await baglantiUret(db, k.id, "davet", uygulamaAdresi())}`);
  } finally {
    await db.$disconnect();
  }
}

main().catch((hata) => {
  console.error(hata instanceof Error ? hata.message : hata);
  process.exit(1);
});
