-- Öğrencinin staj günlüğü. Yalnızca yeni tablo ekler.
-- CreateTable
CREATE TABLE "GunlukKaydi" (
    "id" TEXT NOT NULL,
    "basvuruId" TEXT NOT NULL,
    "gun" DATE NOT NULL,
    "metin" TEXT NOT NULL,
    "guncellenme" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GunlukKaydi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GunlukKaydi_basvuruId_gun_key" ON "GunlukKaydi"("basvuruId", "gun");

-- AddForeignKey
ALTER TABLE "GunlukKaydi" ADD CONSTRAINT "GunlukKaydi_basvuruId_fkey" FOREIGN KEY ("basvuruId") REFERENCES "Basvuru"("id") ON DELETE CASCADE ON UPDATE CASCADE;

