-- Firma notları ve onaylı firma alanları (karar 18). Yalnızca yeni tablolar; veri silmez.
-- CreateTable
CREATE TABLE "FirmaNotu" (
    "id" TEXT NOT NULL,
    "firmaId" TEXT NOT NULL,
    "metin" TEXT NOT NULL,
    "yazan" TEXT NOT NULL,
    "kullaniciId" TEXT,
    "tarih" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmaNotu_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "FirmaOnayi" (
    "id" TEXT NOT NULL,
    "firmaId" TEXT NOT NULL,
    "madde" INTEGER NOT NULL,
    "deger" TEXT NOT NULL,
    "onaylayan" TEXT NOT NULL,
    "kullaniciId" TEXT,
    "tarih" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FirmaOnayi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FirmaNotu_firmaId_tarih_idx" ON "FirmaNotu"("firmaId", "tarih");

-- CreateIndex
CREATE UNIQUE INDEX "FirmaOnayi_firmaId_madde_key" ON "FirmaOnayi"("firmaId", "madde");

-- AddForeignKey
ALTER TABLE "FirmaNotu" ADD CONSTRAINT "FirmaNotu_firmaId_fkey" FOREIGN KEY ("firmaId") REFERENCES "Firma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirmaNotu" ADD CONSTRAINT "FirmaNotu_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirmaOnayi" ADD CONSTRAINT "FirmaOnayi_firmaId_fkey" FOREIGN KEY ("firmaId") REFERENCES "Firma"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FirmaOnayi" ADD CONSTRAINT "FirmaOnayi_kullaniciId_fkey" FOREIGN KEY ("kullaniciId") REFERENCES "Kullanici"("id") ON DELETE SET NULL ON UPDATE CASCADE;

