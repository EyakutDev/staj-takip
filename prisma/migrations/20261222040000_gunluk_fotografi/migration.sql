-- Günlük fotoğrafları. Yalnızca yeni tablo ekler.
-- CreateTable
CREATE TABLE "GunlukFotografi" (
    "id" UUID NOT NULL,
    "basvuruId" TEXT NOT NULL,
    "gun" DATE NOT NULL,
    "dosyaYolu" TEXT NOT NULL,
    "en" INTEGER NOT NULL,
    "boy" INTEGER NOT NULL,
    "boyut" INTEGER NOT NULL,
    "olusturulma" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GunlukFotografi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GunlukFotografi_dosyaYolu_key" ON "GunlukFotografi"("dosyaYolu");

-- CreateIndex
CREATE INDEX "GunlukFotografi_basvuruId_gun_idx" ON "GunlukFotografi"("basvuruId", "gun");

-- AddForeignKey
ALTER TABLE "GunlukFotografi" ADD CONSTRAINT "GunlukFotografi_basvuruId_fkey" FOREIGN KEY ("basvuruId") REFERENCES "Basvuru"("id") ON DELETE CASCADE ON UPDATE CASCADE;

